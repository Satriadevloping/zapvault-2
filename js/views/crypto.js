/* ==================================================================
   CRYPTO CORNER  -  live market list, coin detail, chart, exchange
   Real coins: live CAD prices from CoinGecko. Zap: simulated meme coin.
   ================================================================== */
import { getState, transact, opExchange } from '../store.js';
import { EXCHANGE_FEE_BPS, MARKET, ZAP, DELAYS } from '../config.js';
import { t } from '../i18n.js';
import { h, icon, toast, processing, randomDelay } from '../ui.js';
import { pageHead, amountEl, creditsText, coinText, dateTime, lang } from '../common.js';
import { parseCad, parseCoin, computeQuote, fmtPrice, fmtPercent, plainCad, plainCoin, coinValueCents } from '../money.js';
import { allCoins, getCoin, getChart, marketStatus, refreshMarket, zapCoin } from '../market.js';
import { summarize, renderChart } from '../chart.js';
import { navigate } from '../router.js';

const ex = { coinId: null, side: 'buy', amountText: '', quote: null, busy: false };
let period = '1D';
let listQuery = '';
let quoteTimer = null;
let zapTimer = null;

/* ---------- small pieces ---------- */
export function coinIcon(c, size = 36) {
  if (!c.image) return h('span', { class: 'coin-ico letter', style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' }, c.symbol.slice(0, 1));
  const img = h('img', { class: 'coin-ico', src: c.image, alt: '', width: String(size), height: String(size), loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
  img.addEventListener('error', () => img.replaceWith(h('span', { class: 'coin-ico letter', style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' }, c.symbol.slice(0, 1))), { once: true });
  return img;
}
function change(c) {
  if (c.change24h === null || c.change24h === undefined) return h('span', { class: 'chg' }, '—');
  const up = c.change24h >= 0;
  return h('span', { class: `chg ${up ? 'up' : 'down'}` }, h('span', { class: 'sr-only' }, up ? t('up') : t('down')), fmtPercent(c.change24h, lang(), 2));
}
function statusLine() {
  const st = marketStatus();
  const when = st.updatedAt ? dateTime(st.updatedAt, 'time') : null;
  let text, cls = 'market-status';
  if (!navigator.onLine) st.error = 'offline';
  if (st.error === 'offline') { text = when ? t('market_offline_saved', { when }) : t('market_offline_none'); cls += ' warn'; }
  else if (st.error === 'limited') { text = when ? t('market_limited', { when }) : t('market_limited_none'); cls += ' warn'; }
  else if (st.error) { text = when ? t('market_failed', { when }) : t('market_failed_none'); cls += ' warn'; }
  else text = when ? t(st.auto ? 'market_live' : 'market_paused', { when }) : t('market_loading');
  return h('div', { class: cls, role: 'status' },
    h('span', {}, text),
    h('span', { class: 'credit' }, t('data_by'), ' ', h('a', { href: MARKET.creditUrl, target: '_blank', rel: 'noopener' }, 'CoinGecko')),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: (e) => { e.currentTarget.disabled = true; refreshMarket(true); } }, icon('reset', 'ico ico-sm'), t('refresh')));
}
/* Zap price ticks every few seconds without redrawing the page */
function startZapTicker() {
  clearInterval(zapTimer);
  zapTimer = setInterval(() => {
    const els = document.querySelectorAll('[data-zap]');
    if (!els.length) { clearInterval(zapTimer); return; }
    const z = zapCoin();
    els.forEach((el) => {
      if (el.dataset.zap === 'price') el.textContent = fmtPrice(z.priceE8, lang());
      if (el.dataset.zap === 'change') el.replaceChildren(change(z));
      if (el.dataset.zap === 'value') { const u = getState().holdings.zap || 0; el.replaceChildren(amountEl(coinValueCents(u, z.priceE8))); }
    });
  }, ZAP.tickMs);
}

/* ---------- Market list ---------- */
export function viewCrypto(route) {
  if (route.parts[1]) return viewCoin(route.parts[1]);
  const s = getState();
  const coins = allCoins();
  const zap = coins[0];
  const held = coins.filter((c) => (s.holdings[c.id] || 0) > 0);
  const missingHeld = Object.keys(s.holdings).filter((id) => s.holdings[id] > 0 && !coins.find((c) => c.id === id));
  const total = held.reduce((a, c) => a + coinValueCents(s.holdings[c.id], c.priceE8), 0);
  const listBox = h('ul', { class: 'coin-list' });
  const row = (c) => h('li', {}, h('a', { class: 'coin-row', href: `#/crypto/${encodeURIComponent(c.id)}` },
    coinIcon(c),
    h('span', { class: 'coin-name' }, h('strong', {}, c.name), h('span', { class: 'muted small' }, c.symbol, c.simulated ? ` · ${t('simulated')}` : c.rank && c.rank < 999 ? ` · #${c.rank}` : '')),
    h('span', { class: 'coin-price' }, h('span', { class: 'num', 'data-zap': c.simulated ? 'price' : null }, fmtPrice(c.priceE8, lang())), h('span', { 'data-zap': c.simulated ? 'change' : null }, change(c)))));
  const fill = () => {
    const q = listQuery.trim().toLowerCase();
    const list = coins.filter((c) => !q || c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q));
    listBox.replaceChildren(...(list.length ? list.map(row) : [h('li', { class: 'empty' }, t('no_coins_match'))]));
  };
  fill();
  startZapTicker();
  return h('div', { class: 'page crypto-page' },
    pageHead(t('nav_crypto')),
    statusLine(),
    h('div', { class: 'crypto-grid' },
      h('section', { class: 'panel coin-hero', 'aria-labelledby': 'zap-title' },
        h('img', { class: 'coin-art', src: ZAP.image, alt: t('coin_alt'), width: '512', height: '502' }),
        h('div', { class: 'coin-text' },
          h('p', { class: 'eyebrow' }, t('meme_coin')),
          h('h2', { id: 'zap-title' }, t('zap_name')),
          h('p', { class: 'mid-amount num', 'data-zap': 'price' }, fmtPrice(zap.priceE8, lang())),
          h('p', { 'data-zap': 'change' }, change(zap)),
          h('p', { class: 'hint small' }, t('zap_note')),
          h('a', { class: 'btn btn-primary', href: '#/crypto/zap' }, t('open_coin', { coin: 'Zap Coin' })))),
      h('section', { class: 'panel stack', 'aria-labelledby': 'port-title' },
        h('h2', { id: 'port-title' }, t('your_crypto')),
        h('p', { class: 'big-amount sm' }, amountEl(total)),
        held.length ? h('ul', { class: 'coin-list compact' }, held.map((c) => h('li', {}, h('a', { class: 'coin-row', href: `#/crypto/${encodeURIComponent(c.id)}` },
          coinIcon(c, 28), h('span', { class: 'coin-name' }, h('strong', {}, c.name), amountEl(s.holdings[c.id], { unit: c.symbol, cls: 'muted small' })),
          h('span', { class: 'coin-price', 'data-zap': c.simulated ? 'value' : null }, amountEl(coinValueCents(s.holdings[c.id], c.priceE8)))))))
          : h('p', { class: 'hint' }, t('no_holdings')),
        missingHeld.length ? h('p', { class: 'hint small' }, t('waiting_prices', { n: missingHeld.length })) : null,
        h('p', { class: 'hint small' }, t('edit_in_settings'), ' ', h('a', { href: '#/settings/balances' }, t('balances_title'))))),
    h('section', { class: 'panel', 'aria-labelledby': 'mkt-title' },
      h('div', { class: 'panel-head' }, h('h2', { id: 'mkt-title' }, t('market')),
        h('div', { class: 'input-wrap has-icon search-sm' }, icon('search'),
          h('label', { for: 'coin-q', class: 'sr-only' }, t('search_coins')),
          h('input', { id: 'coin-q', type: 'search', placeholder: t('search_coins'), value: listQuery, autocomplete: 'off', oninput: (e) => { listQuery = e.target.value; fill(); } }))),
      listBox));
}

/* ---------- Coin detail ---------- */
function chartPanel(coin) {
  const box = h('section', { class: 'panel chart-panel', 'aria-labelledby': 'chart-title' });
  const head = h('div', { class: 'panel-head' }, h('h2', { id: 'chart-title' }, t('price_history')),
    h('div', { class: 'seg-buttons', role: 'group', 'aria-label': t('period') },
      ['1D', '1W', '1M'].map((p) => h('button', { type: 'button', 'aria-pressed': String(p === period), 'aria-label': t('period_' + p),
        onclick: () => { period = p; const nb = chartPanel(coin); box.replaceWith(nb); const b = nb.querySelector(`[aria-label="${t('period_' + p)}"]`); if (b) b.focus(); } }, p))));
  const body = h('div', { class: 'chart-body' }, h('p', { class: 'hint' }, t('chart_loading')));
  box.append(head, body);
  getChart(coin.id, period).then((res) => {
    if (!res.points) { body.replaceChildren(h('p', { class: 'hint' }, t('chart_unavailable'))); return; }
    const pts = res.points;
    const sum = summarize(pts);
    const stamp = (p) => (period === '1M' ? dateTime(p.t, 'date') : `${dateTime(p.t, 'date')}, ${dateTime(p.t, 'time')}`);
    const describe = (p) => t('chart_point', { when: stamp(p), price: fmtPrice(p.v, lang()) });
    const readout = h('p', { class: 'readout num' });
    const chart = renderChart(pts, { label: t('chart_label', { coin: coin.name, period: t('period_' + period) }), describe, onSelect: (i) => { readout.textContent = describe(pts[i]); } });
    body.replaceChildren(...[readout, chart,
      res.live ? null : h('p', { class: 'hint small warn-text' }, t('chart_saved')),
      h('p', { class: 'hint small' }, t('chart_help')),
      h('p', { class: 'chart-summary' }, t('chart_summary', { coin: coin.symbol, period: t('period_' + period), from: fmtPrice(sum.first, lang()), to: fmtPrice(sum.last, lang()),
        change: fmtPercent(sum.change, lang(), 1), high: fmtPrice(sum.hi.v, lang()), low: fmtPrice(sum.lo.v, lang()) }))].filter(Boolean));
  });
  return box;
}

function quoteBox(coin) {
  const q = ex.quote;
  const row = (k, v, cls) => h('div', { class: `dl-row ${cls || ''}` }, h('dt', {}, k), h('dd', {}, v));
  const exp = h('span', { class: 'num' });
  const confirmBtn = h('button', { type: 'button', class: 'btn btn-primary btn-block' }, t('confirm_exchange'));
  const err = h('p', { class: 'error', role: 'alert' });
  clearInterval(quoteTimer);
  const tick = () => {
    if (!exp.isConnected && quoteTimer) { clearInterval(quoteTimer); return; }
    const left = Math.max(0, Math.ceil((q.expiresAt - Date.now()) / 1000));
    exp.textContent = `0:${String(left).padStart(2, '0')}`;
    if (left === 0) { confirmBtn.disabled = true; err.textContent = t('err_quote_expired'); clearInterval(quoteTimer); }
  };
  quoteTimer = setInterval(tick, 1000);
  confirmBtn.addEventListener('click', async () => {
    if (ex.busy) return;
    ex.busy = true; confirmBtn.disabled = true;
    const clickedAt = Date.now();                      // the quote is checked against the moment you tapped
    clearInterval(quoteTimer);
    const p = processing(q.side === 'buy' ? `Buying ${coin.symbol}...` : `Selling ${coin.symbol}...`, 'Placing your order');
    await p.wait(randomDelay(DELAYS.exchange));
    const res = transact((d) => opExchange(d, { quote: q, coin: { id: coin.id, symbol: coin.symbol, name: coin.name }, now: clickedAt }));
    ex.busy = false;
    if (!res.ok) { p.close(); err.textContent = t('err_' + res.code); if (res.code !== 'quote_expired') confirmBtn.disabled = false; return; }
    await p.success(q.side === 'buy' ? `Bought ${coin.symbol}` : `Sold ${coin.symbol}`);
    ex.quote = null; ex.amountText = '';
    toast(res.duplicate ? t('already_settled') : t('toast_exchanged'));
    navigate(`#/activity/${res.txId}`);
  });
  const buy = q.side === 'buy';
  const node = h('section', { class: 'quote stack', 'aria-labelledby': 'quote-title' },
    h('h3', { id: 'quote-title', tabindex: '-1' }, t('quote_title')),
    h('dl', { class: 'dl' },
      row(t('q_you_pay'), buy ? creditsText(q.input, { reveal: true }) : coinText(q.input, coin.symbol, { reveal: true })),
      buy ? null : row(t('q_gross'), creditsText(q.gross, { reveal: true })),
      row(t('q_fee_pct', { pct: fmtPercent(EXCHANGE_FEE_BPS / 10000, lang(), 2).replace('+', '') }), creditsText(q.fee, { reveal: true })),
      row(t('q_rate'), t('rate_value', { rate: fmtPrice(q.priceE8, lang()), coin: coin.symbol })),
      row(t('q_rounding'), buy ? t('round_coin') : t('round_cad')),
      row(t('q_receive'), h('strong', {}, buy ? coinText(q.output, coin.symbol, { reveal: true }) : creditsText(q.output, { reveal: true })), 'total'),
      row(t('q_expires'), exp)),
    err,
    h('div', { class: 'row-actions' }, h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { ex.quote = null; clearInterval(quoteTimer); rerenderExchange(coin.id); } }, t('cancel')), confirmBtn));
  tick();
  return node;
}

function exchangePanel(coinId) {
  const coin = getCoin(coinId);
  const s = getState();
  const buy = ex.side === 'buy';
  const err = h('p', { class: 'error', id: 'ex-error', role: 'alert' });
  const held = s.holdings[coin.id] || 0;
  const avail = buy ? s.balance : held;
  const input = h('input', { id: 'ex-amount', inputmode: 'decimal', autocomplete: 'off', placeholder: buy ? '0.00' : '0.00000000', value: ex.amountText,
    'aria-describedby': 'ex-hint ex-error', oninput: (e) => { ex.amountText = e.target.value; err.textContent = ''; if (ex.quote) { ex.quote = null; clearInterval(quoteTimer); const qb = document.querySelector('.quote'); if (qb) qb.remove(); } } });
  return h('section', { class: 'panel exchange', 'aria-labelledby': 'ex-title' },
    h('h2', { id: 'ex-title' }, t('exchange')),
    h('form', { class: 'stack', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const live = getCoin(coin.id);
      const p = buy ? parseCad(ex.amountText) : parseCoin(ex.amountText);
      let code = p.ok ? null : p.error;
      if (!code && p.value > (buy ? getState().balance : (getState().holdings[coin.id] || 0))) code = buy ? 'insufficient' : 'coin_insufficient';
      let q = null;
      if (!code) { const r = computeQuote(coin.id, ex.side, p.value, live ? live.priceE8 : 0, Date.now()); if (r.ok) q = r.quote; else code = r.error; }
      if (code) { err.textContent = t('err_' + code); input.focus(); return; }
      ex.quote = q;
      rerenderExchange(coin.id);
      const qt = document.getElementById('quote-title'); if (qt) qt.focus();
    } },
      h('fieldset', { class: 'segmented' }, h('legend', { class: 'sr-only' }, t('exchange_direction')),
        [['buy', t('buy_coin', { coin: coin.symbol })], ['sell', t('sell_coin', { coin: coin.symbol })]].map(([v, l]) => h('label', {},
          h('input', { type: 'radio', name: 'side', value: v, checked: ex.side === v, onchange: () => { ex.side = v; ex.amountText = ''; ex.quote = null; rerenderExchange(coin.id); } }), h('span', {}, l)))),
      h('div', { class: 'field' }, h('label', { for: 'ex-amount' }, buy ? t('ex_pay_cad') : t('ex_sell_coin', { coin: coin.symbol })),
        h('div', { class: 'input-row' },
          h('div', { class: 'input-wrap has-suffix' }, input, h('span', { class: 'suffix', 'aria-hidden': 'true' }, buy ? 'CAD' : coin.symbol)),
          h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { ex.amountText = buy ? plainCad(avail, lang()) : plainCoin(avail, lang()); input.value = ex.amountText; err.textContent = ''; } }, t('max'))),
        h('p', { class: 'hint', id: 'ex-hint' }, t('available', { amount: buy ? creditsText(avail, { reveal: true }) : coinText(avail, coin.symbol, { reveal: true }) })),
        err),
      h('button', { type: 'submit', class: 'btn btn-secondary btn-block' }, t('review_quote'))),
    ex.quote && ex.quote.coinId === coin.id ? quoteBox(coin) : null);
}
function rerenderExchange(coinId) { const el = document.querySelector('.exchange'); if (el) el.replaceWith(exchangePanel(coinId)); }

function viewCoin(id) {
  const coin = getCoin(id);
  if (!coin) {
    return h('div', { class: 'page narrow' }, pageHead(t('coin_unknown'), { back: '#/crypto' }), statusLine(), h('p', { class: 'panel' }, t('coin_unknown_body')));
  }
  if (ex.coinId !== id) { ex.coinId = id; ex.side = 'buy'; ex.amountText = ''; ex.quote = null; }
  const s = getState();
  const units = s.holdings[coin.id] || 0;
  if (coin.simulated) startZapTicker();
  return h('div', { class: 'page crypto-page' },
    pageHead(`${coin.name} (${coin.symbol})`, { back: '#/crypto' }),
    coin.simulated ? h('p', { class: 'notice' }, icon('info'), t('zap_note')) : statusLine(),
    h('div', { class: 'crypto-grid' },
      h('section', { class: 'panel coin-hero', 'aria-label': coin.name },
        coin.simulated ? h('img', { class: 'coin-art', src: ZAP.image, alt: t('coin_alt'), width: '512', height: '502' }) : h('div', { class: 'coin-big' }, coinIcon(coin, 96)),
        h('div', { class: 'coin-text' },
          h('p', { class: 'label' }, t('price_cad')),
          h('p', { class: 'mid-amount num', 'data-zap': coin.simulated ? 'price' : null }, fmtPrice(coin.priceE8, lang())),
          h('p', { 'data-zap': coin.simulated ? 'change' : null }, change(coin), ' ', h('span', { class: 'muted small' }, t('last_24h'))),
          h('p', { class: 'label' }, t('your_holdings')),
          h('p', { class: 'mid-amount' }, amountEl(units, { unit: coin.symbol })),
          h('p', { class: 'hint', 'data-zap': coin.simulated ? 'value' : null }, amountEl(coinValueCents(units, coin.priceE8))),
          h('a', { class: 'link', href: '#/settings/balances' }, t('edit_holdings')))),
      chartPanel(coin),
      exchangePanel(coin.id)));
}
