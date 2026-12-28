// SPDX-License-Identifier: AGPL-3.0-only
// The rules of a tax year. This year's are ref.js and payref.js as they are. Next year's are the same rules with the
// figures already published for that year laid over them (ref2027.js): a rule with no new figure keeps this year's
// number, and the tax view names it a "2026 rule". No tax rule is written here: tax.js and paycheck.js work a year
// out from the set they are handed. Pure.
import { REF } from '../core/ref.js?v=de841513';
import { PAY } from '../core/payref.js?v=de841513';
import { NEXT } from '../core/ref2027.js?v=de841513';
import { money, pct } from '../core/fmt.js?v=de841513';

// One set over another: a list or a number takes the place of the old one, a group is gone into key by key.
const over = (base, top) =>
  top && typeof top === 'object' && !Array.isArray(top)
    ? Object.fromEntries(
        [...new Set([...Object.keys(base ?? {}), ...Object.keys(top)])].map(k => [
          k,
          k in top ? over(base?.[k], top[k]) : base[k],
        ])
      )
    : top;
// pay: the paycheck and tax-view rules (payref.js), carried beside the tax tables so one set holds the whole year.
const NOW = { ...REF, pay: PAY },
  THEN = over(NOW, NEXT);

/** The rules of a year: next year's where they are published, this year's for any other year. */
export const rulesOf = year => (year === NEXT.year ? THEN : NOW);

/** The year the bracket starts of a filing status are from, in a year's rules. */
export const bracketsYear = (R, filing) => (R === NOW || NEXT.tax.brackets[filing] ? R.year : REF.year);

// Next year, in place of the saver's credit on 401(k) and IRA money: the Saver's Match, named with no amount (its
// income lines are not in the data). name, amt and note are the row; how is behind "Show the math".
export function saverMatch() {
  const m = THEN.tax.saverMatch;
  return {
    name: 'Saver’s Match',
    amt: 'Not worked out yet',
    note:
      `It may add up to ${pct(m.rate)} of the first ${money(m.upTo)} you put in a 401(k) or an IRA, paid into the ` +
      'account, not taken off your tax. The plan does not work the amount out yet.',
    how:
      `From ${THEN.year} the Saver’s Match takes the place of the saver’s credit for money put in a 401(k) or an ` +
      `IRA, so ${THEN.year} has no saver’s credit row. The match depends on your income and how you file, and its ` +
      'income lines are not in the app yet. The saver’s credit stays for ABLE accounts only. Sources: IRS Notice ' +
      '2026-66, footnote 2. IRS news release IR-2026-148, Dec. 3, 2026.',
  };
}

// Credits that read as nothing only because an answer is missing: one row each in place of the credit, with what it
// needs and the question to tap to (q). credits(more): the year's credits with those facts changed, to see whether
// the answer could matter. kids_n and care_year are asked of a household that said it has kids.
export function creditNeeds(p, credits) {
  const a = p.a ?? {},
    kids = [].concat(a.dependents ?? []).includes('kids'),
    need = (line, name, needs, q) => ({ line, name, v: null, kind: 'need', needs, q }),
    count = 'needs the number of kids under 17';
  return [
    kids && a.kids_n == null && need('19', 'Child Tax Credit', count, 'kids_n'),
    kids &&
      a.care_year == null &&
      need('20', 'Child and dependent care credit', 'needs what child care costs a year', 'care_year'),
    a.care_year > 0 &&
      a.care_kids == null &&
      need('20', 'Child and dependent care credit', 'needs how many kids are in care', 'care_kids'),
    kids &&
      a.kids_n == null &&
      credits({ kids: 1 }).earnedFederal > 0 &&
      need('27', 'Earned income credit', count, 'kids_n'),
    !kids &&
      a.age == null &&
      credits({ age: 30 }).earnedFederal > 0 &&
      need('27', 'Earned income credit', 'needs your age', 'age'),
  ].filter(Boolean);
}

// Which numbers next year's tax view runs on, one row each: name, the number in words (v), the year it is from
// and the mark the screen shows ("2027", or "2026 rule" where next year's figure is not in the data).
export function nextRules(filing = 'single') {
  const R = THEN,
    t = R.tax,
    L = R.limits,
    f = t.brackets[filing] ? filing : 'single',
    j = f === 'joint' ? 'joint' : 'single',
    list = rows => rows.map(([from, rate]) => `${pct(rate)} from ${money(from)}`).join(', '),
    rates = rows => `${pct(rows[0][1], 1)} to ${pct(rows.at(-1)[1], 1)}`,
    range = ([from, to]) => `${money(from)} to ${money(to)}`,
    loan = t.loanInterest;
  return [
    ['Standard deduction', money(t.standardDeduction[f]), true],
    ['Bracket starts', list(t.brackets[f].slice(1)), bracketsYear(R, f) === R.year],
    ['Extra deduction at 65', money(f === 'joint' ? t.seniorExtra.married : t.seniorExtra.single), true],
    [
      'Standard deduction for a dependent',
      `${money(R.pay.dependentStandard.floor)}, or earnings plus ${money(R.pay.dependentStandard.add)}`,
      true,
    ],
    ['Child Tax Credit', `${money(t.ctc.perChild)} a child, up to ${money(t.ctc.refundableMax)} paid back`, true],
    ['Earned income credit', `up to ${money(Math.max(...t.eitc.rows.map(r => r[2])))}, by children and income`, true],
    ['Long-term gains', `0% up to ${money(t.gains.zeroTo[f])}, 15% up to ${money(t.gains.fifteenTo[f])}`, true],
    [
      'Student loan interest fades',
      range(j === 'joint' ? [loan.jointFrom, loan.jointTo] : [loan.singleFrom, loan.singleTo]),
      true,
    ],
    ['Business income deduction, in full up to', money(R.pay.qbi.fullUnder[f]), true],
    ['Social Security pay limit', money(t.socialSecurityWageBase), true],
    ['Tax taken from each paycheck', `the ${R.year} tables (IRS Publication 15-T)`, true],
    ['Saver’s credit on 401(k) and IRA money', 'none: the Saver’s Match takes its place', true],
    ['IRA limit', `${money(L.ira.base)}, and ${money(L.ira.catchUp50)} more from 50`, true],
    ['Traditional IRA deduction fades, with a plan at work', range(R.pay.iraDeduction.covered[j]), true],
    [
      '401(k) limit',
      `${money(L.k401.base)}, and ${money(L.k401.catchUp50)} more from 50 (${money(L.k401.catchUp60to63)} at 60 to 63)`,
      true,
    ],
    ['Roth IRA income range', range([L.rothIncome[j], L.rothIncomeTo[j]]), true],
    ['HSA limit', `${money(L.hsa.self)} for one person, ${money(L.hsa.family)} for a family`, true],
    [
      'Earnings limit before full Social Security age',
      `${money(R.socialSecurity.earningsTest.exempt)}, not confirmed yet`,
      true,
    ],
    ['Limit on state and local tax', money(t.saltCap), false],
    ['Care credit and education credits', '', false],
    ['New York State rates', rates(t.NY.brackets[f]), true],
    ['Other state and city tax, and New York’s credits', '', false],
    ['Premium credit: the poverty lines', '', false],
    ['Medicare Part B, a month', `$${R.health.later.partB.v.toFixed(2)}`, false],
    ['Every other line and limit', '', false],
  ].map(([name, v, fresh]) => ({
    name,
    v,
    year: fresh ? R.year : REF.year,
    mark: fresh ? String(R.year) : `${REF.year} rule`,
  }));
}

// The age required withdrawals start, by the year of birth (SECURE 2.0 Act, section 107; IRS Notice 2023-54): 72 for
// people born before 1951, 73 for 1951 to 1959, 75 for 1960 or later.
export const rmdAge = born => (born >= 1960 ? PAY.rmd.startAge1960 : born >= 1951 ? PAY.rmd.startAge : 72);
