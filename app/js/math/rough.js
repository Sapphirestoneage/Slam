// SPDX-License-Identifier: AGPL-3.0-only
// Typical numbers that stand in, greyed, until the person's own are in: pay for an age, spending from that pay, what
// is invested. The same math as the real plan runs on a copy, so with every answer in, the copy is the plan.
import { withoutExtra, isExtra, sources } from './income.js?v=374d1094';
import { REF } from './ref.js?v=374d1094';
import { RULES } from './rules.js?v=374d1094';
import { taxOn } from './tax.js?v=374d1094';
import { takeHome, leftOver, realDebts, SPEND_KEYS, val } from './picture.js?v=374d1094';
import { outlook } from './outlook.js?v=374d1094';
import { rankGuesses } from './sharpen.js?v=374d1094';
import { money, monthYear, addMonths } from './fmt.js?v=374d1094';
/** @typedef {import('../types.js').Plan} Plan */

// Typical take-home a month for an age: the median full-time pay of that age group (BLS, in the reference file)
// after tax for one person. With no age, the median for all ages.
export const typicalPay = age => {
  const week = REF.typicalPay.byAge.filter(([from]) => age >= from).pop()?.[1] ?? REF.typicalPay.weekly;
  return Math.round(taxOn({ gross: week * 52, filing: 'single' }).takeHome / 12 / 50) * 50;
};
// Typical invested for an age: the median retirement balance of families that have one (Fed SCF, reference file).
export const typicalInvested = age => REF.typicalInvested.byAge.filter(([from]) => age >= from).pop()?.[1] ?? 0;

// A copy of the plan with a typical number wherever the person has not answered yet, and what was filled in.
/** @param {Plan} p */
export function typicalFill(p) {
  const q = structuredClone(p),
    a = q.a,
    typical = new Set();
  if (
    !['none', 'between'].includes(a.work) &&
    val(q, 'in_total') == null &&
    (typeof a.pay_amt !== 'number' || !a.pay_every)
  ) {
    Object.assign(a, { pay_every: 'month', pay_amt: typicalPay(a.age) });
    typical.add('pay');
  }
  // Between jobs with nothing listed yet, or a source with no amount: it counts for nothing until it is known.
  if ((q.sources ?? []).some(x => typeof x.amt !== 'number') || (a.work === 'between' && takeHome(q).v == null)) {
    q.sources = (q.sources ?? []).filter(x => typeof x.amt === 'number');
    a.sources_done = true;
    typical.add('pay');
  }
  // A partner whose pay is not in yet counts for nothing, so the rough plan never leans on a number nobody gave.
  if (a.couple === 'yes' && takeHome(q).v == null) {
    a.p_work = 'none';
    typical.add('pay');
  }
  // Typical spending is a share of the pay that lasts: temporary money never raises it. When temporary money is all
  // that comes in, living still costs what it costs: a share of the typical pay for the age, not of the benefit.
  const pay = takeHome(withoutExtra(q)).v || (sources(q).some(isExtra) ? typicalPay(a.age) : 0);
  for (const k of SPEND_KEYS)
    if (val(q, k) == null && val(q, 'spend_total') == null) {
      a[k] = Math.round((pay * RULES.roughSpend[k]) / 25) * 25;
      typical.add('spend');
    }
  if (!a.debts_done || (q.debts ?? []).some(d => typeof d.bal !== 'number')) typical.add('owe');
  if (!(q.accounts ?? []).some(x => typeof x.bal === 'number')) {
    q.accounts = [{ id: 'typical', kind: 'k401', bal: typicalInvested(a.age), st: { bal: 'guess' } }];
    typical.add('have');
  } else if ((q.accounts ?? []).some(x => typeof x.bal !== 'number')) typical.add('have');
  Object.assign(a, { debts_done: true, accounts_done: true });
  return { q, typical };
}

// The typical number for one spending question, from the pay known so far: a suggestion, shown in grey. null when
// the person already gave their own, or when there is no pay to lean on.
/** @param {Plan} p */
export function typicalOf(p, key) {
  if (!SPEND_KEYS.includes(key) || val(p, key) != null) return null;
  const v = typicalFill(p).q.a[key];
  return v > 0 ? v : null;
}

// Once the plan is showing: is it still rough, and which three numbers would sharpen it most (sharpen.js ranks them).
/** @param {Plan} p */
export function roughLine(p, now = new Date()) {
  const top = rankGuesses(p, now)
    .filter(g => g.score > 0)
    .slice(0, 3);
  return top.length
    ? {
        // A range that was tapped is a guess, so it can show here right after it was answered: say so.
        line:
          'This is a rough plan: a range you tapped, or a typical number, counts as a guess. ' +
          `The real ${top.length === 1 ? 'number' : 'numbers'} here would sharpen it most:`,
        top,
      }
    : null;
}
