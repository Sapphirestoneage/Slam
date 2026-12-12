// SPDX-License-Identifier: AGPL-3.0-only
// Debt payoff, highest rate first (avalanche). Each month: interest goes on, each debt gets its own payment, then the
// extra (plus any payment freed by a debt already gone) goes to the first debt in line. Same method as payoffPlan in
// js/math/debt.js (checked in app/test/parity.test.js).
<<<<<<< HEAD
import { RULES } from './rules.js?v=2412c027';
import { minimumOf, rateOf, afterRate, cardMin } from './picture.js?v=2412c027';
=======
import { RULES } from './rules.js?v=990e79a4';
import { minimumOf, rateOf, afterRate, cardMin } from './picture.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

// debts: [{ id, bal, rate, min }]. extra: a month. delay: months before the extra starts (filling little e first).
// smallestFirst: the snowball order.
// heavyOnly: the extra only goes to debts that pass that test (Eli's rule: the surplus goes to heavy debt first).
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
    let pool = month > delay ? extra : 0;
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
