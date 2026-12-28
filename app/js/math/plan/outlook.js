// SPDX-License-Identifier: AGPL-3.0-only
// Looking ahead: key dates, the curves for the charts, What if, the safety net score and the money-feeling check-in.
import {
  val,
  bucket,
  usableCash,
  realDebts,
  owed,
  invested,
  toPay,
  isHeavy,
  leftOver,
  netWorth,
  takeHome,
  spending,
  minimumOf,
  rateOf,
} from '../core/picture.js?v=13ce9e6d';
import { retirement, returnOf } from '../retire/retire.js?v=13ce9e6d';
import { debtPlan } from '../today/moves.js?v=13ce9e6d';
import { ladder, nameIn, incomeCovers } from '../core/flow.js?v=13ce9e6d';
import { forecast, thisMonth, timeOff } from './forecast.js?v=13ce9e6d';
import { afterWork } from '../retire/later.js?v=13ce9e6d';
import { goalPlans, afterGoals } from './goalplans.js?v=13ce9e6d';
import { lifePay } from '../today/gaps.js?v=13ce9e6d';
import { isRetired } from '../core/income.js?v=13ce9e6d';
import { notCounted, gapFirst, DATE_READS, ageWaits } from '../core/waits.js?v=13ce9e6d';
import { RULES, DEBT_KINDS } from '../core/rules.js?v=13ce9e6d';
import { money, pct, short, months as span, localDay } from '../core/fmt.js?v=13ce9e6d';
/** @typedef {import('../../types.js').Plan} Plan */

// The two debt dates, in months from now (Eli, Dec 12 2026): heavy debt (8% and up) gone, and all debt gone. The plan
// pushes for the first. `two` is true when they are different dates worth showing apart. None is a date while a month is
// short (waits.js gapFirst): a payoff date counts on every payment being made.
/** @param {Plan} p */
export function debtDates(p, now = new Date(), plan = debtPlan(p, now)) {
  const ids = new Set(
      toPay(p)
        .filter(isHeavy)
        .map(d => d.id)
    ),
    hm = plan.debts.filter(d => ids.has(d.id)).map(d => d.doneAt);
  const heavy = hm.length && hm.every(m => m != null) ? Math.max(...hm) : null,
    all = toPay(p).length ? plan.months : null,
    // Everything but a mortgage, which has its own long date.
    rm = plan.debts.filter(d => !DEBT_KINDS[toPay(p).find(x => x.id === d.id)?.kind]?.inSpending).map(d => d.doneAt),
    rest = !rm.length ? null : rm.every(m => m != null) ? Math.max(...rm) : null;
  const two = heavy != null && (rest == null || heavy < rest);
  return gapFirst(p, now) ? { heavy: null, all: null, rest: null, two } : { heavy, all, rest, two };
}
export const HEAVY_GONE = `High-interest debt (${pct(RULES.heavyApr)} and up) gone`;

// Each date in months from now, with the metric that recomputes it (for "which date do you want to be more sure
// about?").
/** @param {Plan} p */
export function keyDates(p, now = new Date()) {
  const plan = debtPlan(p, now),
    debts = toPay(p).filter(d => !d.pif),
    ret = retirement(p, now),
    ld = ladder(p),
    gap = gapFirst(p, now),
    nc = notCounted(p);
  const debtAt = id => (q, n) => debtPlan(q, n).debts.find(d => d.id === id)?.doneAt ?? null;
  const dd = debtDates(p, now, plan),
    allAt = (q, n) => debtPlan(q, n).months;
  return [
    ...debts.map(d => ({
      id: d.id,
      label: `${nameIn(p.debts, d)} paid off`,
      m: plan.debts.find(x => x.id === d.id)?.doneAt ?? null,
      // A mortgage with no payment typed runs on a new 30-year loan, so its date is only as good as that.
      note:
        DEBT_KINDS[d.kind]?.inSpending && typeof d.min !== 'number'
          ? 'Assumes 30 years from today. Add your payment to get your real date.'
          : null,
      metric: debtAt(d.id),
    })),
    dd.two ? { id: 'heavyfree', label: HEAVY_GONE, m: dd.heavy, metric: (q, n) => debtDates(q, n).heavy } : null,
    debts.length
      ? { id: 'debtfree', label: dd.two ? 'All debt gone' : 'Debt free', m: plan.months, metric: allAt }
      : null,
    ...[
      ['littlee', 'Starter emergency fund saved', 'littleAt'],
      ['bige', 'Full emergency fund saved', 'bigAt'],
      ['fi', 'Work optional (FI)', 'fiAt'],
    ]
      .map(([id, label, key]) => {
        const metric = (q, n) => forecast(q, n)?.[key] ?? null;
        return { id, label, m: metric(p, now), metric };
      })
      .filter(d =>
        d.id === 'fi' ? (ret.fi != null || nc.n) && !isRetired(p) : d.m || ((nc.n || gap) && !ld[d.id].done)
      ),
  ]
    .filter(Boolean)
    .map(d => {
      // A date that reads a line with no amount yet is not a date: it says what it needs (math/core/waits.js).
      const waits = nc.needs(DATE_READS[d.id] ?? 'paid') ?? gap;
      return waits ? { ...d, m: null, waits } : { ...d, waits: null };
    });
}

// Invested money by year for the whole life, two ways: at today's pace (vals, until work stops) and following the
// whole plan (plan). Until work stops the plan line is the forecast. From then to the plan's last age it is the same
// year-by-year count as the test against history (math/retire/later.js), on one even return: the money pays for spending,
// health and the goals after work stops, less what comes in. marks: each goal at its age, in order.
/** @param {Plan} p */
export function growth(p, now = new Date(), stopAt = null) {
  const ret = retirement(p, now),
    age = val(p, 'age');
  if (ret.fi == null || age == null) return null;
  const fc = forecast(p, now),
    waits = ageWaits(p), // a line with no amount: no age is read off the plan
    R = returnOf(p),
    G = (1 + R) ** (1 / 12),
    first = Math.floor(age),
    // stopAt: the age work stops, held from another version of the plan so two are compared like with like.
    stop =
      stopAt ?? Math.min(90, Math.round(Math.max(age, isRetired(p) ? age : ((waits ? null : fc.fiAge) ?? ret.stop)))),
    n = RULES.planToAge - stop,
    flat = { first: now.getFullYear(), stocks: Array(n).fill(R), bonds: Array(n).fill(R) },
    start = fc.vals[stop - first],
    down = start > 0 ? afterWork(p, flat, { stop, start }, now) : null,
    end = down ? RULES.planToAge : Math.min(90, Math.max(ret.stop, Math.ceil(ret.fiAge ?? ret.stop), stop) + 5);
  // Today's pace is drawn until it crosses the FI line (or, when it does not, until work stops on the plan).
  const ages = [],
    vals = [],
    paceEnd = Math.max(stop, Math.ceil(ret.fiAge ?? stop) + 1);
  let b = ret.invested;
  for (let a = first; a <= end; a += 1) {
    ages.push(a);
    vals.push(down && a > paceEnd ? null : Math.round(b));
    for (let m = 0; m < 12; m += 1) b = b * G + ret.monthly;
  }
  const cover = incomeCovers(p), // retired, and nothing to reach: no line to cross, and no age
    plan = ages.map((a, i) => (down && a > stop ? Math.round(down.median[a - stop]) : (fc.vals[i] ?? null))),
    marks = [
      ...goalPlans(p, now).map(g => ({ age: Math.round(age + (g.at ?? Infinity) / 12), name: g.name, cost: g.price })),
      ...afterGoals(p).map(g => ({ age: Math.max(g.age, stop), name: g.name, cost: g.net })),
    ]
      .filter(m => m.age <= end)
      .sort((x, y) => x.age - y.age)
      .map((m, i) => ({ ...m, n: i + 1, v: plan[m.age - first] ?? 0 }));
  const how =
    `Starts with ${money(ret.invested)} invested. ` +
    (isRetired(p)
      ? (cover?.say ?? '')
      : `Today\u2019s pace adds ${money(ret.monthly)} a month. Your plan adds what is left over once each step ` +
        `before investing is done. Both grow ${pct(R)} a year after inflation. ` +
        `The dashed line is your retirement number, ${money(fc.fi)}: ${ret.fiSay}.`) +
    (down
      ? ` From ${stop}${isRetired(p) ? '' : ', when work stops on this plan,'} the money pays each year for ` +
        `everyday spending, health and any goal in that year, less what comes in, and what is left ` +
        `keeps growing ${pct(R)}, to age ${end}. ` +
        'Real markets move up and down: After work stops tests that.'
      : '');
  // cap: the top of the chart. On one even return the money left late in life can dwarf the FI line, so the line
  // runs along the top past twice the larger of the FI number and the money when work stops.
  const cap = Math.max(fc.fi, start ?? 0) * 2;
  // retired: work has stopped, so there is one line (the savings paying for life) and no FI line to cross.
  return {
    ages,
    vals,
    plan,
    marks,
    stop,
    end,
    cap,
    // The chart never cuts a line without saying so: the words go on the chart and under it.
    capSay:
      Math.max(...plan) > cap
        ? `The chart is cut at ${short(cap)} so the years before work stops can be read. Past that the line runs ` +
          `along the top: it goes on up to ${money(Math.max(...plan))}.`
        : '',
    retired: isRetired(p),
    fi: cover ? null : fc.fi,
    fiAge: cover || waits ? null : ret.fiAge,
    planAge: cover || waits ? null : fc.fiAge,
    say: cover?.say ?? waits,
    how,
  };
}

// Total owed each month on the payoff plan (sampled so a long plan stays a light chart).
/** @param {Plan} p */
export function debtCurve(p, now = new Date()) {
  const plan = debtPlan(p, now);
  if (!(plan.owed?.[0] > 0)) return null; // nothing owed, or a plan that waits for an amount
  const step = Math.max(1, Math.ceil(plan.owed.length / 60));
  const months = [],
    vals = [];
  plan.owed.forEach((v, i) => {
    if (i % step === 0 || i === plan.owed.length - 1) {
      months.push(i);
      vals.push(Math.round(v));
    }
  });
  const how =
    `Starts at ${money(plan.owed[0])}. Each month every debt adds its interest and takes its payment. A payment that ` +
    'is freed when one debt ends moves to the next, highest rate first.';
  return { months, vals, done: plan.months, how };
}

// What if: spend less, earn more, a different age or return. The difference goes where the plan sends spare money:
// heavy debt first while there is any, otherwise investing. Returns a changed copy; the saved plan is never touched.
/** @param {Plan} p */
export function whatIf(p, { spend = 0, earn = 0, stop = null, realReturn = null, withdrawal = null } = {}) {
  const q = structuredClone(p),
    extra = spend + earn;
  q.a.adj_out = -spend;
  if (realDebts(p).some(isHeavy)) q.a.adj_in = earn;
  else {
    q.a.adj_in = -spend;
    q.a.adj_invest = extra;
  } // to investing: left over stays the same
  if (stop != null) q.a.retire_age = stop;
  q.assume = {
    ...p.assume,
    ...(realReturn != null && { realReturn }),
    ...(withdrawal != null && { withdrawal }),
  };
  return q;
}

// The numbers What if compares, before and after.
/** @param {Plan} p */
export function outlook(p, now = new Date()) {
  const ret = retirement(p, now),
    dd = debtDates(p, now),
    fc = forecast(p, now);
  return {
    // In a What if, money that earning more or spending less frees up is left over first; the plan then sends it to
    // investing (adj_invest), so it shows here and is counted once.
    left: leftOver(p).v == null ? null : leftOver(p).v + (p.a?.adj_invest ?? 0),
    back: timeOff(p, now)?.back ?? null, // time off this month: left is a usual month, once pay is back
    fiAge: ret.fiAge,
    planAge: fc?.fiAge ?? null,
    // The age you could stop if your partner works on (forecast.js), when that is sooner than stopping together.
    solo: fc?.solo?.age != null && (fc.fiAge == null || fc.solo.age < Math.floor(fc.fiAge)) ? fc.solo : null,
    fi: fc?.fi ?? ret.fi,
    fiEveryday: ret.fiEveryday ?? null,
    ...{ stop: ret.stop ?? null, need: ret.need ?? null, onTrack: ret.onTrack },
    ...{ debtFree: dd.all, heavyFree: dd.heavy },
    retired: isRetired(p), // work has stopped: no age to compare
  };
}

// Two work-optional ages in words: one age, or before \u2192 after. When both round to the same age the months
// between them are said, so a small move still shows.
export function agesSay(a, b) {
  const one = v => (v ? `age ${Math.round(v)}` : 'not in view');
  if (!a || !b || Math.round(a) !== Math.round(b)) return a === b ? one(a) : `${one(a)} \u2192 ${one(b)}`;
  const m = Math.round((b - a) * 12);
  return m ? `${one(a)}, ${span(Math.abs(m))} ${m > 0 ? 'later' : 'sooner'}` : one(a);
}
// The age the person picked is its own thing, apart from the age the plan reaches: what that age asks a month, at
// what goes in today. r: what retirement() or outlook() returns.
export const pickedSay = r =>
  r.fi == null || r.stop == null
    ? 'Not in view yet'
    : `Age ${r.stop}: ` +
      (r.onTrack
        ? 'what goes in today gets you there'
        : r.need == null
          ? 'that age is here'
          : `${money(Math.round(r.need))} a month`);
// Why an FI number moved in a what-if when the everyday spending did not: it is one total, and its health part
// depends on the age work stops.
export const fiMoved = (base, after) =>
  base.fi != null &&
  after.fi != null &&
  Math.round(base.fi) !== Math.round(after.fi) &&
  Math.round(base.fiEveryday ?? 0) === Math.round(after.fiEveryday ?? 0)
    ? 'The retirement number moves with the age work stops: health and insurance are counted from that age.'
    : null;

// Assumption presets Eli uses to show how much they matter (Nov 2026).
export const RETURNS = [
  [0.06, '6%'],
  [0.07, '7%'],
  [0.08, '8%'],
  [0.12, '12% (hopeful)'],
];
export const WITHDRAWALS = [
  [0.04, '4%'],
  [0.047, '4.7%'],
  [0.052, '5.2%'],
];

// Safety net: the protections that apply to this person, and how many are in place.
/** @param {Plan} p */
export function safety(p) {
  const ld = ladder(p),
    debts = realDebts(p),
    nc = notCounted(p),
    a = p.a ?? {};
  const pay = lifePay(p),
    need = pay.year * RULES.lifeTimes;
  const items = [
    ['Health coverage', a.health && a.health !== 'idk' ? a.health !== 'none' : null],
    ld.hold
      ? ['Starter emergency fund (on hold: your cash is your runway)', null]
      : ['Starter emergency fund', ld.littlee.done, nc.needs('starter')],
    ['Full emergency fund', ld.bige.done, nc.needs('starter')],
    debts.length ? ['Minimums on autopay', a.autopay ? a.autopay === 'yes' : null] : null,
    debts.length ? ['No high-interest debt', debts.some(isHeavy) ? false : nc.needs('owed') ? null : true] : null,
    [].concat(a.dependents ?? []).some(x => !['none', 'pet'].includes(x))
      ? ['Life insurance', a.life ? a.life !== 'no' : null]
      : null,
    bucket(p, 'retire') > 0 ? ['Beneficiaries named', a.benef ? a.benef === 'yes' : null] : null,
    // From the protection questions (Level 4). Each shows once it is answered.
    a.life_amt != null && need
      ? [`Life insurance of ${RULES.lifeTimes} times your ${pay.name} (${money(need)})`, a.life_amt >= need]
      : null,
    a.disability ? ['Income covered if you cannot work', a.disability === 'yes'] : null,
    a.will ? ['A will, up to date', a.will === 'yes'] : null,
    a.proxy ? ['Health care proxy and power of attorney', a.proxy === 'yes'] : null,
  ]
    .filter(Boolean)
    .map(([label, ok, needs = null]) => ({ label, ok, needs }));
  // A line that waits for an amount is not "to do": it is left out of the count, and the count says so.
  const have = items.filter(i => i.ok).length,
    wait = items.filter(i => i.needs).length;
  return {
    have,
    of: items.length,
    wait,
    items,
    say: wait
      ? `${have} in place, ${wait} ${wait === 1 ? 'needs an amount' : 'need amounts'}`
      : `${have} of ${items.length}`,
  };
}

// The money feeling comes back after 30 days; the change is shown from the first answer to the latest.
export const FEELS = ['Scared', 'Worried', 'Getting by', 'Okay', 'Confident'];
/** @param {Plan} p */
export function feelCheck(p, now = new Date()) {
  const log = p.feels ?? [];
  if (!log.length) return { due: false };
  const last = log[log.length - 1],
    first = log[0];
  return {
    due: now.getTime() - new Date(last.at).getTime() > 30 * 864e5,
    from: FEELS[first.v - 1],
    to: FEELS[last.v - 1],
    moved: log.length > 1 && first.v !== last.v,
  };
}

// The monthly check-in: a snapshot each time, and what moved since the one before.
// The first one, kept at the reveal: not while an amount is missing, or a net worth that left lines out would stand
// in the history as if it were real.
/** @param {Plan} p */
export const firstSnapshot = (p, now = new Date()) => (notCounted(p).n ? undefined : [snapshot(p, now)]);
/** @param {Plan} p */
export function snapshot(p, now = new Date()) {
  return {
    at: localDay(now),
    nw: netWorth(p).v,
    cash: usableCash(p),
    inv: invested(p),
    owe: owed(p),
    // What came in and went out a month, as the plan had it then: the month-by-month page shows how they moved.
    in: takeHome(thisMonth(p, now)).v ?? null,
    out: spending(p).v ?? null,
  };
}
// A debt's likely balance at this check-in: its interest added and its minimum taken off, for each month since the
// last one. null when the plan cannot say (paid in full, on pause, or nothing owed).
/** @param {Plan} p */
export function likelyNow(p, d, now = new Date()) {
  if (!d.kind || !(d.bal > 0) || d.pif || d.status === 'deferred' || !(p.debts ?? []).includes(d)) return null;
  const last = d.at ?? p.history?.at(-1)?.at,
    months = last ? Math.min(12, Math.round((now.getTime() - new Date(last).getTime()) / 864e5 / 30.44)) : 1;
  if (months < 1) return null;
  let bal = d.bal;
  for (let i = 0; i < months; i += 1) bal = Math.max(0, bal * (1 + rateOf(d) / 12) - minimumOf({ ...d, bal }));
  return Math.round(bal);
}
/** @param {Plan} p */
export function checkin(p, now = new Date()) {
  const h = p.history ?? [],
    last = h[h.length - 1],
    prev = h[h.length - 2],
    days = last ? Math.floor((now.getTime() - new Date(last.at).getTime()) / 864e5) : null;
  // An amount missing at either check-in has no change (null): a blank is never a zero to count from.
  const by = k => (last[k] == null || prev[k] == null ? null : last[k] - prev[k]),
    moved = last && prev ? { since: prev.at, nw: by('nw'), owe: by('owe'), cash: by('cash'), inv: by('inv') } : null;
  return { count: h.length, days, due: days == null || days >= 30, moved, history: h };
}
// The snapshots after a check-in. The first one also keeps the numbers as they stood before it (was), so "what
// moved" has something to stand on from the first time. The last 60 are kept.
export const checkedIn = (history, was, now) => [...(history ?? []), ...(history?.length ? [] : [was]), now].slice(-60);
