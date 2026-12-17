/* ==================================================================
   MONEY + PHONE HELPERS
   Integer math only: CAD in cents, coins in 1/100,000,000.
   Coin <-> CAD conversions use BigInt so big holdings stay exact.
   ================================================================== */
import { MAX_AMOUNT, COIN_DECIMALS, COIN_SCALE, PRICE_SCALE, EXCHANGE_FEE_BPS, QUOTE_TTL_MS } from './config.js';

export const MASK = '••••••';
export function intlLocale() { return 'en-CA'; }
const cache = new Map();
function nf(key, lang, opts) {
  const k = key + lang;
  if (!cache.has(k)) cache.set(k, new Intl.NumberFormat(intlLocale(lang), opts));
  return cache.get(k);
}

/* $1,248.50 (en-CA) or 1 248,50 $ (fr-CA), exact from cents */
export function fmtCad(cents, lang) {
  const neg = cents < 0, abs = Math.abs(cents);
  const parts = nf('cad', lang, { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2 }).formatToParts(Math.floor(abs / 100));
  let out = '';
  for (const p of parts) out += p.type === 'fraction' ? String(abs % 100).padStart(2, '0') : p.type === 'minusSign' ? '' : p.value;
  return (neg ? '-' : '') + out;
}
/* Coin amount: keeps up to 8 decimals, trims trailing zeros (min 2). */
export function fmtCoin(units, lang, minDigits = 2) {
  const neg = units < 0, abs = Math.abs(units);
  const whole = Math.floor(abs / COIN_SCALE);
  let frac = String(abs % COIN_SCALE).padStart(COIN_DECIMALS, '0').replace(/0+$/, '');
  if (frac.length < minDigits) frac = frac.padEnd(minDigits, '0');
  const w = nf('int', lang, { maximumFractionDigits: 0 }).format(whole);
  const dec = lang === 'fr' ? ',' : '.';
  return (neg ? '-' : '') + w + (frac ? dec + frac : '');
}
/* A CAD price that can be tiny (meme coins) or huge (BTC). */
export function fmtPrice(priceE8, lang) {
  const v = priceE8 / PRICE_SCALE;
  const digits = v >= 1 ? 2 : v >= 0.01 ? 4 : v >= 0.0001 ? 6 : 8;
  return nf('p' + digits, lang, { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}
export function fmtPercent(value, lang, digits = 1) {
  return nf('pct' + digits, lang, { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: 'exceptZero' }).format(value);
}
export function toPriceE8(cad) { return Math.max(1, Math.round(Number(cad) * PRICE_SCALE)); }

/* Value in cents of a coin amount, rounded down. */
export function coinValueCents(units, priceE8) {
  if (!units || !priceE8) return 0;
  return Number((BigInt(units) * BigInt(priceE8) * 100n) / (BigInt(COIN_SCALE) * BigInt(PRICE_SCALE)));
}

/* ---------- Parsing typed amounts ("12.5", "12,50", "1 250,00") ---------- */
function parseScaled(input, decimals, max, decErr) {
  const s = String(input ?? '').trim().replace(/[\s\u00a0\u202f'$]/g, '');
  if (s === '') return { ok: false, error: 'amount_empty' };
  const lastSep = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  let intPart = s, fracPart = '';
  if (lastSep !== -1) { intPart = s.slice(0, lastSep).replace(/[.,]/g, ''); fracPart = s.slice(lastSep + 1); }
  if (intPart === '') intPart = '0';
  if (!/^\d+$/.test(intPart) || !/^\d*$/.test(fracPart)) return { ok: false, error: 'amount_invalid' };
  if (fracPart.length > decimals) return { ok: false, error: decErr };
  if (intPart.length > 12) return { ok: false, error: 'amount_too_large' };
  const value = parseInt(intPart, 10) * 10 ** decimals + parseInt((fracPart || '0').padEnd(decimals, '0'), 10);
  if (!Number.isSafeInteger(value) || (max && value > max)) return { ok: false, error: 'amount_too_large' };
  if (value <= 0) return { ok: false, error: 'amount_zero' };
  return { ok: true, value };
}
export const parseCad = (input) => parseScaled(input, 2, MAX_AMOUNT, 'amount_decimals');
export const parseCoin = (input) => parseScaled(input, COIN_DECIMALS, 9e15, 'amount_decimals_coin');
/* For Settings, where 0 is allowed */
export function parseCadOrZero(input) {
  if (/^\s*0*([.,]0*)?\s*$/.test(String(input)) && String(input).trim() !== '') return { ok: true, value: 0 };
  return parseCad(input);
}
export function parseCoinOrZero(input) {
  if (/^\s*0*([.,]0*)?\s*$/.test(String(input)) && String(input).trim() !== '') return { ok: true, value: 0 };
  return parseCoin(input);
}

export function plainCad(cents, lang) {
  const s = Math.floor(cents / 100) + '.' + String(cents % 100).padStart(2, '0');
  return lang === 'fr' ? s.replace('.', ',') : s;
}
export function plainCoin(units, lang) {
  let s = Math.floor(units / COIN_SCALE) + '.' + String(units % COIN_SCALE).padStart(COIN_DECIMALS, '0');
  s = s.replace(/\.?0+$/, '');
  return lang === 'fr' ? s.replace('.', ',') : s;
}

/* ---------- Phone numbers + emails ---------- */
export function phoneDigits(input) {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('1')) d = d.slice(1);
  return d;
}
export function normalizePhone(input) { const d = phoneDigits(input); return d.length === 10 ? d : null; }
export function formatPhone(d) { return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d; }
export function maskPhone(d) { return d && d.length === 10 ? `${d.slice(0, 3)}-•••-${d.slice(6)}` : ''; }
/* Dashes appear while typing: 5145 -> 514-5, 5145550136 -> 514-555-0136 */
export function formatPhoneTyping(input) {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('1')) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export const isEmail = (v) => EMAIL_RE.test(String(v ?? '').trim()) && String(v).trim().length <= 254;
/* Looks like the person is typing an email (any letter or @) */
export const looksLikeEmail = (v) => /[A-Za-z@]/.test(String(v ?? ''));
/* { ok, kind: 'phone'|'email', value, display } or { ok:false, reason } */
export function parseRecipient(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return { ok: false, reason: 'empty' };
  if (looksLikeEmail(raw)) {
    return isEmail(raw) ? { ok: true, kind: 'email', value: raw.toLowerCase(), display: raw.toLowerCase() } : { ok: false, reason: 'email_bad' };
  }
  const d = phoneDigits(raw);
  if (d.length < 10) return { ok: false, reason: 'phone_short' };
  if (d.length > 10) return { ok: false, reason: 'phone_long' };
  return { ok: true, kind: 'phone', value: d, display: formatPhone(d) };
}

/* ---------- Exchange quotes (single rounding rule: round down) ----------
   buy:  input = cents, output = coin units
   sell: input = coin units, output = cents                              */
export function computeQuote(coinId, side, input, priceE8, now) {
  if (!Number.isInteger(input) || input <= 0) return { ok: false, error: 'amount_zero' };
  if (!Number.isInteger(priceE8) || priceE8 <= 0) return { ok: false, error: 'no_price' };
  let fee, output, gross;
  if (side === 'buy') {
    fee = Math.floor(input * EXCHANGE_FEE_BPS / 10000);
    gross = input - fee;
    output = Number((BigInt(gross) * BigInt(COIN_SCALE) * BigInt(PRICE_SCALE)) / (BigInt(priceE8) * 100n));
  } else {
    gross = coinValueCents(input, priceE8);
    fee = Math.floor(gross * EXCHANGE_FEE_BPS / 10000);
    output = gross - fee;
  }
  if (output <= 0) return { ok: false, error: 'zero_output' };
  return { ok: true, quote: {
    id: 'q_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 8),
    coinId, side, input, priceE8, fee, gross, output, createdAt: now, expiresAt: now + QUOTE_TTL_MS } };
}
