// SPDX-License-Identifier: AGPL-3.0-only
// The golden answers, worked out from first principles. This file never imports or copies the app's code: it
// starts from Eli's planning rules (below) and from published figures (tax brackets, Medicare premiums, the
// marketplace benchmark price), which it reads from data/reference-2026.json, the repository's file of public
// figures, each with its source. Every line says what it does, so a person can follow it with a calculator.
import { readFileSync } from 'node:fs';

// The published figures (IRS, SSA, CMS, healthcare.gov). Data, not app code.
const REF = JSON.parse(readFileSync(new URL('../../data/reference-2026.json', import.meta.url), 'utf8'));

// Eli's planning rules.
export const RULE = {
  realReturn: 0.07, // 7% a year after inflation
  withdrawal: 0.04, // take 4% a year: the FI number is 25 times a year of spending
  inflation: 0.02, // 2% a year (the return above is already after it)
  littleE: 1000, // little e: $1,000, or the highest deductible when that is smaller
  bigEDivisor: 5, // big e: (age / 5) months of what goes out
  heavyApr: 0.08, // heavy debt: 8% APR or more, and the surplus goes there first
  fat: 1.5, // Fat FI: 150% of spending
  retireAge: 65, // the usual age "on track" and Coast FI are measured against
  medicareAge: 65, // from 65 Medicare replaces your own health cover
  iraLimit: 7500, // the 2026 IRA limit (IRS): Quiet Quitting FI's yearly minimum, one per person
  hassleYield: 0.035, // Return on Hassle: a high-yield account pays about 3.5 points more
  hassleCut: 0.03, // a call often takes about 3 points off a card's rate
  hassleFee: 0.03, // a balance transfer costs about 3% of what moves
  needs: ['spend_home', 'spend_food', 'spend_move'], // guardrails never cut below food, home, getting around
  groups: ['spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun'], // the five spending groups
};

const PER_MONTH = { week: 52 / 12, two_weeks: 26 / 12, twice: 2, month: 1, year: 1 / 12 }; // paychecks in a month
const G = (1 + RULE.realReturn) ** (1 / 12); // one month of growth at 7% a year
const num = v => (typeof v === 'number' ? v : 0); // a missing answer counts as 0

// ---------- Where you stand ----------

// Take-home a month: the paycheck times paychecks a month, plus every other source (anyone in the household).
export function takeHome(h) {
  const a = h.a;
  const mine = a.work === 'between' ? 0 : num(a.pay_amt) * (PER_MONTH[a.pay_every] ?? 1); // your pay
  const theirs = a.couple === 'yes' ? num(a.p_pay_amt) * (PER_MONTH[a.p_pay_every] ?? 1) : 0; // a partner's pay
  const other = (h.sources ?? []).reduce((s, x) => s + x.amt * PER_MONTH[x.per ?? 'month'], 0); // other sources
  return mine + theirs + other; // all of it, after tax
}

// Spending a month: the five groups. Giving is off unless switched on.
export function spending(h) {
  const groups = RULE.groups.reduce((s, k) => s + num(h.a[k]), 0); // home + food + getting around + bills + fun
  const giving = h.a.giving_on === 'yes' ? num(h.a.giving_year) / 12 : 0; // giving, only when switched on
  return groups + giving;
}

// Debt payments a month: each debt's minimum. A mortgage is already inside Home spending, so it is not added.
const live = h => (h.debts ?? []).filter(d => d.bal > 0); // debts with something owed
export const minimums = h => live(h).filter(d => d.kind !== 'mortgage').reduce((s, d) => s + d.min, 0);

// Left over a month: take-home less spending less debt payments.
export const leftOver = h => takeHome(h) - spending(h) - minimums(h);

// Retirement money taken from pay before it lands, and the employer match (you plus a partner).
const pre = h => num(h.a.retire_monthly) + (h.a.couple === 'yes' ? num(h.a.p_retire_monthly) : 0);
const match = h => num(h.a.match_amt) + (h.a.couple === 'yes' ? num(h.a.p_match_amt) : 0);

// Savings rate: (retirement from pay + match + what is left over) / (take-home + retirement from pay + match).
export function savingsRate(h) {
  const saved = pre(h) + match(h) + Math.max(0, leftOver(h)); // everything that is saved
  return saved / (takeHome(h) + pre(h) + match(h)); // out of everything earned after tax
}

// Account kinds: cash, retirement, other investments, or a home (net worth only).
const CASH = ['checking', 'savings', 'hysa', 'cashhome'];
const INVESTED = ['k401', 'ira', 'roth', 'hsa', 'brokerage', 'crypto', 'otheracct'];
const sum = (xs, f) => xs.reduce((s, x) => s + (f(x) ? x.bal : 0), 0); // add up the balances that pass a test
export const cash = h => sum(h.accounts, x => CASH.includes(x.kind)); // cash you can reach
export const invested = h => sum(h.accounts, x => INVESTED.includes(x.kind)); // what is invested

// Net worth: everything owned (every account, the home, whoever's name it is in) less everything owed.
export const netWorth = h => sum(h.accounts, () => true) - live(h).reduce((s, d) => s + d.bal, 0);

// Little e: $1,000, or the highest deductible when that is smaller (no deductible keeps $1,000).
export const littleE = h => (num(h.a.deductible) > 0 ? Math.min(RULE.littleE, h.a.deductible) : RULE.littleE);

// Big e: (age / 5) months of spending plus debt payments.
export const bigE = h => (h.a.age / RULE.bigEDivisor) * (spending(h) + minimums(h));

// ---------- Tax ----------

// Income tax by brackets: each slice of income at its own rate.
function brackets(income, rows) {
  let tax = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const [from, rate] = rows[i], // this bracket starts at `from`
      to = rows[i + 1]?.[0] ?? Infinity; // and ends where the next starts
    if (income > from) tax += (Math.min(income, to) - from) * rate; // the slice of income inside it
  }
  return tax;
}

// A year of tax on pay (federal only: these households live where there is no state income tax).
// pretax: 401(k) and HSA money from pay. ficaFree: the part of it payroll tax does not reach (an HSA through
// payroll is free of Social Security and Medicare tax; a 401(k) is not). selfEmployed: both halves of payroll tax.
export function tax({ gross, filing, pretax = 0, ficaFree = 0, selfEmployed = false, kids = 0 }) {
  const t = REF.tax;
  const wages = gross - ficaFree; // pay that payroll tax reaches
  const base = selfEmployed ? wages * t.selfEmployedBase : wages; // self-employed: 92.35% of earnings
  const times = selfEmployed ? 2 : 1; // self-employed pay both halves
  const ss = Math.min(base, t.socialSecurityWageBase) * t.socialSecurityRate * times; // Social Security 6.2%
  const medicare = base * t.medicareRate * times; // Medicare 1.45%
  const half = selfEmployed ? (ss + medicare) / 2 : 0; // half of self-employment tax comes off income
  const agi = gross - pretax - half; // adjusted gross income
  const afterStandard = Math.max(0, agi - t.standardDeduction[filing]); // after the standard deduction
  // Business profit: 20% of it comes off too (section 199A), never more than 20% of what is left. Added Dec 25
  // 2026 after the independent proof (app/test/proof/WORKED.md) showed that both this hand math and the app left
  // it out. These households are all under the income line where the full 20% applies.
  const business = selfEmployed ? 0.2 * Math.min(gross - half, afterStandard) : 0;
  const taxable = afterStandard - business;
  const before = brackets(taxable, t.brackets[filing]); // federal income tax before credits
  const c = t.ctc,
    out = Math.max(0, agi - (filing === 'joint' ? c.phaseOutJoint : c.phaseOutSingle)), // over the phase-out line
    ctc = Math.max(0, kids * c.perChild - Math.ceil(out / 1000) * c.phaseOutPer1000); // $2,200 a child under 17
  const federal = before - Math.min(ctc, before + kids * c.refundableMax); // credits (refundable part capped)
  const total = federal + ss + medicare; // income tax plus payroll tax
  return { total, effective: total / gross, takeHome: gross - pretax - total, agi, before, ss, medicare };
}

// The gross pay that leaves this take-home (narrowed in: more gross always leaves more take-home).
export function grossFor(takeHomeYear, opts) {
  let lo = takeHomeYear,
    hi = takeHomeYear * 3; // the answer sits between these
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2;
    if (tax({ ...opts, gross: mid }).takeHome < takeHomeYear) lo = mid; // too little: go higher
    else hi = mid; // enough: go lower
  }
  return (lo + hi) / 2;
}

// The household's tax: gross pay as told, else worked back from take-home.
export function taxOf(h) {
  const a = h.a;
  const hsa = a.hsa_ok === 'yes' ? num(a.hsa_put) : 0; // HSA from pay, a year
  const opts = {
    filing: a.filing,
    pretax: pre(h) * 12 + hsa, // 401(k) from pay plus the HSA, a year
    ficaFree: hsa, // payroll tax does not reach HSA money from pay
    selfEmployed: ['gigs', 'self'].includes(a.work),
    kids: (a.dependents ?? []).includes('kids') ? num(a.kids_n) : 0,
  };
  const gross = a.gross ?? grossFor(takeHome(h) * 12, opts); // told, or worked back
  return { gross, ...tax({ ...opts, gross }) };
}

// True hourly wage (Your Money or Your Life): on paper, gross pay over the hours worked; for real, take-home less
// what work costs, over the hours worked plus the commute. Weeks in a month: 52 / 12.
export function trueWage(h) {
  const a = h.a,
    weeks = 52 / 12;
  const paper = taxOf(h).gross / 12 / (a.work_hours * weeks); // pay before tax for an hour on paper
  const real = (takeHome(h) - a.work_costs) / ((a.work_hours + a.commute) * weeks); // what an hour really pays
  return { paper, real };
}

// ---------- Safe to spend ----------

// Overall, for a whole month: take-home less needs (home, food, getting around), less bills, less debt payments,
// less what the plan sets aside (the left-over, when there is one). Never below 0.
export function freeToSpend(h) {
  const a = h.a;
  const needs = RULE.needs.reduce((s, k) => s + num(a[k]), 0); // home + food + getting around
  const bills = spending(h) - needs - num(a.spend_fun); // bills and anything else that is not fun
  const plan = Math.max(0, leftOver(h)); // what the plan sets aside
  return Math.max(0, takeHome(h) - needs - bills - minimums(h) - plan);
}

// This month, by category: the plan's amount less what was logged in it this month. Overall: the month's free
// money less fun already spent, less what any other category is over (that money has to come from somewhere).
export function safeToSpend(h, ym) {
  const spent = k => (h.flows ?? []).filter(f => f.to === 'out' && f.at.startsWith(ym) && f.g === k)
    .reduce((s, f) => s + f.amt, 0); // logged this month in group k
  const rows = Object.fromEntries(RULE.groups.map(k => [k, num(h.a[k]) - spent(k)])); // left in each group
  const over = RULE.groups.filter(k => k !== 'spend_fun').reduce((s, k) => s + Math.max(0, -rows[k]), 0);
  return { rows, overall: Math.max(0, freeToSpend(h) - spent('spend_fun') - over) };
}

// ---------- Debt payoff ----------

// Months from `now` to the first of a month written "2027-09".
const monthsUntil = (ym, now) => {
  const [y, m] = ym.split('-').map(Number);
  return (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth());
};

// A month-by-month payoff. Each month: interest goes on, every debt gets its minimum, then the extra (plus each
// minimum freed by a debt already gone) goes to the first debt in line. order 'rate': the highest rate charged THIS
// month first (a 0% offer counts as 0% until it ends). order 'small': the smallest balance first.
// takes(d): whether a debt may get extra (the plan: heavy debt only). delay: months before the extra starts.
export function payoff(debts, { extra, order = 'rate', takes = () => true, delay = 0, now }) {
  const list = debts.map(d => ({
    id: d.id,
    bal: d.bal,
    min: d.min ?? 0,
    apr: d.promo ? d.after : d.rate, // the rate once any offer ends
    offer: d.promo ? monthsUntil(d.promoEnd, now) : 0, // months still at the offer's rate
    takes: takes(d),
    done: null,
    interest: 0,
  }));
  const rateIn = (d, m) => (m <= d.offer ? 0 : d.apr); // the rate charged in month m
  let interest = 0;
  for (let m = 1; m <= 840 && list.some(d => d.bal > 0.005); m += 1) {
    let pool = m > delay ? extra : 0; // the extra this month
    for (const d of list) if (d.bal <= 0.005 && d.takes) pool += d.min; // minimums freed by debts gone
    for (const d of list) {
      if (d.bal <= 0.005) continue;
      const i = (d.bal * rateIn(d, m)) / 12; // a month of interest
      d.interest += i;
      interest += i;
      d.bal += i;
      const pay = Math.min(d.bal, d.min); // the minimum (or what is left)
      d.bal -= pay;
      if (d.takes) pool += d.min - pay; // a minimum bigger than the balance: the rest joins the extra
    }
    const line = list.filter(d => d.bal > 0.005 && d.takes); // who can get the extra
    line.sort((x, y) => (order === 'small' ? x.bal - y.bal : rateIn(y, m) - rateIn(x, m)));
    for (const d of line) {
      const pay = Math.min(d.bal, pool); // the extra, to the first in line, the rest rolls on
      d.bal -= pay;
      pool -= pay;
    }
    for (const d of list) if (d.bal <= 0.005 && d.done === null) d.done = m; // the month it is gone
  }
  const months = list.every(d => d.done !== null) ? Math.max(...list.map(d => d.done)) : null;
  return { months, interest, debts: list };
}

// A debt is heavy at 8% or more (a 0% offer is heavy when the rate after it is).
export const heavy = d => d.bal > 0 && (d.promo ? d.after : d.rate) >= RULE.heavyApr;

// The plan's own payoff: spare money fills little e first, then goes to heavy debt only. Every debt is in it; a
// mortgage is paid its own payment (from Home spending) and never gets extra (it is under 8%).
export function debtPlan(h, now) {
  const spare = Math.max(0, leftOver(h)),
    gap = Math.max(0, littleE(h) - cash(h)); // little e still to fill
  return payoff(live(h), { extra: spare, takes: heavy, delay: gap > 0 && spare ? Math.ceil(gap / spare) : 0, now });
}

// The "which debt first" comparison: every debt, all of the left-over as extra, highest rate or smallest first.
export function order(h, now, way) {
  return payoff(live(h), { extra: Math.max(0, leftOver(h)), order: way, now });
}

// Return on Hassle: what each chore saves a year, for each hour it takes. The best hour wins.
// The rule for resting cash changed on Dec 27 2026: a month of what goes out stays in checking, and only the rest (in
// whole hundreds) moves, at the rate of their own high-yield account when they typed one. In a short month what is missing
// comes out of it, so each month only what is still there earns. Card debt that charges now takes the cash first.
export function hassle(h) {
  const lowCash = sum(h.accounts, x => CASH.includes(x.kind) && (x.apy ?? (x.kind === 'hysa' ? 1 : 0)) < 0.01);
  const charging = live(h).filter(d => d.kind === 'card' && !(d.promo && d.rate === 0) && d.rate >= RULE.heavyApr);
  const left = leftOver(h);
  const goesOut = takeHome(h) - left;
  const own = h.accounts.find(x => x.kind === 'hysa' && x.apy != null);
  const moves = charging.length ? 0 : Math.max(0, Math.floor((lowCash - goesOut) / 100) * 100);
  let resting = 0;
  for (let m = 0; m < 12; m += 1)
    resting += (Math.max(0, moves + Math.min(0, left) * m) * (own ? own.apy : RULE.hassleYield)) / 12;
  const owed = charging.reduce((s, d) => s + d.bal, 0); // card balances charging 8% or more today
  const jobs = [
    [resting, 1], // move resting cash to high-yield savings: 1 hour
    [owed * RULE.hassleCut, 0.5], // call for a lower card rate: half an hour
    [charging.reduce((s, d) => s + d.bal * (d.rate - RULE.hassleFee), 0), 2], // move balances to 0%: 2 hours
  ].filter(([v]) => v > 0);
  return jobs.length ? Math.max(...jobs.map(([v, hrs]) => v / hrs)) : null; // dollars an hour of the best one
}

// ---------- The road (FOO step) ----------

// Eli's order: money in and out, little e, the match, heavy debt, big e, retire on time, Quiet Quitting FI,
// Coast FI, FI. The step is the first one not done; a step that does not apply is passed.
export function fooStep(h, fi) {
  const a = h.a;
  const left = leftOver(h);
  const earning = ['job', 'gigs', 'self'].includes(a.work); // someone with work
  if (!(left > 0)) return 'cover'; // spend less than comes in (between jobs: make the cash last)
  const c = cash(h);
  if (c < littleE(h)) return 'littlee'; // $1,000 (or the deductible) for small surprises
  const matchApplies = a.work === 'job' && a.match !== 'none'; // a job that matches
  if (matchApplies && a.match !== 'getting') return 'match'; // get the full match
  if (live(h).some(heavy)) return 'heavy'; // pay off debt at 8% and up
  if (c < bigE(h)) return 'bige'; // big e: (age / 5) months
  if (!earning) return 'invest';
  if (!(fi.paceMonths != null && h.a.age + fi.paceMonths / 12 <= RULE.retireAge)) return 'invest'; // on track by 65
  if (invested(h) < fi.quiet) return 'quiet'; // Quiet Quitting FI
  if (invested(h) < fi.coast) return 'coast'; // Coast FI
  return invested(h) < fi.fi ? 'fi' : 'done';
}

// ---------- Health and insurance in the FI number ----------

// The benchmark marketplace plan a month for one person at an age (healthcare.gov's age curve, 40 = 1).
const CURVE = REF.cliff.acaAgeCurve;
const ratio = age => CURVE.ratios[Math.max(0, Math.min(CURVE.ratios.length - 1, Math.round(age) - CURVE.from))];
const benchmark = age => (age < RULE.medicareAge ? (REF.cliff.aca.benchmarkUs * ratio(age)) / ratio(40) : 0);

// Medicare a month for one person: Part B + a drug plan + out of pocket (a supplement is inside out of pocket).
const MEDICARE = REF.cliff.medicare.partB + REF.healthAfter65.partD.v + REF.healthAfter65.pocket.v;

// The ages in the household when you are `at`: you, and a partner by the same gap as today.
const ages = (h, at) => [at, ...(h.a.couple === 'yes' ? [at + num(h.a.p_age) - h.a.age] : [])];

// The health part of the FI number for work stopping at age `at`:
//   from 65, Medicare for life: a year of it / 4%, for each person, discounted at 7% for each year until they are 65;
//   before 65 (when work gave the cover), the benchmark plan month by month until everyone is on Medicare, each
//   year of it discounted at 7% for the years it waits (the first 12 months not at all).
export function health(h, at) {
  const r = 1 + RULE.realReturn;
  const medicare = ages(h, at).reduce((s, x) => s + (MEDICARE * 12) / RULE.withdrawal / r ** Math.max(0, 65 - x), 0);
  if (h.a.health === 'market') return medicare; // already buys their own: it is in their spending
  let bridge = 0;
  for (let k = 0; k < 12 * 80; k += 1) {
    const month = ages(h, at + k / 12 + 1e-9).reduce((s, x) => s + benchmark(x), 0); // the household's price then
    if (month <= 0) break; // everyone is on Medicare
    bridge += month / r ** Math.floor(k / 12); // this year of cover, discounted for the years it waits
  }
  return medicare + bridge;
}

// ---------- The forecast and the FI numbers ----------

// Month by month, every spare dollar follows the road: little e, then heavy debt, then big e, then investing.
// Minimums freed by a debt that is gone join in. What goes to retirement from pay and the match goes in each month.
// fiFor(m): the target in month m. Returns the first month invested reaches it, and invested at each birthday.
export function forecast(h, now, fiFor) {
  const plan = debtPlan(h, now);
  const gone = plan.debts
    .map(d => ({ ...live(h).find(x => x.id === d.id), at: d.done ?? Infinity }))
    .filter(d => d.kind !== 'mortgage') // a mortgage's payment is inside Home spending: nothing is freed
    .map(d => ({ at: d.at, min: d.min, heavy: heavy(d) }));
  const heavyGone = Math.max(0, ...gone.filter(d => d.heavy).map(d => d.at)); // the month the last heavy debt goes
  const nextJob = h.a.work === 'between' && h.a.next_pay != null; // between jobs: the next job's pay starts later
  const jobAt = { m1: 1, m3: 3, m6: 6, long: 9 }[h.a.next_when] ?? 9;
  let c = cash(h),
    inv = invested(h),
    fiAt = null;
  const atBirthday = [];
  const last = Math.round((90 - h.a.age) * 12);
  for (let m = 0; m <= last; m += 1) {
    if (fiAt === null && fiFor && inv >= fiFor(m)) fiAt = m; // invested covers the number for stopping now
    if (m % 12 === 0) atBirthday.push(inv);
    let free = leftOver(h) + gone.filter(d => d.at <= m).reduce((s, d) => s + d.min, 0); // spare this month
    if (nextJob && m >= jobAt) free += h.a.next_pay - takeHome(h); // the new pay in place of what comes in now
    if (free < 0) c += free; // short: it comes out of cash
    else if (c < littleE(h)) c += free; // little e first
    else if (m < heavyGone) free = 0; // then heavy debt (already counted in the payoff)
    else if (c < bigE(h)) c += free; // then big e
    else inv += free; // then investing
    if (c < 0) {
      inv += c; // cash ran out: the rest comes from investments
      c = 0;
    }
    inv = Math.max(0, inv) * G + pre(h) + match(h); // a month of growth, then this month's retirement money
  }
  return { fiAt, atBirthday };
}

// Months at today's pace (only retirement money from pay and the match, no left-over) to reach a target.
export function paceMonths(h, target) {
  let b = invested(h);
  for (let n = 0; n <= 840; n += 1) {
    if (b >= target) return n;
    b = b * G + pre(h) + match(h);
  }
  return null;
}

// The first birthday (whole years from now) at which invested covers `everyday` plus health for stopping then.
function yearReached(h, fc, everyday) {
  const i = fc.atBirthday.findIndex((v, k) => v >= everyday + health(h, h.a.age + k));
  return i < 0 ? null : i;
}

// All the FI numbers.
export function fiNumbers(h, now) {
  const W = RULE.withdrawal,
    R = RULE.realReturn,
    age = h.a.age;
  const everyday = (spending(h) * 12) / W; // 25 times a year of spending
  const fc = forecast(h, now, m => everyday + health(h, age + m / 12)); // when the whole plan gets there
  const stopAt = fc.fiAt === null ? Math.max(age, RULE.medicareAge) : age + fc.fiAt / 12;
  const fi = everyday + health(h, stopAt); // Regular FI, with health for the age it is reached
  const at65 = everyday + health(h, RULE.retireAge); // the number for stopping at 65
  const years = RULE.retireAge - age; // years to 65
  const coast = at65 / (1 + R) ** years; // Coast FI: grows to the 65 number with nothing added
  const minYear = RULE.iraLimit * (h.a.couple === 'yes' ? 2 : 1) + match(h) * 12; // a full Roth IRA each, plus match
  const grown = (1 + R) ** years;
  const quiet = Math.max(minYear, (at65 - (minYear * (grown - 1)) / R) / grown); // Quiet Quitting FI
  const needs = RULE.needs.reduce((s, k) => s + num(h.a[k]), 0); // food, home, getting around
  const leanEveryday = (needs * 12) / W,
    fatEveryday = everyday * RULE.fat;
  const ly = yearReached(h, fc, leanEveryday),
    fy = yearReached(h, fc, fatEveryday);
  const lean = leanEveryday + health(h, ly === null ? Math.max(age, 65) : age + ly); // Lean FI
  const fat = fatEveryday + health(h, fy === null ? Math.max(age, 65) : age + fy); // Fat FI: 150% of spending
  return {
    fi,
    lean,
    fat,
    coast,
    quiet,
    fiAt: fc.fiAt,
    paceMonths: paceMonths(h, fi),
    healthPart: fi - everyday,
  };
}

// ---------- Everything for one household ----------
// kind: cash ($1), debt ($1), long (0.5%), rate (0.1 point), month (exact), exact (exact).
export function expected(h, now) {
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const out = [];
  const add = (key, kind, v) => out.push({ key, kind, v });
  add('Take-home a month', 'cash', takeHome(h));
  add('Spending a month', 'cash', spending(h));
  add('Left over a month', 'cash', leftOver(h));
  add('Savings rate', 'rate', savingsRate(h));
  add('Net worth', 'cash', netWorth(h));
  add('Little e', 'cash', littleE(h));
  add('Big e', 'cash', bigE(h));
  if (h.a.filing) add('Tax rate (all tax / gross pay)', 'rate', taxOf(h).effective);
  if (h.a.work_hours) {
    const w = trueWage(h);
    add('Hourly wage on paper', 'cash', w.paper);
    add('True hourly wage', 'cash', w.real);
  }
  const s = safeToSpend(h, ym);
  add('Safe to spend overall', 'cash', s.overall);
  for (const [k, v] of Object.entries(s.rows)) add(`Safe to spend: ${k.replace('spend_', '')}`, 'cash', v);
  if (live(h).length) {
    const plan = debtPlan(h, now);
    add('Debt plan: months to debt free', 'month', plan.months);
    add('Debt plan: interest paid', 'debt', plan.interest);
    const av = order(h, now, 'rate'),
      sb = order(h, now, 'small');
    add('Avalanche: months to debt free', 'month', av.months);
    add('Avalanche: interest paid', 'debt', av.interest);
    add('Snowball: months to debt free', 'month', sb.months);
    add('Snowball: interest paid', 'debt', sb.interest);
  }
  const hh = hassle(h);
  if (hh != null) add('Return on Hassle: best $ an hour', 'cash', hh);
  const fi = fiNumbers(h, now);
  add('FI number (Regular)', 'long', fi.fi);
  add('Lean FI', 'long', fi.lean);
  add('Fat FI', 'long', fi.fat);
  add('Coast FI', 'long', fi.coast);
  add('Quiet Quitting FI', 'long', fi.quiet);
  add('Years to FI (whole plan)', 'long', fi.fiAt == null ? null : fi.fiAt / 12);
  add('Years to FI (today’s pace)', 'long', fi.paceMonths == null ? null : fi.paceMonths / 12);
  add('FOO step', 'exact', fooStep(h, fi));
  return out;
}
