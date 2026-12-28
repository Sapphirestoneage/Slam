// SPDX-License-Identifier: AGPL-3.0-only
// The app's math next to the independent answers (expected.js), for the 24 households of households.js.
// compare() gives one row for each number: { id, key, app, expected, diff, ok }. `node app/test/proof/compare.mjs`
// prints the rows that differ. The test (app/test/proof.test.js) runs the same rows.
// This file may read the app's math. expected.js and WORKED.md were written without it.
import { HOUSEHOLDS } from './households.js';
import { EXPECTED } from './expected.js';
import { CLIENTS } from '../clients.js';
import { taxOn } from '../../js/math/tax/tax.js';
import { rebuild, projectYear, PERIODS, PRETAX } from '../../js/math/tax/paycheck.js';
import { requiredWithdrawal } from '../../js/math/tax/taxview.js';
import { netWorth } from '../../js/math/core/picture.js';
import { claimShare } from '../../js/math/retire/social.js';
import { REF } from '../../js/math/core/ref.js';

const ids = Object.keys(PRETAX),
  add = (o = {}, keep) => ids.filter(keep).reduce((n, id) => n + (o[id] ?? 0), 0),
  lowersIncome = id => PRETAX[id].income,
  lowersPayroll = id => PRETAX[id].payroll;

// The facts of one household as the arguments of taxOn.
export function argsOf(h) {
  const jobs = h.jobs ?? [],
    pre = [h.pay?.pretax, h.spousePretax, ...jobs.map(j => j.pretax)],
    wages = (h.wages ?? 0) + (h.spouseWages ?? 0),
    notWork = (h.unemployment ?? 0) + (h.pension ?? 0) + (h.iraWithdrawals ?? 0) + (h.interest ?? 0),
    work = wages + (h.selfEmployment ?? 0);
  return {
    gross: work + notWork,
    unearned: work > 0 ? notWork : 0,
    wages: work > 0,
    selfEmployed: !!h.selfEmployment,
    pretax: pre.reduce((n, o) => n + add(o, lowersIncome), 0),
    ficaFree: pre.reduce((n, o) => n + add(o, lowersPayroll), 0),
    filing: h.filing,
    place: typeof h.state === 'string' ? h.state : 'NY',
    benefits: h.socialSecurityBenefits ?? 0,
    kids: h.kidsUnder17 ?? 0,
    others: h.otherDependents ?? 0,
    care: h.careCost ?? 0,
    careKids: h.careKids ?? 0,
    loanInterest: h.studentLoanInterest ?? 0,
    mortgageInterest: h.mortgageInterest ?? 0,
    mortgageBalance: h.mortgageAverageBalance ?? 0,
    propertyTax: h.propertyTax ?? 0,
    giving: h.giving ?? 0,
    tuition: h.tuition ?? 0,
    tuitionEarly: h.tuitionFirstFourYears ?? true,
    dependent: !!h.dependentOfAnother,
    age: h.age,
    partnerAge: h.spouseAge ?? null,
    saved: pre.reduce((n, o) => n + (o?.k401 ?? 0), 0) + (h.pay?.roth401k ?? 0),
    savers: h.filing === 'joint' ? 2 : 1,
    second: (h.spouseWages ?? 0) / (wages || 1),
  };
}

// One paycheck of the household's job as the input of rebuild.
export function stubOf(h) {
  // The paychecks the lines are spread over: the ones this job really pays in the year.
  const n = Math.min(
      PERIODS[h.pay.every],
      Math.round(((h.jobs ? 0 : h.id === 'variable' ? 0 : h.wages) / h.pay.gross) * 2) / 2 || PERIODS[h.pay.every]
    ),
    each = h.pay.pretaxEach ?? Object.fromEntries(ids.map(id => [id, (h.pay.pretax?.[id] ?? 0) / n]));
  return {
    gross: h.pay.gross,
    every: h.pay.every,
    filing: h.filing,
    place: typeof h.state === 'string' ? h.state : 'NY',
    works: typeof h.state === 'string' ? undefined : h.state.works,
    w4: h.pay.w4,
    pretax: each,
    after: { roth401k: (h.pay.roth401k ?? 0) / n, ...(h.pay.afterTax ?? {}) },
  };
}

export function compare() {
  const rows = [];
  for (const h of HOUSEHOLDS) {
    const e = EXPECTED[h.id],
      put = (key, app, expected, by = 1) => {
        if (expected == null || app == null) return;
        const diff = Math.round((app - expected) * 100) / 100;
        rows.push({ id: h.id, key, app: Math.round(app * 100) / 100, expected, diff, ok: Math.abs(diff) <= by });
      };
    const t = taxOn(argsOf(h)),
      P = t.parts,
      x = e.tax,
      c = x.credits ?? {},
      self = h.selfEmployment > 0;
    put('agi', P.agi, x.agi);
    put('taxable income', P.taxable, x.taxableIncome);
    put('tax before credits', t.federalBefore, x.taxBeforeCredits);
    put(
      'child credits',
      t.credits.child,
      (c.childAndOtherDependentNonrefundable ?? 0) + (c.additionalChildRefundable ?? 0)
    );
    put('care credit', t.credits.care, c.care ?? 0);
    put('saver credit', t.credits.saver, c.saver ?? 0);
    put('education credit', t.credits.education, (c.educationNonrefundable ?? 0) + (c.educationRefundable ?? 0));
    put('earned income credit', t.credits.earnedFederal, c.earnedIncome ?? 0);
    put('income tax after credits', t.federal, x.incomeTaxAfterCredits);
    put('self-employment tax', self ? P.socialSecurity + P.medicare : 0, x.selfEmploymentTax ?? 0);
    put('additional Medicare tax', P.extraMedicare, x.additionalMedicareTax ?? 0);
    if (!self) put('Social Security tax', P.socialSecurity, x.socialSecurityTax ?? 0);
    if (!self) put('Medicare tax', P.medicare, x.medicareTax ?? 0);
    put('taxed Social Security', t.benefitsTaxed, x.taxableSocialSecurity ?? 0);
    put('state tax', P.stateTax - P.stateBack, x.state?.tax ?? 0);
    put('city tax', P.cityTax, x.state?.city ?? 0);
    put('marginal rate', P.rate, x.marginalFederalRate, 0.0001);
    if (h.pay) {
      const b = rebuild(stubOf(h)),
        line = id => Math.abs(b.lines.find(l => l.id === id)?.v ?? 0),
        k = e.paycheck;
      put('paycheck: taxed pay', b.taxable, k.federalTaxableWages, 0.02);
      put('paycheck: federal', line('federal'), k.federalWithholding, 0.02);
      put('paycheck: Social Security', line('ss'), k.socialSecurity, 0.02);
      put('paycheck: Medicare', line('medicare'), k.medicare, 0.02);
      put('paycheck: NY disability', line('sdi'), k.nySdi ?? 0, 0.02);
      put('paycheck: NY family leave', line('pfl'), k.nyPfl ?? 0, 0.02);
      put('paycheck: net before state tax', b.net + line('state') + line('city'), k.netBeforeStateIncomeTax, 0.05);
      if (!h.jobs && !h.spouseWages && h.id !== 'between' && h.id !== 'variable') {
        const { place, ...facts } = argsOf(h),
          y = projectYear(stubOf(h), { facts });
        put('W-2 box 1', y.w2.box1, e.w2?.box1, 2);
        put('W-2 box 3', y.w2.box3, e.w2?.box3, 2);
        put('W-2 box 5', y.w2.box5, e.w2?.box5, 2);
        put('withheld for the year', y.withheld, e.withholdingForYear, 1);
        put('refund or owed', y.owed, e.refundOrOwed, 2);
      }
    }
    const plan = CLIENTS.find(cl => cl.id === h.id)?.plan;
    if (plan) put('net worth', netWorth(plan).v, e.netWorth);
    if (h.socialSecurity)
      for (const age of h.socialSecurity.claimAges)
        put(
          `Social Security at ${age}`,
          h.socialSecurity.pia * claimShare(age, h.socialSecurity.born),
          e.socialSecurity?.[`at${age}`] ?? e.socialSecurity?.[age]
        );
    if (h.rmd)
      put(
        'required withdrawal',
        requiredWithdrawal(h.rmd.balancePriorYearEnd, h.rmd.ageThisYear).v,
        typeof e.rmd === 'number' ? e.rmd : e.rmd?.amount
      );
  }
  return rows;
}

if (process.argv[1]?.endsWith('compare.mjs')) {
  const rows = compare(),
    bad = rows.filter(r => !r.ok);
  console.log(`${rows.length} numbers compared, ${rows.length - bad.length} agree, ${bad.length} differ`);
  for (const r of bad)
    console.log(
      `${r.id.padEnd(15)} ${r.key.padEnd(30)} app ${String(r.app).padStart(11)}  expected ${String(r.expected).padStart(11)}  diff ${r.diff}`
    );
}
void REF;
