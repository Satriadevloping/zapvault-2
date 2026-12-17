/* ==================================================================
   SETTINGS
   #/settings            main list
   #/settings/balances   edit your CAD balance and crypto holdings
   #/settings/install    install on iPhone
   #/settings/support    help + support contacts
   #/settings/about      about this app
   ================================================================== */
import { getState, transact, opPref, opSetBalance, opSetCoin, opClearActivity, resetApp, storageStatus } from '../store.js';
import { APP_VERSION, SUPPORT, MARKET } from '../config.js';
import { h, icon, toast, confirmDialog } from '../ui.js';
import { pageHead, creditsText, amountEl, switchRow, linkRow } from '../common.js';
import { parseCadOrZero, parseCoinOrZero, plainCad, plainCoin, coinValueCents, fmtPrice } from '../money.js';
import { allCoins, getCoin, setAutoRefresh, refreshMarket } from '../market.js';
import { coinIcon } from './crypto.js';
import { navigate } from '../router.js';
import { installState, promptInstall } from '../pwa.js';
import { resetFlows } from './transfer.js';

const pref = (key, value) => transact((d) => opPref(d, { key, value }));
let nameDraft = null;

export function viewSettings(route) {
  const sub = route.parts[1];
  if (sub === 'install') return viewInstall();
  if (sub === 'about') return viewAbout();
  if (sub === 'balances') return viewBalances();
  if (sub === 'support') return viewSupport();
  const s = getState();
  const st = storageStatus();
  if (nameDraft === null) nameDraft = s.prefs.name;
  return h('div', { class: 'page narrow' },
    pageHead('Settings'),
    st.persistent ? null : h('p', { class: 'notice', role: 'status' }, icon('info'), 'This browser is not letting ZapVault save. Everything resets when you close it.'),

    h('h2', { class: 'group-title' }, 'Profile'),
    h('form', { class: 'panel stack', onsubmit: (e) => { e.preventDefault(); pref('name', nameDraft); toast(nameDraft.trim() ? `Hi, ${nameDraft.trim()}.` : 'Name cleared.'); } },
      h('div', { class: 'field' }, h('label', { for: 'p-name' }, 'Your name'),
        h('div', { class: 'input-row' },
          h('div', { class: 'input-wrap has-icon' }, icon('user'), h('input', { id: 'p-name', maxlength: '30', autocomplete: 'given-name', value: nameDraft, placeholder: 'Your first name',
            oninput: (e) => { nameDraft = e.target.value; } })),
          h('button', { type: 'submit', class: 'btn btn-secondary' }, 'Save')))),

    h('h2', { class: 'group-title' }, 'Money'),
    h('section', { class: 'panel settings-list' },
      linkRow('#/settings/balances', 'edit', 'Edit balances', `Account ${creditsText(s.balance)} · crypto holdings`)),

    h('h2', { class: 'group-title' }, 'Preferences'),
    h('section', { class: 'panel settings-list' },
      switchRow({ id: 'p-hide', ico: 'eyeOff', label: 'Hide balances', help: 'Mask every amount. Tap the eye on Home to switch fast.', checked: s.prefs.hideBalances, onChange: (v) => pref('hideBalances', v) }),
      switchRow({ id: 'p-popups', ico: 'bell', label: 'Pop-up messages', help: 'Small confirmations at the bottom of the screen.', checked: s.prefs.popups, onChange: (v) => pref('popups', v) }),
      switchRow({ id: 'p-auto', ico: 'reset', label: 'Live crypto auto-refresh', help: 'Update real coin prices every 15 seconds.', checked: s.prefs.autoRefresh,
        onChange: (v) => { pref('autoRefresh', v); setAutoRefresh(v); if (v) refreshMarket(true); } }),
      switchRow({ id: 'p-motion', ico: 'flip', label: 'Reduce motion', help: 'No card flip animation, shorter loading screens.', checked: s.prefs.reduceMotion, onChange: (v) => pref('reduceMotion', v) })),

    h('h2', { class: 'group-title' }, 'App'),
    h('section', { class: 'panel settings-list' },
      linkRow('#/settings/install', 'install', 'Install on iPhone', 'Add ZapVault to your Home Screen'),
      linkRow('#/settings/support', 'headset', 'Help and support', `Call or email us`),
      linkRow('#/settings/about', 'info', 'About ZapVault', `Version ${APP_VERSION}`)),

    h('h2', { class: 'group-title' }, 'Data'),
    h('section', { class: 'panel stack' },
      h('p', { class: 'muted small' }, st.persistent ? 'Your account is saved in this browser on this device.' : 'Nothing is saved after you close this tab.'),
      h('div', { class: 'row-actions wrap' },
        h('button', { type: 'button', class: 'btn btn-ghost', disabled: !s.tx.length, onclick: async () => {
          const ok = await confirmDialog({ title: 'Clear all activity?', body: `This deletes all ${s.tx.length} entries. Your balances stay the same. This cannot be undone.`, confirmLabel: 'Clear activity', cancelLabel: 'Cancel', danger: true });
          if (!ok) return;
          transact((d) => opClearActivity(d));
          toast('Activity cleared.');
        } }, icon('trash'), 'Clear activity'),
        h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => {
          const ok = await confirmDialog({ title: 'Reset ZapVault?', body: 'Balance back to $0, no crypto, no activity, new card numbers. Your preferences stay. This cannot be undone.', confirmLabel: 'Reset', cancelLabel: 'Cancel', danger: true });
          if (!ok) return;
          resetFlows(); nameDraft = null;
          resetApp();
          toast('ZapVault reset.');
          navigate('#/home');
        } }, icon('reset'), 'Reset app'))));
}

/* ---------- Edit balances ---------- */
const drafts = {};
let addCoinId = '';
function balanceRow({ key, id, label, sub, current, plain, parse, unit, onSave, lead, big }) {
  if (drafts[key] === undefined) drafts[key] = plain(current);
  const err = h('p', { class: 'error', id: `${id}-error`, role: 'alert' });
  const input = h('input', { id, inputmode: 'decimal', autocomplete: 'off', value: drafts[key], 'aria-describedby': `${id}-error`,
    onfocus: (e) => e.target.select(), oninput: (e) => { drafts[key] = e.target.value; err.textContent = ''; } });
  return h('form', { class: `bal-row ${big ? 'big' : ''}`, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const p = parse(drafts[key]);
    if (!p.ok) { err.textContent = p.error === 'amount_decimals' ? 'Use at most 2 decimals.' : p.error === 'amount_decimals_coin' ? 'Use at most 8 decimals.' : p.error === 'amount_too_large' ? 'That amount is too large.' : 'Use numbers only, like 1500.00'; input.focus(); return; }
    const res = onSave(p.value);
    if (!res.ok) { err.textContent = 'That did not work.'; return; }
    delete drafts[key];
    toast(res.unchanged ? 'No change.' : 'Saved.');
  } },
    h('div', { class: 'bal-head' }, lead || null,
      h('label', { for: id, class: 'bal-label' }, h('strong', {}, label), sub ? h('span', { class: 'muted small block' }, sub) : null)),
    h('div', { class: 'input-row' },
      h('div', { class: 'input-wrap has-suffix' }, input, h('span', { class: 'suffix', 'aria-hidden': 'true' }, unit)),
      h('button', { type: 'submit', class: big ? 'btn btn-primary' : 'btn btn-secondary' }, 'Save')),
    err);
}

function viewBalances() {
  const s = getState();
  const coins = allCoins();
  const heldIds = Object.keys(s.holdings).filter((k) => s.holdings[k] > 0);
  if (addCoinId && !heldIds.includes(addCoinId)) heldIds.push(addCoinId);
  const coinFor = (id) => getCoin(id) || { id, symbol: id.toUpperCase().slice(0, 6), name: id, image: '', priceE8: 0 };
  const pickable = coins.filter((c) => !heldIds.includes(c.id));
  return h('div', { class: 'page narrow' },
    pageHead('Edit balances', { back: '#/settings', sub: 'Type any amount and tap Save. Nothing is added to Activity.' }),
    h('section', { class: 'panel bal-hero' },
      balanceRow({ key: 'cad', id: 'edit-cad', big: true, label: 'Account balance', sub: `Now ${creditsText(s.balance, { reveal: true })}`,
        current: s.balance, plain: (v) => plainCad(v, 'en'), parse: parseCadOrZero, unit: 'CAD',
        onSave: (v) => transact((d) => opSetBalance(d, { value: v })) })),
    h('h2', { class: 'group-title' }, 'Crypto holdings'),
    h('section', { class: 'panel stack' },
      heldIds.length ? heldIds.map((id) => { const c = coinFor(id); const units = s.holdings[id] || 0;
        return balanceRow({ key: 'coin:' + id, id: 'edit-coin-' + id, label: `${c.name}`, lead: coinIcon(c, 34),
          sub: c.priceE8 ? `${amountEl(coinValueCents(units, c.priceE8), { reveal: true }).textContent} · ${fmtPrice(c.priceE8, 'en')} each` : 'Waiting for price',
          current: units, plain: (v) => plainCoin(v, 'en'), parse: parseCoinOrZero, unit: c.symbol,
          onSave: (v) => { const r = transact((d) => opSetCoin(d, { coinId: c.id, value: v })); if (r.ok && addCoinId === id) addCoinId = ''; return r; } }); })
        : h('p', { class: 'hint' }, 'No coins yet. Add one below, or buy some in Crypto Corner.'),
      pickable.length ? h('div', { class: 'field' }, h('label', { for: 'add-coin' }, 'Add a coin'),
        h('select', { id: 'add-coin', onchange: (e) => { addCoinId = e.target.value; if (addCoinId) { drafts['coin:' + addCoinId] = ''; document.dispatchEvent(new Event('zv-rerender')); setTimeout(() => { const el = document.getElementById('edit-coin-' + addCoinId); if (el) el.focus(); }, 0); } } },
          h('option', { value: '' }, 'Choose a coin'), pickable.map((c) => h('option', { value: c.id }, `${c.name} (${c.symbol})`)))) : null,
      coins.length < 2 ? h('p', { class: 'hint small' }, 'More coins appear once live prices load.') : null,
      h('p', { class: 'hint small' }, 'Set a coin to 0 to remove it.')));
}

/* ---------- Support ---------- */
function viewSupport() {
  return h('div', { class: 'page narrow' },
    pageHead('Help and support', { back: '#/settings' }),
    h('section', { class: 'panel settings-list' },
      h('a', { class: 'setting link-row', href: `tel:${SUPPORT.phoneTel}` }, icon('phone', 'ico set-ico'),
        h('span', { class: 'setting-text' }, h('strong', {}, 'Call support'), h('span', { class: 'muted small' }, SUPPORT.phoneDisplay)), icon('chevron')),
      h('a', { class: 'setting link-row', href: `mailto:${SUPPORT.email}?subject=ZapVault%20support` }, icon('mail', 'ico set-ico'),
        h('span', { class: 'setting-text' }, h('strong', {}, 'Email support'), h('span', { class: 'muted small' }, SUPPORT.email)), icon('chevron'))),
    h('section', { class: 'panel stack' },
      h('h2', {}, 'Quick answers'),
      faq('How do I change my balance?', 'Settings > Edit balances. Type the amount and tap Save.'),
      faq('How do I add something to Activity?', 'Activity > Add entry. Pick money in or out, the name, amount, icon, date and time.'),
      faq('Are the crypto prices real?', 'Yes. Real coins use live CAD prices from CoinGecko, refreshed every 15 seconds. Zap Coin is our own coin with a simulated price.'),
      faq('What does freezing a card do?', 'A frozen card is blocked. Unfreeze it any time from Cards.')));
}
function faq(q, a) { return h('details', { class: 'faq' }, h('summary', {}, q), h('p', { class: 'muted' }, a)); }

/* ---------- Install ---------- */
function viewInstall() {
  const inst = installState();
  const steps = ['Open ZapVault in Safari (hosted HTTPS link).', 'Tap Share, then Add to Home Screen.', 'Turn on Open as Web App if Safari offers it, then tap Add.'];
  return h('div', { class: 'page narrow' },
    pageHead('Install on iPhone', { back: '#/settings' }),
    inst.standalone ? h('p', { class: 'notice ok', role: 'status' }, icon('check'), 'ZapVault is running as an installed app.') : null,
    h('section', { class: 'panel stack' },
      h('h2', {}, 'On iPhone (Safari)'),
      h('ol', { class: 'steps' }, steps.map((x, i) => h('li', {}, h('span', { class: 'step-num', 'aria-hidden': 'true' }, String(i + 1)), h('span', {}, x)))),
      h('p', { class: 'hint' }, 'ZapVault then opens full screen from its own icon.')),
    h('section', { class: 'panel stack' },
      h('h2', {}, 'On a computer or Android'),
      inst.canPrompt
        ? h('button', { type: 'button', class: 'btn btn-primary', onclick: async () => { const r = await promptInstall(); if (r === 'accepted') toast('ZapVault installed.'); } }, icon('install'), 'Install ZapVault')
        : h('p', { class: 'hint' }, 'Look for Install or Add to Home screen in your browser menu.')));
}

/* ---------- About ---------- */
function viewAbout() {
  return h('div', { class: 'page narrow' },
    pageHead('About ZapVault', { back: '#/settings' }),
    h('section', { class: 'panel stack about' },
      h('img', { src: 'assets/wordmark.webp', alt: 'ZapVault', width: '510', height: '120', class: 'about-mark' }),
      h('p', { class: 'lead' }, 'ZapVault is a demo bank app made for fun. It is not a real bank account and no real money moves.'),
      h('p', {}, 'Balances and activity are whatever you set. Real coin prices come from ', h('a', { href: MARKET.creditUrl, target: '_blank', rel: 'noopener' }, 'CoinGecko'), '. Zap Coin is a made-up coin with a simulated price.'),
      h('p', {}, 'Everything is stored only in this browser on this device.'),
      h('p', { class: 'muted small' }, `Version ${APP_VERSION}`)));
}
