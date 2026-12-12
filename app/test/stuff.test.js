// SPDX-License-Identifier: AGPL-3.0-only
// The lines behind the tabs of the L (js/math/stuff.js): each page shows what the math returns, and the rows add
// up to the totals the plan already uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { moneyIn, moneyOut, have, allMath } from '../js/math/stuff.js';
import { takeHome, spending, netWorth } from '../js/math/picture.js';
import { SOURCE_KINDS } from '../js/math/income.js';

const plan = () => ({
  a: {
    age: 30,
    work: 'job',
    works: ['job', 'gigs'],
    pay_every: 'two_weeks',
    pay_amt: 1500,
    sources_done: true,
    spend_home: 1200,
    spend_food: 400,
    spend_move: 150,
    spend_bills: 100,
    spend_fun: 300,
  },
  st: { spend_home: 'guess' },
  sources: [{ id: 's1', kind: 'gig', amt: 400, per: 'month' }],
  debts: [{ id: 'c', kind: 'card', bal: 2000, rate: 0.24, min: 60 }],
  accounts: [
    { id: 'a', kind: 'checking', bal: 1500 },
    { id: 'r', kind: 'roth', bal: 9000 },
  ],
});

test('Money in: the paycheck and each source, a month, adding up to take-home', () => {
  const m = moneyIn(plan());
  assert.deepEqual(
    m.rows.map(x => x.label),
    ['Your paycheck', SOURCE_KINDS.gig.name]
  );
  assert.equal(Math.round(m.rows.reduce((t, x) => t + x.v, 0)), Math.round(takeHome(plan()).v));
  assert.equal(m.rows[0].to, 'q/pay_amt?from=plan');
  assert.equal(m.rows[1].to, 'q/sources?from=plan&open=s1');
  assert.equal(m.rough, null);
});

test('Money out: the five groups with how sure each is, and the rough total in words when there is one', () => {
  const m = moneyOut(plan());
  assert.equal(m.rows.length, 5);
  assert.equal(m.rows[0].st, 'guess');
  assert.equal(
    m.rows.reduce((t, x) => t + x.v, 0),
    spending(plan()).v
  );
  const p = plan();
  p.a.spend_total = 3000;
  assert.match(moneyOut(p).rough, /\$2,150 identified, \$850 not yet accounted for/);
});

test('What you have: accounts by kind, and net worth under them', () => {
  const m = have(plan());
  assert.deepEqual(
    m.groups.map(g => [g.name, g.sum]),
    [
      ['Cash', 1500],
      ['Retirement', 9000],
    ]
  );
  assert.equal(m.total.v, netWorth(plan()).v);
});

test('Show the math: every main number comes with how it was worked out', () => {
  const rows = allMath(plan());
  assert.ok(rows.length >= 7);
  assert.ok(rows.every(x => x.label && x.value && x.how));
  assert.ok(rows.some(x => x.label === 'Left over each month'));
});
