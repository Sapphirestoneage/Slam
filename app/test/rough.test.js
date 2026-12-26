// SPDX-License-Identifier: AGPL-3.0-only
// Typical numbers that stand in until the person's own are in. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { typicalFill, typicalPay, typicalInvested, roughLine } from '../js/math/core/rough.js';
import { leftOver } from '../js/math/core/picture.js';
import { outlook } from '../js/math/plan/outlook.js';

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

test('with every answer in, nothing is typical and the copy is the plan: same numbers', () => {
  const p = full(),
    { q, typical } = typicalFill(p);
  assert.equal(typical.size, 0);
  assert.equal(leftOver(q).v, leftOver(p).v);
  assert.equal(outlook(q, NOW).planAge, outlook(p, NOW).planAge);
});

test('couples: no pay is invented for a partner who did not give one', () => {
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
