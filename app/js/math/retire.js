// SPDX-License-Identifier: AGPL-3.0-only
// Retirement: the FI number, when you get there at today's pace, Coast FI, and what a month it takes to be on track.
// All in today's dollars with a return already after inflation (rules.js). Same formulas as fiNumber, fiDate, coastFi
// and solveMonthlySaving in js/math/fi.js (checked in app/test/parity.test.js).
import { RETIRE_SPEND, RULES } from './rules.js?v=2290ca62';
import { val, bucket, both, spending, blankDebts, blankAccounts, needsSay } from './picture.js?v=2290ca62';
import { money, pct, num, listed } from './fmt.js?v=2290ca62';
import { moveOut } from './edges.js?v=2290ca62';
import { fiSay, healthPile } from './after.js?v=2290ca62';
import { afterGoals, goalPile } from './goalplans.js?v=2290ca62';
// forecast.js imports this file too: each uses the other only inside a function, never while loading.
import { forecast } from './forecast.js?v=2290ca62';
import { gapFirst } from './waits.js?v=2290ca62';
/** @typedef {import('../types.js').Plan} Plan */

// The return and withdrawal rate: the person's own choice from What if (p.assume), else the house defaults.
/** @param {Plan} p */
export const returnOf = p => p?.assume?.realReturn ?? RULES.realReturn;
/** @param {Plan} p */
export const drawOf = p => p?.assume?.withdrawal || RULES.withdrawal; // 0 is no rate: the house rate stands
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
    // Someone about to move out of a home that costs nothing: the place of their own is in the spending FI covers.
    out = spending(p).v == null ? null : spending(p).v + (moveOut(p)?.more ?? 0),
    s = out == null ? null : Math.round(out * (RETIRE_SPEND[p.a?.ret_spend] ?? 1)),
    ret = bucket(p, 'retire'),
    inv = bucket(p, 'invest');
  // The age work can stop reads every line (debt first, then cash, then investing), so a blank one stops it here.
  if ([age, s, ret, inv].includes(null) || blankDebts(p).length + blankAccounts(p).length) return null;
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
  const blank = blankDebts(p).length + blankAccounts(p).length;
  if (!b || !fc)
    return { v: null, how: blank ? `${needsSay(blank)}.` : 'Needs age, spending and what you have invested.' };
  const { age, s, invested, monthly, stop, R, W } = b,
    hp = fc.hp,
    // One run for the number and its age: the forecast, with the saved life changes in it. A change in spending
    // that lasts for good is everyday life too; goals after work stops are their own part.
    fiEveryday = (s * 12) / W + fc.more,
    later = afterGoals(p),
    fi = fc.fi;
  const n = monthsTo(invested, monthly, fi, R);
  // Today's pace as an age. A month that is short has none until its gap closes (waits.js).
  const pace = n == null ? null : age + n / 12,
    gap = gapFirst(p, now),
    fiAge = gap ? null : pace;
  const yearsLeft = Math.max(0, stop - age);
  // The FI number for stopping at a given age (Eli, answer to 683). "Stopping at 45 needs $X a month" and Quiet
  // Quitting FI are about the age the person wants, so they use the number for that age: someone who really stops
  // at 45 buys their own cover from 45. Coast FI is about the usual age, 65, so it uses the number for 65 and the
  // years until then. The main FI number and "work optional" stay on the age the plan really reaches.
  const numberAt = at =>
      Math.max(
        0,
        fiEveryday +
          healthPile(p, { draw: W, grow: R, at: Math.max(age, at) }).v +
          goalPile(later, Math.max(age, at), R)
      ),
    fiStop = numberAt(stop),
    coastAge = RULES.retireAge,
    coastFi = numberAt(coastAge),
    coastYears = Math.max(0, coastAge - age);
  const need = monthlyFor(invested, fiStop, yearsLeft * 12, R);
  const onTrack = pace != null && pace <= stop;
  const coast = coastNeed(p, coastFi, coastYears),
    minYear = quietYear(p),
    // At least one full year in: with nothing invested the step is not done, however small the number works out.
    quiet = Math.max(minYear, quietNeed(p, fiStop, yearsLeft));
  const how = [
    `Your retirement number: ${money(s * 12)} a year` +
      (p.a?.ret_spend && p.a.ret_spend !== 'same' ? ' (what you said you\u2019ll spend once work is optional)' : '') +
      ' ' +
      `/ ${pct(W)} = ${money((s * 12) / W)}` +
      (fc.more ? `, with ${money(fc.more)} more for the life changes you saved that last,` : '') +
      ` for everyday life, plus ${money(hp.health)} for health and insurance` +
      `${hp.income > 0 ? `, less ${money(hp.income)} covered by ${hp.incomeName}` : ''}` +
      (fc.goals ? `, plus ${money(fc.goals)} for ${listed(later.map(x => x.name))} after work stops` : '') +
      ' = ' +
      `${money(fi)}. ${hp.how}`,
    `At today's pace alone (starting at ${money(invested)}, adding ${money(monthly)} a month, your part plus any ` +
      `match, and growing ${pct(R)} a year after inflation), ` +
      (n == null
        ? 'it does not get there within 70 years.'
        : gap
          ? `it has no age yet: it gets one ${gap}.`
          : `you get there in ${num(n / 12)} years, at about age ${Math.round(pace)}.`) +
      (fc.fiAge
        ? ` Following the whole plan, with what is left over going down the path: about age ${Math.round(fc.fiAge)}.`
        : ''),
    `Saving can stop: the number for stopping at ${coastAge} is ${money(coastFi)}. ${money(coastFi)} / (1 + ${pct(R)}) for ` +
      `each of the ${num(coastYears)} years to ${coastAge} = ${money(coast)}.`,
    `To stop at ${stop}: the number for stopping at ${stop} is ${money(fiStop)} (your own cover is counted from ` +
      `that age). Getting there by ${stop} takes ${money(need)} a month.`,
    `Any job will do: with ${money(quiet)} invested today, a full Roth IRA each year` +
      `${both(p, 'match_amt') ? ' plus your match' : ''} (${money(minYear)}) gets you to ${money(fiStop)} by ${stop}. ` +
      'It is never less than one full year of that.',
  ].join(' ');
  return {
    v: fiAge,
    quiet,
    quietDone: invested >= quiet,
    fi,
    fiEveryday,
    fiHealth: hp.health,
    fiIncome: hp.income,
    fiGoals: fc.goals,
    fiSay: fiSay(fiEveryday, hp.health, hp.income, hp.incomeName, fc.goals),
    planAge: fc.fiAge,
    fiStop,
    coastFi,
    coastAge,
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
