// SPDX-License-Identifier: AGPL-3.0-only
// The pages behind the tabs of the L (ticket 28). "Your stuff": Money in, Money out, What you owe, What you have,
// Goals and life. "Things to do": Calculators, Charts, Show the math, Share. Each page is a few cards made from
// what the math returns (js/math/stuff.js) and from the cards the plan already has.
import { h, btn, tabs, mount, math, status, loadSims } from '../ui.js?v=e549db0b';
import * as store from '../store.js?v=e549db0b';
import { peopleCard, linkCard } from './together.js?v=e549db0b';
import { moneyIn, moneyOut, have, allMath } from '../math/stuff.js?v=e549db0b';
import { leftOver } from '../math/picture.js?v=e549db0b';
import { money } from '../math/fmt.js?v=e549db0b';
import { trueWage } from '../math/joy.js?v=e549db0b';
import { debtCard, flowCard, taxCard, bizCard, edgeCard } from './plan-cards.js?v=e549db0b';
import { goalsCard } from './goals.js?v=e549db0b';
import { lifeView } from './life.js?v=e549db0b';
import { lifeCard } from './outlook.js?v=e549db0b';
import { overTime } from './charts.js?v=e549db0b';
import { tasksCard, calendarCard, passCard } from './keep.js?v=e549db0b';
import { setup } from './setup.js?v=e549db0b';
import { accountCard } from './account.js?v=e549db0b';

// One line of a list: the name, a small line under it, the amount, and Change when there is somewhere to go.
const row = go => x =>
  h(
    'li',
    { class: 'skill' },
    h('div', {}, h('strong', {}, x.label), x.sub ? h('small', { class: 'muted' }, x.sub) : null),
    h('span', { class: 'amt' }, x.v == null ? 'Not yet' : money(x.v), status(x.st)),
    x.to ? btn('Change', () => go(x.to), 'ghost small', { 'aria-label': `Change: ${x.label}` }) : null
  );
// The total of a page: its name, the amount, and the math behind it.
const total = (label, x, sub) =>
  h(
    'section',
    { class: 'card total' },
    h('div', { class: 'label' }, label),
    h('div', { class: 'big' }, x.v == null ? 'Not yet' : money(x.v)),
    sub ? h('p', { class: 'muted small' }, sub) : null,
    math(x.how)
  );
const list = (rows, go) => h('ul', { class: 'list' }, rows.map(row(go)));
const link = (label, sub, to, go) =>
  h(
    'section',
    { class: 'card slim' },
    h('div', {}, h('strong', {}, label), h('small', { class: 'muted' }, sub)),
    btn('Open', () => go(to), 'ghost small', { 'aria-label': `Open: ${label}` })
  );

// The real hourly wage (ticket 21): three taps, then one sentence with its math. Change opens the first tap again.
function wageCard(p, go) {
  const w = trueWage(p),
    can = ['job', 'gigs', 'self'].includes(p.a?.work);
  if (!can) return null;
  return w
    ? h(
        'section',
        { class: 'card' },
        h('div', { class: 'label' }, 'Your real hourly wage'),
        h('p', {}, w.line),
        math(w.how),
        btn('Change', () => go('q/work_hours?from=l2'), 'ghost small', {
          'aria-label': 'Change: your real hourly wage',
        })
      )
    : link(
        'Your real hourly wage',
        'Three taps: your hours, your commute, what work costs',
        'q/work_hours?from=l2',
        go
      );
}

const PAGES = {
  in: (p, go) => {
    const m = moneyIn(p);
    return [
      total('Comes in each month, after tax', m.total, m.rough),
      h(
        'section',
        { class: 'card' },
        list(m.rows, go),
        btn('Add a source', () => go('q/sources?from=plan'), 'ghost small')
      ),
      wageCard(p, go),
      taxCard(p, go) ?? link('Your tax rate', 'Two taps: how you file and where you live', 'q/filing?from=l2', go),
    ];
  },
  out: (p, go) => {
    const m = moneyOut(p);
    return [
      total('Goes out each month', m.total, m.rough),
      h('section', { class: 'card' }, list([...m.rows, { label: 'Debt minimums', v: m.min.v, to: 'owe' }], go)),
      total('Left over each month', m.left),
      passCard(p, go),
      flowCard(p),
    ];
  },
  owe: (p, go) => [
    debtCard(p, leftOver(p).v) ?? h('p', { class: 'muted' }, 'No debts in your plan.'),
    btn('Add or change a debt', () => go('q/debts?from=plan'), 'ghost'),
  ],
  have: (p, go) => {
    const m = have(p);
    return [
      total('Net worth', m.total, 'What you have minus what you owe'),
      m.groups.map(g =>
        h('section', { class: 'card' }, h('div', { class: 'label' }, `${g.name} · ${money(g.sum)}`), list(g.rows, go))
      ),
      bizCard(p),
      btn('Add or change an account', () => go('q/accounts?from=plan'), 'ghost'),
      link('Statements', 'Net worth, cash flow and investments on one page', 'statements', go),
    ];
  },
  life: (p, go, redraw) => [lifeView(p, go, redraw), goalsCard(p, go, redraw), lifeCard(p, go), edgeCard(p, go)],
  charts: p => [overTime(p)],
  math: p =>
    allMath(p).map(x =>
      h(
        'section',
        { class: 'card' },
        h('div', { class: 'label' }, x.label),
        h('strong', {}, x.value),
        h('p', {}, x.how)
      )
    ),
  tasks: async (p, go, again) => [tasksCard(p, await setup()), calendarCard(p, go, again)],
  share: async (p, go, again) => [
    accountCard(go),
    await peopleCard(again),
    linkCard(again),
    link('Export', 'A spreadsheet with live formulas, a CSV file, or paper', 'export', go),
  ],
  calc: async (p, go) => {
    const all = await loadSims(),
      groups = [...new Set(all.map(s => s.group))];
    const pick = (to, title, sub) =>
      h('button', { type: 'button', class: 'chip', onclick: () => go(to) }, h('span', {}, title), h('small', {}, sub));
    return [
      groups.map(g =>
        h(
          'section',
          { class: 'card' },
          h('div', { class: 'label' }, g),
          h(
            'div',
            { class: 'simlist' },
            all.filter(s => s.group === g).map(s => pick(`sims/${s.id}`, s.title, s.sub))
          )
        )
      ),
      h(
        'section',
        { class: 'card' },
        h('div', { class: 'label' }, 'After work'),
        h('div', { class: 'simlist' }, pick('later', 'After work stops', 'What you can spend, year by year'))
      ),
    ];
  },
};
// The name and the one line under it, for each page.
export const SECTIONS = {
  in: ['Money in', 'Everything that comes in, as an amount a month.'],
  out: ['Money out', 'Where it goes each month.'],
  owe: ['What you owe', 'Every debt, with the date it is gone.'],
  have: ['What you have', 'Every account, and what it adds up to.'],
  life: ['Goals and life', 'Every milestone ahead: when you can, and when you want to.'],
  charts: ['Charts', 'Your money over time.'],
  math: ['Show the math', 'Every main number of your plan, and how it was worked out.'],
  share: ['Share', 'Who can see your plan, and a copy to keep.'],
  calc: ['Calculators', 'Try a number. Nothing here changes your plan.'],
  tasks: ['Tasks and calendar', 'What to do by when, and your month day by day.'],
};

export async function section(root, go, id) {
  const p = store.get(),
    [title, sub] = SECTIONS[id];
  const parts = await PAGES[id](p, go, () => section(root, go, id));
  mount(
    root,
    tabs(id, go),
    h('main', { class: 'plan sect' }, h('h1', {}, title), h('p', { class: 'muted' }, sub), parts)
  );
}
