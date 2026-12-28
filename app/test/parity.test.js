// SPDX-License-Identifier: AGPL-3.0-only
// The app's math must give the same answers as the tested SLAM math in js/math. The rewrite ports formulas, not code,
// so these checks make sure nobody's numbers move.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as old from '../../js/math/fi.js';
import * as oldDebt from '../../js/math/debt.js';
import * as oldAssets from '../../js/math/assets.js';
import { monthsTo, monthlyFor } from '../js/math/retire/retire.js';
import { payoff } from '../js/math/core/debt.js';
import { minimumOf, bigE } from '../js/math/core/picture.js';
import { RULES } from '../js/math/core/rules.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test('FI date in months matches fiDate', () => {
  for (const [inv, mo, target] of [
    [0, 500, 1_000_000],
    [25_000, 1_200, 900_000],
    [150_000, 0, 1_500_000],
    [5_000, 3_000, 600_000],
  ]) {
    const was = old.fiDate({
      invested: inv,
      monthlyInvesting: mo,
      realReturn: RULES.realReturn,
      target,
    }).value;
    assert.equal(monthsTo(inv, mo, target), was);
  }
});

test('Coast FI matches coastFi', () => {
  for (const age of [22, 30, 41]) {
    const was = old.coastFi({
      fiNumber: 1_200_000,
      realReturn: RULES.realReturn,
      age,
      retireAge: RULES.retireAge,
    }).value;
    near(1_200_000 / (1 + RULES.realReturn) ** (RULES.retireAge - age), was, 1e-9);
  }
});

test('monthly needed matches solveMonthlySaving', () => {
  const was = old.solveMonthlySaving({
    invested: 20_000,
    realReturn: RULES.realReturn,
    target: 1_000_000,
    months: 360,
  });
  near(monthlyFor(20_000, 1_000_000, 360), was.value, 0.001);
});

test('card minimum matches cardMinimum', () => {
  for (const bal of [400, 3_000, 12_500]) {
    near(minimumOf({ kind: 'card', bal, rate: 0.24 }), oldDebt.cardMinimum({ balance: bal, apr: 0.24 }).value, 1e-9);
  }
});

test('avalanche payoff matches payoffPlan', () => {
  const ds = [
    { id: 'a', kind: 'card', bal: 6_000, rate: 0.27, min: 180 },
    { id: 'b', kind: 'car', bal: 9_000, rate: 0.07, min: 250 },
    { id: 'c', kind: 'student', bal: 20_000, rate: 0.05, min: 220 },
  ];
  for (const extra of [0, 150, 600]) {
    const was = oldDebt.payoffPlan(
      ds.map(d => ({ name: d.id, balance: d.bal, apr: d.rate, payment: d.min })),
      { extra }
    );
    const now = payoff(ds, { extra });
    assert.equal(now.months, was.months);
    near(now.interest, was.interest, 1e-6);
  }
});

test('big e matches the Rule of 5', () => {
  const p = {
    a: { age: 30, spend_home: 1500, spend_food: 500, spend_move: 300, spend_bills: 200, spend_fun: 500 },
    debts: [],
  };
  near(bigE(p).v, oldAssets.ruleOf5({ age: 30, spending: 3000 }).value, 1e-9);
});

test('Quiet Quitting FI matches quietQuittingFi', async () => {
  const { quietQuittingFi } = await import('../../js/math/foo.js');
  const { retirement } = await import('../js/math/retire/retire.js');
  const p = {
    a: {
      age: 28,
      retire_age: 60,
      spend_home: 1500,
      spend_food: 500,
      spend_move: 300,
      spend_bills: 200,
      spend_fun: 500,
      retire_monthly: 0,
      accounts_done: true,
    },
    accounts: [{ kind: 'roth', bal: 20000 }],
    debts: [],
  };
  const r = retirement(p);
  const was = quietQuittingFi({
    // The number for stopping at 60, the age wanted (Eli, answer to 683).
    fiNumber: r.fiStop,
    realReturn: RULES.realReturn,
    age: 28,
    fiAge: 60,
    yearlyMinimum: RULES.iraLimit,
  }).value;
  near(r.quiet, was, 1e-9);
});
