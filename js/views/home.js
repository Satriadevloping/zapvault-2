/* ==================================================================
   HOME  -  balance, quick actions, main card, recent activity
   ================================================================== */
import { getState, transact, cardById, opPref, sortedTx } from '../store.js';
import { allCoins } from '../market.js';
import { coinValueCents } from '../money.js';
import { t } from '../i18n.js';
import { h, icon } from '../ui.js';
import { amountEl, txRow } from '../common.js';

export function hideToggle(cls = 'icon-btn') {
  const on = getState().prefs.hideBalances;
  return h('button', { type: 'button', class: cls, 'aria-pressed': String(on), 'aria-label': 'Hide balances',
    title: 'Hide balances', onclick: () => transact((d) => opPref(d, { key: 'hideBalances', value: !on })) },
    icon(on ? 'eyeOff' : 'eye'));
}

export function campaign() {
  return h('section', { class: 'campaign', 'aria-labelledby': 'campaign-title' },
    h('picture', {},
      h('source', { media: '(min-width: 900px)', srcset: 'assets/campaign-wide.webp', width: '2172', height: '240' }),
      h('img', { src: 'assets/campaign-portrait.webp', alt: '', width: '640', height: '800', decoding: 'async' })),
    h('div', { class: 'campaign-text' },
      h('p', { class: 'eyebrow' }, 'Crypto Corner'),
      h('h2', { id: 'campaign-title' }, t('campaign_title')),
      h('p', {}, t('campaign_body')),
      h('a', { class: 'btn btn-primary', href: '#/crypto/zap' }, t('campaign_cta'))));
}

function greeting(name) {
  const hr = new Date().getHours();
  const part = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}` : part;
}

export function viewHome() {
  const s = getState();
  const card = cardById(s.cards.main), cs = s.cards.items[card.id];
  const coins = allCoins();
  const held = Object.keys(s.holdings).filter((id) => s.holdings[id] > 0);
  const priced = held.map((id) => coins.find((c) => c.id === id)).filter(Boolean);
  const cryptoValue = priced.reduce((a, c) => a + coinValueCents(s.holdings[c.id], c.priceE8), 0);
  const recent = sortedTx(s).slice(0, 5);
  const fresh = s.balance === 0 && !s.tx.length && !held.length;
  const action = (href, ic, label) => h('a', { class: 'action', href }, h('span', { class: 'action-ico' }, icon(ic)), h('span', {}, label));

  return h('div', { class: 'page dash' },
    h('h1', { class: 'sr-only', tabindex: '-1' }, 'Home'),
    h('section', { class: 'panel hero area-hero', 'aria-labelledby': 'bal-label' },
      h('p', { class: 'greet' }, greeting(s.prefs.name)),
      h('div', { class: 'hero-top' }, h('h2', { id: 'bal-label', class: 'label' }, 'Account balance'), hideToggle()),
      h('p', { class: 'big-amount' }, amountEl(s.balance)),
      fresh ? h('p', { class: 'hint' }, 'Your account starts at $0. ', h('a', { href: '#/settings/balances' }, 'Set your balance in Settings')) : null,
      h('nav', { class: 'actions three', 'aria-label': 'Quick actions' },
        action('#/transfer?mode=send', 'send', 'Send'), action('#/transfer?mode=request', 'request', 'Request'), action('#/crypto', 'coin', 'Crypto'))),

    h('a', { class: 'panel stat area-stats', href: '#/crypto' },
      h('span', { class: 'stat-head' }, icon('coin'), h('span', { class: 'label' }, 'Crypto')),
      amountEl(cryptoValue, { cls: 'stat-amount' }),
      h('span', { class: 'hint' }, priced.length < held.length ? `${held.length} coins, loading prices` : held.length === 1 ? '1 coin' : `${held.length} coins`)),

    h('a', { class: 'panel card-panel area-card', href: '#/cards' },
      h('span', { class: 'label' }, 'Main card'),
      h('img', { src: card.front, alt: `${card.name} card`, width: '603', height: '412', class: 'card-thumb', decoding: 'async' }),
      h('span', { class: 'card-line' }, h('strong', {}, `${card.name} •••• ${cs.last4}`),
        h('span', { class: `badge ${cs.frozen ? 'badge-declined' : 'badge-completed'}` }, icon(cs.frozen ? 'freeze' : 'check', 'ico ico-sm'), cs.frozen ? 'Frozen' : 'Active'))),

    h('section', { class: 'panel area-activity', 'aria-labelledby': 'recent-title' },
      h('div', { class: 'panel-head' }, h('h2', { id: 'recent-title' }, 'Recent activity'),
        h('div', { class: 'row-actions' },
          h('a', { href: '#/activity/new', class: 'link' }, icon('plus', 'ico ico-sm'), 'Add'),
          recent.length ? h('a', { href: '#/activity', class: 'link' }, 'See all', icon('chevron', 'ico ico-sm')) : null)),
      recent.length ? h('ul', { class: 'tx-list' }, recent.map(txRow))
        : h('div', { class: 'empty' }, h('p', {}, 'No activity yet.'), h('a', { class: 'btn btn-secondary btn-sm', href: '#/activity/new' }, icon('plus'), 'Add an entry'))),

    h('div', { class: 'area-campaign' }, campaign()));
}
