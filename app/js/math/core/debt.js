// SPDX-License-Identifier: AGPL-3.0-only
// Debt payoff, highest rate first (avalanche). Each month: interest goes on, each debt gets its own payment, then the
// extra (plus any payment freed by a debt already gone) goes to the first debt in line. Same method as payoffPlan in
// js/math/core/debt.js (checked in app/test/parity.test.js).
import { RULES, GONE } from './rules.js?v=de841513';
import {
  minimumOf,
  rateOf,
  afterRate,
  cardMin,
  toPay,
  promoLeft,
  isHeavy,
  blankDebts,
  leftOver,
  takeHome,
  cashInterest,
  val,
} from './picture.js?v=de841513';
import { money } from './fmt.js?v=de841513';
import { ladder, retiredDraw, hubBuffer } from './flow.js?v=de841513';
// forecast.js reads this file too: each uses the other only inside a function, never while loading.
import { walk, lifeChanges, timeOff } from '../plan/forecast.js?v=de841513';
import { notCounted } from './waits.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

// debts: [{ id, bal, rate, min }]. extra: a month (or a list, one amount for each month). delay: months before the
// extra starts (filling little e first).
// smallestFirst: the snowball order.
// heavyOnly: the extra only goes to debts that pass that test (Eli's rule: the surplus goes to heavy debt first).
/**
 * @param {any[]} debts
 * @param {{extra?: number | number[], delay?: number, heavyOnly?: any, smallestFirst?: boolean, maxMonths?: number}} [how]
 */
export function payoff(
  debts,
  { extra = 0, delay = 0, heavyOnly = null, smallestFirst = false, maxMonths = RULES.maxMonths } = {}
) {
  // A 0% promo (promoMonths set by the caller) charges its own rate until it ends, then the rate after; it lines up
  // by the rate after, so it gets paid before the jump. With no typed minimum, the minimum is worked out again the
  // month the promo ends, at the rate after, on the balance then (the bank does the same).
  const list = debts
    .filter(d => d.bal > 0 && !d.pif)
    .map(d => ({
      id: d.id,
      left: d.bal,
      now: rateOf(d),
      rate: d.promo ? afterRate(d) : rateOf(d),
      promo: d.promoMonths ?? 0,
      pay: minimumOf(d),
      floor: (d.kind === 'card' || !!d.promo) && typeof d.min !== 'number',
      takesExtra: heavyOnly ? heavyOnly(d) : true,
      doneAt: null,
      interest: 0,
    }));
  // The line the extra follows: highest rate first, or (the snowball) smallest balance first.
  list.sort((a, b) => (smallestFirst ? a.left - b.left : b.rate - a.rate));
  let month = 0,
    interest = 0;
  const owed = [list.reduce((t, d) => t + d.left, 0)]; // total owed after each month, for the payoff chart
  while (list.some(d => d.left > 0.005) && month < maxMonths) {
    month += 1;
    let pool = Array.isArray(extra) ? (extra[month - 1] ?? 0) : month > delay ? extra : 0;
    for (const d of list) if (d.left <= 0.005 && d.takesExtra) pool += d.pay;
    for (const d of list) {
      if (d.left <= 0.005) continue;
      if (d.promo && month === d.promo + 1 && d.floor) d.pay = cardMin(d.left, d.rate);
      const i = (d.left * (month <= d.promo ? d.now : d.rate)) / 12;
      d.interest += i;
      interest += i;
      // A worked-out minimum never falls below the interest of the month plus 1% of the balance, so the balance comes down.
      const due = d.floor ? Math.max(d.pay, i + d.left * RULES.cardMinPct) : d.pay;
      d.left += i;
      const pay = Math.min(d.left, due);
      d.left -= pay;
      if (d.takesExtra) pool += Math.max(0, d.pay - pay);
    }
    for (const d of list) {
      if (d.left <= 0.005 || pool <= 0 || !d.takesExtra) continue;
      const pay = Math.min(d.left, pool);
      d.left -= pay;
      pool -= pay;
    }
    for (const d of list) if (d.left <= 0.005 && d.doneAt === null) d.doneAt = month;
    owed.push(list.reduce((t, d) => t + Math.max(0, d.left), 0));
  }
  const done = list.every(d => d.left <= 0.005);
  return {
    months: done ? month : null,
    interest,
    owed,
    debts: list.map(({ id, doneAt, interest: i, rate }) => ({ id, doneAt, interest: i, rate })),
  };
}

// The one debt plan every screen shows. The standard order (the one a planner gives): the hub buffer and the starter
// emergency fund first, then every dollar left over goes to high-interest debt, highest rate first, minimums on the
// rest. A debt, a cash line or money coming in with no amount: the order and every date wait (waits), and nothing is dated.
/** @param {Plan} p */
export function debtPlan(p, now = new Date()) {
  const debts = toPay(p).map(d => ({ ...d, promoMonths: promoLeft(d, now) }));
  if (notCounted(p).needs('paid'))
    return { waits: true, months: null, interest: null, owed: [], debts: debts.map(d => ({ id: d.id, doneAt: null })) };
  // The one walk through the months (forecast.js): a life change saved in the plan, such as time off, moves these dates.
  const { open } = walk(p, { changes: lifeChanges(p, now), heavyGone: Infinity });
  return payoff(debts, { extra: open, heavyOnly: isHeavy });
}

// Cash above the full emergency fund pays high-interest debt now, highest rate first. The usual order of a financial
// plan: emergency fund, then debt at a high rate, and only then more into a savings account. null: nothing to say
// (cash or a debt not known yet, cash that is the runway while no pay comes in, no such debt, no cash above the fund).
// With `first` (the id of the debt the plan pays first) and its name: the words of that task.
/** @param {Plan} p */
export function cashToDebt(p, first = null, name = '') {
  const ld = ladder(p);
  if (ld.over == null || ld.hold || blankDebts(p).length) return null;
  let rest = Math.floor(ld.over);
  const pays = toPay(p)
    .filter(d => isHeavy(d) && !d.rough && d.bal > 0)
    .sort((a, b) => rateOf(b) - rateOf(a))
    .map(d => {
      const pay = Math.min(rest, d.bal);
      rest -= pay;
      return { id: d.id, pay, clears: pay >= d.bal };
    })
    .filter(x => x.pay > 0);
  const one = pays.find(x => x.id === first);
  if (!pays.length) return null;
  return {
    v: pays.reduce((s, x) => s + x.pay, 0),
    over: Math.floor(ld.over),
    pays,
    clears: !!one?.clears,
    title: !one
      ? null
      : one.clears
        ? `Pay off the ${name} now, from cash above your full emergency fund`
        : `Put ${money(one.pay)} of your cash on the ${name} now`,
    why: !one
      ? ''
      : `You hold ${money(Math.floor(ld.over))} in cash above your full emergency fund, and this debt costs more than ` +
        'cash earns. It comes before moving cash to a savings account. ',
  };
}

// Cash resting at under 1% that can move to high-yield savings: less what has to stay in checking (the hub's month of
// bills, or a month of what goes out) and less the cash that goes on high-interest debt first, in hundreds. One figure
// for the thing to do, its dollar tag (worth.js) and the chores card (depth.js).
//   rate   the rate typed on their own high-yield account less what the cash earns now, else the usual gap (rules.js)
//   year   what the move adds in a year. A month that is short draws the cash down, so each month only what is still
//          there earns. Someone retired who lives on what is invested leaves it where it is.
/** @param {Plan} p */
export function restingCash(p, now = new Date()) {
  const { low, lowRate } = cashInterest(p),
    left = leftOver(p).v,
    off = timeOff(p, now),
    buf = hubBuffer(p),
    keep = buf.v ?? (left == null ? 0 : takeHome(p).v - left),
    more = buf.hub ? Math.max(0, keep - (buf.hub.bal ?? 0)) : keep,
    v = Math.max(0, Math.floor((low - more - (cashToDebt(p)?.v ?? 0)) / 100) * 100),
    own = (p.accounts ?? []).find(x => x.kind === 'hysa' && !x.biz && !GONE.includes(x.status)) ?? null,
    rate = own?.apy != null ? own.apy - lowRate : RULES.hassle.yieldGap,
    drain = m => (off && m < off.months ? off.short : retiredDraw(p)?.ok ? 0 : Math.max(0, -(left ?? 0)));
  let there = v,
    sum = 0;
  for (let m = 0; m < 12; m += 1) {
    sum += there;
    there = Math.max(0, there - drain(m));
  }
  return { v, low: v ? low : null, keep, own, rate, year: (sum / 12) * rate, drained: there < v };
}

// What money out of investments can cost on top, said and not counted.
/** @param {Plan} p */
export const drawTax = p =>
  ' What comes out of investments can be taxed' +
  (val(p, 'age') >= 60
    ? '.'
    : ', and an extra 10% may apply to retirement accounts before 59½. That is not counted here.');
// No debt to pay extra on: only money that is left over can be invested.
/** @param {Plan} p */
export const noDebt = (p, now) => {
  const left = leftOver(p).v,
    off = timeOff(p, now);
  if (off?.short) return `You have no debts. ${off.say}, so there is no spare dollar to invest until then.`;
  return left > 0
    ? 'You have no debts, so every spare dollar can go to investing.'
    : retiredDraw(p)?.ok && left < 0
      ? `You have no debts. ${money(-left)} a month comes out of your savings now, so there is no spare dollar to invest.`
      : left < 0
        ? `You have no debts. ${money(-left)} more goes out than comes in each month, so closing that gap comes first.`
        : 'You have no debts to pay extra on.';
};
