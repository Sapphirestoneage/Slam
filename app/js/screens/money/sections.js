// SPDX-License-Identifier: AGPL-3.0-only
// The pages behind the tabs of the L (ticket 28). "Your stuff": Money in, Money out, What you owe, What you have,
// Goals and life. "Things to do": Calculators, Charts, Show the math, Share. Each page is a few cards made from
// what the math returns (js/math/money/stuff.js) and from the cards the plan already has.
import { fine, soft } from '../../parts.js?v=fdb502f6';
import { h, btn, rail, mount, math, status, back } from '../../ui.js?v=fdb502f6';
import { library, leversCard, loadDecks } from '../whatif/decks.js?v=fdb502f6';
import * as store from '../../store.js?v=fdb502f6';
import { peopleCard, linkCard } from '../people/together.js?v=fdb502f6';
import { moneyIn, moneyOut, have, allMath } from '../../math/money/stuff.js?v=fdb502f6';
import { leftOver } from '../../math/core/picture.js?v=fdb502f6';
import { money } from '../../math/core/fmt.js?v=fdb502f6';
import { statesOf } from '../plan/states.js?v=fdb502f6';
import { floorCard } from '../plan/values.js?v=fdb502f6';
import { five } from '../../math/today/five.js?v=fdb502f6';
import { placeBlanks } from '../today/openbars.js?v=fdb502f6';
import { trueWage } from '../../math/money/joy.js?v=fdb502f6';
import { notCounted } from '../../math/core/waits.js?v=fdb502f6';
import { debtCard, flowCard, taxCard, bizCard, edgeCard } from '../plan/plan-cards.js?v=fdb502f6';
import { goalsCard } from '../plan/goals.js?v=fdb502f6';
import { lifeView } from '../plan/life.js?v=fdb502f6';
import { lifeCard } from '../whatif/outlook.js?v=fdb502f6';
import { overTime } from '../plan/charts.js?v=fdb502f6';
import { tasksCard, calendarCard, passCard, leftCard } from './keep.js?v=fdb502f6';
import { setup } from '../today/setup.js?v=fdb502f6';
import { wholeList } from '../today/plan.js?v=fdb502f6';
import { accountCard } from '../me/account.js?v=fdb502f6';
import { mileCard } from '../people/milecard.js?v=fdb502f6';
import { shareNote } from '../me/kept.js?v=fdb502f6';

// One line of a list: the name, a small line under it, the amount, and Change when there is somewhere to go.
const row = go => x =>
  h(
    'li',
    { class: 'skill' },
    h('div', {}, h('strong', {}, x.label), x.sub ? h('small', { class: 'muted' }, x.sub) : null),
    h('span', { class: 'amt' }, x.v == null ? 'Not yet' : money(x.v), status(x.st)),
    x.to ? btn('Change', () => go(x.to), 'ghost small', { 'aria-label': `Change: ${x.label}` }) : null
  );
// The total of a page: its name, the amount (or its words, x.value), and the math behind it.
const total = (label, x, sub, states = null) =>
  h(
    'section',
    { class: 'card total' },
    h('div', { class: 'label' }, label),
    h('div', { class: 'big' }, x.value ?? (x.v == null ? 'Not yet' : money(x.v))),
    sub ? fine(sub) : null,
    states,
    math(x.how)
  );
const list = (rows, go) => h('ul', { class: 'list' }, rows.map(row(go)));
export const link = (label, sub, to, go) =>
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

// The retirement number as the five numbers show it, with its Now, Could be and Planned. Nothing while it waits.
function futureCard(p) {
  const x = five(p).find(r => r.id === 'future');
  return x.state === 'wait' || x.rest ? null : total(x.label, x, x.sub, statesOf(p)('future'));
}

const PAGES = {
  in: (p, go) => {
    const m = moneyIn(p);
    return [
      total('Comes in each month, after tax', m.total, m.rough, statesOf(p)('income')),
      h(
        'section',
        { class: 'card' },
        list(m.rows, go),
        btn('Add a source', () => go('q/sources?from=in'), 'ghost small')
      ),
      wageCard(p, go),
      taxCard(p, go) ?? link('Your tax rate', 'Two taps: how you file and where you live', 'q/filing?from=l2', go),
    ];
  },
  out: (p, go, again) => {
    const m = moneyOut(p),
      st = statesOf(p);
    return [
      total('Goes out each month', m.total, m.rough, st('spending')),
      h(
        'section',
        { class: 'card' },
        list([...m.rows, { label: 'Debt minimums', sub: 'On top of the total above', v: m.min.v, to: 'owe' }], go)
      ),
      total('Left over each month', m.left, null, st('gap')),
      floorCard(p),
      leftCard(p, go, again),
      passCard(p, go),
      flowCard(p),
    ];
  },
  owe: (p, go) => [
    debtCard(p, leftOver(p).v) ?? soft('No debts in your plan.'),
    btn('Add or change a debt', () => go('q/debts?from=owe'), 'ghost'),
  ],
  have: (p, go) => {
    const m = have(p);
    return [
      total('Net worth', m.total, `What you have (${m.owned}) minus what you owe`, statesOf(p)('worth')),
      m.groups.map(g =>
        h('section', { class: 'card' }, h('div', { class: 'label' }, `${g.name} · ${g.sum}`), list(g.rows, go))
      ),
      bizCard(p),
      btn('Add or change an account', () => go('q/accounts?from=have'), 'ghost'),
      link('Statements', 'Net worth, cash flow and investments on one page', 'statements', go),
    ];
  },
  life: async (p, go, redraw) => [
    lifeView(p, go, redraw),
    futureCard(p),
    goalsCard(p, go, redraw),
    leversCard(p, await loadDecks(), redraw),
    lifeCard(p, go, redraw),
    edgeCard(p, go),
  ],
  charts: p => [
    overTime(p) ??
      soft(`Your charts draw once ${notCounted(p).n ? 'the amounts above are in' : 'your age, your pay and your spending are in'}.`
      ),
  ],
  math: p => {
    const st = statesOf(p);
    return allMath(p).map(x =>
      h(
        'section',
        { class: 'card' },
        h('div', { class: 'label' }, x.label),
        h('strong', {}, x.value),
        x.key ? st(x.key) : null,
        h('p', {}, x.how)
      )
    );
  },
  tasks: async (p, go, again) => [
    ...wholeList(p, go, new Date(), again),
    tasksCard(p, await setup()),
    calendarCard(p, go, again),
  ],
  share: async (p, go, again) => [
    shareNote(go) ?? accountCard(go),
    await peopleCard(again),
    linkCard(again),
    mileCard(p, again),
    link('One-page plan', 'To show someone today: print it or save it as a PDF', 'onepage', go),
    link('Export', 'A spreadsheet with live formulas or a CSV file', 'export', go),
  ],
  calc: (p, go) => library(go),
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
  share: ['Share', 'Who can see your plan, and a copy to show or keep.'],
  calc: ['Calculators', 'Try a number. Nothing here changes your plan.'],
  tasks: ['Tasks', 'What to do by when, and your month day by day.'],
};

export async function section(root, go, id) {
  const p = store.get(),
    [title, sub] = SECTIONS[id];
  // A redraw in place keeps the bar of blank lines (openbars.js).
  const parts = await PAGES[id](p, go, () => section(root, go, id).then(() => placeBlanks(root, go, id)));
  // Each of these pages opens from a list or a link, so each has a way back to it.
  const up = btn('\u2190 Back', back, 'ghost small');
  mount(
    root,
    rail(go),
    h('main', { class: 'plan sect' }, up, h('h1', {}, title), soft(sub), parts)
  );
}
