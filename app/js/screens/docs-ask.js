// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: what the page asks about a file. Which kind of paper it is (the page's guess, or any of
// the kinds), which card, loan or account a statement belongs to (asked before a number is written), and which of
// two sources is right when they disagree: one question for a whole paper that came in twice, or one for each
// value. This file only asks and shows; the answers are written by math/docfields.js.
import { h, btn, chip } from '../ui.js?v=0a1e42e5';
import * as store from '../store.js?v=0a1e42e5';
import { terms } from '../terms.js?v=0a1e42e5';
import { SOURCE, KIND_NAME } from '../math/docread.js?v=0a1e42e5';
import { confirm } from '../math/docfields.js?v=0a1e42e5';
import { show } from '../math/doccheck.js?v=0a1e42e5';

const paper = k => KIND_NAME[k].replace(/^an? /, '');

// Every kind of paper as a tap, so the page's guess is never the only way on. readAs(kind) reads the file as that.
const kindTaps = (not, readAs) =>
  h(
    'div',
    { class: 'chips wrap' },
    Object.keys(KIND_NAME)
      .filter(k => k !== not)
      .map(k => chip(paper(k)[0].toUpperCase() + paper(k).slice(1), null, false, () => readAs(k)))
  );

// The file looks like another kind of document: say which, offer to use it as that, or as any other kind.
export function otherKind(mine, readAs, toTaps, draw) {
  const { kind } = mine.other;
  return h(
    'div',
    { class: 'docask' },
    h('p', {}, `This looks like ${KIND_NAME[kind]}.`),
    h(
      'div',
      { class: 'row' },
      btn(`Use it as ${KIND_NAME[kind]}`, () => readAs(kind), 'primary small'),
      btn(
        'It is something else',
        () => {
          mine.any = !mine.any;
          draw();
        },
        'ghost small',
        { 'aria-expanded': String(!!mine.any) }
      ),
      btn('Enter it by taps', toTaps, 'ghost small')
    ),
    mine.any
      ? [h('p', { class: 'muted small' }, 'Tap what it is and we read it as that.'), kindTaps(kind, readAs)]
      : null
  );
}

// No number was found: it may be another kind of paper than the one it was read as.
export const lostKind = (mine, readAs) =>
  h(
    'div',
    { class: 'docask' },
    h('p', {}, `We read it as ${KIND_NAME[mine.lost.kind]}. If it is something else, tap what it is and we try again.`),
    kindTaps(mine.lost.kind, readAs)
  );

// A statement, and the plan already has cards (loans, accounts): which one is this? Nothing is written before the tap.
export function whichAsk(mine, pick) {
  const { ask, kind } = mine.which;
  return h(
    'div',
    { class: 'docask' },
    h('strong', {}, ask.ask),
    h(
      'p',
      { class: 'muted small' },
      `We read ${SOURCE[kind]}${ask.about ? ` (${ask.about})` : ''}. Nothing changes in your plan until you tap one.`
    ),
    h(
      'div',
      { class: 'chips wrap' },
      ask.lines.map(l => chip(l.name, l.has ? `${l.has} in your plan now` : null, false, () => pick(l.id))),
      chip(ask.fresh, null, false, () => pick('new'))
    )
  );
}

// Two sources disagree on one value: both, each with where it is from, and one tap to say which is right.
function clashRow(mine, c, draw) {
  const settle = x => () => {
    store.change(pp => void confirm(pp, c.k, x.v, x.from), `Picked: ${c.label}`, true);
    mine.clash = mine.clash.filter(y => y !== c);
    draw();
  };
  const word = (x, other) => (x.from === other.from ? `${SOURCE[x.from]} from before` : SOURCE[x.from]),
    one = (x, from) => btn(`${show(x.from, c.k, x.v)} from ${from}`, settle(x), 'ghost small');
  return h(
    'div',
    { class: 'docask' },
    h('strong', {}, terms(c.label)),
    h('p', { class: 'muted small' }, 'Two sources say different things. Which one is right?'),
    h(
      'div',
      { class: 'row' },
      one(c.a, word(c.a, c.b)),
      one(c.b, c.a.from === c.b.from ? 'this file' : SOURCE[c.b.from])
    )
  );
}

// The same kind of paper came in again with other numbers (a newer pay stub): one question for all of them, with
// both numbers of each line in view. "Pick one by one" gives the question for each value.
function allAsk(mine, same, draw) {
  const from = same[0].b.from,
    name = paper(from),
    settle = side => () => {
      store.change(
        pp => same.forEach(c => void confirm(pp, c.k, c[side].v, c[side].from)),
        `Picked: ${SOURCE[from]}`,
        true
      );
      mine.clash = mine.clash.filter(c => !same.includes(c));
      draw();
    };
  return h(
    'div',
    { class: 'docask' },
    h('strong', {}, `This ${name} and the one from before differ on ${same.length} things.`),
    h('p', { class: 'muted small' }, `Is this file the newer ${name}? Use the newer one for all of these?`),
    h(
      'ul',
      { class: 'list docboth' },
      same.map(c =>
        h(
          'li',
          {},
          h('span', {}, terms(c.label)),
          h('small', {}, `Before: ${show(from, c.k, c.a.v)}`),
          h('strong', {}, `This file: ${show(from, c.k, c.b.v)}`)
        )
      )
    ),
    h(
      'div',
      { class: 'row' },
      btn(`Yes, use this file for all ${same.length}`, settle('b'), 'primary small'),
      btn('No, keep the one from before', settle('a'), 'ghost small'),
      btn(
        'Pick one by one',
        () => {
          mine.single = true;
          draw();
        },
        'ghost small'
      )
    )
  );
}

// Every value that disagrees on one card.
export function clashes(mine, draw) {
  const twice = mine.clash.filter(c => c.a.from === c.b.from),
    same = !mine.single && twice.length > 1 ? twice : [];
  return [
    same.length ? allAsk(mine, same, draw) : null,
    mine.clash.filter(c => !same.includes(c)).map(c => clashRow(mine, c, draw)),
  ];
}
