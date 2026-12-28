// SPDX-License-Identifier: AGPL-3.0-only
// One goal, one price and one monthly amount, on every page that shows it: the goal card, the List, the map, the
// one-page plan and Today (the test of the joined app, Dec 27 2026, items 10 and 11).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { everyGoal, goalPlans, goalMonths } from '../js/math/plan/goalplans.js';
import { milestones } from '../js/math/plan/life.js';
import { candidates } from '../js/math/today/moves.js';
import { focus } from '../js/math/today/focus.js';
import { threeStates } from '../js/math/plan/states.js';
import { map } from '../js/math/plan/map.js';
import { onePage } from '../js/math/plan/onepage.js';

const NOW = new Date(2026, 11, 27, 12),
  card = readFileSync(new URL('../js/screens/plan/goals.js', import.meta.url), 'utf8'),
  // 30, single, $5,000 a month in, $3,000 out, the full emergency fund in cash (6 x $3,000), no debt.
  plan = (top = {}) => ({
    a: {
      ...{ age: 30, couple: 'no', work: 'job', works: ['job'], health: 'job', dependents: ['none'], match: 'none' },
      ...{ pay_every: 'month', pay_amt: 5000, retire_monthly: 500, retire_age: 65, home: 'rent' },
      ...{ spend_home: 1500, spend_food: 600, spend_move: 300, spend_bills: 300, spend_fun: 300 },
      ...{ accounts_done: true, debts_done: true },
    },
    st: {},
    accounts: [{ id: 'c', kind: 'hysa', bal: 18000 }],
    debts: [],
    goals: [{ id: 'g', kind: 'travel', cost: 3000, when: 'y2' }],
    ...top,
  });
// What each page says about the goal: [the price, the line beside it].
const pages = p => {
  const list = milestones(p, NOW).find(m => m.id === 'g'),
    m = map(p, NOW),
    stop = [...m.sections.flatMap(s => s.steps).flatMap(s => s.before), ...m.after].find(x => x.id === 'g'),
    sheet = onePage(p, NOW).goals[0],
    dollars = s => s.match(/\$[\d,]+/)[0];
  return {
    list: [dollars(list.label), list.note],
    map: [dollars(stop.say), stop.priceSay],
    sheet: [sheet.cost, sheet.note || null],
  };
};

// The trip is $3,000. Buying in the cheap season takes 17.5% off (the middle of 10% to 25%): 3,000 x 0.825 = $2,475.
// Comfortable is 125% of that: 3,093.75, so $3,094. Lean is 75%: 1,856.25, so $1,856.
// Each is then the price in two years, x (1.0142 / 1.0252)^2 = 0.97866 (math/plan/rises.js), to the nearest $10: 2,935.97,
// 2,422.17, 3,027.96, 1,816.39 and 2,201.98. The goal list says the price today as well.
test('the card, the List, the map and the one-page plan show one price, and say which way was picked', () => {
  const skills = { 'deals-smart-buying:5': '2026-12-20' },
    full = 'The full price is $3,000.',
    slower = 'Flights and hotels have gone up more slowly than other prices since 2006.';
  for (const [top, price, today, say] of [
    [{}, '$2,940', '$3,000', null],
    [{ skills }, '$2,420', '$2,475', `The Usual way, with the skills you have. ${full}`],
    [
      { skills, life: { ways: { g: 'comfortable' } } },
      '$3,030',
      '$3,094',
      `The Comfortable way, with the skills you have. ${full}`,
    ],
    [{ skills, life: { ways: { g: 'lean' } } }, '$1,820', '$1,856', `The Lean way, with the skills you have. ${full}`],
    [{ life: { ways: { g: 'lean' } } }, '$2,200', '$2,250', `The Lean way. ${full}`],
  ]) {
    const p = plan(top),
      g = everyGoal(p, NOW)[0];
    assert.deepEqual([`$${g.price.toLocaleString('en-US')}`, g.priceSay], [price, say]);
    const note = `${say ? `${say} ` : ''}${today} at today’s price. ${slower}`;
    assert.deepEqual(pages(p), { list: [price, note], map: [price, say], sheet: [price, say] });
  }
  // The card reads the same two (its title was the full price), and offers the three ways the map does.
  assert.match(card, /money\(g\.price\)/);
  assert.doesNotMatch(card, /money\(g\.cost\)/);
  assert.match(card, /ways\(p, \{ id: g\.id/);
});

test('every client: a goal on either side of work stopping has one price, and a line only when it is not the full price', () => {
  for (const c of CLIENTS)
    for (const way of ['lean', 'usual', 'comfortable']) {
      const p = structuredClone(c.plan);
      p.goals = [
        { id: 'g', kind: 'car', cost: 12000, when: 'y3' },
        { id: 'late', kind: 'travel', cost: 9000, when: 'age:85' },
      ];
      p.life = { ...p.life, ways: { g: way, late: way } };
      for (const g of everyGoal(p, NOW).filter(x => ['g', 'late'].includes(x.id))) {
        assert.equal(g.rise.today, Math.round(g.cost * { lean: 0.75, usual: 1, comfortable: 1.25 }[way]), c.id);
        assert.equal(g.priceSay == null, way === 'usual', c.id);
      }
    }
});

// Two paychecks: $7,150 and $2,850 a month, $10,000 in. $6,000 goes out and there is no debt: $4,000 is left. The first
// pay stops for six months from this month, and the other $2,850 is less than what goes out, so nothing is set aside
// until Jun 2027. $30,000 by Dec 2027 is six months of $5,000, and only $4,000 is free. So $4,000 goes in from Jun 2027:
// a year from now it costs 30,000 x 1.0329 / 1.0252 = 30,225, so $30,230 (math/plan/rises.js), and 30,230 / 4,000 = 7.56: eight
// months (seven of $4,000 and one of $2,230), in place by Feb 2028.
const away = () => {
  const p = plan({
    goals: [{ id: 'g', kind: 'tuition', cost: 30000, when: 'y1' }],
    stretches: [{ id: 's', sim: 'break', title: 'Time off', x: { who: 'me', months: 6, back: 0 }, start: '2026-12' }],
  });
  Object.assign(p.a, { couple: 'yes', p_age: 30, p_work: 'job', p_pay_every: 'month', p_pay_amt: 2850, pay_amt: 7150 });
  Object.assign(p.a, { spend_home: 4500, retire_monthly: 0, why: ['goal'] });
  // Six months of $6,000 is the full emergency fund, and six months of the $3,150 that is missing.
  p.accounts[0].bal = 36000 + 6 * 3150;
  return p;
};

test('during time off, a goal has one monthly amount on Today, the one-page plan and its card, with the month it starts', () => {
  const p = away(),
    [g] = goalPlans(p, NOW),
    sheet = onePage(p, NOW),
    step = candidates(p, NOW).find(m => m.id === 'g'),
    first = goalMonths(p, NOW).pages[0][0];
  assert.deepEqual([g.put, g.starts, g.at, g.by, g.fits], [4000, 6, 14, 'Feb 2028', false]);
  assert.equal(g.each, '$4,000 a month from Jun 2027');
  // Today said $5,000 a month by Dec 2027, and the one-page plan about $3,333 a month under a step of another amount.
  assert.match(
    focus(p, NOW, 'goal').line,
    /^The kids\u2019 tuition: once pay is back, \$4,000 a month from Jun 2027 gets you \$30,230 by Feb 2028\. It starts in Jun 2027: /
  );
  assert.equal(step.title, 'Set aside $4,000 a month for the kids\u2019 tuition');
  assert.equal(sheet.then.find(t => /tuition/.test(t.title)).when, 'Starts Jun 2027');
  assert.deepEqual(
    sheet.goals.map(x => [x.month, x.by, x.note]),
    [['$4,000 a month from Jun 2027', 'Feb 2028', 'Wanted by Dec 2027.']]
  );
  assert.equal(threeStates(p, 'goal:g', NOW).planned.say, '$4,000 a month by Feb 2028, later than Dec 2027');
  assert.deepEqual([first.month, first.total], ['Jun 2027', 4000]);
  // Without time off the same line has no month in it: it starts now. The cash above the full fund (54,900 - 36,000 =
  // 18,900) counts toward it, and 11,330 / 12 = 944.17, up to the next ten: $950.
  const q = { ...away(), stretches: [] };
  assert.match(
    focus(q, NOW, 'goal').line,
    /^The kids\u2019 tuition: \$950 a month gets you \$30,230 by Dec 2027\. It fits/
  );
  // No page names what the date wanted would take, or an average.
  const said = JSON.stringify([focus(p, NOW, 'goal'), sheet.goals, sheet.then, sheet.steps, g.say, g.each, step]);
  assert.doesNotMatch(said, /\$5,000 a month|\$3,7\d\d a month|about \$/);
  assert.match(card, /\$\{g\.putSay\}, in its own savings account/);
});

// $4,000 is free from Jun 2027. The tuition ranks first and takes all of it until Feb 2028, when $1,770 is left over in
// its last month (Jan 2028). The trip, $6,000 today and 6,000 x 0.97866 = $5,870 by Dec 2028, takes 5,870 / 11 free months =
// 533.64, so $540, from Jan 2028.
test('a goal that waits for the one ranked before it starts the month its own money starts', () => {
  const p = away();
  p.goals.push({ id: 'g2', kind: 'travel', cost: 6000, when: 'y2' });
  p.life = { rank: ['g', 'g2'] };
  const trip = goalPlans(p, NOW)[1];
  assert.deepEqual([trip.put, trip.starts, trip.each], [540, 13, '$540 a month from Jan 2028']);
  assert.match(trip.say, /^It starts in Jan 2028: .*any time off and the goals ranked before it come first\. It fits/);
  assert.match(goalPlans(p, NOW)[0].say, /high-interest debt and any time off come first/);
  assert.equal(goalMonths(p, NOW).together, '$4,000 a month at first, from Jun 2027');
});

test('every client, with a goal and time off: the amount named is what the goal calendar puts in that month', () => {
  for (const c of CLIENTS)
    for (const start of ['2026-12', '2027-06', null]) {
      const p = structuredClone(c.plan);
      p.goals = [
        { id: 'g', kind: 'car', cost: 20000, when: 'y2' },
        { id: 'h', kind: 'travel', cost: 9000, when: 'y1' },
      ];
      if (start) p.stretches = [{ id: 's', sim: 'break', title: 'Time off', x: { months: 6, back: 0 }, start }];
      const all = goalMonths(p, NOW).pages.flat();
      for (const g of goalPlans(p, NOW).filter(x => x.at != null && x.monthly)) {
        const month = /from (\w+ \d+)$/.exec(g.each)?.[1] ?? 'Dec 2026',
          row = all.find(r => r.month === month);
        assert.ok(
          row?.what.includes(`$${g.put.toLocaleString('en-US')} for ${g.name}`),
          `${c.id} ${start}: ${g.each}, ${row?.what}`
        );
        assert.ok(g.put > 0, c.id);
      }
    }
});
