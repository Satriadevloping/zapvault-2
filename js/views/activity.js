/* ==================================================================
   ACTIVITY  -  list, details, and entries you write yourself
   #/activity            list + search + filters
   #/activity/new        add an entry
   #/activity/ID         details
   #/activity/ID/edit    edit an entry (any entry)
   ================================================================== */
import { getState, transact, findTx, sortedTx, cardById, opAddEntry, opEditEntry, opDeleteEntry, opSettleRequest } from '../store.js';
import { CARDS, ACTIVITY_ICONS, NOTE_MAX, NAME_MAX } from '../config.js';
import { h, icon, toast, confirmDialog, processing } from '../ui.js';
import { pageHead, amountEl, creditsText, coinText, dateTime, txRow, kindLabel, statusBadge, STATUS_LABEL, newOpKey } from '../common.js';
import { parseCad, plainCad, fmtPrice } from '../money.js';
import { navigate } from '../router.js';

const filters = { q: '', show: 'all' };
const SHOW = [['all', 'All'], ['in', 'Money in'], ['out', 'Money out'], ['pending', 'Pending']];

function matches(tx) {
  if (filters.show === 'in' && tx.dir !== 'in') return false;
  if (filters.show === 'out' && tx.dir !== 'out') return false;
  if (filters.show === 'pending' && tx.status !== 'pending') return false;
  const q = filters.q.trim().toLocaleLowerCase();
  if (q) {
    const hay = [tx.name, tx.note, kindLabel(tx), tx.to ? tx.to.display : '', STATUS_LABEL[tx.status]].join(' ').toLocaleLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}
function monthTotals(s) {
  const now = new Date(); let income = 0, spending = 0;
  for (const tx of s.tx) {
    const d = new Date(tx.ts);
    if (tx.status !== 'completed' || tx.kind === 'buy' || tx.kind === 'sell' || d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) continue;
    if (tx.dir === 'in') income += tx.amount; else spending += tx.amount;
  }
  return { income, spending };
}

export function viewActivity(route) {
  const [, id, sub] = route.parts;
  if (id === 'new') return entryForm(null);
  if (id && sub === 'edit') return entryForm(id);
  if (id) return viewDetail(id);

  const s = getState();
  const listBox = h('div', { class: 'tx-list-box', 'aria-live': 'polite' });
  function update() {
    const rows = sortedTx(getState()).filter(matches);
    listBox.replaceChildren(rows.length ? h('ul', { class: 'tx-list' }, rows.map(txRow))
      : h('div', { class: 'empty' }, icon('activity', 'ico ico-lg'),
          h('p', {}, s.tx.length ? 'Nothing matches.' : 'No activity yet. Add your own entries, or send money and trade crypto.'),
          s.tx.length ? null : h('a', { class: 'btn btn-secondary', href: '#/activity/new' }, icon('plus'), 'Add an entry')));
  }
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Show' },
    SHOW.map(([v, l]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(filters.show === v), onclick: (e) => {
      filters.show = v; chips.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); update();
    } }, l)));
  const m = monthTotals(s);
  update();
  return h('div', { class: 'page' },
    pageHead('Activity', { action: h('a', { class: 'btn btn-primary btn-sm', href: '#/activity/new' }, icon('plus'), 'Add entry') }),
    h('section', { class: 'panel month', 'aria-label': 'This month' },
      h('div', {}, h('p', { class: 'label' }, 'Money in this month'), amountEl(m.income, { cls: 'pos' })),
      h('div', {}, h('p', { class: 'label' }, 'Money out this month'), amountEl(m.spending))),
    h('div', { class: 'filters panel', role: 'search' },
      h('div', { class: 'input-wrap has-icon' }, icon('search'),
        h('label', { for: 'q', class: 'sr-only' }, 'Search activity'),
        h('input', { id: 'q', type: 'search', placeholder: 'Search names and notes', value: filters.q, autocomplete: 'off',
          oninput: (e) => { filters.q = e.target.value; update(); } })),
      chips),
    listBox);
}

/* ---------- Details ---------- */
function viewDetail(id) {
  const tx = findTx(getState(), id);
  if (!tx) return h('div', { class: 'page narrow' }, pageHead('Not found', { back: '#/activity' }), h('p', { class: 'panel' }, 'This entry is not in your activity.'));
  const muted = tx.status === 'declined' || tx.status === 'cancelled';
  const sign = muted ? '' : tx.dir === 'in' ? '+' : '-';
  const row = (k, v) => (v === null || v === undefined || v === '') ? null : h('div', { class: 'dl-row' }, h('dt', {}, k), h('dd', {}, v));

  let pending = null;
  if (tx.kind === 'request' && tx.status === 'pending') {
    const settle = (outcome) => async (e) => {
      pending.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      if (outcome === 'completed') { const p = processing('Receiving payment...'); await p.wait(1600); p.close(); }
      const res = transact((d) => opSettleRequest(d, { txId: tx.id, outcome }));
      toast(res.already ? 'Already settled.' : outcome === 'completed' ? `${creditsText(tx.amount, { reveal: true })} added to your balance.` : 'Request cancelled.');
    };
    pending = h('section', { class: 'panel stack' },
      h('h2', {}, 'Waiting for payment'),
      h('p', { class: 'hint' }, `Your balance goes up by ${creditsText(tx.amount, { reveal: true })} when ${tx.name} pays.`),
      h('div', { class: 'row-actions wrap' },
        h('button', { type: 'button', class: 'btn btn-primary', onclick: settle('completed') }, icon('check'), 'Mark as paid'),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: settle('cancelled') }, 'Cancel request')));
  }

  return h('div', { class: 'page narrow' },
    pageHead(tx.name, { back: '#/activity' }),
    h('section', { class: 'panel detail-hero' },
      h('span', { class: `tx-ico big ${tx.dir === 'in' ? 'in' : ''}` }, icon(tx.icon || 'activity')),
      h('p', { class: 'detail-amount' }, amountEl(tx.amount, { sign, cls: sign === '+' ? 'pos' : '' })),
      tx.coin ? h('p', { class: 'detail-sub' }, amountEl(tx.coin.units, { unit: tx.coin.symbol, sign: tx.kind === 'buy' ? '+' : '-' })) : null,
      statusBadge(tx.status)),
    pending,
    h('section', { class: 'panel' },
      h('dl', { class: 'dl' },
        row('Type', kindLabel(tx)),
        row('Status', STATUS_LABEL[tx.status]),
        row('Amount', creditsText(tx.amount)),
        tx.to ? row(tx.kind === 'send' ? 'Sent to' : 'Requested from', tx.to.display) : null,
        tx.coin ? [row(tx.kind === 'buy' ? 'Coins received' : 'Coins sold', coinText(tx.coin.units, tx.coin.symbol)),
          row('Price', `${fmtPrice(tx.coin.priceE8, 'en')} per ${tx.coin.symbol}`), row('Fee', creditsText(tx.coin.fee))] : null,
        tx.cardId ? row('Card', `${cardById(tx.cardId).name} •••• ${getState().cards.items[tx.cardId].last4}`) : null,
        row('Date', dateTime(tx.ts)),
        row('Note', tx.note),
        row('Reference', h('code', {}, tx.id.toUpperCase())))),
    h('div', { class: 'row-actions wrap' },
      h('a', { class: 'btn btn-secondary', href: `#/activity/${tx.id}/edit` }, icon('edit'), 'Edit'),
      h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => {
        const ok = await confirmDialog({ title: `Delete "${tx.name}"?`, body: 'This removes the entry from your activity. Your balance stays the same.', confirmLabel: 'Delete', cancelLabel: 'Cancel', danger: true });
        if (!ok) return;
        transact((d) => opDeleteEntry(d, { txId: tx.id }));
        toast('Entry deleted.');
        navigate('#/activity', { replace: true });
      } }, icon('trash'), 'Delete')));
}

/* ---------- Add / edit form ---------- */
let draft = null;
function toLocalParts(ts) {
  const d = new Date(ts), p = (n) => String(n).padStart(2, '0');
  return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}` };
}
function fromLocalParts(date, time) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ''); const n = /^(\d{2}):(\d{2})$/.exec(time || '');
  if (!m || !n) return NaN;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +n[1], +n[2]);
  return d.getMonth() === +m[2] - 1 ? d.getTime() : NaN;
}
export function resetEntryDraft() { draft = null; }

function entryForm(id) {
  const tx = id ? findTx(getState(), id) : null;
  if (id && !tx) { navigate('#/activity', { replace: true }); return h('div'); }
  const key = id || 'new';
  if (!draft || draft.key !== key) {
    const base = tx || { name: '', dir: 'out', amount: 0, icon: 'bag', status: 'completed', ts: Date.now(), note: '', cardId: null };
    draft = { key, name: base.name, dir: base.dir, amountText: base.amount ? plainCad(base.amount, 'en') : '', icon: base.icon, status: base.status,
      ...toLocalParts(base.ts), note: base.note, cardId: base.cardId || '', updateBalance: true, opKey: newOpKey('entry') };
  }
  const exchange = tx && (tx.kind === 'buy' || tx.kind === 'sell');
  const pendingReq = tx && tx.kind === 'request' && tx.status === 'pending';
  const errs = {};
  const err = (k) => (errs[k] = h('p', { class: 'error', id: `e-${k}`, role: 'alert' }));
  const clearErr = (k) => { if (errs[k]) errs[k].textContent = ''; };
  const rerender = () => document.dispatchEvent(new Event('zv-rerender'));

  const iconPicker = h('fieldset', { class: 'icon-pick' }, h('legend', {}, 'Icon'),
    h('div', { class: 'icon-grid' }, ACTIVITY_ICONS.map(([ic, label]) => h('label', { class: 'icon-opt', title: label },
      h('input', { type: 'radio', name: 'icon', value: ic, checked: draft.icon === ic, onchange: () => { draft.icon = ic; } }),
      h('span', { class: 'icon-face' }, icon(ic), h('span', { class: 'sr-only' }, label))))));

  const form = h('form', { class: 'panel stack', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    Object.keys(errs).forEach(clearErr);
    const p = exchange ? { ok: true, value: tx.amount } : parseCad(draft.amountText);
    const ts = fromLocalParts(draft.date, draft.time);
    let bad = false;
    if (!draft.name.trim()) { errs.name.textContent = 'Enter a name.'; bad = true; }
    if (!p.ok) { errs.amount.textContent = { amount_empty: 'Enter an amount.', amount_decimals: 'Use at most 2 decimals.', amount_zero: 'Enter an amount above zero.', amount_too_large: 'That amount is too large.' }[p.error] || 'Use numbers only, like 12.50.'; bad = true; }
    if (!Number.isFinite(ts)) { errs.when.textContent = 'Pick a valid date and time.'; bad = true; }
    if (bad) { const first = form.querySelector('.error:not(:empty)'); if (first) first.scrollIntoView({ block: 'center' }); return; }
    const fields = { name: draft.name, dir: draft.dir, amount: p.value, icon: draft.icon, status: draft.status, ts, note: draft.note, cardId: draft.cardId || null };
    const res = tx ? transact((d) => opEditEntry(d, { txId: tx.id, fields }))
      : transact((d) => opAddEntry(d, { fields, updateBalance: draft.updateBalance, opKey: draft.opKey }));
    if (!res.ok) { errs.amount.textContent = res.code === 'insufficient' ? 'Not enough money in your account. Turn off "Update my balance" or lower the amount.' : 'That did not work. Check the fields.'; return; }
    toast(tx ? 'Entry saved.' : 'Entry added.');
    draft = null;
    navigate(`#/activity/${res.txId}`, { replace: true });
  } },
    h('fieldset', { class: 'segmented' }, h('legend', { class: 'sr-only' }, 'Direction'),
      [['out', 'Money out (-)'], ['in', 'Money in (+)']].map(([v, l]) => h('label', {},
        h('input', { type: 'radio', name: 'dir', value: v, checked: draft.dir === v, disabled: exchange, onchange: () => { draft.dir = v; if (v === 'in') draft.cardId = ''; rerender(); } }), h('span', {}, l)))),
    h('div', { class: 'field' }, h('label', { for: 'en-name' }, draft.dir === 'in' ? 'Who sent it' : 'Who or what it was for'),
      h('div', { class: 'input-wrap' }, h('input', { id: 'en-name', maxlength: String(NAME_MAX), autocomplete: 'off', value: draft.name,
        placeholder: draft.dir === 'in' ? 'For example: Paycheque' : 'For example: Groceries', oninput: (e) => { draft.name = e.target.value; clearErr('name'); } })), err('name')),
    h('div', { class: 'field' }, h('label', { for: 'en-amount' }, 'Amount'),
      h('div', { class: 'input-wrap has-suffix' }, h('input', { id: 'en-amount', inputmode: 'decimal', autocomplete: 'off', placeholder: '0.00', value: draft.amountText, disabled: exchange,
        oninput: (e) => { draft.amountText = e.target.value; clearErr('amount'); } }), h('span', { class: 'suffix', 'aria-hidden': 'true' }, 'CAD')),
      exchange ? h('p', { class: 'hint' }, 'Crypto orders keep their real amount.') : null, err('amount')),
    iconPicker,
    h('div', { class: 'two-col' },
      h('div', { class: 'field' }, h('label', { for: 'en-date' }, 'Date'),
        h('div', { class: 'input-wrap' }, h('input', { id: 'en-date', type: 'date', value: draft.date, oninput: (e) => { draft.date = e.target.value; clearErr('when'); } }))),
      h('div', { class: 'field' }, h('label', { for: 'en-time' }, 'Time'),
        h('div', { class: 'input-wrap' }, h('input', { id: 'en-time', type: 'time', value: draft.time, oninput: (e) => { draft.time = e.target.value; clearErr('when'); } })))),
    err('when'),
    h('div', { class: 'two-col' },
      h('div', { class: 'field' }, h('label', { for: 'en-status' }, 'Status'),
        h('select', { id: 'en-status', disabled: pendingReq, onchange: (e) => { draft.status = e.target.value; } },
          [['completed', 'Completed'], ['pending', 'Pending'], ['declined', 'Declined']].map(([v, l]) => h('option', { value: v, selected: draft.status === v }, l)))),
      draft.dir === 'out' && !exchange ? h('div', { class: 'field' }, h('label', { for: 'en-card' }, 'Paid with card'),
        h('select', { id: 'en-card', onchange: (e) => { draft.cardId = e.target.value; } },
          h('option', { value: '' }, 'No card'), CARDS.map((c) => h('option', { value: c.id, selected: draft.cardId === c.id }, `${c.name} •••• ${getState().cards.items[c.id].last4}`)))) : null),
    h('div', { class: 'field' }, h('label', { for: 'en-note' }, 'Note (optional)'),
      h('div', { class: 'input-wrap' }, h('input', { id: 'en-note', maxlength: String(NOTE_MAX), autocomplete: 'off', value: draft.note, oninput: (e) => { draft.note = e.target.value; } }))),
    tx ? h('p', { class: 'hint' }, 'Editing changes this entry only. To change your balance, use Settings > Edit balances.')
      : h('div', { class: 'settings-list inset' },
          h('div', { class: 'setting' }, h('label', { class: 'switch', for: 'en-bal' },
            h('span', { class: 'setting-text' }, h('strong', {}, 'Update my balance'),
              h('span', { class: 'muted small' }, 'Adds or removes this amount from your balance once (completed entries only).')),
            h('input', { id: 'en-bal', type: 'checkbox', role: 'switch', checked: draft.updateBalance, onchange: (e) => { draft.updateBalance = e.target.checked; } }),
            h('span', { class: 'track', 'aria-hidden': 'true' })))),
    h('button', { type: 'submit', class: 'btn btn-primary btn-block' }, tx ? 'Save changes' : 'Add entry'));

  return h('div', { class: 'page narrow' },
    pageHead(tx ? 'Edit entry' : 'New entry', { back: tx ? `#/activity/${tx.id}` : '#/activity' }),
    form);
}
