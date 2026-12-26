// SPDX-License-Identifier: AGPL-3.0-only
// BL.6 (SLAM-APP-ALL-1, sitting 3): the vesting schedule gives the unvested amount by date.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vsPlan, vsAt } from '../js/math/vesting.js';
import { crVested } from '../js/math/career.js';

test('a cliff, by hand: $6,000 unvested, all yours in June 2028', () => {
  const P = vsPlan({ unvested: 6000, schedule: 'Cliff', vestDate: '2028-06', nowYm: '2026-12' });
  assert.equal(P.ready, true); assert.equal(P.from, 'date'); assert.equal(P.fullYm, '2028-06');
  assert.deepEqual(P.steps, [{ ym: '2028-06', months: 18, amount: 6000, left: 0 }]);
  assert.equal(vsAt(P, '2026-12'), 6000); assert.equal(vsAt(P, '2028-05'), 6000, 'the month before: none of it yet'); assert.equal(vsAt(P, '2028-06'), 0); assert.equal(vsAt(P, '2030-01'), 0);
});

test('graded, by hand: $6,000 unvested, fully vested June 2029: three equal steps a year apart', () => {
  const P = vsPlan({ unvested: 6000, schedule: 'Graded', vestDate: '2029-06', nowYm: '2026-12' });
  // 30 months to go: steps in June 2027, June 2028, June 2029 (the first is 6 months out), $2,000 each
  assert.deepEqual(P.steps, [{ ym: '2027-06', months: 6, amount: 2000, left: 4000 }, { ym: '2028-06', months: 18, amount: 2000, left: 2000 }, { ym: '2029-06', months: 30, amount: 2000, left: 0 }]);
  assert.equal(vsAt(P, '2027-05'), 6000); assert.equal(vsAt(P, '2027-06'), 4000); assert.equal(vsAt(P, '2028-12'), 2000); assert.equal(vsAt(P, '2029-06'), 0);
  // the same rule as the IRS 6-year graded schedule (career.js): 3 years of service in Dec 2026 means 40% vested of a
  // $10,000 match, so $6,000 unvested; 20% more ($2,000) at each of years 4, 5 and 6
  assert.equal(crVested('graded6', 3), 40); assert.equal(10000 * (1 - crVested('graded6', 3) / 100), 6000);
  assert.equal(10000 * (crVested('graded6', 4) - crVested('graded6', 3)) / 100, P.steps[0].amount);
  assert.equal(P.steps.reduce((t, s) => t + s.amount, 0), 6000, 'the steps add up to the unvested amount');
});

test('no month typed: years from today; a third that does not divide evenly still adds up', () => {
  const Y = vsPlan({ unvested: 1000, schedule: 'Graded', vestYears: 2.5, nowYm: '2026-12' });
  assert.equal(Y.from, 'years'); assert.equal(Y.fullYm, '2029-06'); assert.equal(Y.steps.length, 3);
  assert.deepEqual(Y.steps.map(s => [s.ym, s.amount, s.left]), [['2027-06', 333.33, 666.67], ['2028-06', 333.33, 333.33], ['2029-06', 333.33, 0]]);
  const date = vsPlan({ unvested: 1000, schedule: 'Graded', vestDate: '2028-01', vestYears: 9, nowYm: '2026-12' });
  assert.equal(date.from, 'date', 'a typed month wins over the years'); assert.equal(date.steps.length, 2);
});

test('empty is not zero, and the odd cases say what they are', () => {
  assert.deepEqual(vsPlan({ schedule: 'Cliff', vestDate: '2028-06', nowYm: '2026-12' }).needs, ['the unvested amount']);
  assert.deepEqual(vsPlan({ unvested: 500, schedule: 'Graded', nowYm: '2026-12' }).needs, ['the month it is all yours']);
  assert.deepEqual(vsPlan({ unvested: 500, vestDate: '2028-06', nowYm: '2026-12' }).needs, ['the kind of schedule']);
  assert.equal(vsPlan({ unvested: 0, schedule: 'Cliff', vestDate: '2028-06', nowYm: '2026-12' }).ready, false);
  const now = vsPlan({ unvested: 500, schedule: 'Immediate', nowYm: '2026-12' }); assert.equal(now.immediate, true); assert.deepEqual(now.steps, []);
  const past = vsPlan({ unvested: 500, schedule: 'Cliff', vestDate: '2026-03', nowYm: '2026-12' }); assert.equal(past.passed, true); assert.deepEqual(past.steps, []);
  assert.equal(vsAt(vsPlan({}), '2027-01'), null);
});
