// SPDX-License-Identifier: AGPL-3.0-only
// Goals on the plan: each one with its monthly amount and date, and three taps to add another (what, how much,
// when). The first goal comes from the sharpening questions; the others are kept in p.goals.
import { h, btn, chip, math } from '../ui.js?v=c503e756';
import * as store from '../store.js?v=c503e756';
import { goalPlans, goalMonths, GOALS } from '../math/goalplans.js?v=c503e756';
import { money } from '../math/fmt.js?v=c503e756';

const COSTS = [3000, 8000, 15000, 30000, 60000, 100000];
const WHENS = [
  ['y1', 'Within a year'],
  ['y2', 'About 2 years'],
  ['y3', 'About 3 years'],
  ['y5', 'About 5 years'],
];
const cap = s => s[0].toUpperCase() + s.slice(1);

// The goal calendar, closed: twelve months at a time, what to set aside for which goal and the month each is paid.
function monthsFold(p) {
  const { pages, note, how } = goalMonths(p),
    box = h('div');
  const show = i =>
    box.replaceChildren(
      pages.length > 1
        ? h(
            'div',
            { class: 'chips wrap' },
            pages.map((pg, k) => chip(pg[0].month, null, k === i, () => show(k)))
          )
        : '',
      h(
        'ul',
        { class: 'list' },
        pages[i].map(r =>
          h(
            'li',
            {},
            h(
              'div',
              {},
              h('strong', {}, `${r.month}: ${money(r.total)}`),
              h('small', {}, r.what || 'Nothing to set aside')
            ),
            h('small', { class: 'muted' }, `${money(r.saved)} in place`)
          )
        )
      ),
      math(how)
    );
  if (pages.length) show(0);
  else box.append(math(how));
  return h(
    'details',
    { class: 'math' },
    h('summary', {}, 'Month by month'),
    note ? h('p', { class: 'muted small' }, note) : null,
    box
  );
}

export function goalsCard(p, go, redraw) {
  const list = goalPlans(p),
    total = list.reduce((n, g) => n + g.monthly, 0),
    draft = {},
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
                h('strong', {}, `${cap(g.name)}: ${money(g.cost)}${g.at == null ? '' : ` by ${g.by}`}`),
                h(
                  'small',
                  {},
                  [
                    g.at != null && g.monthly ? `${money(g.put)} a month, in its own savings account.` : '',
                    g.fits ? '' : `Wanted by ${g.want}.`,
                    g.say,
                  ].join(' ')
                )
              ),
              g.id === 'goal'
                ? btn('Change', () => go('q/goal_kind?from=plan'), 'ghost small')
                : btn('Remove', () => remove(g.id), 'ghost small')
            )
          )
        )
      : null,
    list.length > 1 && list.every(g => g.at != null)
      ? h(
          'p',
          { class: 'muted small' },
          `Together: ${money(total)} a month. `,
          list.every(g => g.fits)
            ? 'Every date fits.'
            : 'That is more than what is free each month, so a date comes later. Rank them under List above.'
        )
      : null,
    list.length ? monthsFold(p) : null,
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
