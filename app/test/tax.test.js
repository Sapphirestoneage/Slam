// SPDX-License-Identifier: AGPL-3.0-only
// The tax layer: same answers as the older income math, numbers that match the reference file, and the plan's
// own outputs (gross from take-home, pre-tax or Roth, which account is next).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { REF } from '../js/math/core/ref.js';
import { taxOn, grossFor, taxes, payRows, benefitsTaxed } from '../js/math/tax/tax.js';
import { rothLean, nextDollar } from '../js/math/money/accounts.js';
import { federalTax, fica, stateTax, childTaxCredit } from '../../js/math/income.js';
import { eitcOf } from '../../js/math/cliff.js';
import { ratios } from '../js/math/plan/ratios.js';
import { runSim, mine } from '../js/math/whatif/sims.js';
import { steps, laterLevels } from '../js/flow.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const reference = read('../../data/reference-2026.json'),
  data = read('../data/questions.json'),
  { sims } = read('../data/sims.json');
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg}: ${a} vs ${b}`);
const base = (more = {}) => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 300,
    match: 'partly',
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    filing: 'single',
    state: 'NYC',
    ...more,
  },
  accounts: [],
  debts: [],
});

test('ref.js is exactly what the reference file gives', () => {
  const { build } = createRequire(import.meta.url)('../../tools/app_reference.cjs');
  assert.deepEqual(REF, JSON.parse(JSON.stringify(build(reference))));
});

test('taxOn matches the older income math, for each filing status and place', () => {
  const NAME = { single: 'Single', joint: 'Married jointly', head: 'Head of household' };
  const PLACE = { none: null, NY: { state: 'NY' }, NYC: { state: 'NY', nyc: true } };
  for (const filing of ['single', 'joint', 'head'])
    for (const place of ['none', 'NY', 'NYC'])
      for (const gross of [30000, 100000, 260000])
        for (const selfEmployed of [false, true]) {
          const pretax = 6000,
            filingStatus = NAME[filing],
            pay = fica({ gross, filingStatus, selfEmployed }, reference),
            half = selfEmployed ? pay.deductibleHalf : 0,
            fed = federalTax({ gross, pretax, filingStatus, selfEmployedHalf: half }, reference),
            st = stateTax({ gross, pretax: pretax + half, filingStatus, place: PLACE[place] }, reference),
            got = taxOn({ gross, pretax, filing, place, selfEmployed }),
            tag = `${filing} ${place} ${gross} ${selfEmployed}`;
          // With high state tax the itemized list beats the standard deduction, and the tax is lower than the older math.
          // The same when business profit gets its own deduction (the older math does not count it).
          if (got.deduction.itemized || got.deduction.business > 0)
            assert.ok(got.federalBefore < fed.value, `itemized or business ${tag}`);
          else near(got.federalBefore, fed.value, `federal ${tag}`);
          near(got.payroll, pay.value, `payroll ${tag}`);
          near(got.parts.stateTax, st.state, `state ${tag}`);
          // The city: the older math leaves out the school tax credits.
          near(got.parts.cityTax + (got.parts.stateCredits?.school ?? 0), st.local, `city ${tag}`);
        }
});

// New York takes the gain from its lower rates back over 107,650 of income (Form IT-201-I for 2026, the tax
// computation worksheets). Each number is worked by hand; test/nytax.test.js has the form's own dollar amounts.
test('New York at higher income: step by step, and by the 2027 rates for next year', () => {
  const ny = (gross, more = {}) => taxOn({ gross, place: 'NY', ...more }).parts.stateTax;
  // Single, 107,650: 99,650 taxed. 4,190.10 at 80,650, then 19,000 at 5.9%. Nothing taken back yet.
  near(ny(107650), 5311.1, 'at the line');
  // 132,650: 124,650 taxed. 4,190.10 + 2,596 + half of 568.25.
  near(ny(132650), 7070.225, 'half way');
  // 240,400: 232,400 taxed. 12,140.35 + 1,164.50 + 568.25 + half of 2,046.30.
  near(ny(240400), 14896.25, 'half way through the second step');
  // Joint, 300,000: two steps are in, so 5.9% of all 283,950.
  near(ny(300000, { filing: 'joint' }), 16753.05, 'joint');
  // A long list of deductions: 160,000 of income, 60,000 of it taxed, all at the flat 5.9%.
  near(ny(160000, { propertyTax: 60000, giving: 40000 }), 3540, 'under the bracket of the flat rate');
  // Next year: each of the five lower rates is a tenth of a point lower, so 0.1% of the 124,650 less. The step is the
  // same 568.25: every rate under it moved together.
  near(ny(132650, { rulesYear: 2027 }), 7070.225 - 124.65, 'next year');
});

test('grossFor finds the pay that leaves this take-home', () => {
  const opts = { pretax: 3600, filing: 'single', place: 'NYC' };
  const gross = grossFor(60000, opts);
  assert.ok(Math.abs(taxOn({ ...opts, gross }).takeHome - 60000) < 2);
});

test('taxes waits for filing status and state, then estimates gross from take-home', () => {
  assert.equal(taxes(base({ filing: undefined })), null);
  const t = taxes(base());
  assert.equal(t.estimated, true);
  // Take-home 60,000 a year plus 3,600 pre-tax retirement: gross is more than both together.
  assert.ok(t.gross > 63600 && t.gross < 100000, String(t.gross));
  assert.ok(Math.abs(t.gross - t.total - t.pretax - 60000) < 2);
  assert.match(t.how, /Estimated gross pay/);
  const told = taxes(base({ gross: 90000 }));
  assert.equal(told.estimated, false);
  assert.equal(told.gross, 90000);
});

test('Roth money is taxed now: the same take-home needs more gross', () => {
  assert.ok(taxes(base({ roth_split: 'roth' })).gross > taxes(base()).gross);
  assert.equal(taxes(base({ roth_split: 'roth' })).pretax, 0);
});

test('pre-tax or Roth leans by the rate now against the rate later', () => {
  const high = rothLean(base({ pay_amt: 15000 }));
  assert.equal(high.lean, 'pretax');
  assert.ok(high.now > high.later);
  const low = rothLean(base({ pay_amt: 2600, retire_monthly: 0, spend_home: 1900, state: 'none' }));
  assert.notEqual(low.lean, 'pretax');
  assert.ok(!(high.line + low.line).includes(String.fromCharCode(8212)));
});

test('the next dollar follows the tax: match, then the most tax saved first', () => {
  const ids = p => nextDollar(p).steps.map(s => s.id);
  // Pre-tax leans ahead here (a higher rate now than later), so the plan at work comes before the Roth IRA.
  assert.equal(rothLean(base()).lean, 'pretax');
  assert.deepEqual(ids(base({ hsa_ok: 'yes' })), ['match', 'hsa', 'k401', 'ira', 'brokerage']);
  // When Roth leans ahead, the Roth IRA comes first and the plan at work follows as Roth.
  const low = base({ pay_amt: 2600, retire_monthly: 100, spend_home: 1900, state: 'none', match: 'yes' });
  assert.notEqual(rothLean(low).lean, 'pretax');
  assert.deepEqual(ids(low), ['ira', 'k401', 'brokerage']);
  assert.match(nextDollar(low).steps[1].label, /Roth/);
  // Working for yourself: a solo plan in place of the plan at work.
  assert.match(nextDollar(base({ match: 'yes', work: 'self' })).steps.find(s => s.id === 'k401').label, /Solo/);
  const k = nextDollar(base()).steps.find(s => s.id === 'k401');
  assert.equal(k.room, REF.limits.k401.base - 3600);
  const over = nextDollar(base({ gross: 400000 })).steps.find(s => s.id === 'ira');
  assert.match(over.label, /backdoor/);
});

test('children under 17 bring the Child Tax Credit, the same as the older math', () => {
  const c = reference.tax.ctc;
  for (const [gross, kids, filing] of [
    [90000, 2, 'joint'],
    [30000, 3, 'head'],
    [420000, 1, 'joint'],
    [230000, 2, 'single'],
  ]) {
    const got = taxOn({ gross, filing, kids, age: 40 }),
      old = childTaxCredit(
        { kids, magi: gross, incomeTax: got.federalBefore, earned: gross, joint: filing === 'joint' },
        reference
      );
    near(got.credits.child, old.total, `child credit ${gross} ${kids} ${filing}`);
  }
  assert.equal(taxOn({ gross: 90000, filing: 'joint', kids: 2 }).credits.child, 2 * c.perChild);
  assert.equal(taxOn({ gross: 90000, filing: 'joint' }).credits.child, 0);
});

test('lower pay brings the earned income credit, the same as the older math, with New York adding its share', () => {
  for (const [gross, kids, filing, age] of [
    [15000, 0, 'single', 30],
    [15000, 0, 'single', 22],
    [28000, 1, 'head', 35],
    [45000, 2, 'joint', 35],
    [70000, 3, 'joint', 35],
  ]) {
    const joint = filing === 'joint',
      old = eitcOf({ kids, joint, age, state: 'NY', earned: gross, magi: gross }, reference),
      got = taxOn({ gross, filing, kids, age, place: 'NY' });
    near(got.credits.earned, old.total, `earned credit ${gross} ${kids} ${filing} ${age}`);
  }
  assert.ok(taxOn({ gross: 28000, filing: 'head', kids: 1, age: 35 }).credits.earned > 3000);
  assert.equal(taxOn({ gross: 15000, age: 22 }).credits.earned, 0);
});

test('deductions: student loan interest comes off first, a home and giving can beat the standard deduction', () => {
  const plain = taxOn({ gross: 80000 }),
    loan = taxOn({ gross: 80000, loanInterest: 4000 });
  assert.equal(loan.deduction.loanInterest, reference.studentLoans.interestDeduction.max);
  near(plain.federalBefore - loan.federalBefore, 2500 * 0.22, 'loan interest at 22%');
  assert.equal(taxOn({ gross: 150000, loanInterest: 4000 }).deduction.loanInterest, 0);
  const owner = taxOn({
    gross: 160000,
    filing: 'joint',
    place: 'NY',
    propertyTax: 12000,
    mortgageInterest: 18000,
    giving: 5000,
  });
  assert.equal(owner.deduction.itemized, true);
  assert.ok(owner.deduction.amount > reference.tax.standardDeduction.joint);
  // State and local tax stops counting at the cap.
  const capped = taxOn({ gross: 400000, filing: 'joint', place: 'NYC', propertyTax: 30000 });
  near(capped.deduction.amount, reference.tax.saltCap, 'capped');
  // A little giving counts even with the standard deduction.
  const giver = taxOn({ gross: 60000, giving: 3000 });
  assert.equal(giver.deduction.itemized, false);
  assert.equal(
    giver.deduction.amount,
    reference.tax.standardDeduction.single + reference.tax.charity.nonItemizer.single
  );
});

test('the child care credit: 50% at the lowest incomes, stepping down to 35% and then 20%', () => {
  const credit = o => taxOn({ care: 20000, careKids: 2, ...o }).credits.care;
  // 40,000 single: 13 steps of $2,000 over 15,000, so 37% of the $3,000 limit for one child.
  near(credit({ gross: 40000, careKids: 1 }), 0.37 * 3000, 'one child at 40,000');
  // 180,000 joint: 35%, then 8 steps of $4,000 over 150,000, so 27% of $6,000.
  near(credit({ gross: 180000, filing: 'joint' }), 0.27 * 6000, 'two children at 180,000 joint');
  near(credit({ gross: 300000 }), 0.2 * 6000, 'the floor');
  near(credit({ gross: 60000, care: 2000 }), 0.35 * 2000, 'the cost itself when it is under the limit');
  // It can only lower the income tax, and it needs pay from work.
  assert.equal(credit({ gross: 14000 }), 0);
  assert.equal(credit({ gross: 60000, wages: false }), 0);
  assert.equal(taxOn({ gross: 60000 }).credits.care, 0);
});

test("the saver's credit: 50%, 20% or 10% of up to $2,000 a person, by income", () => {
  const credit = o => taxOn({ saved: 6000, ...o }).credits.saver;
  near(credit({ gross: 26000 }), 0.2 * 2000, 'single at 26,000');
  near(credit({ gross: 40000 }), 0.1 * 2000, 'single at 40,000');
  assert.equal(credit({ gross: 41000 }), 0);
  near(credit({ gross: 50000, filing: 'joint', savers: 2 }), 0.2 * 4000, 'joint at 50,000');
  near(credit({ gross: 36000, filing: 'head' }), 0.5 * 2000, 'head of household at 36,000');
  // Never more than the income tax: 24,000 single leaves 7,900 taxed at 10%.
  near(credit({ gross: 24000 }), 790, 'limited by the tax');
  assert.equal(taxOn({ gross: 26000 }).credits.saver, 0);
});

test('at 65 the standard deduction is larger, and through 2028 there is an added deduction', () => {
  const t = reference.tax,
    at = o => taxOn({ gross: 50000, wages: false, ...o }).deduction;
  assert.equal(at({ age: 64 }).amount, t.standardDeduction.single);
  assert.equal(at({ age: 67 }).amount, t.standardDeduction.single + 2050 + 6000);
  assert.equal(at({ age: 67, year: 2029 }).amount, t.standardDeduction.single + 2050);
  // A couple, both 65 or older, at 200,000: each added deduction loses 6% of the 50,000 over the line.
  const pair = at({ gross: 200000, filing: 'joint', age: 66, partnerAge: 70 });
  assert.equal(pair.amount, t.standardDeduction.joint + 2 * 1650 + 2 * 3000);
  assert.equal(at({ gross: 200000, filing: 'joint', age: 66, partnerAge: 60 }).at65, 1650 + 3000);
  assert.equal(at({ gross: 300000, filing: 'joint', age: 66, partnerAge: 70 }).at65, 2 * 1650);
});

test('the plan picks up child care and retirement saving for the credits', () => {
  const p = base({
    dependents: ['kids'],
    kids_n: 1,
    care_year: 12000,
    care_kids: 1,
    filing: 'head',
    pay_amt: 2800,
    spend_home: 1200,
  });
  const t = taxes(p);
  assert.equal(t.facts.care, 12000);
  assert.equal(t.facts.saved, 3600);
  assert.ok(t.credits.care > 0);
  assert.match(t.how, /child care credit/);
});

test('Social Security: none of it is taxed at low income, up to 85% at high income', () => {
  assert.equal(benefitsTaxed(24000, 10000, 'single'), 0);
  // Provisional income 30,000: half of the 5,000 over the first line.
  assert.equal(benefitsTaxed(24000, 18000, 'single'), 2500);
  assert.equal(benefitsTaxed(24000, 200000, 'single'), 24000 * 0.85);
  assert.ok(benefitsTaxed(24000, 30000, 'joint') < benefitsTaxed(24000, 30000, 'single'));
  const t = taxOn({ gross: 40000, benefits: 30000, wages: false });
  assert.ok(t.benefitsTaxed > 0 && t.payroll === 0);
});

test('long-term gains are taxed at 0% in the low brackets and 15% above', () => {
  const low = taxOn({ gross: 20000, gains: 20000, wages: false }),
    onlyPay = taxOn({ gross: 20000, wages: false });
  near(low.federalBefore, onlyPay.federalBefore, 'gains at 0%');
  const mid = taxOn({ gross: 100000, gains: 20000, wages: false });
  near(mid.federalBefore - taxOn({ gross: 100000, wages: false }).federalBefore, 20000 * 0.15, 'gains at 15%');
});

test('the plan picks up kids, loans, a home and giving on its own', () => {
  const p = base({ dependents: ['kids'], kids_n: 2, filing: 'head', giving_year: 500 });
  p.debts = [{ id: 's', kind: 'student', bal: 20000, rate: 0.06, min: 200 }];
  const t = taxes(p);
  assert.equal(t.facts.kids, 2);
  assert.equal(t.facts.loanInterest, 1200);
  assert.ok(t.credits.child > 0);
  assert.match(t.how, /Child Tax Credit/);
  assert.match(t.how, /student loan interest/);
  // The same take-home needs less gross pay when credits pay part of the tax.
  assert.ok(t.gross < taxes(base({ filing: 'head' })).gross);
});

test('pay rows run from pay before tax down to take-home', () => {
  const rows = payRows(base()),
    sum = rows.reduce((n, r) => n + r[1], 0);
  assert.ok(Math.abs(sum - 5000) < 1, String(sum));
  assert.equal(rows.length, 3);
  // With their own gross pay, what tax and retirement do not explain gets its own line.
  const told = payRows(base({ gross: 100000 }));
  assert.equal(told.length, 4);
  assert.ok(Math.abs(told.reduce((n, r) => n + r[1], 0) - 5000) < 1);
  assert.equal(payRows(base({ state: undefined })), null);
});

test('housing ratios use pay before tax once taxes are known', () => {
  const row = (p, id) => ratios(p, 'traditional').find(r => r.id === id);
  const before = row(base({ filing: undefined }), 'housing'),
    after = row(base(), 'housing');
  assert.equal(before.v, 1500 / 5000);
  assert.ok(after.v < before.v);
  assert.match(before.source, /take-home/);
  assert.doesNotMatch(after.source, /take-home/);
  assert.match(after.how, /pay before tax/);
});

test('the pre-tax or Roth simulator starts from the plan, and a tap still wins', () => {
  const sim = sims.find(s => s.id === 'roth'),
    p = base(),
    t = taxes(p);
  assert.deepEqual(mine(p, sim), { now: t.marginal, later: t.laterMarginal });
  assert.equal(runSim(p, sim, {}).x.now, t.marginal);
  assert.equal(runSim(p, sim, { now: 0.12 }).x.now, 0.12);
  assert.equal(runSim(base({ filing: undefined }), sim, {}).x.now, 0.22);
});

test('Level 3 asks pay and taxes, with follow-ups only when they apply', () => {
  assert.ok(laterLevels(data).includes(3));
  const keys = p => steps(p, data, 3).map(s => s.key);
  const plain = keys(base({ filing: undefined, state: undefined }));
  assert.deepEqual(plain.slice(0, 2), ['filing', 'state']);
  assert.ok(plain.includes('gross') && plain.includes('roth_split') && plain.includes('hsa_ok'));
  assert.ok(!plain.includes('state_rate'));
  assert.ok(keys(base({ state: 'other' })).includes('state_rate'));
  assert.ok(!keys(base({ retire_monthly: 0 })).includes('roth_split'));
});
