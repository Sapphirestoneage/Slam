// SPDX-License-Identifier: AGPL-3.0-only
// Safe to spend (Eli, answer to 682, Dec 12 2026). Two numbers, both about staying on the plan this month:
//   Left in each category: the plan's amount for the group, less what was spent in it so far this month.
//   Safe to spend overall: what is left for wants after needs, bills, debt payments and what the plan saves.
// What was spent comes from the two places that exist: the bank and card files brought in (math/money/actual.js keeps each
// month's totals) and spending logged in the money log (math/money/keep.js). Nothing here changes how much the plan sets
// aside. Pure, except coverFrom, which store.change calls.
import { cents } from '../core/small.js?v=3ab1b293';
import { RULES } from '../core/rules.js?v=3ab1b293';
import { val, takeHome, spending, minimums, leftOver, SPEND_KEYS } from '../core/picture.js?v=3ab1b293';
import { goalPlans, afterGoals, goalPile } from '../plan/goalplans.js?v=3ab1b293';
import { keyDates } from '../plan/outlook.js?v=3ab1b293';
import { GROUPS } from '../money/actual.js?v=3ab1b293';
import { money, pct, monthYear, addMonths, localDay } from '../core/fmt.js?v=3ab1b293';
import { retiredDraw } from '../core/flow.js?v=3ab1b293';
import { drawOf, returnOf } from '../retire/retire.js?v=3ab1b293';
import { moneyIn } from '../tax/moneyin.js?v=3ab1b293';
import { taxes, taxOn } from '../tax/tax.js?v=3ab1b293';
import { taxPlace, pileMix } from '../retire/later.js?v=3ab1b293';
import { timeOff, thisMonth } from '../plan/forecast.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

// The catch-all: spending logged with no group lands here, and wants are paid from here.
const FLEX = 'spend_fun';
// A category another one can be covered from: the ones a person can choose to spend less in this month. Home and
// bills are owed whatever happens, so the room in them is not free until they are paid.
const CAN_GIVE = ['spend_fun', 'spend_food', 'spend_move'];
const DAY_WORDS = n => (n <= 0 ? 'last day of the month' : `${n} ${n === 1 ? 'day' : 'days'} to go`);

// Income tax a year on what comes out of savings, on top of what already comes in (income, a year). Zero until filing
// status and state are answered: the words beside the number say so.
const drawnTax = (p, out, income, age) => {
  const t = taxes(p),
    then = taxPlace(p, t, age),
    mix = pileMix(p, age);
  if (!then) return 0;
  // Social Security is taxed by its own rule and a gift is not taxed: only the rest is plain income (moneyin.js).
  const inn = moneyIn(p),
    base = { ...then, benefits: inn.benefits },
    plain = Math.max(0, income - inn.month * 12) + inn.taxed;
  return (
    taxOn({ ...base, gross: plain + mix.pre * out, gains: mix.taxable * out * RULES.gainShare }).total -
    taxOn({ ...base, gross: plain }).total
  );
};

// Free to spend in a whole month (Eli, Dec 12 2026): what is left for wants after needs, bills, debt payments and
// what the plan saves. Needs are home, food and getting around (RULES.needGroups). Bills are bills and
// subscriptions, the once-a-year costs, giving and money to a relative. null until all five spending groups are
// in: a rough total cannot be split. In time off (forecast.js timeOff) the pay that stopped is not in it: what cash and
// investments carry of the month is. When they cannot carry the whole time off, needs come first, the usual planner's
// rule when income stops: savings go to needs, bills and debt payments, and none of them to wants.
/** @param {Plan} p */
export function freeToSpend(p, now = new Date()) {
  const off = timeOff(p, now),
    q = off?.plan ?? p,
    t = takeHome(q).v,
    out = spending(p).v,
    mins = minimums(p).v,
    left = leftOver(q).v,
    // Savings end before pay is back (to the dollar).
    ends = !!off && off.short - off.held > 0.5;
  if (left == null || SPEND_KEYS.some(k => val(p, k) == null))
    return { v: null, how: 'Needs pay and all five spending groups.' };
  const needs = RULES.needGroups.reduce((s, k) => s + val(p, k), 0),
    bills = out - needs - val(p, FLEX),
    must = needs + bills + mins,
    held = ends ? Math.min(off.held, Math.max(0, must - t)) : (off?.held ?? 0),
    plan = Math.max(0, left),
    raw = t + held - must - plan,
    v = Math.max(0, raw),
    d = retiredDraw(p);
  // Work has stopped: savings pay the gap. The one safe amount (Today and the spend deck) is the wants money, less
  // the gap, plus what the plan's draw rate lets savings pay each month.
  if (d) {
    // What goals still ahead need is already spoken for, and income tax on the money taken out is not theirs to spend.
    const rate = drawOf(p),
      age = Math.round(val(p, 'age') ?? 0),
      kept = Math.min(d.invested, goalPile(afterGoals(p), age, returnOf(p))),
      draw = ((d.invested - kept) * rate) / 12,
      tax = drawnTax(p, draw * 12, t * 12, age) / 12,
      fun = val(p, FLEX),
      safe = Math.max(0, fun + Math.min(0, left) + draw - tax);
    return {
      v: safe,
      how:
        `${money(fun)} your plan has for fun and everything else, less the ${money(d.gap)} a month already coming ` +
        `from savings, plus ${money(draw)} a month savings can pay at ${pct(rate, 1)} a year ` +
        (kept > 0
          ? `((${money(d.invested)} invested - ${money(kept)} for your goals) x ${pct(rate, 1)} / 12)`
          : `(${money(d.invested)} invested x ${pct(rate, 1)} / 12)`) +
        (tax > 0 ? `, less ${money(tax)} a month of income tax on it` : '') +
        ` = ${money(safe)}.` +
        (p.a?.filing && p.a?.state ? '' : ' Income tax on it is not taken off until filing status and state are in.'),
    };
  }
  return {
    v,
    why: ends ? `${off.say}, and what you have saved does not last until then: needs come first` : null,
    how:
      (off ? `${off.say}. ` : '') +
      `${money(t)} came in${held ? ` + ${money(held)} from your savings` : ''} - ${money(needs)} for home, food and ` +
      `getting around - ${money(bills)} bills (bills and subscriptions, and any yearly costs, giving or money to a ` +
      `relative) - ${money(mins)} debt payments - ` +
      `${money(plan)} your plan sets aside for savings and extra debt payments = ${money(raw)}` +
      (raw < 0 ? ', so nothing is free this month' : '') +
      '. This is for wants: fun and everything else.' +
      (ends
        ? ` The months to ${off.back} take ${money(off.short * off.months)} past what comes in, and you have ` +
          `${money(off.held * off.months)} in cash and investments. When savings end before pay is back, needs come ` +
          'first: they go to needs, bills and debt payments, and none of them to wants.'
        : held
          ? ` From your savings: what this month needs past its pay, ${money(off.short)}. Cash and investments carry ` +
            `it to ${off.back}.`
          : left < -0.5
            ? ` The month is short by ${money(-left)}, and that comes off first.`
            : ''),
  };
}

// The nearest date ahead among the steps of the road, being debt-free, and the person's own goals: the date the
// money the plan sets aside is working on.
/** @param {Plan} p */
export function nextGoal(p, now = new Date()) {
  return (
    [
      ...keyDates(p, now).filter(d => ['littlee', 'bige', 'heavyfree', 'debtfree', 'fi'].includes(d.id)),
      ...goalPlans(p, now).map(g => ({ label: `Money for ${g.name}`, m: g.at })),
    ]
      .filter(d => d.m > 0)
      .sort((a, b) => a.m - b.m)[0] ?? null
  );
}

// What was spent in each group so far this month. A file brought in for this month counts up to its last day;
// spending logged after that day is added on top, so a dollar is counted once. Logged spending with no group
// counts as fun and everything else.
/** @param {Plan} p */
export function spentThisMonth(p, now = new Date()) {
  const ym = localDay(now).slice(0, 7),
    file = p.months?.[ym],
    // Files kept before the last day was stored: the days they cover are taken as the first days of the month.
    upTo = file ? (file.to ?? `${ym}-${String(file.days ?? 31).padStart(2, '0')}`) : '',
    g = Object.fromEntries(GROUPS.map(([k]) => [k, file?.g?.[k] ?? 0]));
  let logged = 0;
  for (const f of p.flows ?? []) {
    if (f.to !== 'out' || !f.at?.startsWith(ym) || f.at <= upTo) continue;
    g[f.g in g ? f.g : FLEX] += f.amt;
    logged += 1;
  }
  for (const k of Object.keys(g)) g[k] = cents(g[k]);
  return { ym, g, any: !!file || logged > 0, fromFile: !!file, upTo: file ? upTo : null, logged };
}

// This month's amount for a group: the plan's amount, moved by what was covered from one category to another.
const coversOf = (p, ym) => p.covers?.[ym] ?? [];
const movedTo = (p, ym, k) =>
  coversOf(p, ym).reduce((s, c) => s + (c.to === k ? c.amt : 0) - (c.from === k ? c.amt : 0), 0);

// How far a one-time amount moves the date the plan is working on: the plan sets aside `aside` a month, so the
// amount is that many days of it. In words: "about 5 days", "about 3 weeks", "about 2 months".
export function daysLater(over, aside) {
  if (!(over > 0) || !(aside > 0)) return null;
  const days = Math.max(1, Math.round((over / aside) * 30.44));
  const words =
    days < 14
      ? `${days} ${days === 1 ? 'day' : 'days'}`
      : days < 60
        ? `${Math.round(days / 7)} weeks`
        : `${Math.round(days / 30.44)} months`;
  return { days, words: `about ${words}` };
}

// Left in each category, and safe to spend overall. null until every spending group has an amount.
/** @param {Plan} p */
export function safeToSpend(p, now = new Date()) {
  const free = freeToSpend(p, now);
  if (free.v == null) return null;
  const spent = spentThisMonth(p, now),
    ym = spent.ym,
    [y, mo] = ym.split('-').map(Number),
    daysLeft = new Date(Date.UTC(y, mo, 0)).getUTCDate() - now.getUTCDate(),
    aside = Math.max(0, leftOver(thisMonth(p, now)).v ?? 0),
    goal = nextGoal(p, now);
  const rows = GROUPS.map(([k, label]) => {
    // Time off that savings cannot carry: the wants amount is what is free this month, not the usual one.
    const of = (k === FLEX && free.why ? Math.min(val(p, k), free.v) : (val(p, k) ?? 0)) + movedTo(p, ym, k),
      used = spent.g[k],
      left = cents(of - used);
    return {
      k,
      label,
      of,
      spent: used,
      left,
      over: Math.max(0, -left),
      // Filled in below when the category is over: the offers to cover it, and what happens if it is not.
      covers: /** @type {{ from: string, to: string, amt: number, label: string }[]} */ ([]),
      route: '',
      line: left >= 0 ? `${label}: ${money(left)} left of ${money(of)}` : `${label}: ${money(-left)} over ${money(of)}`,
    };
  });
  // Going over (Eli: "Recalculating route"): the date the plan is working on moves by the days of set-aside money
  // the extra takes, unless it is covered from a category that still has room.
  const room = k => rows.find(r => r.k === k).left;
  for (const r of rows.filter(x => x.over > 0)) {
    const later = daysLater(r.over, aside);
    r.covers = CAN_GIVE.filter(k => k !== r.k && room(k) > 0)
      .sort((a, b) => room(b) - room(a))
      .map(k => {
        const from = rows.find(x => x.k === k),
          amt = Math.min(r.over, from.left);
        return { from: k, to: r.k, amt, label: `Cover ${money(amt)} from ${from.label} (${money(from.left)} left)` };
      });
    r.route =
      'Recalculating route. ' +
      (later
        ? `If nothing else changes, ${goal ? goal.label : 'the next date on your plan'} moves ${later.words} later` +
          `${goal ? ` (it is ${monthYear(addMonths(now, goal.m))} now)` : ''}: ${money(r.over)} is ${later.words} of ` +
          `the ${money(aside)} a month your plan sets aside.`
        : `Nothing is set aside this month, so the ${money(r.over)} comes out of your cash.`) +
      (r.covers.length ? ' Cover it from another category and nothing moves.' : '');
  }
  // Overall: the wants money, less what was spent on wants, less anything a need or a bill is still over its
  // amount (that money has to come from somewhere, and this is where it comes from first), less what was moved out
  // of wants to cover another category.
  const flex = rows.find(r => r.k === FLEX),
    given = cents(-movedTo(p, ym, FLEX)),
    overElse = rows.filter(r => r.k !== FLEX).reduce((s, r) => s + r.over, 0),
    raw = cents(free.v - given - flex.spent - overElse),
    left = Math.max(0, raw),
    past = rows.filter(r => r.over > 0).map(r => r.label);
  return {
    ym,
    rows,
    why: free.why ?? null, // why nothing (or less) is free while pay is stopped
    any: spent.any,
    of: free.v,
    left,
    past: Math.max(0, -raw),
    daysLeft,
    value: spent.any ? `${money(left)} left of ${money(free.v)}` : money(free.v),
    sub:
      (spent.any ? '' : 'Nothing logged yet this month. ') +
      DAY_WORDS(daysLeft).replace(/^./, c => c.toUpperCase()) +
      (raw < 0 ? `. ${money(-raw)} past it: recalculating route` : ''),
    // Staying inside every category means the dates hold (Eli, 2d).
    holds: !past.length,
    holdLine: past.length
      ? `${past.join(' and ')} went past ${past.length === 1 ? 'its' : 'their'} amount this month. Cover it and the ` +
        'dates on your plan hold.'
      : 'You are inside every category, so the dates on your plan hold.',
    how: !spent.any
      ? `${free.how} Nothing is logged yet this month, so this is the full amount.`
      : `${free.how} So far this month: ${money(flex.spent)} spent on fun and everything else` +
        (given > 0 ? `, ${money(given)} moved to cover another category` : '') +
        (overElse > 0 ? `, and ${money(overElse)} more than planned on needs and bills` : '') +
        `. ${money(free.v)} - ${money(flex.spent + given + overElse)} = ${money(raw)}. ` +
        (spent.fromFile
          ? `Your files cover this month up to ${spent.upTo}; spending logged after that day is added. `
          : 'From the spending in your money log. ') +
        'Logged spending with no category counts as fun and everything else.',
  };
}

// Cover a category that went over from one with room: this month only. The plan's own amounts stay as they are.
/** @param {Plan} p */
export function coverFrom(p, { from, to, amt }, now = new Date()) {
  const ym = localDay(now).slice(0, 7);
  if (!(amt > 0) || from === to) return;
  // Only this month's covers are kept.
  p.covers = { [ym]: [...coversOf(p, ym), { from, to, amt: cents(amt) }] };
}
