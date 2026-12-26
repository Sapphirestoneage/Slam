// SPDX-License-Identifier: AGPL-3.0-only
// The math of the front page's questions (js/math/ask.js): each checked against numbers worked by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { askRent, askDebtInvest, askPayoff, askFund, askRetire, askFire, askFreeSpend, askMatch, askRoth, askGrow, askCombine, askFee, askUneven, askJobLoss, askWindfall, ASK_STEPS } from '../js/math/ask.js';
const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('rent: 35% of take-home is the line, and the landlord wants 40 times the rent a year', () => {
  const R = askRent({ takeHome: 5000, rent: 1410 });
  assert.equal(R.line, 1750); assert.equal(R.spare, 340); assert.equal(R.fits, true); assert.equal(R.landlordYear, 56400);
  assert.equal(askRent({ takeHome: 4000, rent: 1600 }).spare, -200);
  assert.equal(askRent({ takeHome: 5000 }).ready, false);
});
test('debt or invest: the match first, heavy debt next, then investing', () => {
  assert.equal(askDebtInvest({ apr: 0.24, extra: 200, match: true }, ref).pick, 'match');
  assert.equal(askDebtInvest({ apr: 0.24, extra: 200 }, ref).pick, 'debt');
  assert.equal(askDebtInvest({ apr: 0.08, extra: 200 }, ref).pick, 'debt');
  const R = askDebtInvest({ apr: 0.04, extra: 200 }, ref);
  assert.equal(R.pick, 'invest'); assert.equal(R.put, 12000);
  assert.ok(R.toMarket > R.toDebt && R.toDebt > R.put);
  near(R.toDebt, 200 * ((1 + 0.04 / 12) ** 60 - 1) / (0.04 / 12), 0.01);
});
test('card payoff: $5,000 at 24% paying $200 is 36 months; $100 more is sooner and cheaper', () => {
  const R = askPayoff({ balance: 5000, apr: 0.24, payment: 200 });
  assert.equal(R.months, 36); near(R.interest, 2001, 5); assert.equal(R.path.length, 37); // -ln(1 - 0.02 x 5000 / 200) / ln(1.02) = 35.003, so a small 36th payment
  assert.ok(R.months2 < R.months && R.saved > 0 && R.sooner === R.months - R.months2);
  const N = askPayoff({ balance: 5000, apr: 0.24, payment: 90 });
  assert.equal(N.never, true); assert.equal(N.need, 101);
});
test('emergency fund: age 32 is 6.4 months of spending', () => {
  const R = askFund({ age: 32, spending: 3000, cash: 6000 });
  assert.equal(R.months, 6.4); assert.equal(R.target, 19200); assert.equal(R.have, 2); assert.equal(R.gap, 13200); assert.equal(R.full, false);
  assert.equal(askFund({ age: 30, spending: 2000, cash: 12000 }).full, true);
});
test('retire: what it grows to against 25 times a year of spending', () => {
  const R = askRetire({ age: 35, invested: 50000, monthly: 500, spending: 4000 }, ref);
  assert.equal(R.need, 1200000); assert.equal(R.years, 30); assert.equal(R.path.length, 31);
  near(R.at, 50000 * 1.07 ** 30 + 500 * (1.07 ** 30 - 1) / (1.07 ** (1 / 12) - 1), 1);
  const there = askRetire({ age: 35, invested: 50000, monthly: R.monthlyNeeded, spending: 4000 }, ref);
  near(there.at, 1200000, 1); assert.equal(R.onTrack, false);
});
test('FIRE number: spending a year times 25, and the months to reach it', () => {
  const R = askFire({ spending: 4000, invested: 100000, monthly: 1500 }, ref);
  assert.equal(R.number, 1200000); assert.equal(R.fat, 1800000); near(R.share, 1 / 12, 1e-9);
  assert.ok(R.months > 200 && R.months < 320);
  assert.equal(askFire({ spending: 4000, invested: 1300000 }, ref).months, 0);
  assert.equal(askFire({ spending: 4000 }, ref).months, null);
});
test('guilt-free: what is left after bills and saving, a month, a week and a day', () => {
  const R = askFreeSpend({ takeHome: 5000, bills: 3000, saving: 750 });
  assert.equal(R.free, 1250); near(R.week, 288.46, 0.01); near(R.day, 41.1, 0.01); assert.equal(R.share, 0.25);
});
test('match: 3% in against 50% of the first 6% leaves half the match unclaimed', () => {
  const R = askMatch({ grossYear: 80000, mine: 0.03, matchPct: 0.5, capPct: 0.06 }, ref);
  assert.equal(R.got, 1200); assert.equal(R.full, 2400); assert.equal(R.left, 1200); near(R.costMonth, 200, 1e-9);
  assert.ok(R.later > 100000);
  assert.equal(askMatch({ grossYear: 80000, mine: 0.08, matchPct: 0.5, capPct: 0.06 }, ref).left, 0);
});
test('Roth or traditional: the same money either way when the rates match', () => {
  const same = askRoth({ grossYear: 80000, later: 0.22 }, ref);
  assert.equal(same.now, 0.22); assert.equal(same.pick, 'either'); near(same.roth, same.trad, 1e-6);
  assert.equal(askRoth({ grossYear: 80000, later: 0.12 }, ref).pick, 'traditional');
  assert.equal(askRoth({ grossYear: 40000, later: 0.22 }, ref).pick, 'roth');
});
test('growth: $100 a month for 30 years at 7%', () => {
  const R = askGrow({ monthly: 100, years: 30 }, ref);
  near(R.total, 100 * (1.07 ** 30 - 1) / (1.07 ** (1 / 12) - 1), 0.5); assert.equal(R.put, 36000); assert.equal(R.path.length, 31); assert.equal(R.path[0], 0);
});
test('combine: three taps pick a set-up and two pays split the bills in proportion', () => {
  assert.equal(askCombine({ goals: 'yes', debt: 'no', own: 'none' }).model, 'one');
  assert.equal(askCombine({ goals: 'no', debt: 'yes', own: 'lots' }).model, 'apart');
  const R = askCombine({ goals: 'yes', debt: 'yes', own: 'some', mine: 6000, theirs: 4000, shared: 3000 });
  assert.equal(R.model, 'three'); assert.equal(R.split.mine, 1800); assert.equal(R.split.theirs, 1200); assert.equal(R.split.even, 1500);
  assert.equal(askCombine({ goals: 'yes' }).ready, false);
});
test('advisor fee: 1% a year on $100,000 for 30 years', () => {
  const R = askFee({ invested: 100000, fee: 0.01, years: 30 }, ref);
  near(R.without, 100000 * 1.07 ** 30, 1); near(R.with, 100000 * (1.07 * 0.99) ** 30, 1); assert.equal(R.firstYear, 1000);
  assert.ok(R.share > 0.25 && R.share < 0.27);
});
test('uneven income: pay yourself the bills when the low month cannot, and hold three months of the gap', () => {
  const R = askUneven({ low: 2500, typical: 5000, bills: 3200 });
  assert.equal(R.steady, 3200); assert.equal(R.short, 700); assert.equal(R.buffer, 2100); assert.equal(R.extra, 1800); assert.equal(R.monthsToFill, 2);
  const C = askUneven({ low: 4000, typical: 6000, bills: 3000 });
  assert.equal(C.steady, 4000); assert.equal(C.buffer, 0); assert.equal(C.covered, true);
});
test('job loss: cash over spending, longer with unemployment pay and a cut', () => {
  const R = askJobLoss({ cash: 12000, spending: 4000 });
  assert.equal(R.months, 3);
  const U = askJobLoss({ cash: 12000, spending: 4000, weekly: 500, cut: 0.25, age: 30 });
  assert.ok(U.months > R.months); assert.equal(U.target, 6);
});
test('raise or bonus: a tenth of a bonus and half of a raise to enjoy, the rest to the step picked', () => {
  const B = askWindfall({ amount: 5000, kind: 'bonus', step: 'debt' }, ref);
  assert.equal(B.enjoy, 500); assert.equal(B.work, 4500); assert.equal(B.stepName, 'Debt at 8% or more');
  const Rz = askWindfall({ amount: 400, kind: 'raise', step: 'invest' }, ref);
  assert.equal(Rz.enjoy, 200); assert.equal(Rz.work, 200); assert.ok(Rz.later > 200 * 120);
  assert.equal(ASK_STEPS.length, 5);
});

// SLAM-HOME-2: every tap question has one right answer for everyone, so the math takes the new answers and any
// number a person can type in a box.
test('any number a person can type: an answer or "not ready", never a broken number', () => {
  const late = askRetire({ age: 75, invested: 300000, monthly: 0, spending: 3000, retireAge: 65 }, ref);
  assert.equal(late.ready, true); assert.equal(late.now, true); assert.equal(late.years, 0); assert.equal(late.at, 300000); assert.equal(late.gap, late.need - 300000); assert.deepEqual(late.path, [300000]);
  assert.equal(askRetire({ age: 18, invested: 0, monthly: 100, spending: 3000 }, ref).years, 47);
  assert.equal(askRetire({ age: 130, invested: 0, monthly: 100, spending: 3000 }, ref).ready, false);
  assert.equal(askFund({ age: 75, spending: 3000 }).months, 15); assert.equal(askFund({ age: 400, spending: 3000 }).ready, false);
  assert.equal(askDebtInvest({ apr: 0, extra: 200 }, ref).pick, 'invest'); assert.equal(askDebtInvest({ apr: 0.6, extra: 200 }, ref).pick, 'debt'); assert.equal(askDebtInvest({ apr: 7, extra: 200 }, ref).ready, false);
  const free = askPayoff({ balance: 5000, apr: 0, payment: 200 }); assert.equal(free.months, 25); assert.equal(free.interest, 0);
  assert.equal(askPayoff({ balance: 5000, apr: 3, payment: 200 }).ready, false);
  assert.equal(askFee({ invested: 100000, fee: 1.5 }, ref).ready, false);
  for (const R of [late, free, askPayoff({ balance: 5000, apr: 0.6, payment: 200 }), askMatch({ grossYear: 80000, mine: 0.6, matchPct: 1, capPct: 0.04 }, ref)]) assert.doesNotMatch(JSON.stringify(R), /NaN|Infinity/);
});
test('match: a job with no match leaves nothing behind, whatever goes in', () => {
  const R = askMatch({ grossYear: 80000, mine: 0.03, noMatch: true }, ref);
  assert.equal(R.ready, true); assert.equal(R.none, true); assert.equal(R.full, 0); assert.equal(R.left, 0);
  assert.equal(askMatch({ noMatch: true }, ref).ready, true);
  assert.equal(askMatch({ grossYear: 80000, mine: 0.03 }, ref).ready, false, 'not sure about the match: nothing is worked out');
});
test('Roth or traditional: four ways to file, and later as a word', () => {
  assert.equal(askRoth({ grossYear: 80000, filing: 'head', later: 'same' }, ref).now, 0.12);
  // married filing apart: half the joint table, the same as on your own until the top bracket
  assert.equal(askRoth({ grossYear: 80000, filing: 'apart', later: 'same' }, ref).now, askRoth({ grossYear: 80000, filing: 'single', later: 'same' }, ref).now);
  assert.equal(askRoth({ grossYear: 500000, filing: 'apart', later: 'same' }, ref).now, 0.37); assert.equal(askRoth({ grossYear: 500000, filing: 'single', later: 'same' }, ref).now, 0.35);
  const low = askRoth({ grossYear: 80000, later: 'lower' }, ref), high = askRoth({ grossYear: 80000, later: 'higher' }, ref), unsure = askRoth({ grossYear: 80000, later: 'unsure' }, ref);
  assert.equal(low.later, 0.12); assert.equal(low.pick, 'traditional'); assert.equal(high.later, 0.24); assert.equal(high.pick, 'roth');
  assert.equal(unsure.pick, 'either'); assert.equal(unsure.unsure, true); assert.equal(unsure.later, unsure.now);
  assert.equal(askRoth({ grossYear: 20000, later: 'lower' }, ref).later, 0, 'under the lowest bracket is 0%');
  assert.equal(askRoth({ grossYear: 2000000, later: 'higher' }, ref).pick, 'either', 'no bracket over the highest');
  const fu = askRoth({ grossYear: 80000, filing: 'unsure', later: 'same' }, ref), own = askRoth({ grossYear: 80000, filing: 'single', later: 'same' }, ref);
  assert.equal(fu.filingUnsure, true, 'not sure how I file is said in the result'); assert.equal(fu.now, own.now); assert.equal(fu.roth, own.roth); assert.equal(own.filingUnsure, false);
  assert.equal(askRoth({ grossYear: 80000, later: 'soon' }, ref).ready, false); assert.equal(askRoth({ grossYear: 80000, filing: 'other', later: 'same' }, ref).ready, false);
});
test('combine: a talk not had yet and a not sure sit in the middle', () => {
  assert.equal(askCombine({ goals: 'unsaid', debt: 'unsure', own: 'some' }).score, 0);
  assert.equal(askCombine({ goals: 'yes', debt: 'unsure', own: 'none' }).model, 'one');
  assert.equal(askCombine({ goals: 'no', debt: 'unsure', own: 'lots' }).model, 'apart');
  assert.equal(askCombine({ goals: 'unsaid', debt: 'no', own: 'none' }).model, 'one');
});
test('raise or bonus: not sure which step starts at the top of the order', () => {
  const R = askWindfall({ amount: 5000, kind: 'bonus', step: 'unsure' }, ref);
  assert.equal(R.step, ASK_STEPS[0][0]); assert.equal(R.stepName, ASK_STEPS[0][1]); assert.equal(R.unsure, true);
  assert.equal(askWindfall({ amount: 5000, kind: 'bonus', step: 'debt' }, ref).unsure, false);
});
