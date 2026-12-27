// SPDX-License-Identifier: AGPL-3.0-only
// The stops on the map (screens/map.js): a goal or a saved life change as a box between two steps, with three ways
// there (math/map.js stopWays), and the plus that adds a stop without leaving the page.
import { h, btn, chip, taps, math, status } from '../ui.js?v=c7097efe';
import * as store from '../store.js?v=c7097efe';
import { stopWays } from '../math/map.js?v=c7097efe';
import { goalMoves } from '../math/goalmoves.js?v=c7097efe';
import { deck, eventOf } from '../math/decks.js?v=c7097efe';
import { monthOf } from '../math/forecast.js?v=c7097efe';
import { money } from '../math/fmt.js?v=c7097efe';
import { loadDecks } from './decks.js?v=c7097efe';
import { goalForm, pickRow, movesLine } from './goals.js?v=c7097efe';

const WHEN = [0, 12, 24, 60].map(m => [m, !m ? 'Now' : m === 12 ? 'In a year' : `In ${m / 12} years`]);
const KINDS = Object.entries({ goal: 'A goal', life: 'A life change' });
// What the plus is adding, kept over a redraw: { at: the step it sits before, kind: 'goal' or 'life' }.
let adding = null;

// The three ways to one stop, as taps. A tap keeps the way on the plan (p.life.ways) and the map recalculates.
function ways(x, { p, now, changed }) {
  const w = stopWays(p, x.id, now);
  if (!w.rows.length) return null;
  const pick = row => () => {
    store.change(pp => (((pp.life ??= {}).ways ??= {})[x.id] = row.id), `${x.name}: the ${row.name} way`);
    changed(`stop:${x.id}`);
  };
  return h(
    'div',
    { class: 'ways' },
    h('div', { class: 'label' }, 'Three ways there ', status('guess')),
    taps(
      `Three ways to ${x.name}`,
      // A goal keeps its own date (the heading), so each way shows what it asks a month.
      w.rows.map(r =>
        chip(r.name, `${money(r.price)} \u00b7 ${r.monthly ? `${money(r.monthly)} a month` : r.by}`, r.picked, pick(r))
      ),
      'three'
    ),
    h('p', { class: 'muted small' }, w.rows.find(r => r.picked)?.say),
    math(w.how)
  );
}

/** x: a stop or a life change from math/map.js. note: "what moved", when the last change came from this box. */
export function stopBox(x, ctx, note = null) {
  const { p, now, box, changed, open } = ctx,
    event = x.kind === 'event',
    when = x.recoverBy ? `back by ${x.recoverBy}` : `from ${x.from}`;
  const remove = () => {
    store.change(pp => {
      if (event) pp.stretches = (pp.stretches ?? []).filter(s => s.id !== x.id);
      else pp.goals = (pp.goals ?? []).filter(g => g.id !== x.id);
      delete pp.life?.ways?.[x.id];
    }, `Off your map: ${x.name}`);
    open.delete(`stop:${x.id}`);
    changed(null);
  };
  return box(
    `stop:${x.id}`,
    `msecbox mstop${x.back ? ' back' : ''}`,
    [
      h('span', { class: 'mark', 'aria-hidden': 'true' }, x.back ? '\u21a9' : '\u25c6'),
      h(
        'span',
        { class: 'what' },
        h('strong', {}, x.name),
        h('small', {}, event ? (x.back ? 'A step back' : 'A life change') : (x.tag ?? 'A stop on the way'))
      ),
      h('span', { class: 'when' }, event ? when : `${x.side === 'after' ? 'at' : 'by'} ${x.by}`),
    ],
    () =>
      h(
        'div',
        { class: 'body' },
        note,
        h('p', {}, x.say),
        x.rise ? h('p', { class: 'muted small' }, x.rise) : null,
        event ? math(x.how) : null,
        event ? null : movesLine(goalMoves(p, x.id, now)),
        ways(x, ctx),
        // The first goal is an answer to a question: it changes there (Goals has the way).
        x.id === 'goal' ? null : btn('Take it off my map', remove, 'ghost small')
      )
  );
}

// The taps that add a life change: which one, when. The list and its typical costs are the life event cards
// (data/decks.json).
function lifeForm({ p, data, now, changed }) {
  const form = h('div', { class: 'goalform' }, h('p', { class: 'muted small' }, 'One moment.')),
    draft = { when: 0 };
  const costs = c =>
    c.nums
      .filter(n => n.v > 0)
      .map(n => `${money(n.v)} ${n.k === 'once' ? 'once' : 'a month'}`)
      .join(', ');
  const pick = (label, key, options) => pickRow(label, key, options, draft, () => paint());
  let cards = [];
  const paint = () => {
    const c = cards.find(x => x.key === draft.card);
    form.replaceChildren(
      pick(
        'What is changing',
        'card',
        cards.map(x => [x.key, x.title, costs(x)])
      ),
      pick('When', 'when', WHEN),
      h('p', { class: 'muted small' }, 'Typical costs, each a guess until you put in your own on What if.'),
      btn(
        'Add this to my map',
        () => {
          store.change(
            pp => void (pp.stretches ??= []).push(eventOf(c, monthOf(now, draft.when))),
            `Added to your plan: ${c.title}`
          );
          adding = null;
          changed(null);
        },
        'primary wide',
        { disabled: c ? null : true }
      )
    );
  };
  loadDecks()
    .then(all => {
      cards = all.decks
        .filter(d => d.id.startsWith('events'))
        .flatMap(d => deck(p, d, data, now, all).cards.filter(c => c.kind === 'event'));
      paint();
    })
    .catch(() =>
      form.replaceChildren(h('p', { class: 'muted small' }, 'The list did not load. Try again in a moment.'))
    );
  return form;
}

/** The plus between two steps. at: the id of the step it sits before. */
export function plusBox(at, ctx) {
  const { p, box, changed } = ctx,
    spot = h('div', {}),
    d = { kind: adding?.at === at ? adding.kind : null },
    done = () => ((adding = null), changed(null));
  const paint = () => {
    if (d.kind) adding = { at, kind: d.kind };
    spot.replaceChildren(
      pickRow('What to add', 'kind', KINDS, d, paint),
      d.kind
        ? h('p', { class: 'muted small' }, 'It lands on the map where its date puts it, which may be another spot.')
        : '',
      d.kind === 'goal' ? goalForm(p, done) : d.kind === 'life' ? lifeForm(ctx) : ''
    );
  };
  return box(
    `plus:${at}`,
    'mplus',
    [h('span', { class: 'plusmark', 'aria-hidden': 'true' }, '+'), h('span', {}, 'Add a stop here')],
    () => (paint(), spot)
  );
}
