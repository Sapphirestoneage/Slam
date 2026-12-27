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

// cap (optional): the highest value the chart shows; a line that passes it runs along the top. top: the axis reaches it.
// ys2 (optional): a second series on the same axis, drawn dashed; names: [first, second] for the legend.
// xs: numbers; ys: numbers; xLabel(x) and yLabel(y) format; target: { y, label } draws a dashed line; tip(i) the
// readout. marks (optional): [{ x, y, n }] a numbered ring on the line (the screen lists what each number is). A
// series may end early: a null is not drawn.
export function lineChart(o) {
  const { xs, ys, ys2 = null, names = null, cap = null, xLabel, yLabel, target = null, tip, title, marks = [] } = o;
  const W = 340,
    H = 170,
    L = 48,
    R = 10,
    T = 14,
    B = 24;
  const min = Math.min(0, ...ys),
    top = Math.max(...ys, ...(ys2 ?? []), target?.y ?? 0, o.top ?? 0), // a null counts as 0 here
    max = (Math.min(top, cap ?? top) - min) * 1.05 + min || 1,
    x0 = xs[0],
    x1 = xs[xs.length - 1] || 1;
  const X = x => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R),
    Y = y => T + (1 - (Math.min(y, max) - min) / (max - min)) * (H - T - B);
  const pathOf = vals =>
    xs
      .map((x, i) => (vals[i] == null ? '' : `${X(x).toFixed(1)},${Y(vals[i]).toFixed(1)}`))
      .filter(Boolean)
      .map((pt, i) => `${i ? 'L' : 'M'}${pt}`)
      .join('');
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
    o.capSay ? s('text', { class: 'caxis', x: W - R, y: T + 12, 'text-anchor': 'end' }, o.capSay) : null,
    ys2 ? s('path', { class: 'cline second', d: pathOf(ys2) }) : null,
    s('path', { class: 'cline', d: pathOf(ys) }),
    // Two marks at one place, or too close to tell apart: the later one sits above the first.
    marks.map((m, i) => {
      const cy = Math.max(8, Y(m.y) - 15 * marks.slice(0, i).filter(o => Math.abs(X(o.x) - X(m.x)) < 15).length);
      return [
        s('circle', { class: 'cmark', r: 7, cx: X(m.x), cy }),
        s('text', { class: 'cmarkn', x: X(m.x), y: cy + 3.5, 'text-anchor': 'middle' }, String(m.n)),
      ];
    }),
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
  if (!ys2 || !names) return svg;
  // Two series: a legend says which line is which (solid and dashed, so it never depends on color).
  const wrap = document.createElement('div'),
    legend = document.createElement('div');
  legend.className = 'clegend';
  // Built as elements, so a name is always shown as words and never read as HTML.
  names.slice(0, 2).forEach((name, i) => {
    const item = document.createElement('span'),
      mark = document.createElement('i');
    if (i) mark.className = 'second';
    item.append(mark, name);
    legend.append(item);
  });
  wrap.append(svg, legend);
  return wrap;
}

// About 26 characters of the small type fit beside a block. Longer: squeezed to the room there is.
const fit = text => (text.length > 26 ? { textLength: 136, lengthAdjust: 'spacingAndGlyphs' } : {});

// Where money goes, as a flow: one block on the left (what comes in), a block for each place it goes on the right,
// and a ribbon between them as thick as the amount. Every block carries its name and amount in words.
export function flowChart({ title, from, total, outs, fmt }) {
  const W = 340,
    GAP = 6,
    H = Math.max(150, outs.length * 30),
    all =
      Math.max(
        total,
        outs.reduce((sum, o) => sum + o.amt, 0)
      ) || 1,
    scale = (H - GAP * (outs.length - 1)) / all;
  let y = 0,
    yl = 0;
  const parts = outs.map((o, i) => {
    const ht = Math.max(2, o.amt * scale),
      a = yl,
      b = y;
    yl += o.amt * scale;
    y += ht + GAP;
    return [
      s('path', {
        class: `skband ${i % 2 ? 'second' : ''}`,
        d: `M70,${a}C150,${a} 150,${b} 190,${b}V${b + ht}C150,${b + ht} 150,${a + o.amt * scale} 70,${a + o.amt * scale}Z`,
      }),
      s('rect', { class: 'sknode', x: 190, y: b, width: 6, height: ht }),
      // A long name with its amount is drawn a little narrower so it ends inside the chart.
      s(
        'text',
        { class: 'caxis', x: 200, y: b + Math.min(ht, 24) / 2 + 4, ...fit(`${o.label} ${fmt(o.amt)}`) },
        `${o.label} ${fmt(o.amt)}`
      ),
    ];
  });
  return s(
    'svg',
    { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': title },
    s('title', {}, title),
    s('rect', { class: 'sknode', x: 64, y: 0, width: 6, height: Math.max(2, yl) }),
    s('text', { class: 'caxis', x: 60, y: 12, 'text-anchor': 'end' }, from),
    s('text', { class: 'caxis', x: 60, y: 26, 'text-anchor': 'end' }, fmt(total)),
    parts
  );
}
