// SPDX-License-Identifier: AGPL-3.0-only
// Fix round 5: what the test of three made-up people found (a renter with blanks, a couple with a mortgage and one
// rough total, a retired couple). Each amount here was worked out by hand, in the comment above its test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { settle, shareSay } from '../js/math/guess.js';
import { minimums, leftOver, realDebts, isHeavy, minimumOf, rateOf } from '../js/math/picture.js';
import { path } from '../js/math/path.js';
import { candidates } from '../js/math/moves.js';

const NOW = new Date(2026, 11, 27, 12),
  who = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`),
  // The couple of the report: 38, two paychecks (7,150 + 4,766.67 a month), 7,400 going out, one rough total owed.
  rough = (kinds, total) =>
    settle({
      v: 1,
      a: {
        age: 38,
        work: 'job',
        couple: 'yes',
        pay_every: 'two_weeks',
        pay_amt: 3300,
        p_work: 'job',
        p_pay_every: 'two_weeks',
        p_pay_amt: 2200,
        spend_total: 7400,
        have_total: 23500,
        owe_total: total,
        debts_done: true,
        accounts_done: true,
      },
      st: {},
      debts: kinds.map(kind => ({ id: kind, kind, st: {} })),
      accounts: [],
      done: {},
      log: [],
    }),
  owes = p => Object.fromEntries(realDebts(p).map(d => [d.kind, d.bal])),
  heavy = p =>
    realDebts(p)
      .filter(isHeavy)
      .map(d => d.kind);

// Car loan and mortgage, $369,500: a typical car loan is $15,000, so the mortgage is 354,500. The car's payment is 2%
// of its balance, $300. The mortgage's is 30 years at 6.5%: 354,500 x .065/12 / (1 - (1 + .065/12)^-360) = $2,240.68, and it
// is in Home. A month: 11,916.67 - 7,400 - 300 = 4,216.67 left. Interest: 1,920.21 + 89.25 = $2,009.46.
test('1: a rough total takes the kinds picked: car loan and mortgage', () => {
  const p = rough(['car', 'mortgage'], 369500);
  assert.deepEqual(owes(p), { car: 15000, mortgage: 354500 });
  near(minimums(p).v, 300);
  near(minimumOf(realDebts(p).find(d => d.kind === 'mortgage')), 2240.68, 0.01);
  near(leftOver(p).v, 4216.67);
  near(
    realDebts(p).reduce((s, d) => s + (d.bal * rateOf(d)) / 12, 0),
    2009.46
  );
  assert.deepEqual(heavy(p), [], 'nothing is called high-interest debt');
  assert.equal(path(p).find(s => s.id === 'heavy').done, true);
  assert.ok(!candidates(p, NOW).some(m => ['heavy', 'freeup'].includes(m.id)));
  assert.ok(realDebts(p).every(d => d.rough && d.st.bal === 'guess'));
  assert.deepEqual(
    realDebts(p).map(d => d.name),
    ['Car loan (a guess)', 'Mortgage (a guess)']
  );
  assert.match(shareSay(p), /\$15,000 car loan \(from typical balances\) and what is left, \$354,500 mortgage\. A guess/);
  assert.match(minimums(p).how, /^\$300 Car loan = \$300 a month\. Your rough total takes the kinds you picked/);
});

// Card and student loan, $30,000: typical balances 6,000 and 28,000, so the card is 6/34 of it, $5,294, in steps of
// $100: 5,300. The student loan is the rest, 24,700.
test('1: a rough total takes the kinds picked: card and student loan', () => {
  const p = rough(['card', 'student'], 30000);
  assert.deepEqual(owes(p), { card: 5300, student: 24700 });
  assert.deepEqual(heavy(p), ['card'], 'only the card is high-interest debt');
  // 5,300 x 1% + 5,300 x 24% / 12 = 159; 24,700 x 1.1% = 271.70.
  near(minimums(p).v, 430.7, 0.01);
});

test('1: one kind picked takes it all; "other" and nothing picked stay a middle guess', () => {
  assert.deepEqual(owes(rough(['card'], 9000)), { card: 9000 });
  assert.deepEqual(heavy(rough(['card'], 9000)), ['card']);
  assert.deepEqual(owes(rough(['mortgage'], 300000)), { mortgage: 300000 });
  assert.equal(minimums(rough(['mortgage'], 300000)).v, 0);
  for (const p of [rough(['other'], 9000), rough([], 9000)]) {
    assert.deepEqual(owes(p), { other: 9000 });
    near(minimums(p).v, 270); // 3% of 9,000
    assert.ok(shareSay(p));
  }
  assert.equal(shareSay(who('cards')), '');
});

// A total smaller than a typical balance: beside a mortgage the other kinds together take no more than half.
test('1: the parts always add up, and the lines with a balance come off first', () => {
  assert.deepEqual(owes(rough(['car', 'mortgage'], 12000)), { car: 6000, mortgage: 6000 });
  for (const kinds of [
    ['card', 'student', 'car', 'mortgage'],
    ['card', 'medical', 'bnpl', 'family', 'payday', 'personal', 'other'],
  ])
    for (const total of [40, 450, 9999, 61234, 400000]) {
      const p = rough(kinds, total);
      assert.equal(
        realDebts(p).reduce((s, d) => s + d.bal, 0),
        total,
        `${kinds} ${total}`
      );
      assert.ok(realDebts(p).every(d => d.bal > 0));
    }
  // The car's balance is typed: the rest is all mortgage. A rate typed on a line with no balance counts.
  const p = rough(['car', 'mortgage'], 369500);
  Object.assign(
    p.debts.find(d => d.id === 'car'),
    { bal: 14500, rate: 0.06 }
  );
  p.debts.find(d => d.id === 'mortgage').rate = 0.03;
  settle(p);
  assert.deepEqual(owes(p), { car: 14500, mortgage: 355000 });
  assert.equal(realDebts(p).find(d => d.kind === 'mortgage').rate, 0.03);
  assert.equal(settle(p).debts.length, 3, 'settling twice changes nothing');
  // Every line has its balance and the guess was higher: the rest goes with the largest debt, not a new kind.
  p.debts.find(d => d.id === 'mortgage').bal = 352000;
  settle(p);
  assert.deepEqual(
    p.debts.filter(d => d.rough).map(d => [d.kind, d.bal]),
    [['mortgage', 3000]]
  );
  assert.deepEqual(heavy(p), []);
});
