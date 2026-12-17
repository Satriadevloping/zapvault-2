/* ==================================================================
   MARKET  -  live CAD prices from CoinGecko + the simulated Zap coin
   Prices are saved on the device, so the last known prices still
   show offline. Prices refresh every 15 seconds with ONE call; the
   top-30 ranking itself is re-read every 10 minutes.
   ================================================================== */
import { MARKET, MARKET_KEY, ZAP, PERIODS, PRICE_SCALE } from './config.js';
import { toPriceE8 } from './money.js';

/* ---------- Zap: a deterministic meme-coin price ---------- */
function hash(n) {
  n = Math.imul(n ^ 0x27d4eb2d, 0x165667b1); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13;
  return ((n >>> 0) % 100000) / 100000;
}
function vnoise(x, salt) {
  const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
  const a = hash(i * 7919 + salt) * 2 - 1, b = hash((i + 1) * 7919 + salt) * 2 - 1;
  return a + (b - a) * s;
}
const OCTAVES = [[9 * 864e5, 0.55], [1.5 * 864e5, 0.3], [6 * 36e5, 0.14], [40 * 6e4, 0.06], [5 * 6e4, 0.025]];
export function zapPriceE8(t) {
  const tick = Math.floor(t / ZAP.tickMs);
  let e = (hash(tick) - 0.5) * 0.012;
  OCTAVES.forEach(([p, amp], k) => { e += amp * vnoise((tick * ZAP.tickMs) / p, 101 + k * 37); });
  return toPriceE8(Math.max(ZAP.floor, ZAP.basePrice * Math.exp(e * ZAP.swing)));
}
function zapChange24h(now) { return zapPriceE8(now) / zapPriceE8(now - 864e5) - 1; }

/* ---------- Saved market data ---------- */
let market = { coins: [], updatedAt: 0, listAt: 0, error: null };
let nextAllowed = 0, backoff = 60000, timer = null, inflight = null;
const listeners = new Set();
const charts = new Map();

function load() {
  try { const m = JSON.parse(localStorage.getItem(MARKET_KEY)); if (m && Array.isArray(m.coins)) market = { ...m, error: null }; } catch (e) { /* none saved */ }
}
function save() { try { localStorage.setItem(MARKET_KEY, JSON.stringify({ coins: market.coins, updatedAt: market.updatedAt, listAt: market.listAt })); } catch (e) { /* storage full */ } }
function emit() { listeners.forEach((fn) => fn(market)); }
export function subscribeMarket(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const marketStatus = () => ({ updatedAt: market.updatedAt, error: market.error, count: market.coins.length, auto: autoOn });
let autoOn = true;
export function setAutoRefresh(on) { autoOn = !!on; }

function mapCoin(c) {
  return { id: c.id, symbol: String(c.symbol || '').toUpperCase(), name: String(c.name || c.id), image: /^https:\/\//.test(c.image || '') ? c.image : '',
    priceE8: c.current_price > 0 ? toPriceE8(c.current_price) : 0, change24h: typeof c.price_change_percentage_24h === 'number' ? c.price_change_percentage_24h / 100 : null,
    rank: c.market_cap_rank || 999 };
}
async function getJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (res.status === 429) { const e = new Error('limited'); e.code = 'limited'; throw e; }
  if (!res.ok) { const e = new Error('failed'); e.code = 'failed'; throw e; }
  return res.json();
}

export async function refreshMarket(force = false) {
  if (inflight) return inflight;
  if (!force && Date.now() < nextAllowed) return;
  if (!navigator.onLine) { market.error = 'offline'; emit(); return; }
  inflight = (async () => {
    try {
      const now = Date.now();
      let list;
      if (!market.coins.length || now - (market.listAt || 0) > MARKET.listMs) {
        // full ranking: top 30 by market cap, plus Monero if it is not in it
        const top = await getJson(MARKET.topUrl);
        const have = new Set(top.map((c) => c.id));
        const missing = MARKET.extraIds.filter((id) => !have.has(id));
        const extra = missing.length ? await getJson(MARKET.idsUrl(missing)) : [];
        list = [...top, ...extra].map(mapCoin);
        market.listAt = now;
      } else {
        // fast path: same coins, fresh prices, one call
        const ids = market.coins.map((c) => c.id);
        const fresh = new Map((await getJson(MARKET.idsUrl(ids))).map((c) => [c.id, mapCoin(c)]));
        list = market.coins.map((c) => { const f = fresh.get(c.id); return f ? { ...f, rank: f.rank < 999 ? f.rank : c.rank } : c; });
      }
      market = { ...market, coins: list.filter((c) => c.priceE8 > 0), updatedAt: now, error: null };
      backoff = 60000; nextAllowed = now + 10000;
      save();
    } catch (e) {
      market.error = e.code || (navigator.onLine ? 'failed' : 'offline');
      if (e.code === 'limited') { nextAllowed = Date.now() + backoff; backoff = Math.min(backoff * 2, 10 * 60000); }
    } finally { inflight = null; emit(); }
  })();
  return inflight;
}

export function startMarket(auto = true) {
  autoOn = auto;
  load();
  if (Date.now() - market.updatedAt > 10000) refreshMarket(true);
  clearInterval(timer);
  timer = setInterval(() => { if (autoOn && document.visibilityState === 'visible') refreshMarket(); }, MARKET.refreshMs);
  document.addEventListener('visibilitychange', () => {
    if (autoOn && document.visibilityState === 'visible' && Date.now() - market.updatedAt > MARKET.refreshMs) refreshMarket();
  });
  window.addEventListener('online', () => refreshMarket(true));
}

/* ---------- Coins (Zap first, then live coins by market cap) ---------- */
export function zapCoin(now = Date.now()) {
  return { id: ZAP.id, symbol: ZAP.symbol, name: ZAP.name, image: ZAP.image, priceE8: zapPriceE8(now), change24h: zapChange24h(now), rank: 0, simulated: true };
}
export function allCoins(now = Date.now()) { return [zapCoin(now), ...market.coins]; }
export function getCoin(id, now = Date.now()) {
  if (id === ZAP.id) return zapCoin(now);
  return market.coins.find((c) => c.id === id) || null;
}

/* ---------- Charts ---------- */
export async function getChart(id, period) {
  const days = PERIODS[period];
  const now = Date.now();
  if (id === ZAP.id) {
    const n = 60, span = days * 864e5;
    return { points: Array.from({ length: n + 1 }, (_, i) => { const t = now - span + (span * i) / n; return { t, v: zapPriceE8(t) }; }), live: true };
  }
  const key = `${id}:${period}`;
  const hit = charts.get(key);
  if (hit && now - hit.at < MARKET.chartCacheMs) return { points: hit.points, live: true };
  try {
    const data = await getJson(MARKET.chartUrl(id, days));
    let pts = (data.prices || []).filter((p) => Array.isArray(p) && p[1] > 0).map(([t, v]) => ({ t, v: toPriceE8(v) }));
    const step = Math.max(1, Math.floor(pts.length / 90));
    pts = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
    if (pts.length < 2) throw new Error('empty');
    charts.set(key, { at: now, points: pts });
    try { localStorage.setItem(`${MARKET_KEY}.chart.${key}`, JSON.stringify(pts)); } catch (e) { /* full */ }
    return { points: pts, live: true };
  } catch (e) {
    try { const saved = JSON.parse(localStorage.getItem(`${MARKET_KEY}.chart.${key}`)); if (saved && saved.length > 1) return { points: saved, live: false }; } catch (x) { /* none */ }
    return { points: null, live: false, error: e.code || 'failed' };
  }
}
export { PRICE_SCALE };
