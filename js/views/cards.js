/* ==================================================================
   CARDS  -  pick a card, flip it, freeze it, card settings
   #/cards            card + quick actions
   #/cards/settings   settings for the selected card
   ================================================================== */
import { getState, transact, cardById, opSelectCard, opMainCard, opCardToggle, opCardLimit, opReplaceCard } from '../store.js';
import { CARDS } from '../config.js';
import { h, icon, toast, confirmDialog, processing } from '../ui.js';
import { pageHead, creditsText, switchRow } from '../common.js';
import { parseCad, plainCad } from '../money.js';

let showBack = false;
let limitDraft = null;

function stateBadge(cs) {
  return h('span', { class: `badge ${cs.frozen ? 'badge-declined' : 'badge-completed'}` }, icon(cs.frozen ? 'freeze' : 'check', 'ico ico-sm'), cs.frozen ? 'Frozen' : 'Active');
}
function cardStage(card, cs) {
  return h('div', { class: `card-stage ${showBack ? 'is-back' : ''} ${cs.frozen ? 'is-frozen' : ''}` },
    h('div', { class: 'flipper' },
      h('img', { class: 'face front', src: card.front, alt: `${card.name} card, front`, width: '603', height: '412' }),
      h('img', { class: 'face back', src: card.back, alt: `${card.name} card, back`, width: '609', height: '418' })),
    cs.frozen ? h('span', { class: 'frozen-tag' }, icon('freeze', 'ico ico-sm'), 'Frozen') : null);
}
function freezeCard(card, cs) {
  transact((d) => opCardToggle(d, { cardId: card.id, key: 'frozen', value: !cs.frozen }));
  toast(cs.frozen ? `${card.name} card unfrozen. It works again.` : `${card.name} card frozen. Payments with it are blocked.`);
}

export function viewCards(route) {
  if (route.parts[1] === 'settings') return viewCardSettings();
  const s = getState();
  const card = cardById(s.cards.selected);
  const cs = s.cards.items[card.id];
  const stage = cardStage(card, cs);
  const flipLabel = h('span', {}, showBack ? 'Show front' : 'Show back');
  const flipBtn = h('button', { type: 'button', class: 'qa', 'aria-pressed': String(showBack), onclick: () => {
    showBack = !showBack; stage.classList.toggle('is-back', showBack); flipBtn.setAttribute('aria-pressed', String(showBack)); flipLabel.textContent = showBack ? 'Show front' : 'Show back';
  } }, h('span', { class: 'qa-ico' }, icon('flip')), flipLabel);

  return h('div', { class: 'page cards-page' },
    pageHead('Cards'),
    h('div', { class: 'cards-grid' },
      h('section', { class: 'card-display', 'aria-label': 'Card' },
        stage,
        h('div', { class: 'card-info' },
          h('div', {}, h('strong', {}, `${card.name} •••• ${cs.last4}`), h('span', { class: 'muted small block' }, `Expires ${cs.expiry}`, s.cards.main === card.id ? ' · Main card' : '')),
          stateBadge(cs)),
        h('div', { class: 'qa-row' },
          flipBtn,
          h('button', { type: 'button', class: `qa ${cs.frozen ? 'on' : ''}`, 'aria-pressed': String(cs.frozen), onclick: () => freezeCard(card, cs) },
            h('span', { class: 'qa-ico' }, icon('freeze')), h('span', {}, cs.frozen ? 'Unfreeze' : 'Freeze')),
          h('a', { class: 'qa', href: '#/cards/settings' }, h('span', { class: 'qa-ico' }, icon('settings')), h('span', {}, 'Card settings')))),
      h('fieldset', { class: 'panel card-picker' }, h('legend', {}, 'Your cards'),
        CARDS.map((c) => { const st = s.cards.items[c.id]; return h('label', { class: 'pick' },
          h('input', { type: 'radio', name: 'card', value: c.id, checked: c.id === card.id,
            onchange: () => { showBack = false; limitDraft = null; transact((d) => opSelectCard(d, { cardId: c.id })); } }),
          h('img', { src: c.front, alt: '', width: '603', height: '412', loading: 'lazy' }),
          h('span', { class: 'pick-text' }, h('strong', {}, `${c.name} •••• ${st.last4}`),
            h('span', { class: 'muted small' }, [st.frozen ? 'Frozen' : 'Active', s.cards.main === c.id ? 'Main card' : null].filter(Boolean).join(' · ')))); }))));
}

function viewCardSettings() {
  const s = getState();
  const card = cardById(s.cards.selected);
  const cs = s.cards.items[card.id];
  const set = (key, label) => (v) => { transact((d) => opCardToggle(d, { cardId: card.id, key, value: v })); toast(`${label} ${v ? 'on' : 'off'}.`); };
  if (!limitDraft || limitDraft.id !== card.id) limitDraft = { id: card.id, text: plainCad(cs.limit, 'en') };
  const limitErr = h('p', { class: 'error', role: 'alert' });

  return h('div', { class: 'page narrow' },
    pageHead('Card settings', { back: '#/cards', sub: `${card.name} •••• ${cs.last4}` }),
    h('section', { class: 'panel chip-row' },
      h('img', { src: card.front, alt: '', width: '603', height: '412', class: 'mini-card' }),
      h('span', { class: 'contact-text' }, h('strong', {}, `${card.name} card`), h('span', { class: 'muted small' }, `•••• ${cs.last4} · Expires ${cs.expiry}`)),
      stateBadge(cs)),

    h('h2', { class: 'group-title' }, 'Security'),
    h('section', { class: 'panel settings-list' },
      switchRow({ id: 'c-frozen', ico: 'freeze', label: 'Freeze card', help: 'Blocks every payment until you unfreeze it.', checked: cs.frozen,
        onChange: (v) => { transact((d) => opCardToggle(d, { cardId: card.id, key: 'frozen', value: v })); toast(v ? 'Card frozen.' : 'Card unfrozen.'); } }),
      switchRow({ id: 'c-online', ico: 'globe', label: 'Online payments', help: 'Shopping on websites and in apps.', checked: cs.online, onChange: set('online', 'Online payments') }),
      switchRow({ id: 'c-contactless', ico: 'wave', label: 'Contactless (tap)', help: 'Tap to pay in stores.', checked: cs.contactless, onChange: set('contactless', 'Contactless') }),
      switchRow({ id: 'c-atm', ico: 'cash', label: 'ATM withdrawals', help: 'Taking out cash.', checked: cs.atm, onChange: set('atm', 'ATM withdrawals') }),
      switchRow({ id: 'c-abroad', ico: 'plane', label: 'Use outside Canada', help: 'Payments in other countries.', checked: cs.abroad, onChange: set('abroad', 'Use outside Canada') })),

    h('h2', { class: 'group-title' }, 'Spending'),
    h('form', { class: 'panel stack', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const p = parseCad(limitDraft.text);
      if (!p.ok) { limitErr.textContent = 'Enter an amount above zero, like 1500.'; return; }
      transact((d) => opCardLimit(d, { cardId: card.id, value: p.value }));
      toast(`Monthly limit set to ${creditsText(p.value, { reveal: true })}.`);
    } },
      h('div', { class: 'field' }, h('label', { for: 'c-limit' }, 'Monthly spending limit'),
        h('div', { class: 'input-row' },
          h('div', { class: 'input-wrap has-suffix' }, h('input', { id: 'c-limit', inputmode: 'decimal', autocomplete: 'off', value: limitDraft.text,
            oninput: (e) => { limitDraft.text = e.target.value; limitErr.textContent = ''; } }), h('span', { class: 'suffix', 'aria-hidden': 'true' }, 'CAD')),
          h('button', { type: 'submit', class: 'btn btn-secondary' }, 'Save')),
        limitErr)),

    h('h2', { class: 'group-title' }, 'Manage'),
    h('section', { class: 'panel settings-list' },
      h('button', { type: 'button', class: 'setting link-row as-btn', disabled: s.cards.main === card.id, onclick: () => {
        transact((d) => opMainCard(d, { cardId: card.id })); toast(`${card.name} is now your main card.`);
      } }, icon('star', 'ico set-ico'), h('span', { class: 'setting-text' }, h('strong', {}, s.cards.main === card.id ? 'This is your main card' : 'Make this my main card'),
        h('span', { class: 'muted small' }, 'Shown on Home.'))),
      h('a', { class: 'setting link-row', href: `#/activity` }, icon('activity', 'ico set-ico'), h('span', { class: 'setting-text' }, h('strong', {}, 'Card activity'),
        h('span', { class: 'muted small' }, 'Entries marked "Paid with card" show this card.')), icon('chevron')),
      h('button', { type: 'button', class: 'setting link-row as-btn', onclick: async () => {
        const ok = await confirmDialog({ title: `Replace ${card.name} card?`, body: `Your card ending in ${cs.last4} stops working and you get a new number. Settings stay the same.`, confirmLabel: 'Replace card', cancelLabel: 'Cancel', danger: true });
        if (!ok) return;
        const p = processing('Ordering your new card...');
        await p.wait(1800);
        transact((d) => opReplaceCard(d, { cardId: card.id }));
        await p.success('New card ready');
        toast(`New ${card.name} card ends in ${getState().cards.items[card.id].last4}.`);
      } }, icon('reset', 'ico set-ico'), h('span', { class: 'setting-text' }, h('strong', {}, 'Replace card'),
        h('span', { class: 'muted small' }, 'Lost or damaged? Get a new card number.')))));
}
