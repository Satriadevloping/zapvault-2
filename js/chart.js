/* ==================================================================
   PRICE CHART  -  inspectable SVG (tap, mouse, keyboard)
   ================================================================== */
import { h } from './ui.js';

export function summarize(points) {
  const first = points[0].v, last = points[points.length - 1].v;
  let hi = points[0], lo = points[0];
  for (const p of points) { if (p.v > hi.v) hi = p; if (p.v < lo.v) lo = p; }
  return { first, last, change: (last - first) / first, hi, lo };
}

/* Returns an element. onSelect(index) is called whenever the inspected point changes. */
export function renderChart(points, { label, describe, onSelect, initial }) {
  const W = 600, H = 220, PAD_T = 16, PAD_B = 16;
  const vals = points.map((p) => p.v);
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = Math.max(1, max - min);
  const x = (i) => (i / (points.length - 1)) * W;
  const y = (v) => PAD_T + (1 - (v - min) / span) * (H - PAD_T - PAD_B);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const up = vals[vals.length - 1] >= vals[0];

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs><linearGradient id="zvc-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8B69E8" stop-opacity=".35"/><stop offset="1" stop-color="#8B69E8" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${line} L${W},${H} L0,${H} Z" fill="url(#zvc-fill)"/>
    <path d="${line}" fill="none" stroke="${up ? '#B5EF63' : '#C9B6FF'}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    <line class="cursor-line" y1="0" y2="${H}" stroke="#F4F1FA" stroke-opacity=".35" vector-effect="non-scaling-stroke"/>`;
  const dot = h('span', { class: 'chart-dot' });

  const box = h('div', {
    class: 'chart', tabindex: '0', role: 'slider', 'aria-label': label,
    'aria-valuemin': '0', 'aria-valuemax': String(points.length - 1)
  }, svg, dot);

  let idx = initial ?? points.length - 1;
  function set(i) {
    idx = Math.max(0, Math.min(points.length - 1, i));
    const px = x(idx), py = y(points[idx].v);
    svg.querySelector('.cursor-line').setAttribute('x1', px);
    svg.querySelector('.cursor-line').setAttribute('x2', px);
    dot.style.left = `${(px / W) * 100}%`;
    dot.style.top = `${(py / H) * 100}%`;
    box.setAttribute('aria-valuenow', String(idx));
    box.setAttribute('aria-valuetext', describe(points[idx]));
    onSelect(idx);
  }
  function fromPointer(e) {
    const r = box.getBoundingClientRect();
    set(Math.round(((e.clientX - r.left) / r.width) * (points.length - 1)));
  }
  box.addEventListener('pointerdown', (e) => { fromPointer(e); box.focus({ preventScroll: true }); });
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) fromPointer(e); });
  box.addEventListener('keydown', (e) => {
    const map = { ArrowLeft: idx - 1, ArrowDown: idx - 1, ArrowRight: idx + 1, ArrowUp: idx + 1, Home: 0, End: points.length - 1, PageUp: idx + 5, PageDown: idx - 5 };
    if (e.key in map) { e.preventDefault(); set(map[e.key]); }
  });
  requestAnimationFrame(() => set(idx));
  return box;
}
