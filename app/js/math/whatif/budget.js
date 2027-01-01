// SPDX-License-Identifier: AGPL-3.0-only
// Ways to budget, as deck cards (data/decks.json, deck "budget"): every dollar a job, needs / wants / saved beside
// your own split, the mid-month check, what each repeating bill costs in days of work, and your money dials. Each
// reads numbers the plan already has; depth.js adds these to its calculators. Pure.
import { RULES, isNeed, needKeys, ownNeeds } from '../core/rules.js?v=3ab1b293';
import { val, both, spending, takeHome, leftOver, minimums } from '../core/picture.js?v=3ab1b293';
import { GROUPS, repeatsOf } from '../money/actual.js?v=3ab1b293';
import { candidates } from '../today/moves.js?v=3ab1b293';
import { safeToSpend } from '../today/safe.js?v=3ab1b293';
import { forecast, timeOff, thisMonth } from '../plan/forecast.js?v=3ab1b293';
import { goalPlans } from '../plan/goalplans.js?v=3ab1b293';
import { notCounted } from '../core/waits.js?v=3ab1b293';
import { joyLines } from '../money/joy.js?v=3ab1b293';
import { money, pct, num } from '../core/fmt.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

// Your own split, when you set one on the card (kept in p.quotes), else the 50/30/20 guide.
const guide = (p, k) => p.quotes?.[`budget.split.${k}`] ?? RULES.split[k];
// The forecast moves a month at a time, so the gap is said in months, never finer than it is known.
const span = d => (d < 15 ? 'less than a month' : `about ${num(Math.round(d / 30.44))} ${d < 46 ? 'month' : 'months'}`);
const DAYS = n => `${num(n)} ${n === 1 ? 'day' : 'days'} to go`;
const NEED_OR_WANT = [
  ['need', 'Need'],
  ['want', 'Want'],
];
const named = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());

// How many days sooner work is optional without one bill: the forecast with that much less spent each month (the
// amount needed is smaller, and the money goes where the plan sends it), beside the forecast as it is.
/** @param {Plan} p */
export function billDays(p, amount, now = new Date()) {
  const at = forecast(p, now)?.fiAge,
    big = GROUPS.map(g => g[0]).sort((a, b) => (val(p, b) ?? 0) - (val(p, a) ?? 0))[0];
  if (at == null || !(val(p, big) >= amount)) return null;
  const q = structuredClone(p);
  q.a[big] = val(p, big) - amount;
  const then = forecast(q, now)?.fiAge;
  return then == null ? null : Math.max(0, (at - then) * 365.25);
}

// The spend-more number (ML.2): how much more could go out each month with work still optional by the age you picked.
// Found by trying amounts on the forecast (halving the gap ten times), rounded down to $10. null with no forecast.
/** @param {Plan} p */
export function spendMore(p, now = new Date()) {
  const stop = val(p, 'retire_age') ?? RULES.retireAge,
    at = forecast(p, now)?.fiAge,
    left = Math.max(0, leftOver(thisMonth(p, now)).v ?? 0),
    big = GROUPS.map(g => g[0]).sort((a, b) => (val(p, b) ?? 0) - (val(p, a) ?? 0))[0];
  if (at == null) return null;
  const ok = x => {
    const q = structuredClone(p);
    q.a[big] = (val(p, big) ?? 0) + x;
    const age = forecast(q, now)?.fiAge;
    return age != null && age <= stop;
  };
  let lo = 0,
    hi = left;
  if (at > stop || !left) return { v: 0, at, stop };
  if (ok(hi)) return { v: Math.floor(hi / 10) * 10, at, stop };
  for (let i = 0; i < 10; i += 1) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return { v: Math.floor(lo / 10) * 10, at, stop };
}

export const BUDGET = {
  // Give every dollar a job (zero-based budgeting, as YNAB teaches it): what comes in, less every job it has, is
  // what has no job yet. The plan then names the job its path gives that money first.
  zero(p, now) {
    const off = timeOff(p, now); // a pay that stopped this month has no jobs to give
    p = off?.plan ?? p;
    const t = takeHome(p).v,
      left = leftOver(p).v;
    if (t == null || left == null) return { state: 'none' };
    const named = GROUPS.map(([k, name]) => ({ name, v: val(p, k) ?? 0 })),
      other = Math.round(spending(p).v - named.reduce((s, r) => s + r.v, 0)),
      next = candidates(p, now).find(m => !m.waits)?.title;
    return {
      state: left < 0 ? (off ? 'away' : 'short') : left < 1 ? 'zero' : 'open',
      said: off?.say,
      rows: [
        ...named,
        { name: 'Yearly costs, family, giving', v: other },
        { name: 'Debt payments', v: minimums(p).v ?? 0 },
      ]
        .filter(r => r.v > 0)
        .map(r => [r.name, money(r.v)])
        .concat([[left < 0 ? (off ? 'To cover' : 'Short') : 'No job yet', money(Math.abs(left))]]),
      take: money(t),
      rest:
        left < 0
          ? `${off?.say ?? 'More goes out than comes in'}, so no dollar is left to give a job.`
          : 'What is left after them has no job yet.',
      open: money(Math.abs(left)),
      next: next ?? 'the next step on your path',
    };
  },
  // Needs, wants and saved as shares of what comes in, beside a split: 50/30/20 until you set your own. Needs: home,
  // food, getting around, bills and debt payments. Saved: what is left over plus what goes to retirement from pay
  // (added to what comes in too). Wants: the rest of what is spent. In a month that is short they add to over 100%.
  // A tap moves a whole group from one side to the other (p.needs); What matters to you sets where it starts.
  split(p) {
    const t = takeHome(p).v,
      left = leftOver(p).v;
    // Said by its name: a debt with no amount is what is missing when pay and spending are there.
    if (t && spending(p).v != null && left == null) return { state: 'debts', needs: notCounted(p).needs('left') };
    if (!t || left == null) return { state: 'none' };
    const put = both(p, 'retire_monthly'),
      all = t + put,
      told = needKeys(p).reduce((s, k) => s + (val(p, k) ?? 0), 0),
      needs = told + (minimums(p).v ?? 0),
      saved = Math.max(0, left) + put,
      wants = spending(p).v - told,
      g = { needs: guide(p, 'needs'), wants: guide(p, 'wants') },
      row = (name, v, share) => [
        name,
        `${money(v)}, ${pct(v / all)}. Your split: ${pct(share)}, ${money(all * share)}`,
      ];
    return {
      state: left < 0 ? 'short' : 'ok',
      rows: [
        row('Needs, bills and debt payments', needs, g.needs),
        row('Wants', wants, g.wants),
        row('Saved', saved, 1 - g.needs - g.wants),
      ],
      all: money(all),
      which: ownNeeds(p)
        ? `the groups you tapped as a need (${needKeys(p).length} of ${GROUPS.length}) and debt payments`
        : 'home, food, getting around, bills and debt payments, as the 50/30/20 guide counts them',
      taps: GROUPS.filter(([k]) => val(p, k) != null).map(([k, name]) => ({
        ...{ set: 'needs', k, label: `${name}, ${money(val(p, k))} a month`, on: isNeed(p, k) ? 'need' : 'want' },
        opts: NEED_OR_WANT,
      })),
      needs: pct(needs / all),
      wants: pct(wants / all),
      saved: pct(saved / all),
      nums: ['needs', 'wants'].map(k => ({
        k,
        label: `${k === 'needs' ? 'Needs, bills and debt payments' : 'Wants'}, as a share of that money`,
        v: RULES.split[k],
        f: 'share',
        source: 'The 50/30/20 guide (Elizabeth Warren and Amelia Warren Tyagi, All Your Worth, 2005). Set your own',
      })),
    };
  },
  // The mid-month check: the share of the month gone beside the share of free-to-spend money used, and what is left
  // as an amount a day. From Safe to spend (safe.js), so it is the same number as on Today.
  mid(p, now) {
    const s = safeToSpend(p, now);
    if (!s) return { state: 'none' };
    const day = now.getUTCDate(),
      of = day + s.daysLeft,
      used = s.of - s.left;
    return {
      state: !s.of ? 'zero' : !s.any ? 'nolog' : s.past > 0 ? 'past' : 'ok',
      rows: [
        ['The month', `day ${day} of ${of}, ${pct(day / of)} gone`],
        ['Free to spend this month', money(s.of)],
        ['Used so far', s.any ? `${money(used)}, ${pct(s.of ? used / s.of : 0)}` : 'nothing logged yet'],
        ['Left', `${money(s.left)}, ${money(s.left / (s.daysLeft + 1))} a day for today and the ${DAYS(s.daysLeft)}`],
      ],
      left: money(s.left),
      past: money(s.past),
      gone: pct(day / of),
      used: pct(s.of ? used / s.of : 0),
      math: s.how,
    };
  },
  // Every repeating bill as days of work: how much sooner work is optional without it.
  subs(p, now) {
    const bills = repeatsOf(p.seen)
      .slice(0, RULES.joyBills)
      .map(b => ({ ...b, days: billDays(p, b.amount, now) }))
      .filter(b => b.days != null);
    if (!bills.length) return { state: 'none' };
    return {
      state: 'ok',
      rows: bills
        .sort((a, b) => b.days - a.days)
        .map(b => [named(b.name), `${money(b.amount)} a month: ${span(b.days)}`]),
      n: num(bills.length),
      sum: money(bills.reduce((s, b) => s + b.amount, 0)),
      most: named(bills[0].name),
    };
  },
  // Room to spend more and still stop on time (ML.2).
  more(p, now) {
    const off = timeOff(p, now),
      left = leftOver(off?.plan ?? p).v,
      m = left == null || left < 0 ? null : spendMore(p, now),
      goals = m ? goalPlans(p, now).filter(g => g.monthly && g.fits) : [],
      aside = goals.reduce((s, g) => s + g.monthly, 0);
    if (left == null || !forecast(p, now)) return { state: 'none' };
    if (off?.short) return { state: 'away', said: off.say };
    if (!m) return { state: left < 0 ? 'short' : 'never' };
    const late = m.at > m.stop,
      at = num(late ? Math.max(Math.round(m.at), m.stop + 1) : Math.round(m.at));
    return {
      state: late ? 'late' : !m.v ? 'tight' : aside > 0 && m.v > left - aside ? 'goal' : 'ok',
      ...{ at, stop: num(m.stop), v: money(m.v), aside: money(Math.min(aside, m.v)) },
      goal: goals.map(g => g.name).join(' and '),
    };
  },
  // Money dials (Ramit Sethi): the few things you love spending on, from your own joy taps, and their share.
  dials(p) {
    const lines = joyLines(p).filter(l => l.kind === 'group'),
      loved = lines.filter(l => l.joy >= 4).sort((a, b) => b.joy - a.joy || b.amt - a.amt),
      all = lines.reduce((s, l) => s + l.amt, 0);
    if (!lines.some(l => l.joy != null) || !all) return { state: 'none' };
    if (!loved.length) return { state: 'flat' };
    const sum = loved.reduce((s, l) => s + l.amt, 0);
    return {
      state: 'ok',
      rows: loved.map(l => [
        l.name,
        `${money(l.amt)} a month, ${pct(l.amt / all)} of what you spend. Joy ${l.joy} of 5`,
      ]),
      names: loved.map(l => l.name.toLowerCase()).join(' and '),
      share: pct(sum / all),
    };
  },
};
