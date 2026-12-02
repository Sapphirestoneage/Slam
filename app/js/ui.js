// SPDX-License-Identifier: AGPL-3.0-only
// The UI kit: every screen is built from these few parts, so there is one button, one chip, one "i", one card.

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
  return el;
}

export const btn = (label, onclick, kind = 'primary', attrs = {}) => h('button', { class: `btn ${kind}`, type: 'button', onclick, ...attrs }, label);

// A chip: a big tap target with an optional second line. on: it is picked.
export const chip = (label, sub, on, onclick) =>
  h('button', { class: `chip${on ? ' on' : ''}`, type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick }, h('span', {}, label), sub ? h('small', {}, sub) : null);

// The "i": a round button that opens one plain line under the title.
export function info(text) {
  if (!text) return null;
  const line = h('p', { class: 'iline', hidden: true }, text);
  const b = h('button', { class: 'i', type: 'button', 'aria-label': 'What is this?', 'aria-expanded': 'false' }, 'i');
  b.onclick = () => { line.hidden = !line.hidden; b.setAttribute('aria-expanded', String(!line.hidden)); };
  return [b, line];
}

// "Show the math", collapsed.
export const math = how => (how ? h('details', { class: 'math' }, h('summary', {}, 'Show the math'), h('p', {}, how)) : null);

// A stat tile: a small label, the big number, a line under it.
export const tile = (label, value, sub, how, tone = '') =>
  h('div', { class: `tile ${tone}` }, h('div', { class: 'label' }, label), h('div', { class: 'big' }, value), sub ? h('div', { class: 'sub' }, sub) : null, math(how));

// Guess / Close / Exact, as a small pill.
export const status = st => (st && st !== 'skip' ? h('span', { class: `pill ${st}` }, st === 'guess' ? 'Guess' : st === 'close' ? 'Close' : 'Exact') : null);

// The top bar: a visible Back button, a title, undo and redo, and an optional right-side button.
let hist = null;
export const useHistory = x => { hist = x; };
const undoRedo = () => (hist ? h('span', { class: 'ur' },
  h('button', { type: 'button', class: 'btn ghost small', 'aria-label': 'Undo', title: 'Undo (Ctrl+Z)', disabled: hist.canUndo() ? null : true, onclick: hist.undo }, '\u21B6'),
  h('button', { type: 'button', class: 'btn ghost small', 'aria-label': 'Redo', title: 'Redo (Ctrl+Shift+Z)', disabled: hist.canRedo() ? null : true, onclick: hist.redo }, '\u21B7')) : null);
export const bar = (title, back, right = null) =>
  h('header', { class: 'bar' }, back ? btn('Back', back, 'ghost back') : h('span'), h('strong', {}, title), h('span', { class: 'barright' }, undoRedo(), right));

// A toast at the bottom: what just happened, with an Undo button for 10 seconds.
let toastTimer = null;
export function toast(msg, undo, label = 'Undo') {
  document.querySelector('.toast')?.remove(); clearTimeout(toastTimer);
  const t = h('div', { class: 'toast', role: 'status' }, h('span', {}, msg), undo ? btn(label, () => { t.remove(); undo(); }, 'ghost small') : null);
  document.body.append(t);
  toastTimer = setTimeout(() => t.remove(), 10000);
}

export function mount(root, ...kids) { root.replaceChildren(...kids.flat()); window.scrollTo?.(0, 0); }
