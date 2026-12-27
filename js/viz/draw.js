// SPDX-License-Identifier: AGPL-3.0-only
// Draws the charts of the chart tools: lines, a paycheck splitting, blocks of hours, and years above or below a line.
// SVG drawn at the size it is shown, so the words stay the same size on a phone. Colors are written in, so the
// picture for sharing (js/viz/page.js) looks the same.
import { usd, short, C } from './tools.js';
const NS = 'http://www.w3.org/2000/svg', INK = '#ffffff', PALE = '#c3cbf2', GRID = '#26317a';
export const s = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text != null) n.textContent = text; return n; };
const words = (x, y, t, a = {}) => s('text', { x, y, fill: PALE, 'font-size': 13, 'font-family': 'Schibsted Grotesk, system-ui, sans-serif', ...a }, t);
const nice = top => { const p = 10 ** Math.floor(Math.log10(top || 1)); return [1, 1.5, 2, 3, 4, 5, 7.5, 10].map(k => k * p).find(k => k >= top) ?? top; };

export function draw(box, chart, { width = box.clientWidth, height = width < 520 ? 216 : 380 } = {}) {
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, width, height, 'aria-hidden': 'true' });
  box.replaceChildren(svg);
  if (chart) ({ lines, flow, blocks, split })[chart.type](svg, chart, width, height, box);
  return svg;
}

function lines(svg, c, W, H, box) {
  const L = 50, R = 12, T = 14, B = 28, n = Math.max(2, ...c.series.map(q => q.values.length));
  const top = nice(Math.max(1, c.mark?.value ?? 0, ...c.series.flatMap(q => q.values))), x = i => L + (W - L - R) * i / (n - 1), y = v => H - B - (H - T - B) * Math.max(0, v) / top;
  for (const k of [0, 0.5, 1]) svg.append(s('line', { x1: L, x2: W - R, y1: y(top * k), y2: y(top * k), stroke: GRID }), words(L - 8, y(top * k) + 4, short(top * k), { 'text-anchor': 'end', 'data-money': 1 }));
  const path = q => q.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const down = q => `${path(q)}L${x(q.values.length - 1).toFixed(1)},${y(0)}L${x(0)},${y(0)}Z`;
  if (c.fill) for (const q of c.series) svg.append(s('path', { d: down(q), fill: q.color, opacity: 0.32 }));
  if (c.gap) { const [a, b] = c.series; svg.append(s('path', { d: `${path(a)}${[...b.values].map((v, i) => [v, i]).reverse().map(([v, i]) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}Z`, fill: a.color, opacity: 0.28 })); }
  if (c.mark) svg.append(s('line', { x1: L, x2: W - R, y1: y(c.mark.value), y2: y(c.mark.value), stroke: C.gold, 'stroke-width': 2.5, 'stroke-dasharray': '7 6' }), words(L + 8, y(c.mark.value) + 18, c.mark.name, { fill: C.gold, 'font-weight': 600 }));
  for (const q of c.series) svg.append(s('path', { d: path(q), fill: 'none', stroke: q.color, 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  svg.append(words(L, H - 8, c.x(0)), words(W - R, H - 8, c.x(n - 1), { 'text-anchor': 'end' }));
  // Slide a finger or the mouse along the chart: the amounts at that point show in the key.
  const hair = s('line', { y1: T, y2: H - B, stroke: INK, 'stroke-width': 1.5, visibility: 'hidden' }), dots = c.series.map(q => s('circle', { r: 6, fill: q.color, stroke: '#080d3f', 'stroke-width': 2, visibility: 'hidden' }));
  svg.append(hair, ...dots);
  const key = document.createElement('div'); key.className = 'vz-key';
  const show = i => { key.replaceChildren(Object.assign(document.createElement('b'), { textContent: c.x(i) }), ...c.series.map(q => { const k = document.createElement('span'), dot = document.createElement('i'); dot.style.background = q.color; k.append(dot, `${q.name}: ${usd(q.values[Math.min(i, q.values.length - 1)])}`); return k; })); };
  show(n - 1); box.append(key);
  const move = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) * W / r.width - L) / (W - L - R) * (n - 1)))); hair.setAttribute('visibility', 'visible'); hair.setAttribute('x1', x(i)); hair.setAttribute('x2', x(i)); c.series.forEach((q, k) => { const on = i < q.values.length; dots[k].setAttribute('visibility', on ? 'visible' : 'hidden'); if (on) { dots[k].setAttribute('cx', x(i)); dots[k].setAttribute('cy', y(q.values[i])); } }); show(i); };
  const off = () => { for (const d of [hair, ...dots]) d.setAttribute('visibility', 'hidden'); show(n - 1); };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', off);
}

function flow(svg, c, W, H) {
  const to = c.to.filter(t => t.value > 0), sum = to.reduce((a, t) => a + t.value, 0), all = Math.max(c.pay, sum), gap = 10, T = 8, room = H - 2 * T - gap * Math.max(0, to.length - 1), k = room / all;
  const x0 = 14, x1 = W - (W < 520 ? 148 : 220), payH = c.pay * k, from = (H - Math.max(payH, sum * k)) / 2; let a = from, b = T + (H - 2 * T - sum * k - gap * (to.length - 1)) / 2;
  svg.append(s('rect', { x: 0, y: from, width: x0, height: payH, rx: 3, fill: INK }));
  if (sum > c.pay) svg.append(s('rect', { x: 0, y: from + payH, width: x0, height: (sum - c.pay) * k, fill: 'none', stroke: C.gold, 'stroke-width': 2, 'stroke-dasharray': '4 4' }));
  for (const t of to) {
    const h = Math.max(2, t.value * k), m = (x0 + x1) / 2;
    svg.append(s('path', { d: `M${x0},${a}C${m},${a} ${m},${b} ${x1},${b}L${x1},${b + h}C${m},${b + h} ${m},${a + h} ${x0},${a + h}Z`, fill: t.color, opacity: 0.6 }), s('rect', { x: x1, y: b, width: 8, height: h, rx: 2, fill: t.color }));
    const mid = b + h / 2;
    if (h > 30) svg.append(words(x1 + 16, mid - 3, t.name, { fill: INK, 'font-weight': 600 }), words(x1 + 16, mid + 14, usd(t.value), { 'data-money': 1 }));
    else svg.append(words(x1 + 16, mid + 4, t.name, { fill: INK, 'font-weight': 600, 'font-size': 12 }), words(W < 520 ? W - 2 : x1 + 180, mid + 4, usd(t.value), { 'text-anchor': 'end', 'font-size': 12, 'data-money': 1 }));
    a += h; b += h + gap;
  }
}

function blocks(svg, c, W, H) {
  // One block an hour, a column of blocks a work day; past 160 hours, one block a day in weeks of five.
  const byDay = c.hours > 160, n = byDay ? c.hours / c.day : c.hours, tall = byDay ? 5 : Math.max(1, Math.round(c.day)), cols = Math.ceil(n / tall), most = 260;
  const show = Math.min(cols, most), size = Math.min(46, (W - 4) / show, (H - 34) / tall), pad = size > 10 ? 3 : 1, left = (W - show * size) / 2, topY = (H - 30 - tall * size) / 2;
  for (let i = 0; i < Math.ceil(n) && Math.floor(i / tall) < most; i++) {
    const part = Math.min(1, n - i), cx = left + Math.floor(i / tall) * size, cy = topY + (i % tall) * size;
    svg.append(s('rect', { x: cx + pad / 2, y: cy + pad / 2, width: Math.max(1, size - pad), height: Math.max(1, size - pad), rx: Math.min(6, size / 5), fill: C.rose, opacity: 0.2 }), s('rect', { x: cx + pad / 2, y: cy + pad / 2, width: Math.max(0.5, (size - pad) * part), height: Math.max(1, size - pad), rx: Math.min(6, size / 5), fill: Math.floor(i / tall) % 2 ? C.rose : C.violet }));
  }
  const d = c.hours / c.day;
  svg.append(words(W / 2, H - 8, byDay ? `Each block is a work day. ${Math.round(d).toLocaleString('en-US')} days, or ${(d / 5).toFixed(1)} weeks.` : `Each block is an hour. Each column is a work day (${+c.day.toFixed(1)} hours).`, { 'text-anchor': 'middle' }));
}

function split(svg, c, W, H, box) {
  const L = 6, R = 6, T = 26, B = 26, top = Math.max(1, ...c.rows.map(r => Math.abs(r.value))), hi = Math.max(0, ...c.rows.map(r => r.value)), lo = Math.min(0, ...c.rows.map(r => r.value)), k = (H - T - B) / ((hi - lo) || top), zero = T + hi * k, w = (W - L - R) / c.rows.length;
  c.rows.forEach((r, i) => svg.append(s('rect', { x: L + i * w, y: r.value >= 0 ? zero - r.value * k : zero, width: Math.max(1, w - (w > 4 ? 1 : 0.4)), height: Math.max(0.6, Math.abs(r.value) * k), fill: r.value >= 0 ? C.mint : C.rose })));
  svg.append(s('line', { x1: L, x2: W - R, y1: zero, y2: zero, stroke: INK }), words(L, 15, c.up, { fill: C.mint, 'font-weight': 600 }), words(L, H - B + 2, c.down, { fill: C.rose, 'font-weight': 600 }), words(L, H - 6, c.rows[0].x), words(W - R, H - 6, c.rows[c.rows.length - 1].x, { 'text-anchor': 'end' }));
  const key = document.createElement('div'); key.className = 'vz-key'; key.textContent = 'Slide along the bars to see a year.'; box.append(key);
  const hair = s('line', { y1: T, y2: H - B, stroke: INK, 'stroke-width': 1.5, visibility: 'hidden' }); svg.append(hair);
  const move = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(c.rows.length - 1, Math.floor(((e.clientX - r.left) * W / r.width - L) / w))), q = c.rows[i], x = L + (i + 0.5) * w; hair.setAttribute('visibility', 'visible'); hair.setAttribute('x1', x); hair.setAttribute('x2', x); key.textContent = `Start in ${q.x}: ${q.value >= 0 ? 'all at once' : 'bit by bit'} ahead by ${usd(Math.abs(q.value))}`; };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
}
