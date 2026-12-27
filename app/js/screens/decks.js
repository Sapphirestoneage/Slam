// SPDX-License-Identifier: AGPL-3.0-only
// Decks on screen (gates, life events, drills, checks: data/decks.json, filled in by math/decks.js), the library
// that lists every calculator and deck in its group, the card of Main and the sims, and the levers for a goal.
// Nothing here calculates.
import { h, btn, chip, rail, mount, math, back, loadSims, toast } from '../ui.js?v=6d815aeb';
import * as store from '../store.js?v=6d815aeb';
import { terms } from '../terms.js?v=6d815aeb';
import { deck, eventOf, tick, quote, choose, shown } from '../math/decks.js?v=6d815aeb';
import { toolsFor } from '../math/levels.js?v=6d815aeb';
import { SLOTS, scens, tryIn, promote, levers } from '../math/scen.js?v=6d815aeb';
import { monthOf } from '../math/forecast.js?v=6d815aeb';
import { compare } from './outlook.js?v=6d815aeb';
import { logSpend } from './keep.js?v=6d815aeb';

let DECKS = null;
export const loadDecks = async () => (DECKS ??= await (await fetch('data/decks.json?v=6d815aeb')).json());
const quiet = (fn, again) => {
  store.change(fn, null, true, false);
  again();
};
// A link out of the app (an older SLAM tool) is a real link; a place in the app is a button ('log': the money log).
const reach = to => (to === 'log' ? logSpend(store.get(), goTo) : goTo(to));
const door = (to, kids, cls) =>
  to.startsWith('../')
    ? h('a', { class: cls, href: to, target: '_blank', rel: 'noopener' }, kids)
    : h('button', { type: 'button', class: cls, onclick: () => reach(to) }, kids);
let goTo = () => {};

// The amounts in a list of rows as bars, so the sizes can be seen. Rows that are not money are left out.
export function graph(rows) {
  const bars = rows.map(([a, b]) => [a, /^-?\$[\d,]+$/.test(b) ? Number(b.replace(/[$,]/g, '')) : null]),
    top = Math.max(...bars.map(x => Math.abs(x[1] ?? 0))),
    // An amount below zero: every bar starts at a zero line in the middle, left for below, right for above.
    zero = bars.some(x => x[1] < 0),
    bar = v => {
      const w = Math.round((100 * Math.abs(v)) / top) / (zero ? 2 : 1);
      return `width:${w}%${zero ? `;margin-left:${v < 0 ? 50 - w : 50}%` : ''}`;
    };
  if (bars.filter(x => x[1] != null).length < 2 || !top) return null;
  return h(
    'div',
    { class: 'graph', role: 'img', 'aria-label': 'The amounts above as bars' },
    bars.map(([a, v]) =>
      v == null
        ? null
        : h(
            'div',
            {},
            h('small', {}, zero ? `${a} (${v < 0 ? 'below' : 'above'} zero)` : a),
            h('div', { class: `fbar${zero ? ' zero' : ''}` }, h('i', { style: bar(v) }))
          )
    )
  );
}

// "Or try it in Sim 1, 2, 3": what make() gives goes into that sim. Main stays as it is.
export const tryRow = (make, done) =>
  h(
    'div',
    { class: 'row' },
    h('span', { class: 'muted small' }, 'Or try it in'),
    SLOTS.map((name, i) =>
      btn(
        name,
        () => {
          let held;
          store.change(pp => (held = tryIn(pp, i, make())), `Tried in ${name}`, true);
          done();
          toast(
            held
              ? `Saved in ${name}, beside Main on Big decisions. Main is as it was.`
              : 'Nothing to try yet. Change something first.'
          );
        },
        'ghost small'
      )
    )
  );

// One typical number: grey until the person's own replaces it.
const numRow = (n, again) => {
  const box = h('input', {
      type: 'text',
      inputmode: 'decimal',
      class: 'num',
      placeholder: 'Yours',
      'aria-label': `Your own number: ${n.label}`,
    }),
    use = () =>
      quiet(
        pp =>
          quote(
            pp,
            n.key,
            box.value.trim()
              ? parseFloat(box.value.replace(/[$,%]/g, '')) / (n.f === 'pct' || n.f === 'share' ? 100 : 1)
              : null
          ),
        again
      );
  return h(
    'li',
    { class: 'vs' },
    h('strong', { class: n.assumed ? 'muted' : '' }, `${n.label}: ${n.show}`),
    h('small', {}, n.note),
    h('div', { class: 'row' }, box, btn('Use mine', use, 'ghost small'))
  );
};

// A choice on a slider: the card is worked out again when the thumb is let go.
const slide = (t, set) => {
  const [min, max, step] = t.range;
  return h(
    'div',
    { class: 'whatif' },
    h(
      'label',
      { class: 'slide' },
      h('span', { class: 'srow' }, h('span', {}, t.label), h('strong', {}, t.show)),
      h('input', { type: 'range', min, max, step, value: t.on, onchange: e => set(Number(e.target.value)) })
    )
  );
};

// One choice of a card: its name, and a chip for each answer.
const picks = (t, set) =>
  h(
    'div',
    { class: 'pre', role: 'group', 'aria-label': t.label },
    t.range
      ? slide(t, set)
      : [
          h('div', { class: 'label' }, t.label),
          h(
            'div',
            { class: 'chips wrap' },
            t.opts.map(([v, label]) => chip(label, null, t.on === v, () => set(v)))
          ),
        ]
  );

const OPEN = new Set(),
  keep = (k, e) => OPEN[e.target.open ? 'add' : 'delete'](k);
// only: the one card of its page opens by itself, so the page is not a single closed fold.
const card = (c, again, now, only = false) =>
  h(
    'details',
    {
      class: 'card fold',
      open: only || OPEN.has(c.key) ? true : null,
      ontoggle: e => keep(c.key, e),
    },
    h('summary', {}, c.done ? `Done: ${c.title}` : c.title),
    c.text ? h('p', {}, terms(c.text)) : null,
    c.rows.length
      ? h(
          'ul',
          { class: 'list stmt' },
          c.rows.map(([a, b]) => h('li', {}, h('span', {}, terms(a)), h('strong', {}, b)))
        )
      : null,
    graph(c.rows),
    c.taps.map(t => picks(t, v => quiet(pp => choose(pp, c.key, t, v, now), again))),
    c.nums.length
      ? h(
          'ul',
          { class: 'list' },
          c.nums.map(n => numRow(n, again))
        )
      : null,
    math(c.how),
    c.by ? h('p', { class: 'muted small' }, `The idea: ${c.by}`) : null,
    h(
      'div',
      { class: 'row' },
      c.kind === 'check' && !c.auto
        ? btn(
            c.done ? 'Not done yet' : 'I did this',
            () => quiet(pp => tick(pp, c.key, now), again),
            c.done ? 'ghost small' : 'primary small'
          )
        : null,
      c.acts.map(a =>
        btn(a.label, () => quiet(pp => choose(pp, c.key, a, a.v, now), again), a.soft ? 'ghost small' : 'primary small')
      ),
      c.to ? door(c.to, c.go ?? 'Open', 'btn ghost small') : null,
      c.kind === 'event'
        ? btn(
            'Add this to my plan',
            () => (
              store.change(
                pp => (pp.stretches ??= []).push(eventOf(c, monthOf(now, 0))),
                `Added to your plan: ${c.title}`
              ),
              again()
            ),
            'primary small'
          )
        : null
    ),
    c.kind === 'event' ? tryRow(() => ({ stretch: eventOf(c, monthOf(now, 0)) }), again) : null
  );

export async function deckScreen(root, go, data, id, now = new Date()) {
  const all = await loadDecks(),
    d = all.decks.find(x => x.id === id);
  if (!d || !shown(store.get(), d)) return go('calc');
  goTo = go;
  const f = deck(store.get(), d, data, now, all),
    // A tap redraws the page where it is: it never jumps to the top.
    again = async () => {
      const y = window.scrollY;
      await deckScreen(root, go, data, id, now);
      window.scrollTo(0, y);
    };
  let layer = null;
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan sect' },
      btn('← Back', back, 'ghost small'),
      h('h1', {}, f.title),
      h('p', { class: 'muted' }, f.sub),
      f.of ? h('p', {}, h('strong', {}, `${f.done} of ${f.of} done.`), ' Tap a card to open it.') : null,
      f.cards.map(c => [
        c.layer && c.layer !== layer ? h('h2', { class: 'more' }, (layer = c.layer)) : null,
        card(c, again, now, f.cards.length === 1),
      ])
    )
  );
}

// A deck's one card, closed, inside another page (the four questions at the check-in). It fills in once the cards are read.
export function deckCard(go, data, id, now = new Date()) {
  const box = h('div');
  const draw = async () => {
    const all = await loadDecks(),
      f = deck(
        store.get(),
        all.decks.find(d => d.id === id),
        data,
        now,
        all
      );
    goTo = go;
    box.replaceChildren(card(f.cards[0], draw, now));
  };
  draw();
  return box;
}

// The library: every calculator, deck and tool, in its group.
export async function library(go) {
  const [sims, all] = await Promise.all([loadSims(), loadDecks()]);
  goTo = go;
  const pick = (to, title, sub) => door(to, [h('span', {}, title), h('small', {}, sub)], 'chip');
  const every = [
    ...sims.map(s => [s.group, `sims/${s.id}`, s.title, s.sub]),
    ...all.decks.filter(d => shown(store.get(), d)).map(d => [d.group, `deck/${d.id}`, d.title, d.sub]),
    ...all.links,
  ];
  const fit = toolsFor(store.get())
    .map(to => every.find(x => x[1] === to))
    .filter(Boolean);
  return [
    fit.length
      ? h(
          'section',
          { class: 'card' },
          h('h2', {}, 'Ones that fit you right now'),
          h(
            'div',
            { class: 'simlist' },
            fit.map(([, ...x]) => pick(...x))
          )
        )
      : null,
    all.groups.map(g => {
      const rows = every.filter(x => x[0] === g).map(([, ...x]) => pick(...x));
      return h(
        'details',
        { class: 'card fold', open: OPEN.has(g) ? true : null, ontoggle: e => keep(g, e) },
        h('summary', {}, `${g}: ${rows.length} to try`),
        h('div', { class: 'simlist' }, rows)
      );
    }),
  ];
}

// Main and the sims, side by side. A sim becomes Main with one tap, and Undo brings the old Main back.
export function scenCard(p, again, now = new Date()) {
  const [main, ...sims] = scens(p, now);
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Main and your sims'),
    sims.length
      ? null
      : h(
          'p',
          { class: 'muted' },
          'Main is your real plan. Save the sliders below, or a change from a calculator, into Sim 1, 2 or 3 to set it beside Main.'
        ),
    sims.map(s =>
      h(
        'details',
        { class: 'fold' },
        h('summary', {}, `${s.name}: ${s.what.join(', ')}`),
        h('div', { class: 'label' }, `Main → ${s.name}`),
        compare(main.o, s.o, now),
        h(
          'div',
          { class: 'row' },
          btn(
            `Make ${s.name} my Main`,
            () => {
              store.change(pp => promote(pp, s.i), `${s.name} made Main`, true);
              again();
              toast(`${s.name} is now your Main plan.`, () => (store.undo(), again()));
            },
            'primary small'
          ),
          btn('Empty it', () => quiet(pp => (pp.scen[s.i] = null), again), 'ghost small')
        )
      )
    ),
    math(
      'A sim is Main plus what you tried on. Making it Main puts its decisions into your plan (the age, the assumptions, ' +
        'the life changes). Spending less or earning more goes on your list instead: the plan follows when your real numbers change.'
    )
  );
}

// The levers for a goal: what each buys in time, and what it does to joy. Small everyday spending is offered last.
let goal = 'debtfree';
export function leversCard(p, all, again, now = new Date()) {
  const l = levers(p, all.levers, goal, now);
  return h(
    'details',
    { class: 'card fold', open: OPEN.has('levers') ? true : null, ontoggle: e => keep('levers', e) },
    h('summary', {}, 'Levers: what moves a goal'),
    h(
      'div',
      { class: 'chips wrap' },
      all.goals.map(([id, name]) => chip(name, null, goal === id, () => ((goal = id), again())))
    ),
    h('p', { class: 'lead' }, l.line),
    h(
      'ul',
      { class: 'list' },
      l.rows.map(r =>
        h(
          'li',
          { class: 'skill' },
          h('div', {}, h('strong', {}, r.label), h('small', {}, `${r.type}. ${r.joyText}.`)),
          h('strong', { class: 'r' }, r.time)
        )
      )
    ),
    btn('See the gates for this goal', () => goTo(`deck/gates-${goal}`), 'ghost small'),
    math('Each lever is tried on a copy of your plan: the date of the goal with it, next to the date without it.')
  );
}
