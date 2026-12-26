// SPDX-License-Identifier: AGPL-3.0-only
// The rough plan: greyed from typical numbers after age and work, sharper with each answer. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { roughPlan, typicalFill, typicalPay, typicalInvested, roughLine } from '../js/math/rough.js';
import { leftOver } from '../js/math/picture.js';
import { outlook } from '../js/math/outlook.js';

const NOW = new Date(2026, 11, 12);
const full = () => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    pay_every: 'month',
    pay_amt: 4000,
    spend_home: 1500,
    spend_food: 500,
    spend_move: 100,
    spend_bills: 200,
    spend_fun: 300,
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
  },
  st: {},
  accounts: [{ id: 'k', kind: 'k401', bal: 20000 }],
  debts: [{ id: 'c', kind: 'card', bal: 3000, rate: 0.24 }],
  done: {},
});

test('nothing shows before age and work; right after them, a plan from typical numbers, all grey', () => {
  assert.equal(roughPlan({ a: { why: ['okay'] } }, NOW), null);
  assert.equal(roughPlan({ a: { age: 30 } }, NOW), null);
  const r = roughPlan({ a: { age: 30, work: 'job' } }, NOW);
  assert.deepEqual(
    r.lines.map(l => l.id),
    ['left', 'debt', 'work']
  );
  assert.ok(r.rough && r.lines.every(l => !l.solid));
  assert.match(r.lines[0].value, /^About \$\d/);
  assert.equal(r.lines[1].value, 'After your debts are in');
  assert.match(r.lines[2].value, /^Around age \d\d$/);
  assert.match(r.note, /typical numbers for your pay, your spending, what you owe and what you have/);
  assert.match(r.summary, /^About \$[\d,]+ left over a month \u00b7 work optional around age \d\d$/);
});

test('typical pay is the BLS median after tax, typical invested is the row for the age', () => {
  assert.ok(typicalPay() > 3500 && typicalPay() < 5000, `typical take-home ${typicalPay()}`);
  // By age (Eli, Dec 12 2026): a 22-year-old gets the 20 to 24 row, a 40-year-old the 35 to 44 row, 70 the 65+ row.
  assert.ok(typicalPay(22) < typicalPay(30) && typicalPay(30) < typicalPay(40), 'pay rises to the middle years');
  assert.ok(typicalPay(70) < typicalPay(50) && typicalPay(18) < typicalPay(22));
  const young = typicalFill({ a: { age: 22, work: 'job' } }).q.a.pay_amt,
    mid = typicalFill({ a: { age: 40, work: 'job' } }).q.a.pay_amt;
  assert.equal(young, typicalPay(22));
  assert.ok(mid > young, "the rough plan uses the pay of the person's own age group");
  assert.equal(typicalInvested(30), 21000);
  assert.equal(typicalInvested(47), 133000);
});

test('each answer replaces a typical number, and a line turns solid when every number under it is theirs', () => {
  const p = { a: { age: 30, work: 'job', pay_every: 'month', pay_amt: 4000 }, accounts: [], debts: [] };
  let r = roughPlan(p, NOW);
  assert.ok(!r.lines[0].solid, 'spending is still typical');
  Object.assign(p.a, { spend_home: 1500, spend_food: 500, spend_move: 100, spend_bills: 200, spend_fun: 300 });
  r = roughPlan(p, NOW);
  assert.deepEqual([r.lines[0].value, r.lines[0].solid], ['About $1,400', true]);
  assert.ok(!r.lines[1].solid && !r.lines[2].solid);
  // A debt on the list with no balance yet keeps the debt line grey.
  p.a.debts_done = true;
  p.debts = [{ id: 'c', kind: 'card' }];
  assert.ok(!roughPlan(p, NOW).lines[1].solid);
  p.debts[0].bal = 3000;
  r = roughPlan(p, NOW);
  assert.ok(r.lines[1].solid);
  assert.match(r.lines[1].value, /^Around \w+ 20\d\d$/);
});

test('with every answer in, the rough plan is the plan: same numbers, nothing grey', () => {
  const p = full(),
    r = roughPlan(p, NOW),
    { q, typical } = typicalFill(p);
  assert.equal(typical.size, 0);
  assert.ok(!r.rough && r.lines.every(l => l.solid));
  assert.equal(r.note, 'Every line is from your own answers.');
  assert.equal(leftOver(q).v, leftOver(p).v);
  assert.equal(outlook(q, NOW).planAge, outlook(p, NOW).planAge);
});

test('between jobs and couples: no pay is invented for someone who did not give one', () => {
  const b = roughPlan({ a: { age: 40, work: 'between' } }, NOW);
  assert.equal(b.lines[0].value, 'After what comes in and goes out is in');
  assert.equal(b.lines[2].value, 'After your spending is in');
  assert.equal(b.summary, 'It fills in as you answer');
  const c = typicalFill({ a: { age: 40, work: 'job', couple: 'yes' } });
  assert.equal(c.q.a.p_work, 'none');
});

test('once the plan shows: a rough plan says so and names up to three numbers that would sharpen it most', () => {
  const p = full();
  assert.equal(roughLine(p, NOW), null);
  p.st = { pay_amt: 'guess', spend_home: 'guess' };
  p.debts[0].st = { bal: 'guess' };
  const r = roughLine(p, NOW);
  assert.ok(r.top.length >= 1 && r.top.length <= 3);
  assert.match(
    r.line,
    /^This is a rough plan: a range you tapped, .* counts as a guess\. The real numbers? here would/
  );
});
