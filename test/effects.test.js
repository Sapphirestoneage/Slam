// SPDX-License-Identifier: AGPL-3.0-only
// The effects contract (js/math/effects.js, NEXTQ-1 step 1), worked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EFFECT_KINDS, effect, effectsOf, effectAt, timelineOf, upFrontOf, setAsideOf } from '../js/math/effects.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test('the contract: four kinds, and anything else is not an effect', () => {
  assert.deepEqual(EFFECT_KINDS, ['monthly', 'oneTime', 'debt', 'asset']);
  assert.equal(effect({ kind: 'weekly', amount: 5 }), null);
  assert.equal(effect({ kind: 'monthly', amount: NaN }), null);
  assert.equal(effect({ kind: 'debt', amount: -100 }), null, 'a debt is an amount owed, never a minus');
  assert.deepEqual(effect({ kind: 'monthly', amount: -200, label: 'Rent' }), { kind: 'monthly', amount: -200, start: 0, end: null, growth: 0, label: 'Rent' });
  assert.equal(effect({ kind: 'oneTime', amount: -5, start: 3, end: 9 }).end, null, 'a one-time amount has no end');
  assert.equal(effect({ kind: 'asset', amount: 5, as: 'cash' }).as, 'cash');
  assert.equal(effect({ kind: 'asset', amount: 5, as: 'gold' }).as, undefined);
  assert.equal(effectsOf([{ kind: 'monthly', amount: 0 }, null, { kind: 'oneTime', amount: 10 }]).length, 1);
  assert.deepEqual(effectsOf(undefined), []);
});

test('a monthly amount steps up once a year and stops at its end', () => {
  const rent = effect({ kind: 'monthly', amount: -2000, start: 2, end: 26, growth: 0.03 });
  assert.equal(effectAt(rent, 1), 0); assert.equal(effectAt(rent, 2), -2000); assert.equal(effectAt(rent, 13), -2000);
  near(effectAt(rent, 14), -2060); near(effectAt(rent, 25), -2060); assert.equal(effectAt(rent, 26), 0);
});

test('a debt is paid down by one level payment to zero at its end', () => {
  // $10,000 at 12% a year over 12 months: the level payment is $888.49; after one payment $9,211.51 is left
  const d = effect({ kind: 'debt', amount: 10000, growth: 0.12, end: 12 });
  assert.equal(effectAt(d, 0), 10000); near(effectAt(d, 1), 9211.51); near(effectAt(d, 11), 879.69); assert.equal(effectAt(d, 12), 0);
  assert.equal(effectAt(effect({ kind: 'debt', amount: 500, growth: 0.2 }), 300), 500, 'no end: it stays');
  near(effectAt(effect({ kind: 'debt', amount: 1200, end: 12 }), 3), 900);
});

test('an asset grows by the month, and a car loses value', () => {
  near(effectAt(effect({ kind: 'asset', amount: 300000, growth: 0.03 }), 24), 300000 * 1.03 ** 2);
  near(effectAt(effect({ kind: 'asset', amount: 30000, growth: -0.15 }), 12), 25500);
});

test('a timeline adds a list up month by month', () => {
  const list = [{ kind: 'oneTime', amount: -60000, label: 'Down payment' }, { kind: 'oneTime', amount: 500, label: 'A refund' }, { kind: 'monthly', amount: -300, label: 'More a month' }, { kind: 'asset', amount: 300000, growth: 0.03, label: 'Home' }, { kind: 'debt', amount: 240000, growth: 0.065, end: 360, label: 'Loan' }, { kind: 'asset', amount: 9000, as: 'cash', label: 'Fund' }];
  const T = timelineOf(list, 24);
  assert.equal(T.cash[0], -59800); assert.equal(T.cash[5], -300); assert.equal(T.asset[0], 300000); assert.equal(T.debt[0], 240000);
  assert.ok(T.debt[23] < 240000 && T.debt[23] > 230000);
  assert.equal(upFrontOf(list), 59500); assert.equal(setAsideOf(list), 9000);
  assert.equal(upFrontOf([{ kind: 'oneTime', amount: 900 }]), 0, 'money in is not cash needed');
});
