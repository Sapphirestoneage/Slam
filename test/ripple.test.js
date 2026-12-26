// SPDX-License-Identifier: AGPL-3.0-only
// The ripple (js/math/ripple.js, NEXTQ-1 step 2): the shared next questions, worked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ripplePace, investedDifference, costVsRetirement, delayToGoal, hoursOfWork, costGrowthOf } from '../js/math/ripple.js';
import { qcInvested } from '../js/math/quick.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test('the pace is the plan\'s own: 7% after inflation, 2% inflation, 4% taken out', () => {
  assert.deepEqual(ripplePace(ref), { r: 0.07, inflation: 0.02, wr: 0.04 });
});

test('a gap invested: a lump, a monthly amount, and a gap that widens each year', () => {
  near(investedDifference(0, 10000, 10, 0.07).total, 10000 * 1.07 ** 10);
  near(investedDifference(100, 0, 30, 0.07).total, qcInvested(100, 0.07, 360), 0.01); // the same answer as the growth tool
  const flat = investedDifference(100, 0, 2, 0), up = investedDifference(100, 0, 2, 0, 0.1);
  assert.equal(flat.total, 2400); near(up.total, 1200 + 1320); assert.equal(up.put, up.total); assert.deepEqual(flat.path, [0, 1200, 2400]);
  const both = investedDifference(-50, 60000, 5, 0.07);
  near(both.total, 60000 * 1.07 ** 5 - qcInvested(50, 0.07, 60)); near(both.gain, both.total - (60000 - 3000));
  assert.equal(investedDifference(100, 0, 0, 0.07).ready, false); assert.equal(investedDifference(100, 0, 5, null).ready, false);
});

test('what it costs at the age work stops: 65 unless the plan says another age', () => {
  const r = costVsRetirement(1000, 35, undefined, 0.07);
  assert.equal(r.years, 30); near(r.later, 7612.26); near(r.times, 7.6123, 0.0001);
  assert.equal(costVsRetirement(1000, 35, null, 0.07).retireAge, 65);
  assert.equal(costVsRetirement(1000, 35, 55, 0.07).years, 20);
  assert.equal(costVsRetirement(1000, 70, 65, 0.07).later, 1000, 'past that age: no years left to grow');
  assert.equal(costVsRetirement(1000, null, 65, 0.07).ready, false);
});

test('the delay to a goal: saving it again, or a slower pace for good', () => {
  assert.equal(delayToGoal({ dollars: 1200 }, { left: 9000, monthly: 500 }).months, 3);
  assert.equal(delayToGoal({ monthly: 100 }, { left: 6000, monthly: 500 }).months, 3); // 15 months at $400, 12 at $500
  assert.equal(delayToGoal({ monthly: 500 }, { left: 6000, monthly: 500 }).never, true);
  assert.equal(delayToGoal({ dollars: 1200 }, null).ready, false);
  assert.equal(delayToGoal({ dollars: 1200 }, { left: 9000, monthly: 0 }).ready, false);
});

test('hours of work at the real hourly wage', () => {
  const r = hoursOfWork(1000, 25);
  assert.equal(r.hours, 40); assert.equal(r.days, 5); assert.equal(r.weeks, 1);
  assert.equal(hoursOfWork(1000, 0).ready, false);
});

test('each yearly cost rise has a source and a date, or is marked a guess', () => {
  const keys = ['rent', 'propertyTax', 'homeInsurance', 'hoa', 'maintenance', 'carInsurance'];
  assert.deepEqual(Object.keys(ref.costGrowth.rates), keys);
  for (const k of keys) { const g = costGrowthOf(ref, k); assert.ok(g.rate > 0 && g.rate < 0.2 && g.source.length > 20 && /^\d{4}-\d{2}-\d{2}$/.test(g.date), k); assert.equal(g.guess, /^Guess for Eli/.test(g.source), `${k}: a rate with no source says Guess for Eli`); }
  assert.deepEqual(keys.filter(k => costGrowthOf(ref, k).guess), ['hoa', 'maintenance']);
  assert.equal(costGrowthOf(ref, 'groceries'), null);
});
