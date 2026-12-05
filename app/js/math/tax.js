// SPDX-License-Identifier: AGPL-3.0-only
// Taxes, kept light: federal income tax, Social Security and Medicare, and state tax (New York and New York City by
// their brackets, any other state by one rate the person picks). Enough to know what the next dollar is taxed at,
// to compare pre-tax with Roth, and to say which account comes next. The numbers come from ref.js. Same formulas as
// federalTax, fica and stateTax in js/math/income.js (checked in app/test/tax.test.js). Pure.
import { REF } from './ref.js?v=16177591';
import { val, both, takeHome, spending } from './picture.js?v=16177591';
import { path } from './path.js?v=16177591';
import { RETIRE_SPEND } from './rules.js?v=16177591';
import { money, pct } from './fmt.js?v=16177591';

export const FILING = { single: 'Single', joint: 'Married, filing together', head: 'Head of household' };

// Tax on an amount by brackets: [[from, rate], ...]. Returns the tax and the rate on the last dollar.
function byBrackets(taxable, brackets) {
  let tax = 0,
    marginal = brackets[0][1];
  brackets.forEach(([from, rate], i) => {
    const to = brackets[i + 1]?.[0] ?? Infinity;
    if (taxable > from) {
      tax += (Math.min(taxable, to) - from) * rate;
      marginal = rate;
    }
  });
  return { tax, marginal };
}

// A year's tax. gross: pay before anything comes out. pretax: what goes to a pre-tax 401(k) or HSA.
// place: 'NY', 'NYC', 'none', or 'other' with stateRate. wages: false for income with no payroll tax (withdrawals).
export function taxOn({
  gross,
  pretax = 0,
  filing = 'single',
  place = 'none',
  stateRate = 0,
  selfEmployed = false,
  wages = true,
}) {
  const t = REF.tax,
    base = selfEmployed ? gross * t.selfEmployedBase : gross,
    times = selfEmployed ? 2 : 1;
  const socialSecurity = wages ? Math.min(base, t.socialSecurityWageBase) * t.socialSecurityRate * times : 0,
    medicare = wages ? base * t.medicareRate * times : 0,
    extraMedicare = wages ? Math.max(0, base - t.additionalMedicareOver[filing]) * t.additionalMedicareRate : 0;
  const halfSelfEmployed = selfEmployed ? (socialSecurity + medicare) / 2 : 0;
  const income = gross - pretax,
    fed = byBrackets(Math.max(0, income - halfSelfEmployed - t.standardDeduction[filing]), t.brackets[filing]);
  let state = { tax: 0, marginal: 0 },
    city = { tax: 0, marginal: 0 };
  if (place === 'NY' || place === 'NYC') {
    const taxable = Math.max(0, income - t.NY.standardDeduction[filing]);
    state = byBrackets(taxable, t.NY.brackets[filing]);
    if (place === 'NYC') city = byBrackets(taxable, t.NYC.brackets[filing]);
  } else if (place === 'other') {
    state = { tax: Math.max(0, income - t.standardDeduction[filing]) * stateRate, marginal: stateRate };
  }
  const payroll = socialSecurity + medicare + extraMedicare,
    total = fed.tax + payroll + state.tax + city.tax;
  return {
    federal: fed.tax,
    payroll,
    state: state.tax + city.tax,
    total,
    takeHome: gross - pretax - total,
    // The income tax rate on the next dollar (federal plus state and city). Payroll tax is the same either way.
    marginal: fed.marginal + state.marginal + city.marginal,
    effective: gross > 0 ? total / gross : 0,
  };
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

// The household's tax picture, once filing status and state are answered (Level 3). Gross pay is their answer, or
// worked back from take-home and marked as an estimate. Returns null until then.
export function taxes(p) {
  const a = p.a ?? {},
    home = takeHome(p).v;
  if (!a.filing || !a.state || home == null || home <= 0) return null;
  // Retirement money taken out of pay counts as pre-tax unless they said it goes in as Roth (half if both).
  const share = { roth: 0, both: 0.5 }[a.roth_split] ?? 1,
    pretax = both(p, 'retire_monthly') * 12 * share;
  const opts = {
    pretax,
    filing: a.filing,
    place: a.state,
    stateRate: a.state_rate ?? 0,
    selfEmployed: ['self', 'gigs'].includes(a.work),
  };
  const told = val(p, 'gross'),
    // What lands in the bank is after the Roth part too, so that is added back before working out gross.
    gross = told ?? grossFor(home * 12 + both(p, 'retire_monthly') * 12 * (1 - share), opts),
    t = taxOn({ ...opts, gross });
  // In retirement: the same spending, taken from pre-tax accounts, taxed with no payroll tax.
  const laterIncome = (spending(p).v ?? 0) * (RETIRE_SPEND[a.ret_spend] ?? 1) * 12,
    later = taxOn({ gross: laterIncome, filing: a.filing, place: a.state, stateRate: a.state_rate ?? 0, wages: false });
  return {
    ...t,
    gross,
    estimated: told == null,
    pretax,
    filing: a.filing,
    laterMarginal: later.marginal,
    v: t.total,
    how:
      `${told == null ? 'Estimated gross pay' : 'Gross pay'} ${money(gross)} a year. Federal income tax ${money(t.federal)}, ` +
      `Social Security and Medicare ${money(t.payroll)}, state and city ${money(t.state)}: ${money(t.total)} in all, ` +
      `${pct(t.effective)} of pay. The next dollar of pay is taxed at ${pct(t.marginal, 1)} (income tax). ` +
      `For ${REF.year}, with the standard deduction. Credits and other deductions are not counted.`,
  };
}

// A month of pay, from before tax down to take-home, for the cash flow statement. When gross pay is their own
// answer, whatever tax and retirement do not explain shows as its own line (benefits, insurance, credits).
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

// Pre-tax or Roth: the rate you save at now against the rate you would pay on the way out.
export function rothLean(p) {
  const t = taxes(p);
  if (!t) return null;
  const lean = t.marginal > t.laterMarginal + 0.005 ? 'pretax' : t.marginal < t.laterMarginal - 0.005 ? 'roth' : 'even';
  return {
    lean,
    now: t.marginal,
    later: t.laterMarginal,
    line:
      lean === 'pretax'
        ? `Pre-tax leans ahead: you skip ${pct(t.marginal, 1)} now and would pay about ${pct(t.laterMarginal, 1)} later.`
        : lean === 'roth'
          ? `Roth leans ahead: you pay ${pct(t.marginal, 1)} now and would pay about ${pct(t.laterMarginal, 1)} later.`
          : `It is close: about ${pct(t.marginal, 1)} now and later. Roth keeps more choices open.`,
  };
}

// Where the next dollar of investing goes, in order, with this year's room in each. Starts once the path reaches
// investing (little e, heavy debt and big e come first).
export function nextDollar(p) {
  const t = taxes(p);
  if (!t) return null;
  const a = p.a ?? {},
    age = val(p, 'age') ?? 30,
    two = a.couple === 'yes' ? 2 : 1,
    L = REF.limits,
    lean = rothLean(p);
  const family = two === 2 || [].concat(a.dependents ?? []).includes('kids'),
    hsa = (family ? L.hsa.family : L.hsa.self) + (age >= 55 ? L.hsa.catchUp55 : 0),
    ira = (L.ira.base + (age >= 50 ? L.ira.catchUp50 : 0)) * two,
    k401 = L.k401.base + (age >= 60 && age <= 63 ? L.k401.catchUp60to63 : age >= 50 ? L.k401.catchUp50 : 0),
    put = both(p, 'retire_monthly') * 12,
    rothLimit = L.rothIncome[t.filing === 'joint' ? 'joint' : 'single'],
    overRoth = t.gross > rothLimit;
  const kind = lean.lean === 'pretax' ? 'pre-tax' : 'Roth';
  const steps = [
    ['partly', 'unsure'].includes(a.match) && [
      'match',
      'Get the full employer match',
      null,
      'It is part of your pay. Nothing else returns this much.',
    ],
    a.hsa_ok === 'yes' && [
      'hsa',
      'Health savings account (HSA)',
      hsa,
      'No tax going in, growing, or coming out for health costs.',
    ],
    [
      'ira',
      overRoth
        ? 'IRA (Roth through the "backdoor")'
        : lean.lean === 'pretax'
          ? 'Roth IRA, or pre-tax in your plan at work'
          : 'Roth IRA',
      ira,
      overRoth
        ? `Your pay is past the Roth IRA limit (${money(rothLimit)}). Ask a tax pro about the backdoor.`
        : lean.line,
    ],
    a.work === 'job' && [
      'k401',
      `Your plan at work, ${kind}`,
      Math.max(0, k401 - put),
      `Up to ${money(k401)} a year. You put in ${money(put)} now.`,
    ],
    ['brokerage', 'A regular investing account', null, 'No limit, no lock. For money past the accounts above.'],
  ].filter(Boolean);
  const started = ['done', 'now'].includes(path(p).find(s => s.id === 'invest')?.state);
  return { started, steps: steps.map(([id, label, room, note]) => ({ id, label, room, note })) };
}
