/* ==================================================================
   ZAPVAULT v3  -  DATA TABLE
   Edit this file to change the support contact, the cards, the
   Zap Coin price, the activity icons, or which live coins are tracked.
   CAD amounts are integers in cents (1250 = $12.50).
   Coin amounts are integers in 1/100,000,000 of a coin.
   ================================================================== */

export const APP_VERSION = '3.0.0';

/* ---------- Storage (v3 keeps its own wallet, separate from v1/v2) ---------- */
export const STORAGE_KEY = 'zapvault.v3.state';
export const MARKET_KEY = 'zapvault.v3.market';
export const STATE_VERSION = 3;

/* ---------- Support (shown in Settings > Help) ---------- */
export const SUPPORT = {
  phoneDisplay: '+1 (888) 555-0147',   // 555-01xx numbers are reserved for fiction: it rings nowhere
  phoneTel: '+18885550147',
  email: 'zapvaultsupport@proton.me'
};

/* ---------- Money rules ---------- */
export const CURRENCY = 'CAD';
export const MAX_AMOUNT = 100000000;        // $1,000,000.00 per action
export const COIN_DECIMALS = 8;
export const COIN_SCALE = 100000000;        // 1 coin = 100,000,000 units
export const PRICE_SCALE = 100000000;       // prices stored as CAD x 100,000,000
export const EXCHANGE_FEE_BPS = 100;        // 1.00 % fee, charged in CAD
export const QUOTE_TTL_MS = 60 * 1000;      // a reviewed quote stays valid 1 minute
/* Rounding rule (one rule everywhere): results round DOWN
   to the smallest unit ($0.01 or 0.00000001 of a coin). */

/* ---------- Fake processing time (adds realism) ---------- */
export const DELAYS = {
  send: [2200, 3600],        // ms, random between the two
  request: [1200, 2000],
  exchange: [2000, 3200]
};

/* ---------- Live prices (CoinGecko keyless public API) ---------- */
export const MARKET = {
  topUrl: 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=cad&order=market_cap_desc&per_page=30&page=1&price_change_percentage=24h',
  idsUrl: (ids) => `https://api.coingecko.com/api/v3/coins/markets?vs_currency=cad&ids=${ids.join(',')}&price_change_percentage=24h`,
  extraIds: ['monero'],                     // always tracked, even outside the top 30
  chartUrl: (id, days) => `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=cad&days=${days}`,
  refreshMs: 15 * 1000,                     // prices every 15 seconds (one call each time)
  listMs: 10 * 60 * 1000,                   // the top-30 ranking itself every 10 minutes
  chartCacheMs: 5 * 60 * 1000,
  creditUrl: 'https://www.coingecko.com'
};

/* ---------- Zap Coin (ZAP): the made-up meme coin, simulated price ---------- */
export const ZAP = {
  id: 'zap', symbol: 'ZAP', name: 'Zap Coin', image: 'assets/vaultcoin.webp',
  basePrice: 26.5,                          // CAD, the price it swings around
  floor: 20,                                // never below $20
  swing: 0.22,                              // how wild it moves (0.22 = about 20 to 35 CAD)
  tickMs: 5000                              // a new simulated price every 5 seconds
};
export const PERIODS = { '1D': 1, '1W': 7, '1M': 30 };

/* ---------- Cards ---------- */
export const CARDS = [
  { id: 'obsidian', name: 'Obsidian', front: 'assets/card-obsidian-front.webp', back: 'assets/card-obsidian-back.webp' },
  { id: 'amethyst', name: 'Amethyst', front: 'assets/card-amethyst-front.webp', back: 'assets/card-amethyst-back.webp' },
  { id: 'volt',     name: 'Volt',     front: 'assets/card-volt-front.webp',     back: 'assets/card-volt-back.webp' }
];
export const DEFAULT_CARD_LIMIT = 250000;   // $2,500.00 a month

/* ---------- Icons you can pick for an activity entry ---------- */
export const ACTIVITY_ICONS = [
  ['send', 'Transfer out'], ['request', 'Transfer in'], ['card', 'Card'], ['bag', 'Shopping'],
  ['food', 'Food'], ['coffee', 'Coffee'], ['car', 'Transport'], ['home', 'Home'],
  ['bolt', 'Bills'], ['gift', 'Gift'], ['game', 'Games'], ['music', 'Music'],
  ['work', 'Pay'], ['plane', 'Travel'], ['heart', 'Health'], ['coin', 'Crypto']
];

export const NOTE_MAX = 80;
export const NAME_MAX = 40;
