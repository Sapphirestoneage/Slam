// SPDX-License-Identifier: AGPL-3.0-only
// The goal calendar (goalplans.js goalMonths) and the HSA as a retirement account (gaps.js hsaMove), by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { goalMonths, goalPlans } from '../js/math/plan/goalplans.js';
import { hsaMove } from '../js/math/today/gaps.js';
import { candidates } from '../js/math/today/moves.js';
import { CLIENTS } from './clients.js';
import { REF } from '../js/math/core/ref.js';

const NOW = new Date(2026, 11, 15, 12),
  plan = (a = {}, top = {}) => ({
    a: {
      ...{ age: 31, couple: 'no', work: 'job', health: 'job', dependents: ['none'], pay_every: 'month', pay_amt: 5000 },
      ...{ spend_home: 1500, spend_food: 500, spend_move: 300, spend_bills: 300, spend_fun: 300 },
      ...{ accounts_done: true, debts_done: true, retire_age: 60 },
      ...a,
    },
    st: {},
    accounts: [{ id: 'c', kind: 'hysa', bal: 9000 }],
    debts: [],
    ...top,
  });

test('the goal calendar: two goals month by month, a smaller last month, and the month each is due', () => {
  // Each at its date (math/plan/rises.js, worked in rises.test.js): a car's price falls 1.229% a year next to other prices, a
  // trip's 1.073%. A car, $8,000 in a year: 8,000 x 0.98771 = 7,901.67, so $7,900. 7,900 / 12 = 658.33, so $660.
  // A trip, $5,000 in two years: 5,000 x 0.97866 = 4,893.28, so $4,890. 4,890 / 24 = 203.75, so $210.
  const p = plan(
    {},
    {
      goals: [
        { id: 'g1', kind: 'car', cost: 8000, when: 'y1' },
        { id: 'g2', kind: 'travel', cost: 5000, when: 'y2' },
      ],
    }
  );
  assert.deepEqual(
    goalPlans(p, NOW).map(g => [g.monthly, g.mine]),
    [
      [660, 0],
      [210, 0],
    ]
  );
  const { pages } = goalMonths(p, NOW),
    all = pages.flat();
  assert.deepEqual(
    pages.map(x => x.length),
    [12, 12, 1]
  );
  assert.equal(all[0].total, 870);
  assert.equal(all[0].what, '$660 for a car. $210 for the trip');
  // Eleven months of 660 is 7,260, so the twelfth is 640: with the trip's 210 that month is 850, and 7,900 + 12 x 210 =
  // 10,420 is in place.
  assert.deepEqual([all[11].total, all[11].saved], [850, 10420]);
  assert.deepEqual([all[12].total, all[12].due, all[12].saved], [210, true, 2730]);
  assert.match(all[12].what, /A car: \$7,900 is due$/);
  assert.equal(all[23].total, 60, '23 months of 210 is 4,830; the last is 60');
  assert.equal(
    all.reduce((s, r) => s + r.total, 0),
    12790 // 7,900 + 4,890
  );
  assert.deepEqual(
    goalMonths(plan(), NOW)
      .pages.flat()
      .filter(r => r.total),
    []
  );
});

test('the goal calendar never saves past a cost, for every client', () => {
  for (const { id, plan: p } of CLIENTS) {
    const cost = goalPlans(p, NOW).reduce((s, g) => s + g.price, 0);
    for (const r of goalMonths(p, NOW).pages.flat()) assert.ok(r.saved <= cost + 0.01 && r.total >= 0, id);
  }
});

test('an HSA as a retirement account: this year\u2019s limit, the deductible in cash, and after debt and the full fund', () => {
  const m = hsaMove(plan({ hsa_ok: 'yes', deductible: 1700, hsa_put: 1000 }), false, NOW);
  assert.match(m.title, /^Use your HSA/);
  assert.ok(m.why.includes(`Up to $${REF.limits.hsa.self.toLocaleString('en-US')} can go in`));
  assert.match(m.why, /you put in \$1,000 a year now\. Keep your deductible \(\$1,700\) in cash/);
  assert.match(m.why, /Publication 969/);
  // From 55, $1,000 more; a deductible nobody gave is said in words.
  const older = hsaMove(plan({ hsa_ok: 'yes', age: 56 }), true, NOW);
  assert.ok(older.why.includes((REF.limits.hsa.self + 1000).toLocaleString('en-US')));
  assert.match(older.why, /one year\u2019s deductible in cash/);
  assert.match(older.title, /^Then use/);
  for (const a of [{ hsa_ok: 'no' }, {}, { hsa_ok: 'yes', age: 65 }]) assert.equal(hsaMove(plan(a), false, NOW), null);
  // High-interest debt first: the move waits, so it is never the first thing to do.
  const debt = plan({ hsa_ok: 'yes' }, { debts: [{ id: 'v', kind: 'card', bal: 4000, rate: 0.24, min: 100 }] }),
    list = candidates(debt, NOW);
  assert.ok(list.find(x => x.id === 'hsa').waits);
  assert.ok(list.findIndex(x => x.id === 'hsa') > list.findIndex(x => x.pays));
});
