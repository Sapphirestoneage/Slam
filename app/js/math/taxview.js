// SPDX-License-Identifier: AGPL-3.0-only
// The tax view: a year's tax picture laid out in the order of Form 1040, from the plan's own numbers. This year and
// next year. No tax rule is written here: every amount comes from taxOn (tax.js), and the rules that are only
// used here (the IRA deduction range, the premium credit) are data in payref.js. Pure.
// What it does not count is listed in LIMITS, and the screen shows that list.
import { REF } from './ref.js?v=54e725ae';
import { rulesOf, bracketsYear, nextRules, saverMatch, creditNeeds, rmdAge } from './taxrules.js?v=54e725ae';
import { PAY } from './payref.js?v=54e725ae';
import { taxOn, taxes, taxFacts, FILING } from './tax.js?v=54e725ae';
import { projectYear, payOfYear, yearSoFar } from './paycheck.js?v=54e725ae';
import { payScope, stubInput } from './payyear.js?v=54e725ae';
import { val, spending } from './picture.js?v=54e725ae';
import { sources, monthly, sourceName, isRetired, MONTHS_FOR } from './income.js?v=54e725ae';
import { benchmarkAt } from './after.js?v=54e725ae';
import { money, pct } from './fmt.js?v=54e725ae';
/** @typedef {import('../types.js').Plan} Plan */

export const LIMITS = [
  'Interest, dividends and gains from selling investments, unless you add them.',
  'A second state, or a state other than New York by its own brackets (one rate stands in).',
  'The alternative minimum tax, and the extra tax on investment income at high pay.',
  'The new deductions for tips, overtime and car loan interest.',
  'Tax taken from pay by a partner’s job (add it from their pay stub or W-2).',
];

// How much of a traditional IRA payment comes off income. With a plan at work it fades over a range of income.
function iraOff(put, income, filing, covered, R) {
  if (!(put > 0)) return 0;
  const cap = Math.min(put, R.limits.ira.base + R.limits.ira.catchUp50);
  if (!covered) return cap;
  const [from, to] = R.pay.iraDeduction.covered[filing === 'joint' ? 'joint' : 'single'];
  return cap * Math.min(1, Math.max(0, (to - income) / (to - from)));
}

// The premium credit: the price of the benchmark marketplace plan for a year, less the share of income the rules
// say a household pays itself. None over 4 times the poverty line. size: the people on the tax return.
export function premiumCredit({ income, size, benchmark }) {
  const P = PAY.premium,
    line = P.poverty.base + P.poverty.perPerson * (size - 1),
    ratio = income / line;
  if (!(benchmark > 0) || ratio > P.cliff || ratio < 1) return { v: 0, share: null, ratio };
  // The share rises in straight lines between the steps of the table.
  let low = 1,
    share = P.applicable[0][1];
  for (const [top, from, to] of P.applicable) {
    if (ratio <= top) {
      share = from + ((to - from) * (ratio - low)) / (top - low || 1);
      break;
    }
    low = top;
    share = to;
  }
  return { v: Math.max(0, benchmark - share * income), share, ratio };
}

// What the tax of a year is worked out from. next: true for next year. null until filing status and state are in.
/** @param {Plan} p */
export function taxInputs(p, next = false) {
  const a = p.a ?? {},
    x = p.taxx ?? {},
    base = taxes(p);
  if (!a.filing || !a.state) return null;
  const facts = taxFacts(p),
    age = facts.age == null ? null : facts.age + (next ? 1 : 0),
    partnerAge = facts.partnerAge == null ? null : facts.partnerAge + (next ? 1 : 0),
    year = REF.year + (next ? 1 : 0),
    // Next year is worked out by next year's rules, as far as they are published (taxrules.js).
    more = { tuition: x.tuition ?? 0, tuitionEarly: x.tuitionEarly !== false, age, partnerAge, year, rulesYear: year };
  // Already retired: Social Security, a pension, and what spending needs beyond those from pre-tax savings.
  if (isRetired(p)) {
    const life = sources(p).reduce((n, s) => n + (monthly(s) ?? 0) * 12, 0),
      benefits = x.benefits ?? life,
      pension = x.pension ?? 0,
      need = (spending(p).v ?? 0) * 12,
      withdrawals = x.withdrawals ?? Math.max(0, need - benefits - pension);
    return {
      args: { ...facts, ...more, gross: withdrawals + pension, wages: false, benefits, selfEmployed: false },
      wages: 0,
      other: [
        ['Pensions', pension],
        ['Money from pre-tax savings (IRA, 401(k))', withdrawals],
      ],
      benefits,
      withheld: x.withheld ?? null,
      estimated: x.benefits == null || x.withdrawals == null,
      why: 'Your income sources count as Social Security, and savings cover the rest of your spending.',
    };
  }
  // Unemployment for the months it runs: taxed, with no Social Security or Medicare tax on it.
  const unemp = sources(p)
    .filter(s => s.kind === 'unemp')
    .reduce((n, s) => n + (monthly(s) ?? 0) * (next ? 0 : (MONTHS_FOR[s.ends] ?? 12)), 0);
  // The paycheck page knows the pay to the dollar. Without it, gross pay is the answer on file or an estimate.
  const own = payScope(p) === 'whole' ? stubInput(p) : null,
    // Next year's paychecks hold tax back by next year's tables.
    stub = own && { ...own, rulesYear: year },
    // This year only: the paychecks still to come and the year so far, once that set is complete.
    part = next ? {} : yearSoFar(x).use,
    y = stub ? payOfYear(stub, part) : null;
  if (!y && !base && !(unemp > 0)) return null;
  const pay = y ?? { gross: base?.gross ?? 0, pretax: base?.pretax ?? 0, ficaFree: 0 };
  if (!y && a.hsa_ok === 'yes') pay.ficaFree = val(p, 'hsa_put') ?? 0;
  const covered = (val(p, 'retire_monthly') ?? 0) > 0 || ['getting', 'partly'].includes(a.match),
    ira = iraOff(x.ira ?? 0, pay.gross - pay.pretax, a.filing, covered, rulesOf(year)),
    adjustments = ira + (x.hsaDirect ?? 0),
    all = { ...facts, ...more, adjustments };
  // With a paycheck the year is the paycheck page's own projection: one sum, so the two pages cannot disagree.
  const proj = stub ? projectYear(stub, { ...part, facts: { ...all, otherIncome: unemp } }) : null;
  return {
    args: proj?.args ?? {
      ...all,
      gross: pay.gross + unemp,
      unearned: unemp,
      pretax: pay.pretax,
      ficaFree: pay.ficaFree,
    },
    proj,
    wages: pay.gross - pay.pretax,
    other: [['Unemployment', unemp]],
    benefits: 0,
    ira,
    hsaDirect: x.hsaDirect ?? 0,
    // What the paychecks hold back (with any extra Medicare tax an employer took), or the W-2 box a document gave.
    withheld: proj ? proj.withheld + proj.extraTaken : (x.withheld ?? null),
    estimated: !y && (base?.estimated ?? true),
    why: y
      ? part.left == null
        ? 'From your pay stub: a year of this paycheck.'
        : 'From your pay stub: the paychecks still to come, plus the year so far.'
      : base?.estimated
        ? 'Gross pay is worked back from your take-home. Add a pay stub to make it exact.'
        : 'From the gross pay you gave.',
  };
}

// The year on My paycheck. The refund or the amount to pay is the tax view's own (taxInputs above), so the two
// pages always say the same. scope 'job': the W-2 boxes of this job only, and no bottom line. waiting: the year so
// far is half typed (what is still needed, by id). apart: other work on the plan that this year does not count.
/** @param {Plan} p */
export function paycheckYear(p) {
  const scope = payScope(p),
    input = stubInput(p),
    soFar = yearSoFar(p.taxx);
  if (scope === 'none' || !input || !p.a?.filing || !p.a?.state) return { scope, soFar, proj: null };
  /** @type {any} */
  const inp = scope === 'whole' ? taxInputs(p) : null,
    proj = inp?.proj ?? projectYear(input, { ...soFar.use, facts: { ...taxFacts(p), second: 0 } }),
    apart = sources(p).filter(s => ['job', 'gig', 'biz'].includes(s.kind) && (monthly(s) ?? 0) > 0),
    even = Math.abs(proj.owed) < 0.5;
  return {
    scope,
    soFar,
    proj,
    w2: proj.w2,
    owed: scope === 'whole' ? proj.owed : null,
    line:
      scope !== 'whole'
        ? null
        : even
          ? 'About even: nothing to pay and nothing back'
          : proj.owed > 0
            ? `About ${money(proj.owed)} to pay with your return`
            : `About ${money(-proj.owed)} back as a refund`,
    how: proj.how,
    varies: !!input.varies,
    apart: apart.length ? apart.map(s => `${sourceName(s)}, ${money(monthly(s))} a month`).join('; ') : null,
  };
}

// The year in Form 1040 order. Each row: line (the line of the form), name, v, and how (one plain sentence).
// kind: 'in' income, 'off' comes off, 'sum' a subtotal, 'credit', 'paid', 'end'. null until the inputs are there.
/** @param {Plan} p */
export function taxView(p, next = false) {
  /** @type {any} */
  const inp = taxInputs(p, next);
  if (!inp) return null;
  const a = p.a ?? {},
    x = p.taxx ?? {},
    R = rulesOf(inp.args.rulesYear),
    from = bracketsYear(R, a.filing),
    t = taxOn(inp.args),
    P = t.parts,
    d = t.deduction,
    self = !!inp.args.selfEmployed && inp.args.wages !== false,
    row = (line, name, v, kind, how = '') => ({ line, name, v, kind, how }),
    rows = [];
  if (self)
    rows.push(
      row(
        '8',
        'Business income',
        inp.args.gross - (inp.args.unearned ?? 0),
        'in',
        'What your work brings in after its costs (Schedule C).'
      )
    );
  else if (inp.wages > 0)
    rows.push(
      row('1a', 'Wages', inp.wages, 'in', `Box 1 of your W-2: pay after the lines taken before tax. ${inp.why}`)
    );
  for (const [name, v] of inp.other)
    if (v > 0) rows.push(row(name === 'Unemployment' ? '8' : name === 'Pensions' ? '5b' : '4b', name, v, 'in'));
  if (inp.benefits > 0)
    rows.push(
      row('6a', 'Social Security benefits', inp.benefits, 'note', 'All of your benefits for the year.'),
      row(
        '6b',
        'The part of Social Security that is taxed',
        t.benefitsTaxed,
        'in',
        'Up to 85% counts, by how much other income there is (IRS Publication 915).'
      )
    );
  const offs = [
    [P.halfSelfEmployed, 'Half of self-employment tax'],
    [inp.ira ?? 0, 'Traditional IRA'],
    [inp.hsaDirect ?? 0, 'HSA you paid in yourself'],
    [d.loanInterest, 'Student loan interest'],
  ].filter(([v]) => v > 0);
  for (const [v, name] of offs) rows.push(row('10', name, -v, 'off', 'Comes off income whether or not you itemize.'));
  rows.push(
    row(
      '11',
      'Adjusted gross income',
      P.agi,
      'sum',
      'Income less the amounts above. Many limits and credits go by this number.'
    )
  );
  rows.push(
    row(
      '12',
      d.itemized ? 'Itemized deductions' : 'Standard deduction',
      -(d.amount - d.business),
      'off',
      d.itemized
        ? `Your list (state and local tax, mortgage interest, giving) adds up to ${money(d.listed)}, ` +
            `more than the standard ${money(d.standard)}.`
        : `The standard deduction is ${money(d.standard)}. Your own list would be ${money(d.listed)}, so the standard one is used.` +
            (d.at65 > 0 ? ` It includes ${money(d.at65)} for being 65 or older.` : '')
    )
  );
  if (d.business > 0)
    rows.push(
      row('13', 'Business income deduction', -d.business, 'off', '20% of business profit comes off (section 199A).')
    );
  rows.push(row('15', 'Taxable income', P.taxable, 'sum', 'What the brackets are applied to.'));
  rows.push(
    row(
      '16',
      'Tax',
      t.federalBefore,
      'sum',
      `${money(P.ordinary)} through the ${from} brackets for ${FILING[a.filing] ?? a.filing}.` +
        (from === R.year ? '' : ` A ${from} rule: the ${R.year} brackets for this filing status are not in the app.`)
    )
  );
  const c = t.credits,
    /** @type {any[]} */
    credits = [
      [
        '19',
        'Child Tax Credit and credit for other dependents',
        c.child,
        `Up to ${money(R.tax.ctc.perChild)} for each child under ${R.tax.ctc.ageUnder}. Part of it is paid even when no tax is owed.`,
      ],
      ['20', 'Child and dependent care credit', c.care, 'A share of what care costs so you can work.'],
      ['20', 'Education credit', c.education, 'For college costs you paid.'],
      ['20', 'Saver’s credit', c.saver, 'For putting money in a retirement account at a lower income.'],
      ['27', 'Earned income credit', c.earnedFederal, 'For work income under a line that depends on your children.'],
    ].filter(r => Number(r[2]) > 0);
  for (const [line, name, v, how] of credits) rows.push(row(line, name, -v, 'credit', how));
  // A credit that reads as nothing only because an answer is missing: a row that says what it needs.
  rows.push(...creditNeeds(p, more => taxOn({ ...inp.args, ...more }).credits));
  const selfTax = self ? P.socialSecurity + P.medicare : 0;
  if (selfTax > 0)
    rows.push(
      row('23', 'Self-employment tax', selfTax, 'sum', 'Social Security and Medicare on business profit, both halves.')
    );
  if (P.extraMedicare > 0)
    rows.push(
      row('23', 'Additional Medicare tax', P.extraMedicare, 'sum', '0.9% on pay over the line for your filing status.')
    );
  const total = t.federal + selfTax + P.extraMedicare;
  rows.push(row('24', 'Total tax, after credits', total, 'sum', 'A number below zero means the credits pay you back.'));
  if (inp.withheld != null) {
    rows.push(
      row(
        '25',
        'Tax taken from your pay',
        -inp.withheld,
        'paid',
        'What your paychecks hold back over the year (box 2 of each W-2).'
      )
    );
    const owed = total - inp.withheld;
    rows.push(
      owed > 0
        ? row('37', 'Amount you owe', owed, 'end', 'To pay with your return.')
        : row('34', 'Refund', -owed, 'end', 'What comes back after you file.')
    );
  }
  // Help with marketplace insurance: shown apart, because most people take it during the year as a lower premium.
  const size = 1 + (a.filing === 'joint' ? 1 : 0) + (inp.args.kids ?? 0) + (inp.args.others ?? 0),
    benchmark = a.health === 'market' ? (x.benchmark ?? benchmarkAt(p, inp.args.age ?? 40) * 12) : 0,
    premium = premiumCredit({ income: P.agi, size, benchmark });
  // Room left in the bracket: how much more taxable income fits before the next rate starts.
  const table = R.tax.brackets[a.filing] ?? R.tax.brackets.single,
    at = table.findLastIndex(([from]) => P.ordinary >= from),
    nextStep = table[at + 1] ?? null,
    // Deductions larger than income: the next dollars are covered too, so they are taxed at nothing.
    spare = P.ordinary > 0 ? 0 : Math.max(0, Math.round(t.deduction.amount - P.agi));
  return {
    year: inp.args.year,
    rulesYear: R.year,
    // Next year: which numbers are next year's own and which are still this year's rule.
    rules: next ? nextRules(a.filing) : null,
    // Retirement money that the saver's credit no longer counts: the Saver's Match is named, with no amount.
    match: R.tax.saver.retirement === false && inp.args.saved > 0 ? saverMatch() : null,
    next,
    rows,
    total,
    state: t.state,
    payroll: self ? 0 : t.payroll,
    withheld: inp.withheld,
    estimated: inp.estimated,
    why: inp.why,
    marginal: {
      v: spare ? 0 : P.rate,
      how: spare
        ? `Your deductions cover ${money(spare)} more of income, so the next dollar has no federal income tax.`
        : `The next dollar of income is taxed at ${pct(P.rate)} by the federal brackets` +
          (t.marginal > P.rate ? `, and ${pct(t.marginal - P.rate, 1)} by your state and city.` : '.'),
    },
    effective: {
      v: P.agi > 0 ? Math.max(0, t.federal) / P.agi : 0,
      how: `Federal income tax after credits (${money(Math.max(0, t.federal))}) as a share of adjusted gross income (${money(P.agi)}).`,
    },
    room: {
      v: spare || (nextStep ? nextStep[0] - P.ordinary : null),
      rate: spare ? 0 : P.rate,
      nextRate: spare ? P.rate : (nextStep?.[1] ?? null),
      how: spare
        ? `Your deductions are ${money(t.deduction.amount)} and your income is ${money(P.agi)}. ` +
          `${money(spare)} more fits before any federal income tax.`
        : nextStep
          ? `Your taxable income is ${money(P.ordinary)}. The ${pct(nextStep[1])} rate starts at ` +
            `${money(nextStep[0])}, so ${money(nextStep[0] - P.ordinary)} more fits at ${pct(P.rate)}.`
          : 'You are in the top bracket.',
    },
    premium:
      a.health === 'market'
        ? {
            v: premium.v,
            how:
              premium.share == null
                ? premium.ratio > PAY.premium.cliff
                  ? 'Income is over 4 times the poverty line, so there is no premium credit this year.'
                  : 'Income is under the poverty line: the marketplace sends you to Medicaid in place of a credit.'
                : `The benchmark plan costs about ${money(benchmark)} a year. The rules say a household at your ` +
                  `income pays ${pct(premium.share, 2)} of its income toward it (${money(premium.share * P.agi)}). ` +
                  'The credit covers the rest. Most people take it during the year as a lower premium.',
          }
        : null,
    credits: t.credits,
    deduction: d,
    t,
  };
}

// This year and next year side by side. Next year uses its own numbers where they are published (taxrules.js).
/** @param {Plan} p */
export function taxYears(p) {
  const now = taxView(p),
    then = taxView(p, true);
  return now && then
    ? {
        now,
        then,
        note:
          `The ${then.year} column uses the ${then.year} numbers that are published. A row marked "${REF.year} rule" ` +
          'keeps this year’s number. It counts a full year of your pay as it is now, and everyone a year older.',
      }
    : null;
}

// The required withdrawal from a pre-tax account for a year: last year's closing balance divided by the IRS
// factor for the age reached this year. Nothing is required before the starting age, which goes by the birth year.
export function requiredWithdrawal(balance, age, year = new Date().getFullYear()) {
  const u = PAY.rmd.uniform,
    start = rmdAge(year - age),
    factor = age >= start ? u.factors[Math.min(age - u.from, u.factors.length - 1)] : null;
  return {
    v: factor ? balance / factor : 0,
    how: factor
      ? `${money(balance)} at the end of last year, divided by ${factor} (the IRS factor for age ${age}).`
      : `Nothing has to come out before age ${start}, for someone born in ${year - age}.`,
  };
}
