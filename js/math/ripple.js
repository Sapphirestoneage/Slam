// SPDX-License-Identifier: AGPL-3.0-only
// The ripple (NEXTQ-1, step 2): the next questions people ask after any money answer, each one small function, so every
// calculator answers them the same way. What would that money be if it were invested? What does it cost my
// retirement? How long does it set my goal back? How many hours of work is it? Pure: no DOM, no storage.
// Growth is by the month at (1 + yearly) to the power 1/12, the plan's own pace (M53).
const fin = v => typeof v === 'number' && Number.isFinite(v);

// The plan's pace, from the reference file: 7% a year after inflation, 2% inflation, 4% taken out a year (the defaults).
export const ripplePace = ref => ({ r: ref.presets.realReturn.default, inflation: ref.presets.inflation.default, wr: ref.presets.withdrawalRate.default });

// A gap invested. `oneTime` goes in today and `monthlyGap` at the end of each month for `years`, at `rate` a year.
// The monthly gap itself steps up `gapGrowth` once a year (rent that rises 3% a year widens the gap each year).
// Returns { ready, total, put, gain, path }: path is the total after each year, from 0.
export function investedDifference(monthlyGap = 0, oneTime = 0, years = null, rate = null, gapGrowth = 0) {
  if (!fin(monthlyGap) || !fin(oneTime) || !(years > 0) || !fin(rate) || rate <= -1) return { ready: false };
  const rm = (1 + rate) ** (1 / 12) - 1, n = Math.round(years * 12), path = [oneTime];
  let total = oneTime, put = oneTime, gap = monthlyGap;
  for (let m = 1; m <= n; m++) {
    total = total * (1 + rm) + gap; put += gap;
    if (m % 12 === 0) { path.push(total); gap *= 1 + (gapGrowth ?? 0); }
  }
  return { ready: true, total, put, gain: total - put, years, path };
}

// What dollars spent today would have been at the age work stops, left invested instead.
// retireAge: the plan's own when there is one, else 65. Returns { ready, years, later, times }.
export function costVsRetirement(dollars = null, age = null, retireAge = 65, rate = null) {
  const stop = retireAge ?? 65;
  if (!fin(dollars) || !(age > 0) || !fin(rate)) return { ready: false };
  const years = Math.max(0, stop - age), times = (1 + rate) ** years;
  return { ready: true, years, retireAge: stop, times, later: dollars * times };
}

// How long money taken from a goal sets it back. what: { dollars } once, or { monthly } for good.
// goal: { left (still to save), monthly (what goes to it each month) }.
// Once: the months it takes to save the dollars again. For good: the goal's months at the slower pace, less its months
// today. Returns { ready, months, never } (never: nothing is left for the goal each month).
export function delayToGoal(what = {}, goal = null) {
  const pace = goal?.monthly;
  if (!goal || !(pace > 0)) return { ready: false };
  if (fin(what.dollars)) return { ready: true, never: false, months: Math.ceil(Math.max(0, what.dollars) / pace) };
  if (!fin(what.monthly) || !(goal.left > 0)) return { ready: false };
  const slower = pace - what.monthly;
  if (!(slower > 0)) return { ready: true, never: true, months: null };
  return { ready: true, never: false, months: Math.ceil(goal.left / slower) - Math.ceil(goal.left / pace) };
}

// Dollars as hours of work, at the real hourly wage (wage.html: take-home less what the job costs, over every hour it takes).
export function hoursOfWork(dollars = null, hourly = null) {
  if (!fin(dollars) || !(hourly > 0)) return { ready: false };
  const hours = dollars / hourly;
  return { ready: true, hours, days: hours / 8, weeks: hours / 40, hourly };
}

// What a change does to two dates: the month investments cover spending (FI) and the month they would get there by
// the age work stops with nothing more added (Coast). All in today's dollars at the real return.
// who: { invested, monthly (what is left over a month), spending, age, retireAge }.
// change: { oneTime at month `at`, monthly from `start` to `end` (null: for good), spending (more spent a month, for good) }.
// Returns { ready, fi: { before, after, months }, coast: { before, after, months } }; a month is null when it is past
// 70 years or the age is not known (coast), and months is after less before (under zero: sooner).
export function fiChange(who = {}, change = {}, pace = {}) {
  const { r, wr } = pace;
  if (!fin(who.invested) || !fin(who.monthly) || !(who.spending > 0) || !fin(r) || !(wr > 0)) return { ready: false };
  const rm = (1 + r) ** (1 / 12), stop = who.age > 0 ? Math.round(((who.retireAge ?? 65) - who.age) * 12) : null;
  const when = ch => {
    const target = (who.spending + (ch?.spending ?? 0)) * 12 / wr; let inv = who.invested, fi = null, coast = null;
    for (let m = 0; m <= 840; m++) {
      if (fi == null && inv >= target) fi = m;
      if (coast == null && stop != null && inv * (1 + r) ** (Math.max(0, stop - m) / 12) >= target) coast = m;
      let add = who.monthly;
      if (ch) { if (m >= (ch.start ?? 0) && (ch.end == null || m < ch.end)) add += ch.monthly ?? 0; if (m === (ch.at ?? 0)) add += ch.oneTime ?? 0; }
      inv = inv * rm + add;
    }
    return { fi, coast };
  };
  const b = when(null), a = when(change), less = (x, y) => (x == null || y == null ? null : x - y);
  return { ready: true, fi: { before: b.fi, after: a.fi, months: less(a.fi, b.fi) }, coast: { before: b.coast, after: a.coast, months: less(a.coast, b.coast) } };
}

// How fast a recurring cost usually rises in a year (the reference file's costGrowth, each with its source and date).
// key: rent, propertyTax, homeInsurance, hoa, maintenance, carInsurance. guess: no dated source yet. null: no such cost.
export function costGrowthOf(ref, key) {
  const G = ref?.costGrowth, rate = G?.rates?.[key];
  return fin(rate) ? { key, rate, source: G.sources[key], date: G.date, guess: G.guess.includes(key) } : null;
}
