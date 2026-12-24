// SPDX-License-Identifier: AGPL-3.0-only
// The pictures of aliyah.html. They draw what js/math/aliyah.js returns and work nothing out. The US is always the first
// color and Israel the second, on every picture; each one says its numbers in words too.
import { h, money } from './shell.js';
const S = (tag, attrs = {}, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...kids); return el; };
const whole = v => money(Math.round(v));
export const short = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 999500 ? `${s}$${(a / 1e6).toFixed(a >= 9.95e6 ? 0 : 1)}M` : a >= 1000 ? `${s}$${Math.round(a / 1000)}K` : `${s}$${Math.round(a)}`; };
export const key = (us = 'US', il = 'Israel') => h('div.al-key', {}, h('span', {}, h('i.us'), us), h('span', {}, h('i.il'), il));

// rows: [{ label, us, il }]: two bars a row on one scale; a row can hold one side only
export function pairs(rows, { note = null } = {}) {
  const top = Math.max(1, ...rows.flatMap(r => [r.us ?? 0, r.il ?? 0]));
  const bar = (v, side) => (v == null ? null : h('div.al-barline', { title: `${side === 'us' ? 'US' : 'Israel'}: ${whole(v)}` }, h('div.al-lane', {}, h(`i.${side}`, { style: { width: `${Math.max(0, v) / top * 100}%` } })), h('b', {}, whole(v))));
  return h('div.al-bars', {}, rows.map(r => h('div.al-pair', {}, h('span', {}, r.label), h('div', {}, bar(r.us, 'us'), bar(r.il, 'il')))), note ? h('p.st-small.st-soft', {}, note) : null);
}

// the two piles by age, with a crosshair that follows a finger or the pointer (and the arrow keys)
export function byAge(run) {
  const W = 640, H = 360, L = 8, R = 112, T = 20, B = 34, P = run.points, most = Math.max(1000, ...P.flatMap(p => [p.stay, p.go])), mag = 10 ** Math.floor(Math.log10(most / 3)), gap0 = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => most / k <= 4.5), top = most * 1.06;
  const X = a => L + (a - run.age) / Math.max(1, run.to - run.age) * (W - L - R), Y = v => H - B - v / top * (H - T - B);
  const line = k => P.map((p, i) => `${i ? 'L' : 'M'}${X(p.age).toFixed(1)} ${Y(p[k]).toFixed(1)}`).join('');
  const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, class: 'al-chart', role: 'img', tabindex: '0', 'aria-label': `Money by age. At ${run.to}: ${whole(run.stay)} staying in the US, ${whole(run.go)} moving to Israel.` });
  for (let v = 0; v <= most; v += gap0) { svg.append(S('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'grid' })); if (v) svg.append(S('text', { x: L, y: Y(v) - 4, class: 'tick' }, short(v))); }
  const span = run.to - run.age, step = span > 25 ? 10 : 5;
  const ticks = [run.age]; for (let a = Math.ceil((run.age + step / 2) / step) * step; a < run.to - step / 2; a += step) ticks.push(a); ticks.push(run.to);
  for (const a of ticks) svg.append(S('text', { x: X(a), y: H - 8, class: 'tick', 'text-anchor': a === run.age ? 'start' : 'middle' }, a === run.age ? `Age ${a}` : String(a)));
  svg.append(S('path', { d: line('stay'), class: 'ln us' }), S('path', { d: line('go'), class: 'ln il' }));
  const ys = Y(run.stay), yg = Y(run.go), gap = Math.abs(ys - yg) < 24 ? (24 - Math.abs(ys - yg)) / 2 : 0, up = ys <= yg;
  svg.append(S('text', { x: W - R + 6, y: ys + 5 + (up ? -gap : gap), class: 'end' }, `US ${short(run.stay)}`), S('text', { x: W - R + 6, y: yg + 5 + (up ? gap : -gap), class: 'end' }, `IL ${short(run.go)}`));
  const hair = S('line', { y1: T, y2: H - B, class: 'hair' }), du = S('circle', { r: 5, class: 'dot us' }), di = S('circle', { r: 5, class: 'dot il' }), g = S('g', { visibility: 'hidden' }, hair, du, di); svg.append(g);
  const out = h('p.al-read', { 'aria-live': 'polite' }, ''); let at = P.length - 1;
  const say = (i, on = true) => { at = Math.max(0, Math.min(P.length - 1, i)); const p = P[at], x = X(p.age); hair.setAttribute('x1', x); hair.setAttribute('x2', x); du.setAttribute('cx', x); di.setAttribute('cx', x); du.setAttribute('cy', Y(p.stay)); di.setAttribute('cy', Y(p.go)); g.setAttribute('visibility', on ? 'visible' : 'hidden'); out.replaceChildren(h('b', {}, `At ${p.age}: `), `${whole(p.stay)} staying, ${whole(p.go)} moving.`); };
  const move = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; say(Math.round((x - L) / (W - L - R) * span)); };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
  svg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); say(at + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  say(P.length - 1, false);
  return h('div', {}, svg, out);
}
export const table = (heads, rows) => h('table.al-table', {}, h('thead', {}, h('tr', {}, heads.map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, rows.map(r => h(`tr${r.on ? '.on' : ''}`, {}, r.cells.map((c, i) => h(i ? 'td' : 'th', i ? {} : { scope: 'row' }, c))))));
