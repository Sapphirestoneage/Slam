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

export const btn = (label, onclick, kind = 'primary', attrs = {}) =>
  h('button', { class: `btn ${kind}`, type: 'button', onclick, ...attrs }, label);

// A chip: a big tap target with an optional second line. on: it is picked.
export const chip = (label, sub, on, onclick) =>
  h(
    'button',
    { class: `chip${on ? ' on' : ''}`, type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick },
    h('span', {}, label),
    sub ? h('small', {}, sub) : null
  );

// The "i": a round button that opens one plain line under the title.
export function info(text) {
  if (!text) return null;
  const line = h('p', { class: 'iline', hidden: true }, text);
  const b = h('button', { class: 'i', type: 'button', 'aria-label': 'What is this?', 'aria-expanded': 'false' }, 'i');
  b.onclick = () => {
    line.hidden = !line.hidden;
    b.setAttribute('aria-expanded', String(!line.hidden));
  };
  return [b, line];
}

// "Show the math", collapsed.
export const math = how =>
  how ? h('details', { class: 'math' }, h('summary', {}, 'Show the math'), h('p', {}, how)) : null;

// A stat tile: a small label, the big number, a line under it.
export const tile = (label, value, sub, how, tone = '') =>
  h(
    'div',
    { class: `tile ${tone}` },
    h('div', { class: 'label' }, label),
    h('div', { class: 'big' }, value),
    sub ? h('div', { class: 'sub' }, sub) : null,
    math(how)
  );

// Guess / Close / Exact, as a small pill.
export const status = st =>
  st && st !== 'skip'
    ? h('span', { class: `pill ${st}` }, st === 'guess' ? 'Guess' : st === 'close' ? 'Close' : 'Exact')
    : null;

// The top bar is only for moving around (Don Norman: one job per control): Back and Forward go between screens.
// Undo and Redo change your answers, so they live apart, in the bar at the bottom (historyBar).
const canForward = () => globalThis.navigation?.canGoForward ?? true;
export const bar = (title, back, right = null) =>
  h(
    'header',
    { class: 'bar' },
    h(
      'span',
      { class: 'nav' },
      back ? btn('\u2190 Back', back, 'ghost back') : null,
      canForward()
        ? btn('\u2192', () => history.forward(), 'ghost small fwd', {
            'aria-label': 'Forward',
            title: 'Forward',
          })
        : null
    ),
    h('strong', {}, title),
    h('span', { class: 'barright' }, right)
  );

// The tabs: the same five places on every screen after onboarding, with the one you are on marked. On a phone they
// sit at the bottom, under the thumb; on a wide screen they are a rail down the left side (see shell.css).
// Each tab: where it goes, its name, and its icon as one line drawing (the "d" of an SVG path on a 24 by 24 grid).
export const TABS = [
  ['plan', 'Today', 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z'],
  ['path', 'Path', 'M3 20h5v-5h5v-5h5V5h3'],
  [
    'sims',
    'What if',
    'M4 7h9m5 0h2M4 17h2m5 0h9M13 7a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M6 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  ],
  ['skills', 'Learn', 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2c2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v14'],
  ['menu', 'Tools', 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z'],
];
const SVG = 'http://www.w3.org/2000/svg';
export function icon(d) {
  const svg = document.createElementNS(SVG, 'svg'),
    line = document.createElementNS(SVG, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  line.setAttribute('d', d);
  svg.append(line);
  return svg;
}
export const tabs = (on, go) =>
  h(
    'nav',
    { class: 'tabbar', 'aria-label': 'Main' },
    h('strong', { class: 'brand' }, 'SLAM'),
    TABS.map(([to, label, d]) =>
      h(
        'button',
        {
          type: 'button',
          class: on === to ? 'on' : '',
          'aria-current': on === to ? 'page' : null,
          onclick: () => {
            document.querySelector('.toast')?.remove();
            go(to);
          },
        },
        icon(d),
        h('span', {}, label)
      )
    )
  );

// Wide enough for the desk layout: the rail on the left and cards side by side.
export const WIDE = '(min-width: 1100px)';
export const isWide = () => globalThis.matchMedia?.(WIDE).matches ?? false;

// Undo and Redo, labeled with what they would change, fixed at the bottom of the screen.
export function historyBar(st) {
  document.querySelector('.histbar')?.remove();
  // The reveal is a moment, not a workspace: nothing covers its button.
  if (/^#\/reveal/.test(location.hash)) {
    document.querySelector('.toast')?.remove();
    return;
  }
  // One-tap questions go back with Back; Undo lives where there is real editing (the plan and the list pages).
  if (/^#\/(q\/(?!debts|accounts)|sims|skills|menu|statements)/.test(location.hash)) return;
  const u = st.undoLabel(),
    r = st.redoLabel();
  if (!u && !r) return;
  document.body.append(
    h(
      'div',
      { class: 'histbar' },
      u ? btn(`\u21B6 Undo: ${u}`, st.undo, 'ghost small', { title: 'Undo (Ctrl+Z)' }) : null,
      r ? btn(`\u21B7 Redo: ${r}`, st.redo, 'ghost small', { title: 'Redo (Ctrl+Shift+Z)' }) : null
    )
  );
}

// A toast at the bottom: what just happened, with an Undo button for 10 seconds.
let toastTimer = null;
export function toast(msg, undo, label = 'Undo') {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const t = h(
    'div',
    { class: 'toast', role: 'status' },
    h('span', {}, msg),
    undo
      ? btn(
          label,
          () => {
            t.remove();
            undo();
          },
          'ghost small'
        )
      : null
  );
  document.body.append(t);
  toastTimer = setTimeout(() => t.remove(), 10000);
}

// A data file kept as a classic script by the game (it sets one global): load it once, when first needed.
const loaded = {};
export const loadGlobal = (src, name) =>
  (loaded[src] ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => ok(window[name]);
    s.onerror = no;
    document.head.append(s);
  }));

export function mount(root, ...kids) {
  const list = kids.flat();
  root.replaceChildren(...list);
  // The page makes room for the tabs (bottom on a phone, left on a wide screen) only on screens that have them.
  document.body.classList.toggle(
    'tabbed',
    list.some(k => k?.classList?.contains('tabbar'))
  );
  window.scrollTo?.(0, 0);
}

// Hand the person a file made on this device (a sheet of their plan).
export function download(name, text, type = 'text/csv') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  URL.revokeObjectURL(a.href);
}
