/* ==================================================================
   SHARED VIEW PIECES  -  amounts, activity rows, page headers
   ================================================================== */
import { getState, cardById } from './store.js';
import { fmtCad, fmtCoin, intlLocale, MASK } from './money.js';
import { h, icon } from './ui.js';

export const lang = () => 'en';
export const hidden = () => getState().prefs.hideBalances;

/* "$1,248.50" (or the mask when Hide Balances is on) */
export function creditsStr(v, { sign = '', reveal = false } = {}) {
  if (hidden() && !reveal) return MASK;
  return sign + fmtCad(v, 'en');
}
export function coinStr(v, { sign = '', reveal = false } = {}) {
  if (hidden() && !reveal) return MASK;
  return sign + fmtCoin(v, 'en');
}
/* Amount + unit as an element. unit: 'CAD' or a coin symbol like 'BTC' */
export function amountEl(v, { unit = 'CAD', sign = '', cls = '', reveal = false } = {}) {
  const isHidden = hidden() && !reveal;
  const num = unit === 'CAD' ? creditsStr(v, { sign, reveal }) : coinStr(v, { sign, reveal });
  return h('span', { class: `amount ${cls}`, 'aria-label': isHidden ? `Hidden amount, ${unit}` : null },
    h('span', { class: 'num', 'aria-hidden': isHidden ? 'true' : null }, num), ' ', h('span', { class: 'unit' }, unit));
}
export const creditsText = (v, opts) => creditsStr(v, opts);
export const coinText = (v, symbol, opts) => `${coinStr(v, opts)} ${symbol}`;

export function dateTime(ts, style = 'full') {
  const opt = style === 'date' ? { month: 'short', day: 'numeric' }
    : style === 'time' ? { hour: 'numeric', minute: '2-digit' }
    : style === 'long' ? { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }
    : { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
  return new Intl.DateTimeFormat(intlLocale(), opt).format(new Date(ts));
}
export function shortDate(ts) {
  const d = new Date(ts), now = new Date();
  const same = d.toDateString() === now.toDateString();
  return same ? `Today, ${dateTime(ts, 'time')}` : `${dateTime(ts, 'date')}, ${dateTime(ts, 'time')}`;
}

/* ---------- Activity ---------- */
const KIND_LABEL = { send: 'Transfer sent', request: 'Money request', buy: 'Crypto buy', sell: 'Crypto sell' };
export function kindLabel(tx) {
  if (tx.kind === 'manual') return tx.cardId ? `${cardById(tx.cardId).name} card` : tx.dir === 'in' ? 'Money in' : 'Money out';
  return KIND_LABEL[tx.kind] || '';
}
export const STATUS_LABEL = { completed: 'Completed', pending: 'Pending', declined: 'Declined', cancelled: 'Cancelled' };
export function statusBadge(status) {
  const ic = { pending: 'clock', completed: 'check', declined: 'x', cancelled: 'x' }[status];
  return h('span', { class: `badge badge-${status}` }, icon(ic, 'ico ico-sm'), STATUS_LABEL[status]);
}
export function txRow(tx) {
  const muted = tx.status === 'declined' || tx.status === 'cancelled';
  const sign = muted ? '' : tx.dir === 'in' ? '+' : '-';
  return h('li', {},
    h('a', { class: `tx-row ${muted ? 'is-muted' : ''}`, href: `#/activity/${tx.id}` },
      h('span', { class: `tx-ico ${tx.dir === 'in' ? 'in' : ''}` }, icon(tx.icon || 'activity')),
      h('span', { class: 'tx-main' },
        h('span', { class: 'tx-title' }, tx.name),
        h('span', { class: 'tx-meta' }, shortDate(tx.ts), ` · ${kindLabel(tx)}`, tx.status !== 'completed' ? statusBadge(tx.status) : null)),
      h('span', { class: 'tx-amt' },
        amountEl(tx.amount, { sign, cls: sign === '+' ? 'pos' : '' }),
        tx.coin ? amountEl(tx.coin.units, { unit: tx.coin.symbol, sign: tx.kind === 'buy' ? '+' : '-', cls: 'sub' }) : null)));
}

/* ---------- Layout bits ---------- */
export function pageHead(title, { back, sub, action } = {}) {
  return h('header', { class: 'page-head' },
    back ? h('a', { class: 'back-link', href: back }, icon('back'), h('span', {}, 'Back')) : null,
    h('div', { class: 'head-row' }, h('h1', { tabindex: '-1', class: 'page-title' }, title), action || null),
    sub ? h('p', { class: 'page-sub' }, sub) : null);
}
export function newOpKey(prefix) { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`; }

/* Switch row used by Settings and card settings */
export function switchRow({ id, label, help, checked, onChange, ico }) {
  return h('div', { class: 'setting' },
    h('label', { class: 'switch', for: id },
      ico ? icon(ico, 'ico set-ico') : null,
      h('span', { class: 'setting-text' }, h('strong', {}, label), help ? h('span', { class: 'muted small' }, help) : null),
      h('input', { id, type: 'checkbox', role: 'switch', checked, onchange: (e) => onChange(e.target.checked) }),
      h('span', { class: 'track', 'aria-hidden': 'true' })));
}
export function linkRow(href, ic, label, sub, extra = {}) {
  return h('a', { class: 'setting link-row', href, ...extra }, icon(ic, 'ico set-ico'),
    h('span', { class: 'setting-text' }, h('strong', {}, label), sub ? h('span', { class: 'muted small' }, sub) : null), icon('chevron'));
}
