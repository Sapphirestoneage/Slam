// SPDX-License-Identifier: AGPL-3.0-only
// Goals on the plan: each one with its monthly amount and date, and three taps to add another (what, how much,
// when). The first goal comes from the sharpening questions; the others are kept in p.goals.
import { h, btn, chip } from '../ui.js?v=fb51145c';
import * as store from '../store.js?v=fb51145c';
import { leftOver } from '../math/picture.js?v=fb51145c';
import { goalPlans, GOALS } from '../math/goalplans.js?v=fb51145c';
import { money } from '../math/fmt.js?v=fb51145c';
import { statesOf } from './states.js?v=fb51145c';

const COSTS = [3000, 8000, 15000, 30000, 60000, 100000];
const WHENS = [
  ['y1', 'Within a year'],
  ['y2', 'About 2 years'],
  ['y3', 'About 3 years'],
  ['y5', 'About 5 years'],
];
const cap = s => s[0].toUpperCase() + s.slice(1);

export function goalsCard(p, go, redraw) {
  const list = goalPlans(p),
    left = leftOver(p).v,
    total = list.reduce((n, g) => n + g.monthly, 0),
    draft = {},
    st = statesOf(p),
    form = h('div', { class: 'hide' });
  const pick = (label, key, options) => {
    const row = h('div', { class: 'chips wrap' });
    const paint = () =>
      row.replaceChildren(
        ...options.map(([v, l]) =>
          chip(l, null, draft[key] === v, () => {
            draft[key] = v;
            paint();
            add.disabled = !(draft.kind && draft.cost && draft.when);
          })
        )
      );
    paint();
    return h('div', { class: 'pre' }, h('div', { class: 'label' }, label), row);
  };
  const add = btn(
    'Add this goal',
    () => {
      store.change(pp => {
        (pp.goals ??= []).push({ id: `goal-${Date.now().toString(36)}`, ...draft });
      }, 'Goal added');
      redraw();
    },
    'primary wide'
  );
  add.disabled = true;
  const fields = () => [
    pick(
      'What is it',
      'kind',
      Object.entries(GOALS).map(([k, v]) => [k, cap(v)])
    ),
    pick(
      'About how much',
      'cost',
      COSTS.map(v => [v, money(v)])
    ),
    pick('When', 'when', WHENS),
    add,
  ];
  form.append(...fields());
  const remove = id => {
    store.change(pp => {
      pp.goals = (pp.goals ?? []).filter(g => g.id !== id);
    }, 'Goal removed');
    redraw();
  };
  const card = h(
    'section',
    { class: 'card' },
    h('h2', {}, list.length ? 'Your goals' : 'Something big coming up?'),
    list.length
      ? h(
          'ul',
          { class: 'list' },
          list.map(g =>
            h(
              'li',
              {},
              h(
                'div',
                {},
                h('strong', {}, `${cap(g.name)}: ${money(g.cost)} by ${g.by}`),
                h('small', {}, `${money(g.monthly)} a month, in its own savings account`),
                st(`goal:${g.id}`)
              ),
              g.id === 'goal'
                ? btn('Change', () => go('q/goal_kind?from=plan'), 'ghost small')
                : btn('Remove', () => remove(g.id), 'ghost small')
            )
          )
        )
      : null,
    list.length > 1 || (list.length && left != null && total > left)
      ? h(
          'p',
          { class: 'muted small' },
          `Together: ${money(total)} a month. `,
          left == null
            ? ''
            : total <= left
              ? `It fits in the ${money(left)} left over.`
              : `That is more than the ${money(Math.max(0, left))} left over, so a date or a cost may need to move.`
        )
      : null,
    btn('Add a goal', () => form.classList.toggle('hide'), 'ghost small'),
    form
  );
  // A link that names a goal (life?goal=tuition, from a deck card) lands on the open form with that goal picked.
  const want = /[?&]goal=(\w+)/.exec(location.hash)?.[1];
  if (GOALS[want] && !list.some(g => g.name === GOALS[want])) {
    draft.kind = want;
    form.replaceChildren(...fields());
    form.classList.remove('hide');
    setTimeout(() => form.scrollIntoView({ block: 'center' }), 0);
  }
  return card;
}
