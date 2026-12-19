// SPDX-License-Identifier: AGPL-3.0-only
// One clear chart for an answer: bars (a few amounts side by side, with an optional line to compare against) or lines
// (an amount over the years). Plain HTML and SVG, no library, redrawn while typing. The sizes are worked out by two
// pure functions (barsOf, lineOf) so they can be tested; the rest only draws them.
// Colors come from the page's tokens: the accent for the main series, mint for the second, and never an alarm color.
const NS = 'http://www.w3.org/2000/svg';
export const TONES = { main: 'var(--link, var(--primary))', second: 'var(--good)', soft: 'var(--border-input)' };

// bars: [{ label, value, text, tone }]; mark: { value, label }. Returns each bar's width as a share of the widest thing.
export function barsOf(items, mark = null) {
  const top = Math.max(0, ...items.map(i => Math.abs(i.value) || 0), mark ? Math.abs(mark.value) || 0 : 0) || 1;
  return { top, bars: items.map(i => ({ ...i, share: Math.max(0, Math.min(1, (Math.abs(i.value) || 0) / top)) })), mark: mark ? { ...mark, share: Math.min(1, Math.abs(mark.value) / top) } : null };
}
// series: [{ name, points: [numbers], tone }]. Returns "x,y x,y" strings in a w by h box (y down), sharing one scale.
export function lineOf(series, w = 320, h = 140, pad = 6) {
  const top = Math.max(1, ...series.flatMap(s => s.points.map(p => p || 0))), n = Math.max(2, ...series.map(s => s.points.length));
  const x = i => pad + (w - 2 * pad) * i / (n - 1), y = v => h - pad - (h - 2 * pad) * Math.max(0, v || 0) / top;
  return { top, n, lines: series.map(s => ({ ...s, d: s.points.map((p, i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' '), end: { x: x(s.points.length - 1), y: y(s.points[s.points.length - 1]) } })) };
}

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const svg = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };

// chart: { kind: 'bars', items, mark, caption } or { kind: 'line', series, from, to, caption }. Returns a <figure>.
export function chartEl(chart) {
  if (!chart) return null;
  const fig = el('figure', 'sc-chart');
  if (chart.kind === 'bars') {
    const B = barsOf(chart.items, chart.mark), box = el('div', 'sc-bars');
    for (const b of B.bars) {
      const row = el('div', 'sc-bar'), track = el('div', 'sc-track'), fill = el('div', 'sc-fill');
      fill.style.width = `${(b.share * 100).toFixed(1)}%`; fill.style.background = TONES[b.tone] ?? TONES.main;
      track.append(fill);
      if (B.mark) { const m = el('div', 'sc-mark'); m.style.left = `${(B.mark.share * 100).toFixed(1)}%`; track.append(m); }
      row.append(el('div', 'sc-label', b.label), track, el('div', 'sc-value', b.text));
      box.append(row);
    }
    fig.append(box);
    if (B.mark) fig.append(el('div', 'sc-key', `The line: ${B.mark.label}`));
    fig.setAttribute('role', 'img'); fig.setAttribute('aria-label', `${chart.caption ?? 'Chart'}. ${chart.items.map(i => `${i.label}: ${i.text}`).join('. ')}${B.mark ? `. ${B.mark.label}` : ''}`);
  } else {
    const W = 320, H = 140, L = lineOf(chart.series, W, H), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sc-line', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    s.append(svg('line', { x1: 6, y1: H - 6, x2: W - 6, y2: H - 6, stroke: 'var(--border-input)', 'stroke-width': 1 }));
    for (const l of L.lines) s.append(svg('polyline', { points: l.d, fill: 'none', stroke: TONES[l.tone] ?? TONES.main, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', ...(l.dash ? { 'stroke-dasharray': '6 6' } : {}) }));
    const ends = el('div', 'sc-ends'); ends.append(el('span', '', chart.from ?? ''), el('span', '', chart.to ?? ''));
    const key = el('div', 'sc-legend');
    for (const l of L.lines) { const k = el('span', 'sc-leg'), dot = el('i'); dot.style.background = TONES[l.tone] ?? TONES.main; k.append(dot, `${l.name}${l.text ? `: ${l.text}` : ''}`); key.append(k); }
    fig.append(s, ends, key);
    fig.setAttribute('role', 'img'); fig.setAttribute('aria-label', `${chart.caption ?? 'Chart'}. ${chart.series.map(l => `${l.name}${l.text ? `: ${l.text}` : ''}`).join('. ')}`);
  }
  if (chart.caption) fig.append(el('figcaption', 'sc-cap', chart.caption));
  return fig;
}
