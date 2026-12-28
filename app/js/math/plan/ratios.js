// SPDX-License-Identifier: AGPL-3.0-only
// The ratios a planner looks at, each with a benchmark and its source: traditional, and FIRE. Words stay neutral.
import {
  val,
  bucket,
  usableCash,
  takeHome,
  spending,
  savingsRate,
  savedNow,
  cushion,
  netWorth,
  utilization,
  minimums,
  both,
  realDebts,
  mineToPay,
} from '../core/picture.js?v=13ce9e6d';
import { untilKnown, retireBlank } from '../core/waits.js?v=13ce9e6d';
import { DEBT_KINDS, wantKeys, ownNeeds } from '../core/rules.js?v=13ce9e6d';
import { isRetired } from '../core/income.js?v=13ce9e6d';
import { retiredRows } from '../retire/retired.js?v=13ce9e6d';
import { unnamed } from '../today/gaps.js?v=13ce9e6d';
import { retirement } from '../retire/retire.js?v=13ce9e6d';
import { taxes } from '../tax/tax.js?v=13ce9e6d';
import { money, pct, num, UNKNOWN, mo } from '../core/fmt.js?v=13ce9e6d';
/** @typedef {import('../../types.js').Plan} Plan */

// Fidelity's savings-by-age guideline (times salary), filled in between the points.
const BY_AGE = [
  [22, 0],
  [30, 1],
  [40, 3],
  [50, 6],
  [60, 8],
  [67, 10],
];
export function timesByAge(age) {
  if (age <= BY_AGE[0][0]) return 0;
  for (let i = 1; i < BY_AGE.length; i++) {
    const [a0, v0] = BY_AGE[i - 1],
      [a1, v1] = BY_AGE[i];
    if (age <= a1) return v0 + ((age - a0) / (a1 - a0)) * (v1 - v0);
  }
  return 10;
}

// goal: the benchmark as a number. bar: 0 to twice the goal, so the goal sits in the middle.
// to: the question that answers a blank this row reads, one tap away.
export const row = (id, label, v, show, ok, target, source, how, goal = null, to = null) => ({
  id,
  label,
  v,
  show: v == null && String(show).includes(UNKNOWN) ? 'Needs numbers' : show,
  ok: v == null || ok == null ? null : ok || (goal != null && show === pct(goal)), // compared as it is shown: 15% meets 15%
  target,
  source,
  how,
  bar: v == null || !goal ? null : Math.max(0, Math.min(1, v / (2 * goal))),
  ...(to ? { to, how: 'You have not given this one yet, and a blank is not counted as zero.' } : {}),
});
const RULE = 'Common planner guideline';
const ON_PAY = ['retire', 'nw', 'housing', 'back']; // between jobs: on the next job's pay, or on hold until it is known
const onHold = r => ({
  ...r,
  v: null,
  show: 'On hold while you are between jobs',
  ok: null,
  bar: null,
  how: 'This one is measured on a year of pay. Add what the next job pays and it comes back.',
});

/** @param {Plan} p */
export function ratios(p, mode = 'traditional') {
  if (isRetired(p)) return untilKnown(p, retiredRows(p, allRatios(p, 'traditional')));
  const rows = untilKnown(p, allRatios(p, mode)),
    between = p.a?.work === 'between';
  return between && val(p, 'next_pay') == null ? rows.map(r => (ON_PAY.includes(r.id) ? onHold(r) : r)) : rows;
}

/** @param {Plan} p */
function allRatios(p, mode) {
  const t = takeHome(p).v,
    next = p.a?.work === 'between' ? val(p, 'next_pay') : null,
    age = val(p, 'age'),
    sr = savingsRate(p),
    cu = cushion(p),
    ut = utilization(p),
    ret = retirement(p),
    nw = netWorth(p);
  const home = val(p, 'spend_home'),
    pre = both(p, 'retire_monthly'),
    match = both(p, 'match_amt');
  const debts = realDebts(p),
    debtPay = [...debts, ...mineToPay(p)].some(d => !(DEBT_KINDS[d.kind] ?? {}).inSpending) ? minimums(p).v : 0;
  const of = (x, y) => (y && x != null ? x / y : null),
    dti = of(debtPay, t),
    roof = home == null ? null : home + (debtPay ?? 0);
  // Lenders and HUD measure on pay before tax. Once the tax questions are answered these two rows do too.
  const tx = next == null && taxes(p),
    pay = next ?? (tx ? tx.month : t),
    payName = next != null ? 'the next job\u2019s take-home' : tx ? 'pay before tax' : 'take-home',
    onGross = tx ? '' : ` (on gross pay; this uses ${payName})`,
    // The two for-your-age rows are on a year of pay before tax too (Fidelity; The Millionaire Next Door).
    yearPay = next != null ? (next + pre) * 12 : tx ? tx.gross : t == null ? null : (t + pre) * 12;
  const util =
    ut.v == null
      ? []
      : [
          row(
            'util',
            'Credit used',
            ut.v,
            pct(ut.v),
            ut.v <= 0.3,
            '30% or less (under 10% scores best)',
            'Credit scoring guidance (FICO)',
            ut.how,
            0.3
          ),
        ];
  if (mode === 'fire') {
    const prog = of(ret.invested, ret.fi),
      years = ret.fiAge != null && age != null ? ret.fiAge - age : null,
      months = age ? age / 5 : null,
      sn = savedNow(p),
      qq = ret.quiet === 0 ? 1 : of(ret.invested, ret.quiet);
    return [
      row(
        'save',
        'Savings rate',
        sr.v,
        sr.say,
        sr.sure ? sr.v >= 0.5 : null,
        '50% or more (about 17 years to FI)',
        'Mr. Money Mustache, The Shockingly Simple Math',
        sr.how,
        0.5
      ),
      ...(sn.v == null
        ? []
        : [
            row(
              'saved',
              'What you save today',
              sn.v,
              pct(sn.v),
              sn.v >= 0.5,
              '50% or more',
              'Mr. Money Mustache, The Shockingly Simple Math',
              sn.how,
              0.5
            ),
          ]),
      row(
        'fi',
        'FI progress',
        prog,
        pct(prog),
        prog >= 1,
        ret.fi == null ? 'Needs what you spend in a month' : `100% = ${money(ret.fi)} invested: ${ret.fiSay}`,
        'The 4% rule (Trinity Study)',
        ret.how,
        1
      ),
      row(
        'years',
        'Years to FI at today’s pace',
        years,
        years == null ? 'Not in view' : `${num(years)} years`,
        years != null && years <= 15,
        '15 years or less',
        'Common FIRE target',
        ret.how,
        15
      ),
      row(
        'coast',
        'Coast FI, so far',
        of(ret.invested, ret.coast),
        pct(of(ret.invested, ret.coast)),
        ret.coastDone,
        ret.coast == null ? 'Not counted yet' : `100% = ${money(ret.coast)} invested today`,
        'SLAM road, \u201cSaving can stop\u201d',
        ret.coastHow ?? ret.how,
        1
      ),
      row(
        'quiet',
        'Quiet Quitting FI, so far',
        qq,
        pct(qq),
        ret.quietDone,
        ret.quiet
          ? `100% = ${money(ret.quiet)} invested today`
          : ret.quiet === 0
            ? 'A full Roth IRA each year already gets you there'
            : 'Not counted yet',
        'SLAM road, \u201cAny job will do\u201d',
        ret.quietHow ?? ret.how,
        1
      ),
      row(
        'housing',
        'Housing',
        of(home, next ?? t),
        pct(of(home, next ?? t)),
        of(home, next ?? t) <= 0.25,
        '25% of take-home or less',
        'Common FIRE target',
        `${money(home)} / ${money(next ?? t)} ${next != null ? payName : 'take-home'}.`,
        0.25
      ),
      row(
        'cushion',
        'Emergency fund',
        cu.v,
        mo(cu.v),
        months != null && cu.v >= months,
        `Rule of 5: ${num(months)} months at your age`,
        'SLAM Rule of 5',
        cu.how,
        months
      ),
      ...util,
    ];
  }
  const byAge = age ? timesByAge(age) : null,
    saved = of(ret.invested, yearPay);
  const expected = age && yearPay ? (age * yearPay) / 10 : null,
    nwr = expected && nw.v != null ? nw.v / expected : null;
  // The fuller set: where the money goes (50/30/20), what lenders look at, and how the balance sheet is built.
  const s = spending(p).v,
    wants = wantKeys(p).map(k => val(p, k)),
    fun = wants.includes(null) ? null : wants.reduce((x, v) => x + v, 0),
    own = ownNeeds(p), // some groups were moved by tap (rules.js)
    // Part of a rough total has no name yet: it cannot be called a need or a want.
    needs = s == null || fun == null || unnamed(p) > s * 0.05 ? null : s - fun + (debtPay ?? 0),
    cash = usableCash(p),
    owe = debts.reduce((x, d) => x + d.bal, 0);
  const assets =
    cash == null
      ? null
      : (bucket(p, 'cash') ?? 0) + (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0) + (bucket(p, 'home') ?? 0);
  const cards = debts.filter(d => d.kind === 'card').reduce((x, d) => x + d.bal, 0),
    retRate = t == null || retireBlank(p) ? null : of(pre + match, t + pre + match);
  return [
    row(
      'save',
      'Savings rate',
      sr.v,
      sr.say,
      sr.sure ? sr.v >= 0.2 : null, // in range only once all of it goes in: until then it is what is possible
      '20% or more (15% for retirement)',
      'The 50/30/20 rule; Fidelity',
      sr.how,
      0.2
    ),
    row(
      'retrate',
      'Going to retirement',
      retRate,
      retireBlank(p) ? 'Not counted yet' : pct(retRate),
      retRate >= 0.15,
      '15% of pay, counting the match',
      'Fidelity',
      `(${money(pre)} yours + ${money(match)} match) / (${money(t)} take-home + both).`,
      0.15,
      retireBlank(p) ? 'q/retire_monthly' : null
    ),
    row(
      'needs',
      'Needs',
      of(needs, t),
      pct(of(needs, t)),
      of(needs, t) <= 0.5,
      '50% of take-home or less',
      'The 50/30/20 rule (Warren and Tyagi, All Your Worth)',
      needs == null
        ? 'Needs your spending split into its groups.'
        : `Everything you spend except ${own ? 'what you tapped as a want' : 'fun'}, plus debt minimums: ` +
            `${money(needs)} / ${money(t)} take-home.`,
      0.5
    ),
    row(
      'wants',
      'Wants',
      of(fun, t),
      pct(of(fun, t)),
      of(fun, t) <= 0.3,
      '30% of take-home or less',
      'The 50/30/20 rule (Warren and Tyagi, All Your Worth)',
      `${own ? 'What you tapped as a want' : 'Fun and everything else'}: ${money(fun)} / ${money(t)} take-home.`,
      0.3
    ),
    row(
      'housing',
      'Housing',
      of(home, pay),
      pct(of(home, pay)),
      of(home, pay) <= 0.3,
      '30% of income or less',
      `HUD cost-burden line${onGross}`,
      `${money(home)} / ${money(pay)} ${payName}.`,
      0.3
    ),
    row(
      'debt',
      'Debt payments (not the mortgage)',
      dti,
      pct(dti),
      dti <= 0.1,
      '10% of take-home or less',
      'The 20/10 rule',
      `${money(debtPay)} / ${money(t)} take-home.`,
      0.1
    ),
    row(
      'back',
      'Housing plus debt payments',
      of(roof, pay),
      pct(of(roof, pay)),
      of(roof, pay) <= 0.36,
      '36% of income or less',
      `The 28/36 rule lenders use${onGross}`,
      `(${money(home)} + ${money(debtPay)}) / ${money(pay)} ${payName}.`,
      0.36
    ),
    row('cushion', 'Emergency fund', cu.v, mo(cu.v), cu.v >= 3, '3 to 6 months of spending', RULE, cu.how, 3),
    ...(cards
      ? [
          row(
            'cashcards',
            'Cash against card balances',
            of(cash, cards),
            cash == null ? UNKNOWN : `${num(of(cash, cards))}x`,
            of(cash, cards) >= 1,
            '1x or more: cash could clear the cards',
            RULE,
            `${money(cash)} cash / ${money(cards)} on cards.`,
            1
          ),
        ]
      : []),
    ...(owe && assets
      ? [
          row(
            'd2a',
            'Debt against what you own',
            of(owe, assets),
            pct(of(owe, assets)),
            of(owe, assets) <= 0.5,
            '50% or less',
            RULE,
            `${money(owe)} owed / ${money(assets)} owned.`,
            0.5
          ),
        ]
      : []),
    row(
      'retire',
      'Retirement saved for your age',
      saved,
      saved == null ? UNKNOWN : `${num(saved)}x yearly pay`,
      saved != null && byAge != null && saved >= byAge,
      age == null ? 'Needs your age' : `${num(byAge)}x yearly pay by age ${age}`,
      `Fidelity${tx ? '' : ' (uses take-home as pay)'}`,
      ret.how,
      byAge
    ),
    row(
      'nw',
      'Net worth for your age and income',
      nwr,
      pct(nwr),
      nwr >= 1,
      `100% = ${money(expected)} (age x yearly pay / 10)`,
      `The Millionaire Next Door${tx ? '' : ' (uses take-home as pay)'}`,
      nw.how,
      1
    ),
    ...(assets
      ? [
          row(
            'invshare',
            'Share of what you own that is invested',
            of(ret.invested, assets),
            pct(of(ret.invested, assets)),
            of(ret.invested, assets) >= 0.5,
            '50% or more',
            RULE,
            `${money(ret.invested)} invested / ${money(assets)} owned.`,
            0.5
          ),
        ]
      : []),
    ...util,
  ];
}
