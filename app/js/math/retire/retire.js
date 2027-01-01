// SPDX-License-Identifier: AGPL-3.0-only
// Retirement: the FI number, when you get there at today's pace, Coast FI, and what a month it takes to be on track.
// All in today's dollars with a return already after inflation (rules.js). Same formulas as fiNumber, fiDate, coastFi
// and solveMonthlySaving in js/math/retire/fi.js (checked in app/test/parity.test.js).
import { RETIRE_SPEND, RULES } from '../core/rules.js?v=3f1b98be';
import { val, bucket, both, spending, blankDebts, blankAccounts, needsSay } from '../core/picture.js?v=3f1b98be';
import { money, pct, num, listed } from '../core/fmt.js?v=3f1b98be';
import { moveOut } from '../core/edges.js?v=3f1b98be';
import { fiSay, healthPile } from './after.js?v=3f1b98be';
import { afterGoals, goalPile } from '../plan/goalplans.js?v=3f1b98be';
// forecast.js imports this file too: each uses the other only inside a function, never while loading.
import { forecast } from '../plan/forecast.js?v=3f1b98be';
import { gapFirst } from '../core/waits.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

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

// The day this plan has what such a moving amount takes: { m: months from now, v: the amount needed that month, have: what
// is invested by then, fi: work is optional first }. The amount and the day go together on every screen. Never later than
// the retirement number itself: once work is optional, both are true. null while a month is short, or with no day in view.
function meets(fc, need, gap) {
  if (gap) return null;
  const m = fc.inv.findIndex((have, i) => have >= need(i / 12)),
    fi = fc.fiAt != null && (m < 0 || m > fc.fiAt),
    at = fi ? fc.fiAt : m;
  return at < 0 ? null : { m: at, v: fi ? fc.fi : need(at / 12), have: fc.inv[at], fi };
}
// How that amount goes from today's to the one on its day, for the math fold. end: the age it is measured to.
function goesUp(by, age, end) {
  if (!by?.m) return '';
  const at = num(age + by.m / 12),
    left = num(Math.max(0, end - age - by.m / 12)),
    shown = 'so that is the amount and the age shown.';
  return (
    ' The amount goes up each year, because less time is left to grow' +
    (by.fi
      ? `. Your plan gets to your retirement number first, at ${at}, ${shown}`
      : `: at ${at}, with ${left} years to go, it is ${money(by.v)}. Your plan has ${money(by.have)} by then, ${shown}`)
  );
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

// The FI number is one total, read by every screen: everyday life, plus health and insurance (math/retire/after.js). The
// health part depends on the age work stops, and that age depends on the number, so the forecast works the two out
// together: the first month what is invested covers the number for stopping that month (math/plan/forecast.js). `now`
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
  // What Coast FI and Quiet Quitting FI take `y` years from now. Both go up with every year that passes, because less
  // time is left for the money to grow. Quiet Quitting FI is at least one full year in: with nothing invested the step
  // is not done, however small the number works out.
  const minYear = quietYear(p),
    coastIn = y => coastNeed(p, coastFi, Math.max(0, coastAge - age - y)),
    quietIn = y => Math.max(minYear, quietNeed(p, fiStop, Math.max(0, stop - age - y))),
    coast = coastIn(0),
    quiet = quietIn(0),
    coastBy = meets(fc, coastIn, gap),
    quietBy = meets(fc, quietIn, gap);
  // The sentence of each of the two, said first in the fold of its own step (math/plan/map.js).
  const coastHow =
      `Saving can stop: the number for stopping at ${coastAge} is ${money(coastFi)}. Today that is ${money(coastFi)} / ` +
      `(1 + ${pct(R)}) for each of the ${num(coastYears)} years to ${coastAge} = ${money(coast)}.` +
      goesUp(coastBy, age, coastAge),
    quietHow =
      `Any job will do: with ${money(quiet)} invested today, a full Roth IRA each year` +
      `${both(p, 'match_amt') ? ' plus your match' : ''} (${money(minYear)}) gets you to ${money(fiStop)} by ${stop}.` +
      `${goesUp(quietBy, age, stop)} It is never less than one full year of what goes in.`;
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
    coastHow,
    `To stop at ${stop}: the number for stopping at ${stop} is ${money(fiStop)} (your own cover is counted from ` +
      `that age). Getting there by ${stop} takes ${money(need)} a month.`,
    quietHow,
  ].join(' ');
  return {
    v: fiAge,
    quiet,
    quietBy,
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
    coastBy,
    coastDone: invested >= coast,
    need,
    gap: Math.max(0, (need ?? 0) - monthly),
    stop,
    how,
    coastHow,
    quietHow,
  };
}
