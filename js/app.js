/* ==================================================================
   APP SHELL  -  navigation, rendering, focus, offline status
   ================================================================== */
import { initStore, getState, subscribe, storageStatus } from './store.js';
import { h, icon, toast, setPopups } from './ui.js';
import { parseRoute, setRouteHandler } from './router.js';
import { initPwa, onPwaChange, installState } from './pwa.js';
import { startMarket, subscribeMarket, setAutoRefresh } from './market.js';
import { hideToggle, viewHome } from './views/home.js';
import { viewTransfer, resetFlows } from './views/transfer.js';
import { viewCards } from './views/cards.js';
import { viewCrypto } from './views/crypto.js';
import { viewActivity, resetEntryDraft } from './views/activity.js';
import { viewSettings } from './views/settings.js';

/* ---------- Tabs ---------- */
const NAV = [
  { id: 'home', icon: 'home', href: '#/home', label: 'Home', mobile: true },
  { id: 'transfer', icon: 'transfer', href: '#/transfer', label: 'Transfer', mobile: true },
  { id: 'activity', icon: 'activity', href: '#/activity', label: 'Activity', mobile: true },
  { id: 'cards', icon: 'card', href: '#/cards', label: 'Cards', mobile: true },
  { id: 'crypto', icon: 'coin', href: '#/crypto', label: 'Crypto', mobile: true },
  { id: 'settings', icon: 'settings', href: '#/settings', label: 'Settings', mobile: false }
];
const TITLES = { home: 'Home', transfer: 'Transfer', activity: 'Activity', cards: 'Cards', crypto: 'Crypto Corner', settings: 'Settings' };
const BG_OF = { home: 'home', cards: 'cards', transfer: 'vault' };

let lastKey = null;
let lastSection = null;

function pickView(route) {
  switch (route.parts[0]) {
    case 'transfer': return viewTransfer(route);
    case 'cards': return viewCards(route);
    case 'crypto': return viewCrypto(route);
    case 'activity': return viewActivity(route);
    case 'settings': return viewSettings(route);
    default: return viewHome();
  }
}

function renderChrome(section) {
  const navLink = (n, cls) => h('a', { class: cls, href: n.href, 'aria-current': n.id === section ? 'page' : null },
    icon(n.icon), h('span', { class: 'nav-label' }, n.label));
  const online = navigator.onLine;
  const offlineChip = () => online ? null : h('span', { class: 'chip-offline', role: 'status' }, icon('offline', 'ico ico-sm'), 'Offline');
  const brand = () => h('a', { class: 'brand', href: '#/home', 'aria-label': 'ZapVault home' },
    h('img', { src: 'assets/wordmark.webp', alt: 'ZapVault', width: '510', height: '120' }),
    h('span', { class: 'demo-tag', title: 'Demo app, not a real bank account' }, 'Demo'));
  const inst = installState();

  document.getElementById('sidebar').replaceChildren(
    brand(),
    h('nav', { 'aria-label': 'Main navigation' }, h('ul', {}, NAV.map((n) => h('li', {}, navLink(n, 'side-link'))))),
    h('div', { class: 'side-actions' },
      h('a', { class: 'btn btn-primary btn-block', href: '#/transfer?mode=send' }, icon('send'), 'Send'),
      h('a', { class: 'btn btn-secondary btn-block', href: '#/transfer?mode=request' }, icon('request'), 'Request'),
      inst.canPrompt ? h('a', { class: 'btn btn-ghost btn-block', href: '#/settings/install' }, icon('install'), 'Install app') : null),
    h('div', { class: 'side-foot' }, offlineChip()));

  document.getElementById('topbar').replaceChildren(
    brand(),
    h('div', { class: 'top-actions' }, offlineChip(), hideToggle(),
      h('a', { class: 'icon-btn', href: '#/settings', 'aria-label': 'Settings', 'aria-current': section === 'settings' ? 'page' : null }, icon('settings'))));

  document.getElementById('bottomnav').replaceChildren(
    h('ul', {}, NAV.filter((n) => n.mobile).map((n) => h('li', {}, navLink(n, 'bottom-link')))));
  document.getElementById('bottomnav').setAttribute('aria-label', 'Main navigation');

  const st = storageStatus();
  const banner = document.getElementById('storage-banner');
  banner.hidden = st.persistent;
  if (!st.persistent) banner.replaceChildren(icon('info', 'ico ico-sm'), h('span', {}, 'This browser is not letting ZapVault save. Everything resets when you close it.'));
}

export function render(navigated = false) {
  const s = getState();
  setPopups(s.prefs.popups);
  setAutoRefresh(s.prefs.autoRefresh);
  const reduce = s.prefs.reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('reduce-motion', reduce);
  document.documentElement.classList.toggle('hide-balances', s.prefs.hideBalances);

  const route = parseRoute();
  const section = TITLES[route.parts[0]] ? route.parts[0] : 'home';
  const isNewRoute = route.key !== lastKey;

  // leaving a flow clears its draft so a new visit starts clean
  if (isNewRoute) {
    const prevTop = lastKey === null ? null : (lastKey.split('?')[0].split('/')[0] || 'home');
    const top = route.parts[0];
    if (prevTop !== top) {
      if (top !== 'transfer') resetFlows();
      if (top !== 'activity') resetEntryDraft();
    }
  }

  // remember focus so a data refresh does not throw the user out of a field
  const active = document.activeElement;
  const keepId = !isNewRoute && active && active.id ? active.id : null;
  const sel = keepId && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;

  renderChrome(section);
  const main = document.getElementById('main');
  let view;
  try { view = pickView(route); }
  catch (e) { window.__zvShowError && window.__zvShowError(e); view = h('div', { class: 'page' }, h('h1', { tabindex: '-1' }, 'Something went wrong on this screen.')); }
  main.replaceChildren(view);
  document.body.dataset.bg = BG_OF[section] || 'none';
  document.title = `${TITLES[section]} · ZapVault`;

  if (isNewRoute) {
    lastKey = route.key;
    if (lastSection !== null || navigated) {
      window.scrollTo(0, 0);
      const h1 = main.querySelector('h1');
      if (h1) h1.focus({ preventScroll: true });
    }
    lastSection = section;
  } else if (keepId) {
    const el = document.getElementById(keepId);
    if (el) { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) { try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* some input types */ } } }
  }
}

/* Hide the bottom bar while typing on phones so the keyboard never covers the main button. */
function keyboardHelper() {
  const isField = (el) => el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes(el.type)));
  document.addEventListener('focusin', (e) => {
    if (!isField(e.target)) return;
    document.body.classList.add('typing');
    if (window.matchMedia('(max-width: 899px)').matches) setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'auto' }), 280);
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) document.body.classList.remove('typing'); }, 60));
}

function start() {
  initStore();
  setRouteHandler((nav) => render(nav));
  subscribe(() => render(false));
  window.addEventListener('hashchange', () => render(true));
  onPwaChange(() => render(false));
  // live prices only redraw the screens that show them
  subscribeMarket(() => {
    const [a, b] = parseRoute().parts;
    if (a === 'home' || a === 'crypto' || (a === 'settings' && b === 'balances')) render(false);
  });
  document.addEventListener('zv-rerender', () => render(false));
  initPwa({
    onOfflineReady: () => toast('Ready to work offline.'),
    onUpdated: () => toast('ZapVault was updated.', { label: 'Reload', run: () => location.reload() })
  });
  keyboardHelper();
  startMarket(getState().prefs.autoRefresh);
  if (!location.hash) history.replaceState(null, '', '#/home');
  render(false);
  document.documentElement.classList.add('ready');
}
start();
