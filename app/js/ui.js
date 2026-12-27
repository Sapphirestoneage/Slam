// SPDX-License-Identifier: AGPL-3.0-only
// The UI kit: every screen is built from these few parts, so there is one button, one chip, one "i", one card.
import { PLACES, placeOf } from './places.js?v=2290ca62';
import { keepSpot } from './still.js?v=2290ca62';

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
// A row of taps with its name for a screen reader, and a list of lines [label, value].
export const taps = (label, kids, cls = 'wrap') =>
  h('div', { class: `chips ${cls}`, role: 'group', 'aria-label': label }, kids);
export const stmt = lines =>
  h(
    'ul',
    { class: 'list stmt' },
    lines.map(([label, v]) => h('li', {}, h('span', {}, label), h('strong', {}, v)))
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

// A stat tile: a small label, the big number, a line under it, and at most one button (act).
export const tile = (label, value, sub, how, tone = '', act = null) =>
  h(
    'div',
    { class: `tile ${tone}` },
    h('div', { class: 'label' }, label),
    h('div', { class: 'big' }, value),
    sub ? h('div', { class: 'sub' }, sub) : null,
    act,
    math(how)
  );

// Guess / Close / Exact, as a small pill.
export const status = st =>
  st && st !== 'skip'
    ? h('span', { class: `pill ${st}` }, st === 'guess' ? 'Guess' : st === 'close' ? 'Close' : 'Exact')
    : null;

// The top bar is only for moving around (Don Norman: one job per control): Back and Forward go between screens.
// Undo and Redo change your answers, so they live apart, in a row of their own under it (historyBar).
const canForward = () => globalThis.navigation?.canGoForward ?? true;
export const bar = (title, back, right = null) =>
  h(
    'header',
    { class: 'bar' },
    h(
      'span',
      { class: 'nav' },
      menuBtn(),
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

// The layout is the L of ticket 28, the same on every device: "your stuff" down the left and "things to do" along the
// bottom. On a wide screen the L is always there (the rail and the row under the page). On a phone it waits behind the
// Menu button (three bars, top left) and comes out over the page; a phone has no bar at the bottom.
// Each line: where it goes (a screen, a link, or print) and its name. Everything that is not in the two arms of the L
// (Learn, Profile, the other tools) is in "More", closed until tapped.
// What the menu holds beyond the five places (places.js): help, the coach, and the small print.
export const MENU = {
  open: [
    [
      `mailto:stresslessaboutmoney@gmail.com?subject=${encodeURIComponent('Can we look at my SLAM plan together?')}`,
      'Talk it through with a coach',
    ],
    ['../game/privacy.html', 'What is kept, and how to delete it'],
    ['../game/', 'The original SLAM the Game'],
  ],
  foot: [
    ['https://github.com/Sapphirestoneage/Slam', 'SLAM is free and open source: see the code'],
    ['mailto:stresslessaboutmoney@gmail.com', 'Questions: stresslessaboutmoney@gmail.com'],
  ],
};
// Who is looking: main.js sets it once the account is known. { revealed, coach, admin }
export const nav = { who: () => ({}) };
const goTo = to => {
  location.hash = `#/${to}`;
};
// Back from a screen opened out of the menu: to where the person was, or Today when there is nowhere to go back to.
export const back = () => (history.length > 1 ? history.back() : goTo('plan'));
let SIMS = null;
let BEATS = null;
let AGENT = null;
export const loadSuggest = async () => (AGENT ??= await (await fetch('data/suggest.json?v=2290ca62')).json());
export const loadBeats = async () => (BEATS ??= await (await fetch('data/heartbeat.json?v=2290ca62')).json());
export const loadSims = async () => (SIMS ??= (await (await fetch('data/sims.json?v=2290ca62')).json()).sims);
// The parts of the L. side: Today, "your stuff", then More and the coach's group, closed until tapped. todo: "things
// to do", the arm along the bottom. leave(to): what a tap on a line does.
function menuParts(leave) {
  const who = nav.who(),
    here = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  const line = ([to, name]) =>
    /[.:]/.test(to)
      ? // Another page of the site (privacy, the Game) opens beside the plan, so the plan is never left behind.
        h('a', { href: to, ...(to.startsWith('../') ? { target: '_blank', rel: 'noopener' } : {}) }, name)
      : h(
          'button',
          {
            type: 'button',
            class: here === to ? 'on' : '',
            'aria-current': here === to ? 'page' : null,
            onclick: () => leave(to),
          },
          name
        );
  const group = (name, kids) =>
    h('details', { class: 'mgroup' }, h('summary', {}, name), h('div', { class: 'mlist' }, kids));
  return {
    side: [
      // The five places, each with its screens. The place you are in is open.
      who.open
        ? PLACES.map(x =>
            x.lines.length
              ? h(
                  'details',
                  { class: 'mgroup', open: placeOf(here) === x.id || null },
                  h('summary', {}, x.name),
                  h('div', { class: 'mlist' }, [[x.id, `All of ${x.name}`], ...x.lines].map(line))
                )
              : h('div', { class: 'mlist home' }, line([x.id, x.name]))
          )
        : null,
      group('Help', MENU.open.map(line)),
      who.coach
        ? group(
            who.admin ? 'Coach and admin' : 'Coach',
            [
              ['coach', who.admin ? 'Everyone\u2019s plans, and where people stop' : 'My clients'],
              ...(who.admin
                ? [
                    ['editor', 'The questions'],
                    ['../game/admin.html', 'Admin page'],
                  ]
                : []),
            ].map(line)
          )
        : null,
      h('p', { class: 'mfoot' }, MENU.foot.map(line)),
    ],
  };
}
// The Menu button: three bars and the word, top left of every screen on a phone. It brings the L out over the page:
// the left arm in a panel, the bottom arm along the bottom. A tap outside, Close, Esc or Back closes it (opening adds
// one step to the history, so Back has something to undo).
let panel = null;
function openMenu() {
  if (panel) return;
  const shut = () => {
    panel?.remove();
    panel = null;
    removeEventListener('popstate', shut);
    removeEventListener('keydown', esc);
    document.querySelector('.menubtn')?.setAttribute('aria-expanded', 'false');
  };
  const close = () => (history.state?.menu ? history.back() : shut());
  const esc = e => e.key === 'Escape' && close();
  // Leave for another screen only once the menu step is off the history, so Back never lands on a closed menu.
  const leave = to => {
    addEventListener('popstate', () => (typeof to === 'function' ? to() : goTo(to)), { once: true });
    close();
  };
  history.pushState({ menu: true }, '');
  addEventListener('popstate', shut);
  addEventListener('keydown', esc);
  const parts = menuParts(leave);
  panel = h(
    'div',
    { class: 'drawer', role: 'dialog', 'aria-label': 'Menu', onclick: e => e.target === panel && close() },
    h(
      'nav',
      { class: 'panel', 'aria-label': 'Your stuff, and more' },
      h('div', { class: 'phead' }, h('strong', {}, 'Menu'), btn('Close', close, 'ghost small')),
      parts.side
    )
  );
  document.body.append(panel);
  document.querySelector('.menubtn')?.setAttribute('aria-expanded', 'true');
  panel.querySelector('button')?.focus();
}
// Hidden on the front door. From the first question on it is there, so a person can jump ahead to any stage.
const menuBtn = () =>
  nav.who().open
    ? h(
        'button',
        {
          class: 'btn ghost small menubtn',
          type: 'button',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'false',
          onclick: openMenu,
        },
        icon('M4 6h16M4 12h16M4 18h16'),
        'Menu'
      )
    : null;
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
// The L on a wide screen: the rail down the left and "things to do" along the bottom (shell.css). On a phone the
// rail is not drawn; the Menu button brings the same L out.
export function rail(go) {
  const parts = menuParts(to => {
    document.querySelector('.toast')?.remove();
    typeof to === 'function' ? to() : go(to);
  });
  return h('nav', { class: 'rail', 'aria-label': 'Main' }, h('strong', { class: 'brand' }, 'SLAM'), parts.side);
}

// Wide enough for the desk layout: the rail on the left and cards side by side.
export const WIDE = '(min-width: 1100px)';
export const isWide = () => globalThis.matchMedia?.(WIDE).matches ?? false;

// Undo and Redo, labeled with what they would change: a row of the top bar. It is part of the page's frame, with room
// of its own, so it never lies over a label, a field or a button wherever the page is scrolled.
export function historyBar(st) {
  document.querySelector('.histbar')?.remove();
  // The reveal is a moment, not a workspace: nothing covers its button.
  if (/^#\/reveal/.test(location.hash)) {
    document.querySelector('.toast')?.remove();
    return;
  }
  // One-tap questions go back with Back; Undo lives where there is real editing (the plan and the list pages).
  if (/^#\/(q\/(?!debts|accounts)|sims|skills|menu|statements|signin)/.test(location.hash)) return;
  // An answer to a question carries no label ("last change"). Undo for it shows only on the list pages, where the
  // editing happens: on the plan it would sit over the first thing to do and undo an answer nobody is looking at.
  const plain = st.undoLabel() === 'last change' && !/^#\/q\//.test(location.hash),
    u = plain ? null : st.undoLabel(),
    r = st.redoLabel();
  if (!u && !r) return;
  (document.querySelector('header.bar') ?? document.body).append(
    h(
      'div',
      { class: 'histbar' },
      u ? btn(`\u21B6 Undo: ${u}`, st.undo, 'ghost small', { title: 'Undo (Ctrl+Z)' }) : null,
      r ? btn(`\u21B7 Redo: ${r}`, st.redo, 'ghost small', { title: 'Redo (Ctrl+Shift+Z)' }) : null
    )
  );
  return [u, r];
}
// A named change is said once: by the Undo bar where it shows ("Undo: Done: ..."), and by a toast only on the screens
// that have no Undo bar. Said twice, the two sat over the next thing to do (DESIGN.md, repeat offender 4).
export const say = (st, label) =>
  (historyBar(st) ?? []).some(x => x && label.endsWith(x)) ? document.querySelector('.toast')?.remove() : toast(label);

// A toast at the bottom: what just happened. With an Undo button it stays 10 seconds; words alone, 6. A tap on the
// words puts it away.
let toastTimer = null;
export function toast(msg, undo, label = 'Undo') {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const t = h(
    'div',
    { class: 'toast', role: 'status' },
    h('span', { onclick: () => t.remove() }, msg),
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
  t.at = Date.now(); // it leaves with the page it was said on (still.js)
  document.body.append(t);
  toastTimer = setTimeout(() => t.remove(), undo ? 10000 : 6000);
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

// A row with one button (a slim card, a line of an amount, the step line on Today): a tap anywhere on the row does
// what the button does. The button stays, so the row still says what a tap will do.
globalThis.document?.addEventListener('click', e => {
  const t = e.target;
  if (!(t instanceof Element) || t.closest('button, a, input, select, textarea, label, summary')) return;
  const only = t.closest('.card.slim, .skill, .steprow')?.querySelectorAll('button, a.btn');
  if (only?.length === 1 && !only[0].disabled) only[0].click();
});

// The bar along the bottom of a phone: the five places, the one you are in marked. Not on a question, the reveal or
// the front door (one thing to do there), and not on a wide screen, where the rail holds the same five.
const NO_BAR = /^(q\/|reveal|start|signin|$)/;
function placeBar() {
  const here = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (!nav.who().open || NO_BAR.test(here)) return null;
  const on = placeOf(here.split('/')[0]);
  return h(
    'nav',
    { class: 'placebar', 'aria-label': 'The five places' },
    PLACES.map(x =>
      h(
        'button',
        {
          type: 'button',
          class: on === x.id ? 'on' : '',
          'aria-current': on === x.id ? 'page' : null,
          onclick: () => goTo(x.id),
        },
        icon(x.icon),
        h('span', {}, x.name)
      )
    )
  );
}

// The one thing every screen shows while it waits: three quiet bars where the content will be.
export const loading = () =>
  h('div', { class: 'skeleton', role: 'status', 'aria-label': 'Loading' }, h('span'), h('span'), h('span'));

export function mount(root, ...kids) {
  const list = kids.flat();
  // Once the person has started, every screen has the Menu button: in its own top bar, or in a slim one when the
  // screen has none.
  if (nav.who().open && !list.some(k => k?.classList?.contains('bar')))
    list.unshift(h('header', { class: 'bar slim' }, h('span', { class: 'nav' }, menuBtn()), h('strong', {}, 'SLAM')));
  const places = placeBar();
  if (places) list.push(places);
  // A screen that draws itself again keeps the Undo row it had.
  const hist = document.querySelector('.histbar'),
    settle = keepSpot(root);
  root.replaceChildren(...list);
  if (hist) (root.querySelector('header.bar') ?? document.body).append(hist);
  document.body.classList.toggle('barred', !!places);
  // The page makes room for the L (on a wide screen) only on screens that have it.
  document.body.classList.toggle(
    'railed',
    list.some(k => k?.classList?.contains('rail'))
  );
  settle(); // the same page keeps its place; another one opens at its top (still.js)
}

// Hand the person a file made on this device (a sheet of their plan).
export function download(name, text, type = 'text/csv') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  URL.revokeObjectURL(a.href);
}
