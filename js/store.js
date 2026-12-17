/* ==================================================================
   STORE  -  one versioned state object, saved in this browser
   Every change goes through transact(): it re-reads the newest saved
   state, applies one guarded operation, and saves the result in a
   single write. A one-time key stops double clicks from repeating
   a send or an exchange.

   Balance rules (v3):
   - Send, request paid, exchange: change the balance once.
   - Activity entries you add yourself change the balance only if
     "Update my balance" is on, at the moment you add them.
   - Editing or deleting an entry later changes the record only.
   - Settings > Edit balances sets a balance directly (no log entry).
   ================================================================== */
import { STORAGE_KEY, STATE_VERSION, CARDS, MAX_AMOUNT, NOTE_MAX, NAME_MAX, DEFAULT_CARD_LIMIT, ACTIVITY_ICONS } from './config.js';
import { computeQuote } from './money.js';

export class OpError extends Error {
  constructor(code, data) { super(code); this.code = code; this.data = data; }
}

let state = null;
let persistent = true;
let storageIssue = null;           // null | 'unavailable' | 'quota'
const listeners = new Set();

/* ---------- Storage ---------- */
function probeStorage() {
  try {
    const k = '__zapvault_probe';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch (e) { return false; }
}
function validShape(s) {
  return s && s.version === STATE_VERSION && Number.isInteger(s.balance) && s.holdings && typeof s.holdings === 'object' &&
    Array.isArray(s.tx) && s.cards && s.cards.items && s.prefs;
}
function readSaved() {
  if (!persistent) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return validShape(s) ? s : null;
  } catch (e) { return null; }
}
function save(s) {
  if (!persistent) return;
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); }
  catch (e) { persistent = false; storageIssue = 'quota'; }
}
const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

export function initStore() {
  persistent = probeStorage();
  if (!persistent) storageIssue = 'unavailable';
  state = readSaved();
  if (!state) { state = createFreshState(Date.now()); save(state); }
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return;
    const s = readSaved();
    if (s) { state = s; emit(); }
  });
}
export const getState = () => state;
export const storageStatus = () => ({ persistent, issue: storageIssue });
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { listeners.forEach((fn) => fn(state)); }

/* Apply one operation atomically. Returns { ok, ...result } or { ok:false, code }. */
export function transact(op) {
  const base = readSaved() || state;
  const draft = clone(base);
  let result;
  try { result = op(draft) || {}; }
  catch (e) {
    if (e instanceof OpError) return { ok: false, code: e.code, data: e.data };
    throw e;
  }
  if (result.noChange) return { ok: true, ...result };
  draft.rev = (draft.rev || 0) + 1;
  state = draft;
  save(draft);
  emit();
  return { ok: true, ...result };
}

/* ---------- Lookups ---------- */
export const findTx = (s, id) => s.tx.find((t) => t.id === id);
export const cardById = (id) => CARDS.find((c) => c.id === id);
export const sortedTx = (s) => [...s.tx].sort((a, b) => b.ts - a.ts);

/* ---------- Ids + idempotency ---------- */
function rand() {
  const a = new Uint32Array(1);
  window.crypto.getRandomValues(a);
  return a[0].toString(36).padStart(7, '0').slice(0, 6);
}
function newId(s) {
  s.seq = (s.seq || 0) + 1;
  let id;
  do { id = `tx_${s.seq.toString(36)}${rand()}`; } while (s.tx.some((t) => t.id === id));
  return id;
}
function seen(s, opKey) {
  if (opKey && s.ops[opKey]) return { txId: s.ops[opKey], duplicate: true, noChange: true };
  return null;
}
function remember(s, opKey, txId) {
  if (!opKey) return;
  s.ops[opKey] = txId;
  const keys = Object.keys(s.ops);
  if (keys.length > 300) keys.slice(0, keys.length - 300).forEach((k) => delete s.ops[k]);
}
function checkAmount(amount) {
  if (!Number.isInteger(amount) || amount <= 0) throw new OpError('amount_zero');
  if (amount > MAX_AMOUNT) throw new OpError('amount_too_large');
}
const ICON_IDS = ACTIVITY_ICONS.map(([id]) => id);
const cleanText = (v, max) => String(v ?? '').trim().slice(0, max);

/* ---------- Transfers ---------- */
/* to: { kind:'phone'|'email', value, display } */
export function opSend(s, { to, name, amount, note, opKey, ts = Date.now() }) {
  const dup = seen(s, opKey); if (dup) return dup;
  checkAmount(amount);
  if (amount > s.balance) throw new OpError('insufficient');
  s.balance -= amount;
  const tx = { id: newId(s), kind: 'send', name: cleanText(name, NAME_MAX) || to.display, dir: 'out', amount, icon: 'send',
    status: 'completed', ts, note: cleanText(note, NOTE_MAX), to, cardId: null, coin: null };
  s.tx.push(tx);
  remember(s, opKey, tx.id);
  return { txId: tx.id };
}
export function opRequest(s, { to, name, amount, note, opKey, ts = Date.now() }) {
  const dup = seen(s, opKey); if (dup) return dup;
  checkAmount(amount);
  const tx = { id: newId(s), kind: 'request', name: cleanText(name, NAME_MAX) || to.display, dir: 'in', amount, icon: 'request',
    status: 'pending', ts, note: cleanText(note, NOTE_MAX), to, cardId: null, coin: null };
  s.tx.push(tx);
  remember(s, opKey, tx.id);
  return { txId: tx.id };
}
/* A pending request settles once: 'completed' adds the money, 'cancelled' adds nothing. */
export function opSettleRequest(s, { txId, outcome }) {
  const tx = findTx(s, txId);
  if (!tx || tx.kind !== 'request') throw new OpError('not_found');
  if (tx.status !== 'pending') return { already: true, noChange: true };
  if (outcome === 'completed') s.balance += tx.amount;
  else if (outcome !== 'cancelled') throw new OpError('state');
  tx.status = outcome;
  return { txId };
}

/* ---------- Exchange: executes exactly the reviewed quote ---------- */
export function opExchange(s, { quote, coin, now = Date.now() }) {
  const dup = seen(s, quote && quote.id); if (dup) return dup;
  if (!quote || !quote.id || !coin || coin.id !== quote.coinId) throw new OpError('quote_missing');
  if (now > quote.expiresAt) throw new OpError('quote_expired');
  const check = computeQuote(quote.coinId, quote.side, quote.input, quote.priceE8, quote.createdAt);
  if (!check.ok) throw new OpError(check.error);
  if (check.quote.output !== quote.output || check.quote.fee !== quote.fee) throw new OpError('quote_mismatch');
  const held = s.holdings[coin.id] || 0;
  let cents, units;
  if (quote.side === 'buy') {
    if (quote.input > s.balance) throw new OpError('insufficient');
    s.balance -= quote.input; s.holdings[coin.id] = held + quote.output; cents = quote.input; units = quote.output;
  } else {
    if (quote.input > held) throw new OpError('coin_insufficient');
    const left = held - quote.input;
    if (left === 0) delete s.holdings[coin.id]; else s.holdings[coin.id] = left;
    s.balance += quote.output; cents = quote.output; units = quote.input;
  }
  const buy = quote.side === 'buy';
  const tx = { id: newId(s), kind: buy ? 'buy' : 'sell', name: `${buy ? 'Bought' : 'Sold'} ${coin.name}`, dir: buy ? 'out' : 'in', amount: cents,
    icon: 'coin', status: 'completed', ts: now, note: '', to: null, cardId: null,
    coin: { id: coin.id, symbol: coin.symbol, name: coin.name, units, fee: quote.fee, priceE8: quote.priceE8 } };
  s.tx.push(tx);
  remember(s, quote.id, tx.id);
  return { txId: tx.id };
}

/* ---------- Activity entries you write yourself ---------- */
function cleanEntry(f) {
  const name = cleanText(f.name, NAME_MAX);
  if (!name) throw new OpError('name_empty');
  checkAmount(f.amount);
  if (!['in', 'out'].includes(f.dir)) throw new OpError('state');
  if (!['completed', 'pending', 'declined'].includes(f.status)) throw new OpError('state');
  if (!Number.isFinite(f.ts)) throw new OpError('date_invalid');
  return { name, dir: f.dir, amount: f.amount, icon: ICON_IDS.includes(f.icon) ? f.icon : (f.dir === 'in' ? 'request' : 'send'),
    status: f.status, ts: f.ts, note: cleanText(f.note, NOTE_MAX), cardId: f.dir === 'out' && cardById(f.cardId) ? f.cardId : null };
}
export function opAddEntry(s, { fields, updateBalance, opKey }) {
  const dup = seen(s, opKey); if (dup) return dup;
  const e = cleanEntry(fields);
  const counts = updateBalance && e.status === 'completed';
  if (counts && e.dir === 'out' && e.amount > s.balance) throw new OpError('insufficient');
  if (counts) s.balance += e.dir === 'in' ? e.amount : -e.amount;
  const tx = { id: newId(s), kind: 'manual', ...e, to: null, coin: null };
  s.tx.push(tx);
  remember(s, opKey, tx.id);
  return { txId: tx.id };
}
/* Edits the record only (see the rules at the top). */
export function opEditEntry(s, { txId, fields }) {
  const tx = findTx(s, txId);
  if (!tx) throw new OpError('not_found');
  const e = cleanEntry({ ...tx, ...fields });
  if (tx.kind === 'buy' || tx.kind === 'sell') { e.dir = tx.dir; e.amount = tx.amount; }   // keep exchange math honest
  if (tx.kind === 'request' && tx.status === 'pending') e.status = 'pending';
  Object.assign(tx, e);
  return { txId };
}
export function opDeleteEntry(s, { txId }) {
  const before = s.tx.length;
  s.tx = s.tx.filter((t) => t.id !== txId);
  return before === s.tx.length ? { noChange: true } : {};
}
export function opClearActivity(s) { s.tx = []; s.ops = {}; return {}; }

/* ---------- Settings: set balances directly ---------- */
export function opSetBalance(s, { value }) {
  if (!Number.isInteger(value) || value < 0 || value > MAX_AMOUNT * 100) throw new OpError('amount_invalid');
  if (value === s.balance) return { noChange: true, unchanged: true };
  s.balance = value;
  return {};
}
export function opSetCoin(s, { coinId, value }) {
  if (!coinId || !Number.isInteger(value) || value < 0) throw new OpError('amount_invalid');
  if ((s.holdings[coinId] || 0) === value) return { noChange: true, unchanged: true };
  if (value === 0) delete s.holdings[coinId]; else s.holdings[coinId] = value;
  return {};
}

/* ---------- Cards ---------- */
const CARD_KEYS = ['frozen', 'online', 'contactless', 'atm', 'abroad'];
export function opSelectCard(s, { cardId }) { if (cardById(cardId)) s.cards.selected = cardId; return {}; }
export function opMainCard(s, { cardId }) { if (!cardById(cardId)) throw new OpError('not_found'); s.cards.main = cardId; return {}; }
export function opCardToggle(s, { cardId, key, value }) {
  if (!cardById(cardId) || !CARD_KEYS.includes(key)) throw new OpError('state');
  s.cards.items[cardId][key] = !!value;
  return {};
}
export function opCardLimit(s, { cardId, value }) {
  if (!cardById(cardId)) throw new OpError('not_found');
  if (!Number.isInteger(value) || value <= 0 || value > MAX_AMOUNT) throw new OpError('amount_invalid');
  s.cards.items[cardId].limit = value;
  return {};
}
export function opReplaceCard(s, { cardId, now = Date.now() }) {
  if (!cardById(cardId)) throw new OpError('not_found');
  const c = s.cards.items[cardId];
  let last4; do { last4 = randomLast4(); } while (last4 === c.last4);
  Object.assign(c, { last4, expiry: expiryFrom(now), frozen: false, replacedAt: now });
  return {};
}

/* ---------- Preferences ---------- */
const PREF_KEYS = ['hideBalances', 'reduceMotion', 'name', 'popups', 'autoRefresh'];
export function opPref(s, { key, value }) {
  if (!PREF_KEYS.includes(key)) throw new OpError('state');
  s.prefs[key] = key === 'name' ? cleanText(value, 30) : value;
  return {};
}

export function resetApp() {
  const prefs = clone(state.prefs);
  const fresh = createFreshState(Date.now(), prefs);
  state = fresh;
  save(fresh);
  emit();
}

/* ---------- A fresh wallet: $0, no activity, three cards ---------- */
function randomLast4() {
  const a = new Uint32Array(1); window.crypto.getRandomValues(a);
  return String(a[0] % 10000).padStart(4, '0');
}
function expiryFrom(now) {
  const d = new Date(now); d.setFullYear(d.getFullYear() + 4);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`;
}
function freshCard(now) {
  return { frozen: false, online: true, contactless: true, atm: true, abroad: false, limit: DEFAULT_CARD_LIMIT, last4: randomLast4(), expiry: expiryFrom(now), replacedAt: null };
}
export function createFreshState(now, prefs) {
  return {
    version: STATE_VERSION, rev: 0, seq: 0, createdAt: now,
    prefs: { hideBalances: false, reduceMotion: false, name: '', popups: true, autoRefresh: true, ...(prefs || {}) },
    balance: 0, holdings: {}, tx: [], ops: {},
    cards: { selected: 'amethyst', main: 'amethyst', items: Object.fromEntries(CARDS.map((c) => [c.id, freshCard(now)])) }
  };
}
