// SPDX-License-Identifier: AGPL-3.0-only
// Taxes for a year: federal income tax with its main deductions and credits, Social Security and Medicare, and state
// tax (New York and New York City by their brackets, any other state by one rate the person picks). Enough to know
// what the next dollar is taxed at, to compare pre-tax with Roth, and to tax what comes out after work stops. The
// numbers come from ref.js. Brackets, the Child Tax Credit and the earned income credit are the shared core's own
// functions (shared/taxcore.js). The rest gives the same answers as federalTax, fica and stateTax in js/math/income.js
// (checked in app/test/tax.test.js). Pure. Not counted: the tax on investment income at very high pay, and the extra
// deduction for blindness.
import { REF } from './ref.js?v=50dfaa07';
import { rulesOf } from './taxrules.js?v=50dfaa07';
import { PAY } from './payref.js?v=50dfaa07';
import { stateTax as stateTaxOf } from './statetax.js?v=50dfaa07';
import { byBrackets, childTaxCredit, eitcOf } from './shared/taxcore.js?v=50dfaa07';
import { val, both, takeHome, spending, rateOf, perMonth, payOf } from './picture.js?v=50dfaa07';
import { RETIRE_SPEND } from './rules.js?v=50dfaa07';
import { money, pct } from './fmt.js?v=50dfaa07';
/** @typedef {import('../types.js').Plan} Plan */

export const FILING = { single: 'Single', joint: 'Married, filing together', head: 'Head of household' };

// The part of a year's Social Security that counts as income (IRS Publication 915). other: all other income.
export function benefitsTaxed(benefits, other, filing) {
  const [line1, line2] = REF.socialSecurity.taxation[filing === 'joint' ? 'joint' : 'single'],
    { rate1, rate2 } = REF.socialSecurity.taxation,
    provisional = other + benefits / 2,
    first = Math.min(rate1 * benefits, rate1 * Math.max(0, Math.min(provisional, line2) - line1));
  return provisional <= line2 ? first : Math.min(rate2 * benefits, rate2 * (provisional - line2) + first);
}

// The Child Tax Credit and the earned income credit come from the shared core (shared/taxcore.js): one function each
// for the web app, the game and this app. These lines only hand them this app's numbers (t: the year's tax rules).
const shared = t => ({ tax: t, cliff: { eitc: t.eitc } });
const childCredit = ({ kids, others, income, incomeTax, earned, joint }, t) =>
  childTaxCredit({ kids, others, magi: income, incomeTax, earned, joint }, shared(t)).total;
const earnedCredit = ({ kids, earned, income, joint, age }, t) =>
  eitcOf({ kids, joint, age: age ?? null, state: null, earned, magi: income }, shared(t)).federal;

// The child and dependent care credit: a share of what care costs so you can work, for children under 13. The
// share starts at 50% and steps down as income rises, in two stretches, to 20%.
function careCredit({ care, careKids, income, earned, joint }) {
  const c = REF.tax.care;
  if (!(care > 0) || !(careKids > 0) || earned <= 0) return 0;
  const first = Math.min(c.top - c.middle, Math.ceil(Math.max(0, income - c.firstOver) / c.stepSingle) / 100),
    over = Math.max(0, income - (joint ? c.secondOverJoint : c.secondOverSingle)),
    second = Math.min(c.middle - c.floor, Math.ceil(over / (joint ? c.stepJoint : c.stepSingle)) / 100);
  return (c.top - first - second) * Math.min(care, careKids > 1 ? c.expensesTwo : c.expensesOne, earned);
}

// The education credit for one student. early: one of the first four years of college (the American Opportunity
// credit, part of it paid back even with no tax owed). Otherwise the Lifetime Learning credit. Both fade over a
// range of income. Returns the part that can only lower tax (off) and the part that is paid back (back).
function educationCredit({ tuition, early, income, joint }) {
  const e = PAY.education,
    [from, to] = joint ? e.phase.joint : e.phase.single,
    kept = Math.min(1, Math.max(0, (to - income) / (to - from)));
  if (!(tuition > 0) || kept <= 0) return { off: 0, back: 0 };
  if (!early) return { off: e.llc.rate * Math.min(tuition, e.llc.max) * kept, back: 0 };
  const a = e.aotc,
    full = (Math.min(tuition, a.full) + a.nextRate * Math.min(Math.max(0, tuition - a.full), a.next)) * kept;
  return { off: full * (1 - a.refundable), back: full * a.refundable };
}

// The saver's credit: 50%, 20% or 10% of up to $2,000 a person put in a retirement account, at lower incomes. From
// 2027 it is for ABLE accounts only (the Saver's Match takes its place): retirement money gets none.
function saverCredit({ saved, savers, income, filing }, c) {
  const lines = c[filing] ?? c.single,
    rate = c.rates[lines.findIndex(top => income <= top)] ?? 0;
  return c.retirement === false ? 0 : rate * Math.min(saved, c.maxContribution * savers);
}

// A year's tax. gross: pay before anything comes out. pretax: what goes to a pre-tax 401(k) or HSA. place: 'NY', 'NYC',
// 'none', or 'other' with stateRate. wages: false for income with no payroll tax (withdrawals). second: the partner's
// share of the pay: the Social Security limit is for each worker, not the couple. benefits: Social Security in the
// year. gains: long-term gains, taxed by their own lines on top of the rest. loanInterest, propertyTax,
// mortgageInterest, giving: a year of each, for the deductions. kids: children under 17. care, careKids: a year of
// child care costs and how many children under 13 it is for. saved, savers: what goes into retirement accounts in the
// year and how many people it is from. age, partnerAge and year: for the larger deductions at 65 (one of them ends
// after a set year). unearned: the part of gross that is not from work (a pension, money from an IRA, unemployment): no
// payroll tax, and it does not count for the earned income credit. adjustments: other amounts that come off income
// before the deductions (a traditional IRA, an HSA paid in by hand). tuition, tuitionEarly: a year of college costs for
// one student, and if it is one of the first four years. dependent: someone else can claim this person, so the standard
// deduction is smaller. mortgageBalance: what is owed on the home, for the limit on the interest that counts.
// rulesYear: the year whose rules are used (taxrules.js): this year's unless the tax view asks for next year's.
export function taxOn({
  gross,
  pretax = 0,
  ficaFree = 0,
  filing = 'single',
  place = 'none',
  stateRate = 0,
  selfEmployed = false,
  wages = true,
  benefits = 0,
  gains = 0,
  loanInterest = 0,
  propertyTax = 0,
  mortgageInterest = 0,
  giving = 0,
  kids = 0,
  others = 0,
  care = 0,
  careKids = 0,
  saved = 0,
  savers = 1,
  age = null,
  partnerAge = null,
  year = REF.year,
  rulesYear = REF.year,
  unearned = 0,
  adjustments = 0,
  tuition = 0,
  tuitionEarly = true,
  dependent = false,
  mortgageBalance = 0,
  second = 0,
}) {
  const R = rulesOf(rulesYear),
    t = R.tax,
    joint = filing === 'joint',
    // ficaFree: pay that payroll tax does not reach (HSA money taken from pay, a cafeteria plan).
    wageBase = gross - ficaFree - unearned,
    base = selfEmployed ? wageBase * t.selfEmployedBase : wageBase,
    times = selfEmployed ? 2 : 1;
  const cap = t.socialSecurityWageBase,
    capped = Math.min(base * (1 - second), cap) + Math.min(base * second, cap),
    socialSecurity = wages ? capped * t.socialSecurityRate * times : 0,
    medicare = wages ? base * t.medicareRate * times : 0,
    extraMedicare = wages ? Math.max(0, base - t.additionalMedicareOver[filing]) * t.additionalMedicareRate : 0;
  const halfSelfEmployed = selfEmployed ? (socialSecurity + medicare) / 2 : 0;

  // Student loan interest comes off income whether or not you itemize, up to a cap, fading out at higher income.
  const li = t.loanInterest,
    [from, to] = joint ? [li.jointFrom, li.jointTo] : [li.singleFrom, li.singleTo],
    kept = Math.min(1, Math.max(0, (to - (gross - pretax)) / (to - from))),
    loanOff = Math.min(loanInterest, li.max) * kept;
  const income = gross - pretax - loanOff - adjustments,
    taxedBenefits = benefitsTaxed(benefits, income - halfSelfEmployed + gains, filing),
    agi = income - halfSelfEmployed + gains + taxedBenefits;

  // State and city first: what you pay them is one of the federal deductions (math/statetax.js). The credits a
  // state copies from the federal return go by income alone, so they are worked out here, ahead of the tax.
  const earnedPay = wages ? gross - unearned : 0,
    careFull = careCredit({ care, careKids, income: agi, earned: earnedPay, joint }),
    earnedBack = earnedCredit({ kids, earned: earnedPay, income: agi, joint, age }, t),
    st = stateTaxOf({
      place,
      stateRate,
      filing,
      income: agi - taxedBenefits,
      pension: wages ? unearned : gross,
      age,
      dependent,
      kids,
      others,
      propertyTax,
      mortgageInterest,
      giving,
      federalCare: careFull,
      federalEarned: earnedBack,
      rulesYear,
    }),
    { state, city } = st,
    stateBack = st.back;

  // The larger of the standard deduction (plus a little giving, allowed without itemizing) and the itemized list:
  // state and local tax up to the cap, mortgage interest, and giving past a small floor.
  // At 65: a larger standard deduction, and through a set year an added deduction that fades at higher income.
  const seniors = [age, joint ? partnerAge : null].filter(a => a != null && a >= t.seniorExtra.age).length,
    extra65 = seniors * (joint ? t.seniorExtra.married : t.seniorExtra.single),
    over65 = Math.max(0, agi - (joint ? t.seniorBonus.phaseOutJoint : t.seniorBonus.phaseOutSingle)),
    bonus65 =
      year <= t.seniorBonus.through
        ? seniors * Math.max(0, t.seniorBonus.amount - t.seniorBonus.phaseOutRate * over65)
        : 0;
  // Someone a parent can claim gets a smaller standard deduction: what they earned plus a little, up to the usual.
  const usual = dependent
      ? Math.min(
          t.standardDeduction[filing],
          Math.max(R.pay.dependentStandard.floor, earnedPay + R.pay.dependentStandard.add)
        )
      : t.standardDeduction[filing],
    // The limit on state and local tax falls at high income, down to a floor. Interest counts on the first part
    // of a large mortgage only.
    saltCap = Math.max(PAY.salt.floor, t.saltCap - PAY.salt.phaseRate * Math.max(0, agi - PAY.salt.phaseOver)),
    interestShare = mortgageBalance > t.mortgageDebtLimit ? t.mortgageDebtLimit / mortgageBalance : 1;
  const standard = usual + extra65 + Math.min(giving, t.giving.noItemize[filing]),
    listed =
      Math.min(saltCap, Math.max(0, state.tax + city.tax - stateBack) + propertyTax) +
      mortgageInterest * interestShare +
      Math.max(0, giving - t.giving.floor * agi),
    itemized = listed > standard,
    // Business profit: a fifth of it comes off too, under an income line (see payroll-2026.json, qbi).
    profit = selfEmployed ? Math.max(0, gross - unearned - halfSelfEmployed) : 0,
    beforeProfit = Math.max(0, agi - gains - Math.max(standard, listed) - bonus65),
    business = beforeProfit <= R.pay.qbi.fullUnder[filing] ? PAY.qbi.rate * Math.min(profit, beforeProfit) : 0,
    deduction = Math.max(standard, listed) + bonus65 + business;

  // Pay, withdrawals and taxed benefits go through the brackets. Gains sit on top with their own three rates.
  const ordinary = Math.max(0, agi - gains - deduction),
    fed = byBrackets(ordinary, t.brackets[filing]),
    gainsTaxed = Math.max(0, Math.min(gains, agi - deduction)),
    at0 = Math.max(0, Math.min(gainsTaxed, t.gains.zeroTo[filing] - ordinary)),
    at15 = Math.max(0, Math.min(gainsTaxed - at0, t.gains.fifteenTo[filing] - ordinary - at0)),
    gainsTax = at15 * 0.15 + (gainsTaxed - at0 - at15) * 0.2,
    before = fed.tax + gainsTax;

  // Credits that can only lower the income tax come first (care, then saving), then the ones that can pay back.
  const earned = earnedPay,
    careBack = Math.min(before, careFull),
    school = educationCredit({ tuition, early: tuitionEarly, income: agi, joint }),
    schoolOff = Math.min(before - careBack, school.off),
    saverBack = Math.min(before - careBack - schoolOff, saverCredit({ saved, savers, income: agi, filing }, t.saver)),
    owed = before - careBack - schoolOff - saverBack,
    child = kids || others ? childCredit({ kids, others, income: agi, incomeTax: owed, earned, joint }, t) : 0;
  const payroll = socialSecurity + medicare + extraMedicare,
    federal = owed - child - earnedBack - school.back,
    stateTax = state.tax + city.tax - stateBack,
    total = federal + payroll + stateTax;
  return {
    federal,
    federalBefore: before,
    payroll,
    state: stateTax,
    total,
    takeHome: gross - pretax - total,
    // The income tax rate on the next dollar (federal plus state and city). Payroll tax is the same either way.
    marginal: fed.marginal + state.marginal + city.marginal,
    effective: gross > 0 ? total / gross : 0,
    stateBefore: state.tax + city.tax,
    // earned: the federal earned income credit and New York's share on top of it.
    credits: {
      child,
      earned: earnedBack + (st.credits.earned ?? 0),
      earnedFederal: earnedBack,
      care: careBack,
      saver: saverBack,
      education: schoolOff + school.back,
      educationBack: school.back,
    },
    deduction: {
      itemized,
      amount: deduction,
      standard,
      listed,
      business,
      loanInterest: loanOff,
      at65: extra65 + bonus65,
    },
    // The steps in between, for the tax view (math/taxview.js) and the paycheck rebuilder (math/paycheck.js).
    parts: {
      agi,
      taxable: ordinary + gainsTaxed,
      ordinary,
      rate: fed.marginal,
      halfSelfEmployed,
      socialSecurity,
      medicare,
      extraMedicare,
      stateTax: state.tax,
      cityTax: city.tax,
      stateBack,
      stateCredits: st.credits,
      afterCredits: owed,
    },
    benefitsTaxed: taxedBenefits,
  };
}

// Work with no tax taken out ("Not yet" or "Not sure"): what to set aside from a month of that pay. It is a year of
// that pay taxed on its own, as self-employment income. null when tax is already out, or for any other work.
/** @param {Plan} p */
export function setAside(p) {
  const a = p.a ?? {},
    amt = val(p, 'pay_amt');
  if (!['self', 'gigs'].includes(a.work) || !['no', 'unsure'].includes(a.tax_aside) || !amt || !a.pay_every)
    return null;
  const month = perMonth(amt, a.pay_every),
    t = taxOn({
      gross: month * 12,
      filing: a.filing ?? (a.couple === 'yes' ? 'joint' : 'single'),
      place: a.state ?? 'none',
      stateRate: a.state_rate ?? 0,
      selfEmployed: true,
      kids: [].concat(a.dependents ?? []).includes('kids') ? (val(p, 'kids_n') ?? 0) : 0,
      age: val(p, 'age'),
    }),
    aside = Math.max(0, Math.ceil(t.total / 12 / 25) * 25);
  return aside > 0 ? { month: aside, share: aside / month, year: t.total, gross: month * 12 } : null;
}

// The gross pay that leaves this take-home, found by narrowing in (take-home only rises with gross).
export function grossFor(takeHomeYear, opts) {
  let low = takeHomeYear,
    high = takeHomeYear * 3 + 20000;
  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2;
    if (taxOn({ ...opts, gross: mid }).takeHome < takeHomeYear) low = mid;
    else high = mid;
  }
  return Math.round((low + high) / 2);
}

// What the plan knows that changes the tax: who they are, where, and the deductions and credits they can use.
// Interest is a year at today's balance and rate, from the debts already in the plan. second: the partner's share
// of the pay, by take-home (each worker has their own Social Security pay limit).
/** @param {Plan} p */
export function taxFacts(p) {
  const a = p.a ?? {},
    theirs = a.couple === 'yes' ? (payOf(p, 'p_').v ?? 0) : 0, // the partner's take-home
    interest = kind =>
      (p.debts ?? []).filter(d => d.kind === kind && d.bal > 0).reduce((n, d) => n + d.bal * rateOf(d), 0);
  return {
    filing: a.filing,
    place: a.state,
    stateRate: a.state_rate ?? 0,
    selfEmployed: ['self', 'gigs'].includes(a.work),
    age: val(p, 'age'),
    kids: [].concat(a.dependents ?? []).includes('kids') ? (val(p, 'kids_n') ?? 0) : 0,
    loanInterest: interest('student'),
    mortgageInterest: interest('mortgage'),
    propertyTax: val(p, 'prop_tax') ?? 0,
    // Giving is off until its switch is on (Eli's rule), so a planned amount is not a deduction yet.
    giving: a.giving_on === 'yes' ? (val(p, 'giving_year') ?? 0) : 0,
    care: val(p, 'care_year') ?? 0,
    careKids: val(p, 'care_kids') ?? 0,
    saved: both(p, 'retire_monthly') * 12,
    savers: a.couple === 'yes' ? 2 : 1,
    partnerAge: a.couple === 'yes' ? (val(p, 'p_age') ?? val(p, 'age')) : null,
    // Each worker has their own Social Security pay limit, so the pay is split by each one's take-home.
    second: theirs > 0 ? theirs / ((payOf(p, '').v ?? 0) + theirs) : 0,
  };
}

// The household's tax picture, once filing status and state are answered (Level 3). Gross pay is their answer, or
// worked back from take-home and marked as an estimate. Returns null until then.
/** @param {Plan} p */
export function taxes(p) {
  const a = p.a ?? {},
    home = takeHome(p).v;
  if (!a.filing || !a.state || home == null || home <= 0) return null;
  // Retirement money taken out of pay counts as pre-tax unless they said it goes in as Roth (half if both). Money
  // put in an HSA from pay is pre-tax too.
  const share = { roth: 0, both: 0.5 }[a.roth_split] ?? 1,
    hsa = a.hsa_ok === 'yes' ? (val(p, 'hsa_put') ?? 0) : 0,
    pretax = both(p, 'retire_monthly') * 12 * share + hsa;
  const facts = taxFacts(p),
    opts = { ...facts, pretax, ficaFree: hsa };
  const told = val(p, 'gross'),
    // What lands in the bank is after the Roth part too, so that is added back before working out gross.
    gross = told ?? grossFor(home * 12 + both(p, 'retire_monthly') * 12 * (1 - share), opts),
    t = taxOn({ ...opts, gross });
  // In retirement: the same spending, taken from pre-tax accounts, taxed with no payroll tax and no children at home.
  const laterIncome = (spending(p).v ?? 0) * (RETIRE_SPEND[a.ret_spend] ?? 1) * 12,
    later = taxOn({ gross: laterIncome, filing: a.filing, place: a.state, stateRate: facts.stateRate, wages: false });
  const d = t.deduction,
    credits = [
      t.credits.child > 0 && `Child Tax Credit ${money(t.credits.child)}`,
      t.credits.earned > 0 && `earned income credit ${money(t.credits.earned)}`,
      t.credits.care > 0 && `child care credit ${money(t.credits.care)}`,
      t.credits.saver > 0 && `saver's credit ${money(t.credits.saver)}`,
    ].filter(Boolean);
  return {
    ...t,
    gross,
    estimated: told == null,
    pretax,
    filing: a.filing,
    facts,
    laterMarginal: later.marginal,
    v: t.total,
    how:
      `${told == null ? 'Estimated gross pay' : 'Gross pay'} ${money(gross)} a year. ` +
      `${d.itemized ? 'Itemized deductions' : 'The standard deduction'}: ${money(d.amount)}` +
      `${d.loanInterest > 0 ? `, plus ${money(d.loanInterest)} of student loan interest` : ''}. ` +
      `Federal income tax ${money(t.federalBefore)}${credits.length ? `, less ${credits.join(', ')}` : ''}. ` +
      `Social Security and Medicare ${money(t.payroll)}, state and city ${money(t.state)}: ${money(t.total)} in all, ` +
      `${pct(t.effective)} of pay. The next dollar of pay is taxed at ${pct(t.marginal, 1)} (income tax). ` +
      `For ${REF.year}.`,
  };
}

// A month of pay, from before tax down to take-home, for the cash flow statement. When gross pay is their own
// answer, whatever tax and retirement do not explain shows as its own line (benefits, insurance, credits).
/** @param {Plan} p */
export function payRows(p) {
  const t = taxes(p);
  if (!t) return null;
  const home = takeHome(p).v,
    retire = both(p, 'retire_monthly'),
    rest = t.gross / 12 - t.total / 12 - retire - home;
  return [
    [t.estimated ? 'Pay before tax (estimated)' : 'Pay before tax', t.gross / 12],
    ['Income tax, Social Security and Medicare', -t.total / 12],
    retire > 0 && ['Retirement, taken from pay', -retire],
    Math.abs(rest) >= 1 && ['The rest (benefits, insurance, tax differences)', -rest],
  ].filter(Boolean);
}
