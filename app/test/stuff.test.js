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
    accounts_done: true,
    debts_done: true,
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

test('the four numbers: free to spend, net worth, the debt-free date, the time to the next goal', async () => {
  const { fourNumbers } = await import('../js/math/today.js');
  const four = fourNumbers(plan(), new Date('2026-12-12T12:00:00'));
  assert.deepEqual(
    four.map(x => x.label),
    ['Free to spend this month', 'Net worth', 'Debt-free date', 'Time to your next goal']
  );
  assert.equal(four[0].value, '$300'); // the fun money: the month is not short
  assert.match(four[2].value, /^[A-Z][a-z]{2} 20\d\d$/);
  assert.match(four[3].value, /^\d+ (weeks|years)$/);
  assert.ok(four.every(x => x.sub));
  // A short month comes off the fun money, never below zero. No fun amount yet: left over stands in.
  const short = plan();
  short.a.pay_amt = 500;
  assert.equal(fourNumbers(short)[0].value, '$0');
  const rough = plan();
  delete rough.a.spend_fun;
  assert.equal(fourNumbers(rough)[0].label, 'Left over each month');
  // Net worth below zero names the first milestone.
  const owing = plan();
  owing.debts[0].bal = 40000;
  assert.equal(fourNumbers(owing)[1].sub, 'Zero is your first milestone');
});

test('the real hourly wage: three taps, on paper against real, with the idea credited', async () => {
  const { trueWage, hourly } = await import('../js/math/joy.js');
  const p = plan();
  assert.equal(trueWage(p), null); // not until the three taps are in
  const before = hourly(p);
  Object.assign(p.a, { work_hours: 45, commute: 5, work_costs: 250 });
  const w = trueWage(p);
  // Own take-home: $1,500 x 26 / 12 + $400 = $3,650. Real: ($3,650 - $250) / (50 hours x 52 / 12).
  assert.equal(Math.round(w.real * 100), Math.round((3400 / ((50 * 52) / 12)) * 100));
  assert.ok(w.paper > w.real);
  assert.match(w.line, /^Your job pays \$\d+ an hour on paper\. Your real hourly wage is \$16\.$/);
  assert.match(w.how, /Vicki Robin and Joe Dominguez/);
  assert.ok(hourly(p) < before); // joy per hour of work now counts all the time work takes
});
