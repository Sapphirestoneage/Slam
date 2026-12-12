// SPDX-License-Identifier: AGPL-3.0-only
// Retirement: the FI number, when you get there at today's pace, Coast FI, and what a month it takes to be on track.
// All in today's dollars with a return already after inflation (rules.js). Same formulas as fiNumber, fiDate, coastFi
// and solveMonthlySaving in js/math/fi.js (checked in app/test/parity.test.js).
import { RETIRE_SPEND, RULES } from './rules.js?v=c7849f99';
import { val, bucket, both, spending } from './picture.js?v=c7849f99';
import { money, pct, num } from './fmt.js?v=c7849f99';
import { fiSay } from './after.js?v=c7849f99';
// forecast.js imports this file too: each uses the other only inside a function, never while loading.
import { forecast } from './forecast.js?v=c7849f99';
/** @typedef {import('../types.js').Plan} Plan */

// The return and withdrawal rate: the person's own choice from What if (p.assume), else the house defaults.
/** @param {Plan} p */
export const returnOf = p => p?.assume?.realReturn ?? RULES.realReturn;
/** @param {Plan} p */
export const drawOf = p => p?.assume?.withdrawal ?? RULES.withdrawal;
const g = (r = RULES.realReturn) => (1 + r) ** (1 / 12);

// Months until invested reaches target: each month it grows, then the month's investing goes in.
export function monthsTo(invested, monthly, target, r = RULES.realReturn) {
  let b = invested,
    n = 0;
  const G = g(r);
  while (b < target && n < RULES.maxMonths) {
    b = b * G + monthly;
    n += 1;
  }
  return b >= target ? n : null;
}

// The monthly amount that reaches target in n months.
export function monthlyFor(invested, target, n, r = RULES.realReturn) {
  if (n <= 0) return null;
  const G = g(r),
    grown = invested * G ** n;
  if (grown >= target) return 0;
  return ((target - grown) * (G - 1)) / (G ** n - 1);
}

// Coast FI with this many years to go: invested this much, it grows to the FI number with nothing more added.
/** @param {Plan} p */
export const coastNeed = (p, fi, years) => fi / (1 + returnOf(p)) ** years;

// Quiet Quitting FI (Eli, Nov 3 2026): invested enough that only the yearly minimum (a full Roth IRA each, plus the
// match if there is a job) still gets you to FI by your age. Same formula as quietQuittingFi in js/math/foo.js.
/** @param {Plan} p */
export const quietYear = p => RULES.iraLimit * (p.a?.couple === 'yes' ? 2 : 1) + both(p, 'match_amt') * 12;
/** @param {Plan} p */
export function quietNeed(p, fi, years) {
  const R = returnOf(p),
    G = (1 + R) ** years;
  return Math.max(0, (fi - (R ? (quietYear(p) * (G - 1)) / R : quietYear(p) * years)) / G);
}

// What follows the work-optional age of the plan: the pace of today only when it is a year or more apart; with nothing going to
// retirement, that the pace is growth alone and what stopping on time takes a month.
export function paceLine(ret, planAge) {
  const apart = ret.fiAge != null && (planAge == null || Math.abs(ret.fiAge - planAge) >= 1);
  if (!ret.monthly && ret.need > 0)
    return (
      ` Nothing is going in right now, so ` +
      (apart ? `today's pace is growth alone: age ${Math.round(ret.fiAge)}` : 'this is growth alone') +
      `. Stopping at ${ret.stop} needs ${money(ret.need)} a month.`
    );
  return apart ? ` At today's pace: age ${Math.round(ret.fiAge)}.` : '';
}

// What the retirement math starts from: age, a month of spending once work is optional, what is invested, what goes
// in each month today, the age they want to stop, and the plan's return and withdrawal rate. null when one is missing.
/** @param {Plan} p */
export function basics(p) {
  const age = val(p, 'age'),
    s = spending(p).v == null ? null : Math.round(spending(p).v * (RETIRE_SPEND[p.a?.ret_spend] ?? 1)),
    ret = bucket(p, 'retire'),
    inv = bucket(p, 'invest');
  if ([age, s, ret, inv].includes(null)) return null;
  return {
    age,
    s,
    invested: ret + inv,
    monthly: both(p, 'retire_monthly') + both(p, 'match_amt') + (p.a?.adj_invest ?? 0),
    stop: val(p, 'retire_age') ?? RULES.retireAge,
    R: returnOf(p),
    W: drawOf(p),
  };
}

// The FI number is one total, read by every screen: everyday life, plus health and insurance (math/after.js). The
// health part depends on the age work stops, and that age depends on the number, so the forecast works the two out
// together: the first month what is invested covers the number for stopping that month (math/forecast.js). `now`
// matters only for what is dated in the plan (a 0% rate that ends, a goal, a life change).
/** @param {Plan} p */
export function retirement(p, now = new Date()) {
  const b = basics(p),
    fc = b && forecast(p, now);
  if (!b || !fc) return { v: null, how: 'Needs age, spending and what you have invested.' };
  const { age, s, invested, monthly, stop, R, W } = b,
    hp = fc.hp,
    fiEveryday = (s * 12) / W,
    fi = fiEveryday + hp.v;
  const n = monthsTo(invested, monthly, fi, R);
  const fiAge = n == null ? null : age + n / 12;
  const yearsLeft = Math.max(0, stop - age);
  const need = monthlyFor(invested, fi, yearsLeft * 12, R);
  const onTrack = fiAge != null && fiAge <= stop;
  const coast = coastNeed(p, fi, yearsLeft),
    quiet = quietNeed(p, fi, yearsLeft),
    minYear = quietYear(p);
  const how = [
    `FI number: ${money(s * 12)} a year` +
      (p.a?.ret_spend && p.a.ret_spend !== 'same' ? ' (what you said you\u2019ll spend once work is optional)' : '') +
      ' ' +
      `/ ${pct(W)} = ${money(fiEveryday)} for everyday life, plus ${money(hp.v)} for health and insurance = ` +
      `${money(fi)}. ${hp.how}`,
    `Starting at ${money(invested)}, adding ${money(monthly)} a month (your part plus any ` +
      `match) and growing ${pct(R)} a year after inflation, ` +
      (n == null
        ? 'it does not get there within 70 years.'
        : `you get there in ${num(n / 12)} years, at about age ${Math.round(fiAge)}.`),
    `Coast FI: ${money(fi)} / (1 + ${pct(R)}) for each of the ${yearsLeft} years to ${stop} = ${money(coast)}.`,
    `To get there by ${stop}: ${money(need)} a month.`,
    `Quiet Quitting FI: with ${money(quiet)} invested today, a full Roth IRA each year ` +
      `(${money(minYear)}) gets you there by ${stop}.`,
  ].join(' ');
  return {
    v: fiAge,
    quiet,
    quietDone: invested >= quiet,
    fi,
    fiEveryday,
    fiHealth: hp.v,
    fiSay: fiSay(fiEveryday, hp.v),
    planAge: fc.fiAge,
    invested,
    monthly,
    fiAge,
    onTrack,
    coast,
    coastDone: invested >= coast,
    need,
    gap: Math.max(0, (need ?? 0) - monthly),
    stop,
    how,
  };
}
