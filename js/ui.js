/* ==================================================================
   UI HELPERS  -  safe DOM building (text only, never user HTML)
   ================================================================== */

/* h('button', { class: 'btn', onclick: fn, 'aria-label': 'x' }, 'Text', child) */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k === 'style') el.setAttribute('style', v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  append(el, kids);
  return el;
}
function append(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

/* ---------- Icons: line icons redrawn from the lavender reference set ---------- */
const P = {
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/>',
  send: '<path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/>',
  request: '<path d="M12 5v13"/><path d="m6.5 12.5 5.5 5.5 5.5-5.5"/>',
  add: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
  vault: '<rect x="4" y="4" width="16" height="15" rx="2.5"/><circle cx="11.5" cy="11.5" r="3"/><path d="M11.5 7v1.5M11.5 14.5V16M7 11.5h1.5M14.5 11.5H16M20 8.5v2M20 12.5v2M7.5 19v1.5M16.5 19v1.5"/>',
  card: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17M7 14.5h3"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9h6l-6 6h6"/>',
  activity: '<path d="M5 7h14M5 12h14M5 17h14"/>',
  settings: '<circle cx="12" cy="12" r="2.8"/><path d="M10.6 3.5h2.8l.5 2.2 1.6.9 2.1-.7 1.4 2.4-1.6 1.5v1.8l1.6 1.5-1.4 2.4-2.1-.7-1.6.9-.5 2.2h-2.8l-.5-2.2-1.6-.9-2.1.7-1.4-2.4 1.6-1.5v-1.8L4.6 8.3 6 5.9l2.1.7 1.6-.9z"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4 4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2.5"/>',
  freeze: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9h17M12 11.5v6M9.4 13l5.2 3M9.4 16l5.2-3"/>',
  eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  eyeOff: '<path d="M4 4l16 16"/><path d="M10 6.2A9 9 0 0 1 12 6c6 0 9.5 6 9.5 6a15 15 0 0 1-2.6 3.3M6.3 7.8A15 15 0 0 0 2.5 12s3.5 6 9.5 6a9 9 0 0 0 3.4-.7"/>',
  back: '<path d="M14.5 6 8.5 12l6 6"/>',
  chevron: '<path d="m9.5 6 6 6-6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  flip: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
  install: '<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/>',
  offline: '<path d="M4 4l16 16"/><path d="M8.5 8.6A5 5 0 0 0 7 18h10.5M14 6.6A5.5 5.5 0 0 1 18 12a3.5 3.5 0 0 1 2.2 4.3"/>',
  share: '<path d="M12 3.5v11"/><path d="m8 7.5 4-4 4 4"/><path d="M6.5 11H5.5v9h13v-9h-1"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 8v.5"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5V9H9"/>',
  transfer: '<path d="M5 8.5h13"/><path d="m14.5 5 3.5 3.5-3.5 3.5"/><path d="M19 15.5H6"/><path d="M9.5 12 6 15.5 9.5 19"/>',
  bag: '<path d="M5.5 8h13l-1 11.5h-11z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  food: '<path d="M7 3.5v7a2 2 0 0 0 2 2v8"/><path d="M5 3.5v5M9 3.5v5"/><path d="M16.5 20.5v-17c-2 1-3 3.5-3 7h3"/>',
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3.5v2.5M12 3.5v2.5"/>',
  car: '<path d="M4.5 16.5v-4l2-5h11l2 5v4z"/><path d="M4.5 12.5h15"/><circle cx="8" cy="16.5" r="1.6"/><circle cx="16" cy="16.5" r="1.6"/>',
  bolt: '<path d="M13 3.5 6 13.5h5.5l-1 7 7-10H12z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3.5 9h17v-2.5h-17zM12 6.5V20"/><path d="M12 6.5C10.5 3 7 3.5 7.5 5.5S11 6.5 12 6.5c1-0 4.5.5 4.5-1S13.5 3 12 6.5"/>',
  game: '<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M7.5 11v4M5.5 13h4"/><circle cx="15.5" cy="12" r=".8"/><circle cx="17.5" cy="14.5" r=".8"/>',
  music: '<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5h6v2M3.5 12.5h17"/>',
  plane: '<path d="M10 13.5 3.5 11l1.5-1.5 7 1 4-4.5a1.8 1.8 0 0 1 2.5 2.5l-4.5 4 1 7L13.5 21 11 14.5l-3.5 3v2l-1.5 1-1-3-3-1 1-1.5h2z"/>',
  heart: '<path d="M12 19.5s-7.5-4.5-7.5-10a4 4 0 0 1 7.5-2 4 4 0 0 1 7.5 2c0 5.5-7.5 10-7.5 10z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  wave: '<path d="M8.5 7.5a6.5 6.5 0 0 1 0 9"/><path d="M12 5a10 10 0 0 1 0 14"/><path d="M5 10a3 3 0 0 1 0 4"/>',
  cash: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 10v4M17.5 10v4"/>',
  limit: '<path d="M4.5 16a7.5 7.5 0 1 1 15 0"/><path d="M12 16l3.5-4.5"/>',
  star: '<path d="m12 4 2.4 5 5.3.6-4 3.6 1.1 5.3L12 15.8 7.2 18.5l1.1-5.3-4-3.6 5.3-.6z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="m13 7 4 4"/>',
  headset: '<path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><rect x="3.5" y="13" width="4" height="6" rx="1.5"/><rect x="16.5" y="13" width="4" height="6" rx="1.5"/><path d="M18.5 19c0 1.5-2 2-5 2"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5h4"/>'
};
export function icon(name, cls = 'ico') {
  const span = document.createElement('span');
  span.className = cls;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[name] || ''}</svg>`;
  return span;
}

/* ---------- Toast ---------- */
let toastTimer = null;
let popupsOn = true;
export function setPopups(on) { popupsOn = !!on; }
/* force:true shows it even when pop-up messages are off (errors, undo) */
export function toast(message, action, { force = false } = {}) {
  if (!popupsOn && !force && !action) return;
  const box = document.getElementById('toast');
  box.replaceChildren(...[h('span', { text: message }), action ? h('button', { class: 'toast-btn', type: 'button', onclick: () => { action.run(); box.hidden = true; } }, action.label) : null].filter(Boolean));
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, action ? 9000 : 3800);
}

/* ---------- Confirm dialog (native <dialog>, with a plain fallback) ---------- */
export function confirmDialog({ title, body, confirmLabel, cancelLabel, danger }) {
  const dlg = document.getElementById('dialog');
  if (!dlg || typeof dlg.showModal !== 'function') return Promise.resolve(window.confirm(`${title}\n\n${body}`));
  return new Promise((resolve) => {
    const done = (v) => { dlg.close(); resolve(v); };
    dlg.replaceChildren(
      h('form', { method: 'dialog', class: 'dialog-body', onsubmit: (e) => { e.preventDefault(); done(true); } },
        h('h2', { id: 'dlg-title', text: title }),
        h('p', { text: body }),
        h('div', { class: 'row-actions' },
          h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => done(false) }, cancelLabel),
          h('button', { type: 'submit', class: danger ? 'btn btn-danger' : 'btn btn-primary' }, confirmLabel)))
    );
    dlg.setAttribute('aria-labelledby', 'dlg-title');
    dlg.addEventListener('cancel', () => resolve(false), { once: true });
    dlg.showModal();
  });
}

/* ---------- Processing overlay: a short fake wait for realism ----------
   const p = processing('Sending...'); await p.wait(2500); p.success('Sent'); */
export function processing(title, sub) {
  const box = h('div', { class: 'proc', role: 'alertdialog', 'aria-modal': 'true', 'aria-live': 'assertive' },
    h('div', { class: 'proc-card' },
      h('span', { class: 'spinner', 'aria-hidden': 'true' }),
      h('p', { class: 'proc-title' }, title),
      sub ? h('p', { class: 'proc-sub' }, sub) : null));
  document.body.append(box);
  document.body.classList.add('busy');
  const close = () => { box.remove(); document.body.classList.remove('busy'); };
  return {
    wait: (ms) => new Promise((r) => setTimeout(r, document.documentElement.classList.contains('reduce-motion') ? Math.min(ms, 900) : ms)),
    success(text) {
      box.querySelector('.proc-card').replaceChildren(h('span', { class: 'proc-check' }, icon('check')), h('p', { class: 'proc-title' }, text));
      return new Promise((r) => setTimeout(() => { close(); r(); }, 900));
    },
    close
  };
}
export const randomDelay = ([a, b]) => a + Math.floor(Math.random() * (b - a));
