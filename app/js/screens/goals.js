// SPDX-License-Identifier: AGPL-3.0-only
// Goals on the plan: each one with its monthly amount and date, and three taps to add another (what, how much,
// when). The first goal comes from the sharpening questions; the others are kept in p.goals.
import { h, btn, chip, math } from '../ui.js?v=8b8a0832';
import * as store from '../store.js?v=8b8a0832';
import { leftOver } from '../math/picture.js?v=8b8a0832';
import { everyGoal, goalWhen, whenChoices, GOALS } from '../math/goalplans.js?v=8b8a0832';
import { goalMoves } from '../math/goalmoves.js?v=8b8a0832';
import { money } from '../math/fmt.js?v=8b8a0832';
import { statesOf } from './states.js?v=8b8a0832';

const COSTS = [3000, 8000, 15000, 30000, 60000, 100000];
const SIDES = [
  ['before', 'Before work stops'],
  ['after', 'After work stops'],
];
const REPEATS = [
  [1, 'Once'],
  [5, 'Each year for 5 years'],
  [10, 'Each year for 10 years'],
];
const cap = s => s[0].toUpperCase() + s.slice(1);

export function goalsCard(p, go, redraw) {
  const list = everyGoal(p),
    left = leftOver(p).v,
    total = list.reduce((n, g) => n + (g.monthly ?? 0), 0),
    draft = {},
    st = statesOf(p),
    form = h('div', { class: 'hide' });
  // The date a draft holds: a span or an age, or with no date the side of work stopping that was tapped.
  const whenOf = () => (draft.date === 'open' ? draft.side : draft.date);
  const pick = (label, key, options) =>
    h(
      'div',
      { class: 'pre' },
      h('div', { class: 'label' }, label),
      h(
        'div',
        { class: 'chips wrap', role: 'group', 'aria-label': label },
        options.map(([v, l]) =>
          chip(l, null, draft[key] === v, () => {
            draft[key] = v;
            form.replaceChildren(...fields());
          })
        )
      )
    );
  const add = btn(
    'Add this goal',
    () => {
      const { kind, cost, repeat } = draft,
        after = goalWhen(p, whenOf())?.side === 'after';
      store.change(pp => {
        const g = { id: `goal-${Date.now().toString(36)}`, kind, cost, when: whenOf() };
        (pp.goals ??= []).push(after && repeat > 1 ? { ...g, repeat } : g);
      }, 'Goal added');
      redraw();
    },
    'primary wide'
  );
  const fields = () => {
    const after = goalWhen(p, whenOf())?.side === 'after';
    add.disabled = !(draft.kind && draft.cost && whenOf());
    return [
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
      pick('When', 'date', whenChoices(p)),
      draft.date === 'open' ? pick('Before or after work stops', 'side', SIDES) : null,
      after ? pick('How often', 'repeat', REPEATS) : null,
      after
        ? h(
            'p',
            { class: 'muted small' },
            'After work stops: paid from your retirement money, so it is part of that number.'
          )
        : null,
      add,
    ];
  };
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
          list.map(g => {
            const m = goalMoves(p, g.id);
            return h(
              'li',
              {},
              h(
                'div',
                {},
                h('strong', {}, `${cap(g.name)}: ${money(g.cost)} by ${g.by}`),
                h(
                  'small',
                  {},
                  g.side === 'after'
                    ? `After work stops${g.years > 1 ? `, each year for ${g.years} years` : ''}: from your retirement money`
                    : `${money(g.monthly)} a month, in its own savings account`
                ),
                st(`goal:${g.id}`),
                m ? h('p', { class: 'small' }, h('span', { class: 'label' }, 'What it moves '), m.say) : null,
                m?.how ? math(m.how) : null
              ),
              g.id === 'goal'
                ? btn('Change', () => go('q/goal_kind?from=plan'), 'ghost small')
                : btn('Remove', () => remove(g.id), 'ghost small')
            );
          })
        )
      : null,
    // The goals saved for month by month, together (a goal after work stops is not one of them).
    total > 0 && (list.filter(g => g.monthly).length > 1 || (left != null && total > left))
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
