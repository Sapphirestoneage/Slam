// SPDX-License-Identifier: AGPL-3.0-only
// State and city income tax for a year. New York State and New York City by their own brackets (ref.js) and the
// rules around them (payref.js, NY): the take-back of the lower rates at higher income, the state's own itemized
// list, the pension exclusion, the smaller deduction of a dependent, and the credits (earned income, child, child
// care, the city school tax credits). Any other state: one rate the person picks. Pure.
// Not counted: the household credits (small, at low income), the limits on itemized deductions over about
// $300,000, and a second state.
import { REF } from '../core/ref.js?v=b047a86d';
import { PAY } from '../core/payref.js?v=b047a86d';
import { byBrackets } from '../shared/taxcore.js?v=b047a86d';

// income: income for the year before the state's deductions (Social Security left out: New York does not tax it).
// pension: the part of income that is a pension or money from an IRA. federalCare, federalEarned: the federal
// child care credit (before it is held to the tax owed) and the federal earned income credit.
/** @param {any} i */
export function stateTax(i) {
  const t = REF.tax,
    none = { tax: 0, marginal: 0 },
    { place, filing = 'single', income } = i;
  if (place === 'other') {
    const rate = i.stateRate ?? 0;
    return {
      state: { tax: Math.max(0, income - t.standardDeduction[filing]) * rate, marginal: rate },
      city: none,
      back: 0,
      credits: {},
    };
  }
  if (place !== 'NY' && place !== 'NYC') return { state: none, city: none, back: 0, credits: {} };
  const N = PAY.NY,
    // From 59 and a half, the first part of a pension or IRA payment is not taxed by New York.
    excluded =
      i.age != null && i.age >= N.pensionExclusion.age ? Math.min(i.pension ?? 0, N.pensionExclusion.amount) : 0,
    nyIncome = income - excluded,
    standard = i.dependent ? N.dependentStandard : t.NY.standardDeduction[filing],
    // New York's own list: property tax, mortgage interest and giving (state income tax is not on it).
    listed = (i.propertyTax ?? 0) + (i.mortgageInterest ?? 0) + (i.giving ?? 0),
    // Each dependent takes a set amount off, whichever deduction is used.
    exempt = ((i.kids ?? 0) + (i.others ?? 0)) * N.dependentExemption,
    taxable = Math.max(0, nyIncome - Math.max(standard, listed) - exempt),
    byTable = byBrackets(taxable, t.NY.brackets[filing]),
    // Over a line of income the lower rates are taken back: the whole amount is taxed at its top rate. The
    // take-back comes in over the next stretch of income.
    share = Math.min(1, Math.max(0, (nyIncome - N.recapture.over) / N.recapture.span)),
    state = { tax: byTable.tax + (taxable * byTable.marginal - byTable.tax) * share, marginal: byTable.marginal };
  // The state's credits. All three are paid even when they are more than the tax.
  const C = N.childCredit,
    fade = Math.ceil(Math.max(0, nyIncome - C.phaseOver[filing]) / 1000) * C.per1000,
    credits = {
      earned: (i.federalEarned ?? 0) * t.eitc.nyShare,
      child: Math.max(0, (i.kids ?? 0) * C.each - fade),
      care: (i.federalCare ?? 0) * N.careShare,
    },
    back = credits.earned + credits.child + credits.care;
  let city = none;
  if (place === 'NYC') {
    const c = byBrackets(taxable, t.NYC.brackets[filing]),
      S = N.schoolTax,
      [flat, from] = S.reduction[filing],
      reduction =
        taxable > S.reductionUpTo ? 0 : taxable <= from ? taxable * S.lowRate : flat + (taxable - from) * S.rate,
      fixed = nyIncome <= S.fixedUpTo ? S.fixed[filing] : 0;
    credits.school = Math.min(c.tax, reduction) + fixed;
    city = { tax: c.tax - credits.school, marginal: c.marginal };
  }
  return { state, city, back, credits, taxable };
}
