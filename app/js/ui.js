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

// The tabs: the same five places on every screen after onboarding, with the one you are on marked. On a phone they
// sit at the bottom, under the thumb; on a wide screen they are the rail down the left side, with the L (see
// shell.css): "your stuff" under Today, "things to do" along the bottom of the page.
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
  ['profile', 'Profile', 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM4 20c0-3.5 3.6-6 8-6s8 2.5 8 6'],
];
// The menu is the L of the plan (ticket 28): "your stuff" down the left and "things to do" along the bottom on a wide
// screen, and the same two lists behind the Menu button on a phone. Each line: where it goes (a screen, a link, or
// print) and its name. "More tools" holds everything else, closed until tapped.
export const MENU = {
  stuff: [
    ['path', 'The road'],
    ['in', 'Money in'],
    ['out', 'Money out'],
    ['owe', 'What you owe'],
    ['have', 'What you have'],
    ['life', 'Goals and life'],
    ['ratios', 'My ratios'],
  ],
  todo: [
    ['sims', 'What if'],
    ['calc', 'Calculators'],
    ['charts', 'Charts'],
    ['math', 'Show the math'],
    ['share', 'Share'],
  ],
  more: [
    ['statements', 'Statements'],
    ['later', 'After work stops'],
    ['joy', 'Joy per dollar'],
    ['cards', 'Card vault'],
    ['quiz', 'Quizzes'],
    ['actual', 'Bank and card files'],
    ['tasks', 'Tasks and calendar'],
    ['checkin', 'Monthly check-in'],
    ['export', 'Export'],
    ['print', 'Print or save as PDF'],
  ],
  open: [
    ['glossary', 'Glossary: money words in plain words'],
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
// Two of the five places are also tabs of the L, so the menu and the rail name them once.
const IN_L = ['path', 'sims'];
// Who is looking: main.js sets it once the account is known. { revealed, coach, admin }
export const nav = { who: () => ({}) };
const goTo = to => {
  location.hash = `#/${to}`;
};
// Back from a screen opened out of the menu: to where the person was, or Today when there is nowhere to go back to.
export const back = () => (history.length > 1 ? history.back() : goTo('plan'));
let SIMS = null;
export const loadSims = async () => (SIMS ??= (await (await fetch('data/sims.json?v=e0fe8307')).json()).sims);
// Paper wants the plan itself: open Today with its folds open, then the print window.
function printPlan() {
  goTo('plan');
  setTimeout(() => {
    document.querySelectorAll('main.today details:not(.math)').forEach(d => (d.open = true));
    window.print();
  }, 300);
}
// The groups of the menu. The two arms of the L are open; the rest is closed until tapped. leave(to): what a tap on
// a line does.
function menuGroups(leave) {
  const who = nav.who(),
    here = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  const line = ([to, name]) =>
    /[.:]/.test(to)
      ? h('a', { href: to }, name)
      : h(
          'button',
          {
            type: 'button',
            class: here === to ? 'on' : '',
            onclick: () => (to === 'print' ? leave(printPlan) : leave(to)),
          },
          name
        );
  const group = (name, kids) =>
    h('details', { class: 'mgroup' }, h('summary', {}, name), h('div', { class: 'mlist' }, kids));
  const arm = (cls, name, lines) =>
    h(
      'div',
      { class: `marm ${cls}` },
      h('div', { class: 'label' }, name),
      h('div', { class: 'mlist' }, lines.map(line))
    );
  return [
    who.revealed ? arm('stuff', 'Your stuff', MENU.stuff) : null,
    who.revealed ? arm('todo', 'Things to do', MENU.todo) : null,
    group('More tools', [...(who.revealed ? MENU.more : []), ...MENU.open].map(line)),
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
  ];
}
// The Menu button: three bars and the word, top left of every screen. It opens the panel from the left. A tap
// outside, Close, Esc or Back closes it (opening adds one step to the history, so Back has something to undo).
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
  const here = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  panel = h(
    'div',
    { class: 'drawer', onclick: e => e.target === panel && close() },
    h(
      'nav',
      { class: 'panel', role: 'dialog', 'aria-label': 'Menu' },
      h('div', { class: 'phead' }, h('strong', {}, 'Menu'), btn('Close', close, 'ghost small')),
      nav.who().revealed
        ? h(
            'div',
            { class: 'mlist places' },
            TABS.filter(t => !IN_L.includes(t[0])).map(([to, name, d]) =>
              h(
                'button',
                { type: 'button', class: here === to ? 'on' : '', onclick: () => leave(to) },
                icon(d),
                h('span', {}, name)
              )
            )
          )
        : null,
      menuGroups(leave)
    )
  );
  document.body.append(panel);
  document.querySelector('.menubtn')?.setAttribute('aria-expanded', 'true');
  panel.querySelector('button')?.focus();
}
// Hidden until the plan has been shown once, like the tabs: before that there is one thing to do, the questions.
const menuBtn = () =>
  nav.who().revealed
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
          class: `${on === to ? 'on' : ''}${IN_L.includes(to) ? ' inl' : ''}`,
          'aria-current': on === to ? 'page' : null,
          onclick: () => {
            document.querySelector('.toast')?.remove();
            go(to);
          },
        },
        icon(d),
        h('span', {}, label)
      )
    ),
    h(
      'div',
      { class: 'railmenu' },
      menuGroups(to => (typeof to === 'function' ? to() : go(to)))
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
  // Once the plan has been shown, every screen has the Menu button: in its own top bar, or in a slim one when the
  // screen has none.
  if (nav.who().revealed && !list.some(k => k?.classList?.contains('bar')))
    list.unshift(h('header', { class: 'bar slim' }, h('span', { class: 'nav' }, menuBtn()), h('strong', {}, 'SLAM')));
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
