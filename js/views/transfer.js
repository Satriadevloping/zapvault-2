/* ==================================================================
   TRANSFER  -  send or request money by phone number or email
   #/transfer          form (recipient, name, amount, note)
   #/transfer/review   check everything, confirm (with a fake wait)
   #/transfer/done/ID  success screen
   The Continue button is never greyed out: it explains what to fix.
   ================================================================== */
import { getState, transact, findTx, opSend, opRequest } from '../store.js';
import { NOTE_MAX, NAME_MAX, DELAYS } from '../config.js';
import { h, icon, toast, processing, randomDelay } from '../ui.js';
import { pageHead, creditsText, amountEl, newOpKey, dateTime } from '../common.js';
import { parseCad, parseRecipient, formatPhoneTyping, looksLikeEmail } from '../money.js';
import { navigate } from '../router.js';

const blank = () => ({ mode: 'send', recipient: '', name: '', amountText: '', note: '', to: null, amount: null, opKey: null });
let f = blank();
let appliedKey = null;
let busy = false;
export function resetFlows() { f = blank(); appliedKey = null; }

const RECIPIENT_MSG = {
  email_bad: 'That email is not complete. It should look like name@example.com.',
  phone_short: 'Phone numbers have 10 digits, like 514-555-0136.',
  phone_long: 'That phone number has too many digits.',
  empty: 'Enter a phone number or an email.'
};

function recipientStatus(value) {
  if (!value.trim()) return { cls: 'lookup', ic: null, text: 'Type a phone number (dashes appear by themselves) or an email.' };
  const r = parseRecipient(value);
  if (r.ok) return { cls: 'lookup ok', ic: 'check', text: r.kind === 'phone' ? `Phone number ${r.display}` : `Email ${r.display}` };
  // while still typing, a short phone number is not an error yet
  if (r.reason === 'phone_short') return { cls: 'lookup', ic: null, text: RECIPIENT_MSG.phone_short };
  return { cls: 'lookup bad', ic: 'x', text: RECIPIENT_MSG[r.reason] };
}

/* ---------- Step 1: the form ---------- */
function formStep(route) {
  const q = route.query.get('mode');
  if ((q === 'send' || q === 'request') && route.key !== appliedKey) { f.mode = q; appliedKey = route.key; }
  const s = getState();
  const send = f.mode === 'send';
  const status = h('div', { class: 'lookup', id: 'to-status', 'aria-live': 'polite' });
  const showStatus = () => { const st = recipientStatus(f.recipient); status.className = st.cls; status.replaceChildren(...[st.ic ? icon(st.ic) : null, h('span', {}, st.text)].filter(Boolean)); };
  const toErr = h('p', { class: 'error', id: 'to-error', role: 'alert' });
  const amtErr = h('p', { class: 'error', id: 'amount-error', role: 'alert' });

  const toInput = h('input', { id: 'to', type: 'text', inputmode: looksLikeEmail(f.recipient) ? 'email' : 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    placeholder: '514-555-0136 or name@email.com', value: f.recipient, 'aria-describedby': 'to-status to-error',
    oninput: (e) => {
      const v = e.target.value;
      const next = looksLikeEmail(v) ? v.replace(/\s/g, '') : formatPhoneTyping(v);
      if (next !== v) { e.target.value = next; e.target.setSelectionRange(next.length, next.length); }
      f.recipient = next; toErr.textContent = ''; showStatus();
    } });
  const nameInput = h('input', { id: 'to-name', maxlength: String(NAME_MAX), autocomplete: 'off', value: f.name, placeholder: 'For example: Maya',
    oninput: (e) => { f.name = e.target.value; } });
  const amount = h('input', { id: 'amount', inputmode: 'decimal', autocomplete: 'off', placeholder: '0.00', value: f.amountText,
    'aria-describedby': 'amount-hint amount-error', oninput: (e) => { f.amountText = e.target.value; amtErr.textContent = ''; } });
  const note = h('input', { id: 'note', maxlength: String(NOTE_MAX), autocomplete: 'off', value: f.note, placeholder: 'What is it for?',
    oninput: (e) => { f.note = e.target.value; } });

  const setMode = (m) => { f.mode = m; document.dispatchEvent(new Event('zv-rerender')); };
  showStatus();
  return h('div', { class: 'page narrow' },
    pageHead('Transfer'),
    h('form', { class: 'panel stack', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const r = parseRecipient(f.recipient);
      const p = parseCad(f.amountText);
      let bad = false;
      if (!r.ok) { toErr.textContent = RECIPIENT_MSG[r.reason]; bad = true; }
      let code = p.ok ? null : p.error;
      if (!code && send && p.value > getState().balance) code = 'insufficient';
      if (code) {
        amtErr.textContent = { amount_empty: 'Enter an amount.', amount_invalid: 'Use numbers only, like 12.50.', amount_decimals: 'Use at most 2 decimals.',
          amount_zero: 'Enter an amount above zero.', amount_too_large: 'That amount is too large.', insufficient: 'Not enough money in your account.' }[code] || 'Check the amount.';
        bad = true;
      }
      if (bad) { (r.ok ? amount : toInput).focus(); return; }
      f.to = { kind: r.kind, value: r.value, display: r.display }; f.amount = p.value; f.opKey = newOpKey(f.mode);
      navigate('#/transfer/review');
    } },
      h('fieldset', { class: 'segmented' }, h('legend', { class: 'sr-only' }, 'Send or request'),
        [['send', 'Send money'], ['request', 'Request money']].map(([v, l]) => h('label', {},
          h('input', { type: 'radio', name: 'mode', value: v, checked: f.mode === v, onchange: () => setMode(v) }), h('span', {}, l)))),
      h('div', { class: 'field' }, h('label', { for: 'to' }, send ? 'To (phone or email)' : 'From (phone or email)'),
        h('div', { class: 'input-wrap has-icon' }, icon(looksLikeEmail(f.recipient) ? 'mail' : 'phone'), toInput), status, toErr),
      h('div', { class: 'field' }, h('label', { for: 'to-name' }, 'Their name (optional)'), h('div', { class: 'input-wrap' }, nameInput),
        h('p', { class: 'hint' }, 'Shown in Activity instead of the number.')),
      h('div', { class: 'field' }, h('label', { for: 'amount' }, 'Amount'),
        h('div', { class: 'input-wrap has-suffix' }, amount, h('span', { class: 'suffix', 'aria-hidden': 'true' }, 'CAD')),
        h('p', { class: 'hint', id: 'amount-hint' }, send ? `Available: ${creditsText(s.balance, { reveal: true })}` : 'Your balance goes up when they pay.'),
        amtErr),
      h('div', { class: 'field' }, h('label', { for: 'note' }, 'Note (optional)'), h('div', { class: 'input-wrap' }, note)),
      h('button', { type: 'submit', class: 'btn btn-primary btn-block' }, 'Continue')));
}

/* ---------- Step 2: review + confirm ---------- */
function reviewStep() {
  if (!f.to || !f.amount || !f.opKey) { navigate('#/transfer', { replace: true }); return h('div'); }
  const s = getState();
  const send = f.mode === 'send';
  const err = h('p', { class: 'error', role: 'alert' });
  const row = (k, v) => h('div', { class: 'dl-row' }, h('dt', {}, k), h('dd', {}, v));
  const btn = h('button', { type: 'button', class: 'btn btn-primary btn-block', onclick: async () => {
    if (busy) return;                     // second lock: one send per tap, even on a double tap
    busy = true; btn.disabled = true;
    const p = processing(send ? 'Sending money...' : 'Sending request...', send ? `To ${f.name.trim() || f.to.display}` : `To ${f.name.trim() || f.to.display}`);
    await p.wait(randomDelay(send ? DELAYS.send : DELAYS.request));
    const op = send ? opSend : opRequest;
    const res = transact((d) => op(d, { to: f.to, name: f.name, amount: f.amount, note: f.note, opKey: f.opKey }));
    if (!res.ok) { busy = false; p.close(); err.textContent = res.code === 'insufficient' ? 'Not enough money in your account.' : 'That did not work. Try again.'; btn.disabled = false; return; }
    await p.success(send ? 'Sent' : 'Request sent');
    busy = false;
    resetFlows();
    navigate(`#/transfer/done/${res.txId}`, { replace: true });
  } }, send ? `Send ${creditsText(f.amount, { reveal: true })}` : `Request ${creditsText(f.amount, { reveal: true })}`);
  return h('div', { class: 'page narrow' },
    pageHead('Review', { back: '#/transfer' }),
    h('section', { class: 'panel stack' },
      h('dl', { class: 'dl' },
        row('Type', send ? 'Send money' : 'Request money'),
        row(send ? 'To' : 'From', f.name.trim() ? `${f.name.trim()} (${f.to.display})` : f.to.display),
        row('Amount', creditsText(f.amount, { reveal: true })),
        f.note.trim() ? row('Note', f.note.trim()) : null,
        send ? row('Balance after', creditsText(s.balance - f.amount, { reveal: true })) : null),
      err, btn,
      h('a', { class: 'btn btn-ghost btn-block', href: '#/transfer' }, 'Edit')));
}

/* ---------- Step 3: done ---------- */
function doneStep(id) {
  const tx = findTx(getState(), id);
  if (!tx) { navigate('#/transfer', { replace: true }); return h('div'); }
  const send = tx.kind === 'send';
  return h('div', { class: 'page narrow' },
    h('section', { class: 'panel done', 'aria-labelledby': 'done-title' },
      h('span', { class: 'done-check' }, icon('check')),
      h('h1', { id: 'done-title', tabindex: '-1' }, send ? 'Money sent' : 'Request sent'),
      h('p', { class: 'detail-amount' }, amountEl(tx.amount, { reveal: true })),
      h('p', { class: 'muted' }, send ? `to ${tx.name}` : `from ${tx.name}`, tx.name !== tx.to.display ? ` (${tx.to.display})` : ''),
      h('p', { class: 'muted small' }, dateTime(tx.ts)),
      h('div', { class: 'row-actions wrap center' },
        h('a', { class: 'btn btn-primary', href: '#/home' }, 'Done'),
        h('a', { class: 'btn btn-ghost', href: `#/activity/${tx.id}` }, 'View details'))));
}

export function viewTransfer(route) {
  const [, step, id] = route.parts;
  if (step === 'review') return reviewStep();
  if (step === 'done') return doneStep(id);
  return formStep(route);
}
export { toast };
