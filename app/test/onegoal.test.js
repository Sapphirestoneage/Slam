// SPDX-License-Identifier: AGPL-3.0-only
// One goal, one price and one monthly amount, on every page that shows it: the goal card, the List, the map, the
// one-page plan and Today (the test of the joined app, Dec 27 2026, items 10 and 11).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { everyGoal } from '../js/math/goalplans.js';
import { milestones } from '../js/math/life.js';
import { map } from '../js/math/map.js';
import { onePage } from '../js/math/onepage.js';

const NOW = new Date(2026, 11, 27, 12),
  card = readFileSync(new URL('../js/screens/goals.js', import.meta.url), 'utf8'),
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
    sheet: [sheet.cost, sheet.from],
  };
};

// The trip is $3,000. Buying in the cheap season takes 17.5% off (the middle of 10% to 25%): 3,000 x 0.825 = $2,475.
// Comfortable is 125% of that: 3,093.75, so $3,094. Lean is 75%: 1,856.25, so $1,856.
test('the card, the List, the map and the one-page plan show one price, and say which way was picked', () => {
  const skills = { 'deals-smart-buying:5': '2026-12-20' },
    full = 'The full price is $3,000.';
  for (const [top, price, say] of [
    [{}, '$3,000', null],
    [{ skills }, '$2,475', `The Usual way, with the skills you have. ${full}`],
    [{ skills, life: { ways: { g: 'comfortable' } } }, '$3,094', `The Comfortable way, with the skills you have. ${full}`],
    [{ skills, life: { ways: { g: 'lean' } } }, '$1,856', `The Lean way, with the skills you have. ${full}`],
    [{ life: { ways: { g: 'lean' } } }, '$2,250', `The Lean way. ${full}`],
  ]) {
    const p = plan(top),
      g = everyGoal(p, NOW)[0];
    assert.deepEqual([`$${g.price.toLocaleString('en-US')}`, g.priceSay], [price, say]);
    assert.deepEqual(pages(p), { list: [price, say], map: [price, say], sheet: [price, say] });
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
        assert.equal(g.price, Math.round(g.cost * { lean: 0.75, usual: 1, comfortable: 1.25 }[way]), c.id);
        assert.equal(g.priceSay == null, way === 'usual', c.id);
      }
    }
});
