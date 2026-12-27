// SPDX-License-Identifier: AGPL-3.0-only
// The three passes: the switch that turns them on and off, and the page at the end of each one. The questions are the
// same ones as always (screens/ask.js); flow.js sorts them into passes while the switch is on. Math: math/passes.js.
import { h, btn, chip, bar, mount, toast, taps, back } from '../ui.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { inPassMode } from '../flow.js?v=fdb502f6';
import { passMap, guessOf, homework, passState, GUESSES } from '../math/passes.js?v=fdb502f6';
import { thingsToDo } from '../math/todo.js?v=fdb502f6';
import { fiveList } from './five.js?v=fdb502f6';
import { localDay } from '../math/fmt.js?v=fdb502f6';

const quietly = fn => store.change(fn, null, true, false);
// On, and to the first question of the passes with no answer. Nothing is asked twice.
function turnOn(data, go) {
  quietly(p => {
    p.started ||= new Date().toISOString();
    p.way = 'three';
  });
  const n = passState(store.get(), data).next;
  if (n) return go(`q/${n.next}`);
  toast('Every question of the three passes has an answer.');
  go('call');
}

// The switch, with where each pass stands. again: draws the page it is on.
export function passCard(p, data, go, again) {
  const on = inPassMode(p),
    st = passState(p, data);
  return h(
    'section',
    { class: 'card passcard' },
    h(
      'div',
      { class: 'taprow' },
      h('strong', {}, `Three-pass onboarding: ${on ? 'on' : 'off'}`),
      on
        ? btn(
            'Turn off',
            () => {
              quietly(pp => void delete pp.way);
              again();
            },
            'ghost small'
          )
        : btn('Turn on', () => turnOn(data, go), 'primary small')
    ),
    on
      ? [
          h(
            'ul',
            { class: 'list' },
            st.passes.map(x =>
              h('li', {}, h('span', {}, x.title), h('span', { class: 'r muted' }, `${x.got} of ${x.of}`))
            )
          ),
          st.next ? btn(`Go on: ${st.next.title}`, () => go(`q/${st.next.next}`), 'primary wide') : null,
        ]
      : h(
          'p',
          { class: 'muted small' },
          'The same questions in another order: tap what exists, guess one number each, then only what changes the ' +
            'plan. Answers are kept either way.'
        )
  );
}

// The address: #/pass/p1 is the end of a pass. #/three turns the passes on (a link to send a client before a call).
export const passes = (root, data, go, id) =>
  !id ? turnOn(data, go) : store.get().started ? passScreen(root, data, go, id) : go('start');

function passScreen(root, data, go, id, now = new Date()) {
  const p = store.get(),
    at = data.passes.findIndex(x => x.id === id),
    here = data.passes[at];
  if (!here) return go('plan');
  if (!p.saw?.[id]) quietly(pp => (pp.saw = { ...pp.saw, [id]: localDay(now) }));
  const next = passState(p, data).passes[at + 1],
    guessing = id === 'p2' && toGuess(p); // the way on waits for the guess, or for "Just show me"
  const on =
    next && !guessing
      ? btn(`Start ${next.title}`, () => go(next.next ? `q/${next.next}` : `pass/${next.id}`), 'primary wide')
      : null;
  const draw = { p1: first, p2: second, p3: third }[id];
  mount(
    root,
    bar(`Pass ${at + 1} of ${data.passes.length}`, back),
    h(
      'main',
      { class: 'ask pass' },
      draw(p, data, go, now, () => passScreen(root, data, go, id, now)),
      on
    )
  );
}

function first(p, data, go, now) {
  const m = passMap(p, data, now);
  return [
    h('h1', {}, 'Your money, on one page'),
    m.first.length
      ? h(
          'section',
          { class: 'card' },
          h('h2', {}, 'This comes first'),
          m.first.map(x => h('p', {}, h('strong', {}, x.title), h('br'), h('small', { class: 'muted' }, x.why)))
        )
      : null,
    h(
      'section',
      { class: 'card' },
      h(
        'ul',
        { class: 'list' },
        m.rows.map(r => h('li', {}, h('span', { class: 'muted' }, r.label), h('strong', { class: 'r' }, r.value)))
      )
    ),
    h('p', { class: 'muted' }, 'Next: one rough number for each. A guess is all it takes.'),
  ];
}

// The guess, then the number. "Just show me" is for someone who would rather not guess.
let shown = null; // the plan it was tapped on: the next client is asked again
const toGuess = p => !!guessOf(p) && !p.guessed && shown !== p.started;
function second(p, data, go, now, again) {
  const g = guessOf(p),
    see = v => {
      shown = p.started;
      if (v) quietly(pp => (pp.guessed = v));
      again();
    };
  if (toGuess(p))
    return [
      h('h1', {}, 'Before you look: what is left each month?'),
      h('p', { class: 'muted' }, 'After everything you spend. Tap your guess.'),
      taps(
        'Your guess',
        GUESSES.map(x => chip(x.label, null, false, () => see(x.id))),
        'col'
      ),
      btn('Just show me', () => see(null), 'ghost wide'),
    ];
  return [
    g
      ? h(
          'div',
          { class: 'rstat came', style: 'animation-delay:0s' },
          h('div', { class: 'label' }, 'Each month'),
          h('div', { class: 'big' }, g.amount),
          h('small', { class: 'muted' }, [g.line, g.rough].filter(Boolean).join(' '))
        )
      : h('h1', {}, 'Your numbers so far'),
    h('section', { class: 'card five', 'aria-label': 'The five numbers' }, fiveList(p, go, now)),
    h('p', { class: 'muted' }, 'Next: only the questions that could change what to do first.'),
  ];
}

function third(p, data, go, now) {
  const w = homework(p, data),
    done = !!p.revealed;
  return [
    h('h1', {}, 'Your first things to do'),
    h(
      'section',
      { class: 'card' },
      h(
        'ol',
        { class: 'list' },
        thingsToDo(p, now, 3).map(m =>
          h('li', {}, h('div', {}, h('strong', {}, m.title), h('small', { class: 'muted' }, m.when)))
        )
      )
    ),
    btn(done ? 'Go to the plan' : 'See the plan', () => go(done ? 'plan' : 'reveal'), 'primary wide'),
    h(
      'section',
      { class: 'card' },
      h('h2', {}, 'Homework'),
      h(
        'p',
        {},
        w.papers
          ? `${w.papers} ${w.papers === 1 ? 'paper' : 'papers'} to bring, the most useful first.`
          : 'No papers to bring.'
      ),
      w.parked.length ? h('p', { class: 'muted' }, `Parked: ${w.parked.join(', ')}.`) : null,
      btn('See the homework list', () => go('gather'), 'ghost wide')
    ),
  ];
}
