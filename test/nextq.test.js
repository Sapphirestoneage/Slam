// SPDX-License-Identifier: AGPL-3.0-only
// NEXTQ-1: the next question on a calculator (the ladder), who is asking, and the six tools that carry both.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, newHousehold } from '../js/records.js';
import { offer } from '../js/profile.js';
import { whoOf } from '../js/math/account.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), ref = JSON.parse(read('data/reference-2026.json'));

test('who is asking: nothing on file gives the plan\'s defaults and no made-up numbers', () => {
  const who = whoOf(new Store(newHousehold({ name: 'Sam' })).doc, ref);
  assert.equal(who.age, null); assert.equal(who.retireAge, 65); assert.equal(who.hourly, null); assert.equal(who.goal, null);
  assert.deepEqual(who.pace, { r: 0.07, inflation: 0.02, wr: 0.04 });
});

test('who is asking: pay, spending and cash on file give an hourly wage and the goal of now', () => {
  const st = new Store(newHousehold({ name: 'Sam' }));
  offer(st, 'takeHome', 5190); offer(st, 'gut', 4000); offer(st, 'savings', 3000); offer(st, 'debt:Credit card', 2000);
  const who = whoOf(st.doc, ref);
  assert.equal(who.takeHome, 5190); assert.equal(who.spare, 1190); assert.equal(who.cash, 3000); assert.equal(who.debt, 2000);
  assert.equal(who.hourly, 30, 'take-home over 173 hours, until the wage tool is filled in'); assert.equal(who.hourlyFrom, 'usual');
  assert.ok(who.goal.name.length > 3); assert.equal(who.goal.monthly, 1190);
  st.setDoc('settings', { start: { wage_hoursWeek: 40, wage_commuteWeek: 5, wage_costs: 190 } });
  const real = whoOf(st.doc, ref);
  assert.equal(real.hourlyFrom, 'wage'); assert.ok(real.hourly < 30 && real.hourly > 20, 'the real hourly wage of the wage tool');
});

test('the renderer shows a ladder under the answer: the question, one sentence, one number, the math behind a tap', () => {
  const calc = read('js/solo/calc.js'), css = read('css/site.css');
  assert.match(calc, /spec\.ladder/); assert.match(calc, /l\.answer\(V, who, R\)/); assert.match(calc, /The next question/);
  assert.match(calc, /details\.st-rung/); assert.match(calc, /st-rq[\s\S]*st-rtext[\s\S]*st-rnum/);
  assert.match(css, /\.st-rung > summary \{[^}]*min-height: 44px/, 'a rung is a tap target of 44px or more');
});

// ---- Step 6: the six ladders' math (js/math/nextq.js) and the change to the FI date (js/math/ripple.js fiChange) ----
import { nqRentBuy, nqPayoff, nqCar, nqFund, nqDebtInvest, nqWindfall, NQ_YEARS } from '../js/math/nextq.js';
import { fiChange, ripplePace as paceOfRef } from '../js/math/ripple.js';
import { hbRun } from '../js/math/homebuy.js';
import { askFund, askDebtInvest, askWindfall } from '../js/math/ask.js';
import { carFitsOf } from '../js/solo.js';
import { simulateDebt } from '../js/math/debt.js';
import { RULES as R6 } from '../js/registry/assumptions.js';
const REF6 = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const WHO6 = { age: 35, retireAge: 65, spending: 4500, spare: 1500, invested: 60000, hourly: 30, hourlyFrom: 'usual', goal: { name: 'Full emergency fund', left: 20000, monthly: 1500 }, pace: paceOfRef(REF6) };
const HOME6 = { price: 400000, downPct: 20, ratePct: 6.5, years: 30, taxPct: 1.5, insYear: 1800, pmiPct: 0.5, hoa: 0, maintPct: 1, repairsYear: 0, rent: 2000, rentIns: 15, rentGrowthPct: 2.8, homeGrowthPct: 3, closingPct: 3, sellingPct: 6, retPct: 7, stay: 7 };

test('fiChange: money added brings the date in, money taken or more spending pushes it out, and nothing changes nothing', () => {
  const who = { invested: 60000, monthly: 1500, spending: 4500, age: 35, retireAge: 65 }, pace = { r: 0.07, wr: 0.04 };
  const same = fiChange(who, {}, pace), more = fiChange(who, { monthly: 300 }, pace), less = fiChange(who, { oneTime: -20000 }, pace), spend = fiChange(who, { spending: 300 }, pace);
  assert.equal(same.fi.months, 0); assert.equal(same.coast.months, 0);
  assert.ok(more.fi.months < 0 && less.fi.months > 0 && spend.fi.months > 0 && less.coast.months > 0);
  // the month is the first one 25 years of spending is invested
  let inv = 60000, m = 0; while (inv < 4500 * 12 / 0.04) { inv = inv * 1.07 ** (1 / 12) + 1500; m++; }
  assert.equal(same.fi.before, m);
  assert.equal(fiChange({ invested: null }, {}, pace).ready, false);
  assert.equal(fiChange({ ...who, age: null }, {}, pace).coast.before, null);
});

test('a home cost with its own growth rises at that rate, and without one it follows the home as before', () => {
  const plain = hbRun(HOME6), own = hbRun({ ...HOME6, insGrowthPct: 8, taxGrowthPct: 0 });
  assert.equal(hbRun({ ...HOME6, insGrowthPct: 3, taxGrowthPct: 3, maintGrowthPct: 3, hoaGrowthPct: 3 }).ahead.toFixed(4), plain.ahead.toFixed(4)); // the home grows 3% too
  assert.ok(own.byYear[6].ownOut !== plain.byYear[6].ownOut);
  assert.equal(own.first.total, plain.first.total); // the first month is the same either way
});

test('rent or buy, the next questions: each year, the flip, the level price and rent', () => {
  const N = nqRentBuy(HOME6, WHO6), long = hbRun({ ...HOME6, stay: 30 });
  assert.deepEqual(N.at.map(a => a.year), NQ_YEARS);
  N.at.forEach(a => assert.equal(a.ahead, long.byYear[a.year - 1].ahead));
  assert.equal(N.monthly.gap, N.monthly.own - N.monthly.rent);
  assert.equal(N.wins, false);
  assert.ok(N.flip && (hbRun({ ...HOME6, [N.flip.key]: N.flip.to }).ahead >= 0) !== N.wins);
  assert.ok(Math.abs(hbRun({ ...HOME6, price: N.win.price }).ahead) < 5 && N.win.price < HOME6.price);
  assert.ok(Math.abs(hbRun({ ...HOME6, rent: N.win.rent }).ahead) < 5 && N.win.rent > HOME6.rent);
  assert.ok(N.fi.ready && N.fi.fi.months > 0); // renting is ahead, so buying moves the date out
  assert.equal(nqRentBuy({ ...HOME6, rent: null }).ready, false);
  assert.equal(nqRentBuy(HOME6, {}).fi.ready, false);
});

test('card payoff, the next questions: the two moves, the best one, and what the interest is elsewhere', () => {
  const v = { balance: 5000, apr: 0.22, payment: 200 }, N = nqPayoff(v, WHO6), base = simulateDebt(v), plus = simulateDebt({ ...v, payment: 250 });
  assert.equal(N.months, base.months); assert.equal(N.interest, base.interest);
  const more = N.moves.find(m => m.id === 'more'), tr = N.moves.find(m => m.id === 'transfer');
  assert.equal(more.saved, base.interest - plus.interest); assert.equal(more.sooner, base.months - plus.months);
  const left = 5000 * (1 + R6.nqTransferFee) - 200 * R6.nqTransferMonths, rest = simulateDebt({ balance: left, apr: 0.22, payment: 200 });
  assert.ok(Math.abs(tr.cost - (5000 * R6.nqTransferFee + rest.interest)) < 1e-9); assert.equal(tr.months, R6.nqTransferMonths + rest.months);
  assert.equal(N.best.id, tr.saved >= more.saved ? 'transfer' : 'more');
  assert.ok(Math.abs(N.retire.later - base.interest * 1.07 ** 30) < 1e-6);
  assert.equal(N.delay.months, Math.ceil(base.interest / 1500)); assert.ok(Math.abs(N.hours.hours - base.interest / 30) < 1e-9);
  assert.equal(nqPayoff({ balance: 5000, apr: 0.22, payment: 50 }).ready, false); // the balance never falls
  assert.equal(nqPayoff(v, {}).retire.ready, false);
  const small = nqPayoff({ balance: 1000, apr: 0.22, payment: 500 }, WHO6).moves.find(m => m.id === 'transfer'); // gone inside the free months
  assert.equal(small.months, Math.ceil(1030 / 500)); assert.equal(small.cost, 1000 * R6.nqTransferFee);
});

test('how much car, the next questions: the yearly cost, keeping the car, the hours', () => {
  const C = carFitsOf({ grossMonthly: 6500, price: 25000, apr: 0.07 }), N = nqCar(C, { insurance: 160, running: 150 }, WHO6);
  assert.equal(N.yearly, (C.payment + 310) * 12); assert.equal(N.afterLoan, 310 * 12);
  assert.ok(Math.abs(N.interest - (C.payment * 36 - C.loan)) < 1e-9);
  let pot = C.down; for (let m = 0; m < 36; m++) pot = pot * 1.07 ** (1 / 12) + C.payment;
  assert.ok(Math.abs(N.keep - pot * 1.07 ** 7) < 1e-6); assert.equal(N.used, N.keep * R6.nqUsedShare);
  assert.ok(N.fi.fi.months > 0); assert.ok(Math.abs(N.hours.hours - (25000 + N.interest) / 30) < 1e-9);
  const most = nqCar(carFitsOf({ grossMonthly: 6500 }), {}, WHO6); // no price: the most car that fits
  assert.equal(most.price, carFitsOf({ grossMonthly: 6500 }).maxPrice);
});

test('emergency fund, the next questions: the months to build and a shock on a card', () => {
  const F = askFund({ age: 35, spending: 4500, cash: 5000 }), N = nqFund(F, WHO6), cold = nqFund(F, { pace: WHO6.pace });
  assert.equal(N.build, Math.ceil((F.target - 5000) / 1500)); assert.equal(N.paceMine, true);
  assert.equal(cold.pace, 4500 * R6.nqFundPace); assert.equal(cold.paceMine, false);
  assert.equal(N.holding, F.target * 0.07);
  const card = simulateDebt({ balance: 4500, apr: R6.nqShockApr, payment: N.shock.payment });
  assert.equal(N.shock.interest, card.interest); assert.equal(R6.nqShockApr, 0.24);
});

test('debt or invest, the next questions: the rate where the dollars come out even, and both paths when work stops', () => {
  const D = askDebtInvest({ apr: 0.07, extra: 200, match: false }, REF6), N = nqDebtInvest(D, WHO6);
  const even = askDebtInvest({ apr: N.flip, extra: 200, match: false }, REF6);
  assert.ok(Math.abs(even.toDebt - even.toMarket) < 1e-6); // at the flip rate the two bars are the same height
  assert.equal(N.above, false); assert.equal(N.at65.years, 30);
  assert.ok(Math.abs(N.at65.invest - D.toMarket * (1 + D.market) ** 25 / 1.02 ** 30) < 1e-6);
  assert.equal(nqDebtInvest(D, {}).at65.ready, false);
});

test('raise or bonus, the next questions: the steps, the date, and creep taking half of what was meant for the plan', () => {
  const W = askWindfall({ amount: 400, kind: 'raise', step: 'fund' }, REF6), N = nqWindfall(W, WHO6);
  assert.equal(N.year, 4800); assert.deepEqual(N.steps.map(s => s.state), ['done', 'done', 'done', 'here', 'later']);
  assert.equal(N.creep.work, W.work / 2); assert.equal(N.creep.spent, W.enjoy + W.work / 2);
  assert.ok(N.creep.fi.fi.after > N.fi.fi.after);
  const B = nqWindfall(askWindfall({ amount: 10000, kind: 'bonus', step: 'invest' }, REF6), WHO6);
  assert.equal(B.raise, false); assert.ok(B.fi.fi.months <= 0);
});
