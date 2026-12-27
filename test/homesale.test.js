// SPDX-License-Identifier: AGPL-3.0-only
// Selling a home later (js/math/homesale.js) and one-time money in the plan (js/math/paylayers.js), by hand. The people
// are made up. The same numbers are worked out a second time by tools/audit/engine2.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { hsGainTax, hsLoanLeft, hsLoanRate, hsSale } from '../js/math/homesale.js';
import { lyCounted, lyNumbers, lyPiles, lyTarget, lyYears } from '../js/math/paylayers.js';
import { rentOrBuy } from '../js/home.js';
const near = (a, b, by = 0.02) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test('what is still owed after some years of payments, by hand', () => {
  // $200,000 at 6% over 30 years: 200,000 x 0.005 / (1 - 1.005^-360) = $1,199.10 a month. After 10 years:
  // 200,000 x 1.005^120 - 1,199.10 x (1.005^120 - 1) / 0.005 = 363,879.35 - 196,507.90 = $167,371.45
  const loan = { owed: 200000, pay: 1199.1010503, years: 30 };
  near(hsLoanRate(loan), 0.005, 1e-9); near(hsLoanLeft(loan, 10), 167371.45, 0.05); near(hsLoanLeft(loan, 0), 200000); assert.equal(hsLoanLeft(loan, 30), 0);
  // payments that add up to the loan and no more: no interest, a straight line. 120,000 over 10 years, after 4: 72,000
  assert.equal(hsLoanRate({ owed: 120000, pay: 1000, years: 10 }), 0); near(hsLoanLeft({ owed: 120000, pay: 1000, years: 10 }, 4), 72000);
  // payments that do not even add up to it (rough answers): still a straight line over the years
  near(hsLoanLeft({ owed: 300000, pay: 1000, years: 20 }, 5), 225000);
  // no payment or no end date known: what is owed today. Nothing owed: nothing
  assert.equal(hsLoanLeft({ owed: 90000 }, 12), 90000); assert.equal(hsLoanLeft({ owed: 0 }, 12), 0); assert.equal(hsLoanLeft({}, 1), 0);
});
test('what a sale leaves, by hand', () => {
  // worth $400,000; 6% to sell is $24,000; $120,000 owed; the next home $200,000 and 3% to buy it: $206,000. Left: $50,000
  const rule = { sellShare: 0.06, free: 250000, rate: 0.15, buyShare: 0.03 };
  const a = hsSale({ ...rule, value: 400000, loan: 120000, next: 200000, paid: 300000 });
  near(a.cost, 24000); near(a.keep, 256000); near(a.next, 206000); near(a.left, 50000); assert.equal(a.short, 0); assert.equal(a.tax, 0);
  // the next home costs more than the sale leaves: nothing to invest, and what is missing is said
  const b = hsSale({ ...rule, value: 400000, loan: 120000, next: 300000 });
  assert.equal(b.left, 0); near(b.short, 53000);
  // rent after the sale: no next home
  near(hsSale({ ...rule, value: 400000, loan: 0 }).left, 376000);
  // the gain: worth $600,000, $36,000 to sell, $150,000 paid: a gain of $414,000; $164,000 over the line, at 15%: $24,600
  near(hsGainTax({ sale: 600000, cost: 36000, paid: 150000, free: 250000, rate: 0.15 }), 24600);
  near(hsSale({ ...rule, value: 600000, paid: 150000 }).left, 600000 - 36000 - 24600);
  // not known what was paid: zero when the whole price is under the line, not known (null) when it could go over it
  assert.equal(hsGainTax({ sale: 260000, cost: 15600, free: 250000, rate: 0.15 }), 0);
  assert.equal(hsGainTax({ sale: 600000, cost: 36000, free: 250000, rate: 0.15 }), null);
  assert.equal(hsSale({ ...rule, value: 600000 }).tax, null); near(hsSale({ ...rule, value: 600000 }).left, 564000);
});
test('the own-or-rent view of the app uses the same tax on a sale', () => {
  const r = rentOrBuy({ price: 900000, down: 0.2, rent: 4000, homeGrowth: 0.06, horizon: 20 });
  near(r.gainTax, hsGainTax({ sale: r.sale, cost: r.cost, paid: 900000, free: 250000, rate: 0.15 })); assert.ok(r.gainTax > 0);
});

const base = o => ({ age: 60, spend: 40000, needsShare: 1, workPay: 0, save: 0, saveTo: { tax: 1 }, bal: { tax: 900000, pre: 0, roth: 0, hsa: 0 }, grow: 0.05, take: 0.04, ss: null, other: [], health: null, tax: null, ...o });
test('one-time money after work stops comes off the target, counted back from its year', () => {
  // $40,000 a year at 4% is $1,000,000. $100,000 at the end of the year of age 62 is 100,000 / 1.04^3 = $88,899.64 today
  near(lyTarget(base({ once: [{ at: 62, sum: 100000 }] }), 60), 911100.36);
  // The money cannot pay for the years before it. $40,000 a year of Social Security from 70, $500,000 at 68: the whole
  // count is 40,000 x 8.110896 - 500,000 / 1.04^9 = 324,435.83 - 351,293.37, under zero. The eight years to 67 need
  // 40,000 x 6.732745 = $269,309.79 all the same
  near(lyTarget(base({ ss: { year: 40000, age: 70 }, once: [{ at: 68, sum: 500000 }] }), 60), 269309.79);
  // and the run on exactly that pile never comes up short (it grows at the rate the target counts with)
  const rows = lyYears(base({ stop: 60, grow: 0.04, ss: { year: 40000, age: 70 }, once: [{ at: 68, sum: 500000 }], bal: { tax: 269309.8, pre: 0, roth: 0, hsa: 0 } }));
  assert.ok(rows.every(r => r.gap === 0)); near(rows.find(r => r.age === 67).left, 0, 1); near(rows.find(r => r.age === 68).left, 460000, 1); assert.equal(rows.find(r => r.age === 68).once, 500000);
});
test('one-time money while work still pays goes into the pile, and a new cost comes off the saving', () => {
  // $100,000 and $10,000 a year at 5% for 5 years: 127,628.16 + 55,256.31. $50,000 at the end of year 3 grows 2 years: 55,125
  const p = base({ age: 50, save: 10000, bal: { tax: 100000, pre: 0, roth: 0, hsa: 0 }, basis: 60000, once: [{ at: 52, sum: 50000 }] });
  const w = lyPiles(p, 5); near(w.tax, 238009.47); near(w.paid, 60000 + 50000 + 50000);
  // from 52 the rent is $4,000 a year and a payment of $3,000 ends: $1,000 a year less is saved for 3 years: 3,152.50
  const q = { ...p, more: [{ from: 52, year: 4000 }], ends: [{ from: 52, year: 3000 }] };
  near(lyPiles(q, 5).tax, 234856.97);
  // the year-by-year run has the same pile when pay is spending plus saving
  const rows = lyYears({ ...q, workPay: 51000, stop: 55 }); near(rows.find(r => r.age === 54).left, 234856.97); near(rows.find(r => r.age === 53).needs, 41000);
  // a cost past the saving comes out of the investments: $25,000 more a year, so 100,000 x 1.05 + 10,000 - 25,000
  near(lyPiles(base({ age: 50, save: 10000, bal: { tax: 100000, pre: 0, roth: 0, hsa: 0 }, more: [{ from: 50, year: 25000 }] }), 1).tax, 90000);
});
test('the home that is sold: what is counted, and what the loan does', () => {
  const home = { at: 70, sum: 200000, more: 18000, less: 6000 }, ends = [{ year: 14400, from: 75, loan: true }, { year: 2000, from: 66 }], p = base({ home, ends });
  assert.deepEqual(lyCounted(p, {}).once, []); assert.deepEqual(lyCounted(p, { home: {} }).once, [{ at: 70, sum: 200000 }]);
  // the loan is paid from the sale: its payment ends at 70, not at 75; what the home costs besides stops too
  assert.deepEqual(lyCounted(p, { home: {}, ends: {} }).ends, [{ year: 2000, from: 66 }, { year: 14400, from: 70, loan: true }, { year: 6000, from: 70 }]);
  // the payments that end are not counted: the loan still ends when the home is gone
  assert.deepEqual(lyCounted(p, { home: {} }).ends, [{ year: 14400, from: 70, loan: true }, { year: 6000, from: 70 }]);
  // a loan that is paid off before the sale keeps its own end
  assert.equal(lyCounted({ ...p, ends: [{ year: 14400, from: 64, loan: true }] }, { home: {}, ends: {} }).ends[0].from, 64);
  // by hand at 60: 1,000,000 less 200,000 / 1.04^11 = 129,916.19, and from 70 on a year costs 18,000 - 14,400 - 6,000 =
  // 2,400 less: 2,400 / 0.04 / 1.04^10 = 40,533.85. Together $829,549.96
  near(lyTarget(lyCounted(p, { home: {} }), 60), 829549.96);
  const N = lyNumbers(p, { home: {} }); assert.equal(N.counted, true); near(N.could.target, 829549.96); assert.equal(N.could.age, 60); assert.equal(N.is.target, 1000000); assert.equal(N.is.age, 63);
  assert.equal(lyNumbers(base({}), { home: {} }).counted, false, 'no home: nothing is counted');
});
test("the game's copy is made from js/math/homesale.js and is current (node tools/game_homesale_build.mjs)", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('../tools/game_homesale_build.mjs', import.meta.url)), '--check']);
});
