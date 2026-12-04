// SPDX-License-Identifier: AGPL-3.0-only
// One small line chart in SVG, for the growth and payoff curves. One series, a 2px line, a quiet grid, an optional
// dashed target line, and a hover readout for every point. The numbers come in already computed.
const NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const k of kids.flat(Infinity)) if (k != null) el.append(typeof k === 'string' ? document.createTextNode(k) : k);
  return el;
}

// xs: numbers; ys: numbers; xLabel(x) and yLabel(y) format; target: { y, label } draws a dashed line; tip(i) the
// readout.
export function lineChart({ xs, ys, xLabel, yLabel, target = null, tip, title }) {
  const W = 340,
    H = 170,
    L = 48,
    R = 10,
    T = 14,
    B = 24;
  const min = Math.min(0, ...ys),
    max = (Math.max(...ys, target?.y ?? 0) - min) * 1.05 + min || 1,
    x0 = xs[0],
    x1 = xs[xs.length - 1] || 1;
  const X = x => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R),
    Y = y => T + (1 - (y - min) / (max - min)) * (H - T - B);
  const d = xs.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join('');
  const readout = s('text', { class: 'ctip', x: W - R, y: 10, 'text-anchor': 'end' }, '');
  const dot = s('circle', { class: 'cdot', r: 4.5, cx: -10, cy: -10 });
  const band = (W - L - R) / Math.max(1, xs.length - 1);
  const show = i => {
    dot.setAttribute('cx', X(xs[i]));
    dot.setAttribute('cy', Y(ys[i]));
    readout.textContent = tip(i);
  };
  const svg = s(
    'svg',
    { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': title },
    s('title', {}, title),
    [0, 0.5, 1]
      .map(f => min + ((max - min) * f) / 1.05)
      .map(v => [
        s('line', { class: 'cgrid', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }),
        s('text', { class: 'caxis', x: L - 6, y: Y(v) + 4, 'text-anchor': 'end' }, yLabel(v)),
      ]),
    target
      ? [
          s('line', { class: 'ctarget', x1: L, x2: W - R, y1: Y(target.y), y2: Y(target.y) }),
          s('text', { class: 'caxis', x: L + 4, y: Y(target.y) - 5 }, target.label),
        ]
      : null,
    s('path', { class: 'cline', d }),
    s('text', { class: 'caxis', x: L, y: H - 6 }, xLabel(x0)),
    s('text', { class: 'caxis', x: W - R, y: H - 6, 'text-anchor': 'end' }, xLabel(x1)),
    dot,
    readout
  );
  // Hover or tap anywhere over the plot: the nearest point and its readout.
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * W;
    show(Math.max(0, Math.min(xs.length - 1, Math.round((x - L) / band))));
  });
  show(xs.length - 1);
  return svg;
}
