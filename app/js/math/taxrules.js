// SPDX-License-Identifier: AGPL-3.0-only
// The rules of a tax year. This year's are ref.js as it is. Next year's are the same rules with the figures already
// published for that year laid over them (ref2027.js): a rule with no new figure keeps this year's number, and the
// tax view names it a "2026 rule". No tax rule is written here: tax.js works a year out from the set it is handed.
// Pure.
import { REF } from './ref.js?v=1a021bff';
import { NEXT } from './ref2027.js?v=1a021bff';
import { money, pct } from './fmt.js?v=1a021bff';

const T = REF.tax,
  N = NEXT.tax,
  L = NEXT.limits,
  // The saver's credit: only the top income line of next year is published. The 50% and 20% lines stay.
  saverLines = k => [...T.saver[k].slice(0, -1), N.saverTop[k]];
const NEXT_RULES = {
  ...REF,
  year: NEXT.year,
  tax: {
    ...T,
    standardDeduction: N.standardDeduction,
    // A filing status with no new table (head of household) keeps this year's.
    brackets: { ...T.brackets, ...N.brackets },
    socialSecurityWageBase: N.socialSecurityWageBase,
    ctc: { ...T.ctc, ...N.ctc },
    saver: { ...T.saver, single: saverLines('single'), head: saverLines('head'), joint: saverLines('joint') },
  },
  limits: {
    ...REF.limits,
    k401: L.k401,
    ira: L.ira,
    rothIncome: { single: L.rothIncome.single[0], joint: L.rothIncome.joint[0] },
  },
  socialSecurity: {
    ...REF.socialSecurity,
    earningsTest: { ...REF.socialSecurity.earningsTest, ...NEXT.earningsTest },
  },
};

/** The rules of a year: next year's where they are published, this year's for any other year. */
export const rulesOf = year => (year === NEXT.year ? NEXT_RULES : REF);

/** The year the bracket starts of a filing status are from, in a year's rules. */
export const bracketsYear = (R, filing) => (R === REF || N.brackets[filing] ? R.year : REF.year);

// Which numbers next year's tax view runs on, one row each: name, the number in words (v), the year it is from
// and the mark the screen shows ("2027", or "2026 rule" where next year's figure is not in the data).
export function nextRules(filing = 'single') {
  const R = NEXT_RULES,
    t = R.tax,
    f = t.brackets[filing] ? filing : 'single',
    roth = L.rothIncome[f === 'joint' ? 'joint' : 'single'],
    starts = t.brackets[f]
      .slice(1)
      .map(([from, rate]) => `${pct(rate)} from ${money(from)}`)
      .join(', '),
    k = R.limits.k401;
  return [
    ['Standard deduction', money(t.standardDeduction[f]), true],
    ['Bracket starts', starts, bracketsYear(R, f) === R.year],
    ['Child Tax Credit', `${money(t.ctc.perChild)} a child, up to ${money(t.ctc.refundableMax)} paid back`, true],
    ['Social Security pay limit', money(t.socialSecurityWageBase), true],
    ['Saver’s credit, the top income', money(t.saver[f].at(-1)), true],
    ['Saver’s credit, the 50% and 20% lines', t.saver[f].slice(0, -1).map(money).join(' and '), false],
    ['IRA limit', `${money(R.limits.ira.base)}, and ${money(R.limits.ira.catchUp50)} more from 50`, true],
    [
      '401(k) limit',
      `${money(k.base)}, and ${money(k.catchUp50)} more from 50 (${money(k.catchUp60to63)} at 60 to 63)`,
      true,
    ],
    ['Roth IRA income range', `${money(roth[0])} to ${money(roth[1])}`, true],
    ['Earnings limit before full Social Security age', money(R.socialSecurity.earningsTest.exempt), true],
    ['Extra deduction at 65', money(f === 'joint' ? t.seniorExtra.married : t.seniorExtra.single), false],
    ['Limit on state and local tax', money(t.saltCap), false],
    ['Earned income credit, care credit, education credits', '', false],
    ['State and city income tax', '', false],
    ['Tax taken from each paycheck', '', false],
    ['Every other line and limit', '', false],
  ].map(([name, v, fresh]) => ({
    name,
    v,
    year: fresh ? R.year : REF.year,
    mark: fresh ? String(R.year) : `${REF.year} rule`,
  }));
}
