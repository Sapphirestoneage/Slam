// SPDX-License-Identifier: AGPL-3.0-only
// The rough plan: from the moment age and work are known, a plan built from typical numbers, shown greyed. Each
// answer replaces a typical number with the person's own, and a line turns solid once every number under it is theirs.
// The same math as the real plan runs on a copy, so when every answer is in the rough plan IS the plan.
import { REF } from './ref.js?v=f5fdfb4d';
import { RULES } from './rules.js?v=f5fdfb4d';
import { taxOn } from './tax.js?v=f5fdfb4d';
import { takeHome, leftOver, realDebts, SPEND_KEYS, val } from './picture.js?v=f5fdfb4d';
import { outlook } from './outlook.js?v=f5fdfb4d';
import { rankGuesses } from './sharpen.js?v=f5fdfb4d';
import { money, monthYear, addMonths } from './fmt.js?v=f5fdfb4d';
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
  const pay = takeHome(q).v ?? 0;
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

// The three lines of the rough plan, each with whether it is solid yet, and the one-line summary for the fold.
/** @param {Plan} p */
export function roughPlan(p, now = new Date()) {
  if (typeof p.a?.age !== 'number' || !p.a?.work) return null;
  const { q, typical } = typicalFill(p),
    has = (...ks) => ks.some(k => typical.has(k)),
    // Nothing coming in is known yet and no spending either (between jobs, before the first amount): there is no
    // typical number to lean on, so the lines wait and no pay or spending is invented.
    bare = has('spend') && !(takeHome(q).v > 0),
    left = bare ? null : leftOver(q).v,
    o = outlook(q, now),
    around = m => monthYear(addMonths(now, m)),
    age = bare ? null : (o.planAge ?? o.fiAge);
  const lines = [
    {
      id: 'left',
      label: 'Left over each month',
      value:
        left == null
          ? 'After what comes in and goes out is in'
          : left < 0
            ? `About ${money(-left)} short`
            : `About ${money(left)}`,
      solid: !has('pay', 'spend'),
    },
    {
      id: 'debt',
      label: 'Debt-free',
      value: !realDebts(q).length
        ? has('owe')
          ? 'After your debts are in'
          : 'Nothing owed'
        : o.heavyFree != null && o.heavyFree !== o.debtFree
          ? `Heavy debt gone around ${around(o.heavyFree)}. All debt, ${o.debtFree == null ? 'later' : around(o.debtFree)}.`
          : o.debtFree != null
            ? `Around ${around(o.debtFree)}`
            : 'Not at these numbers yet',
      solid: !has('owe', 'pay', 'spend'),
    },
    {
      id: 'work',
      label: 'Work optional',
      value: age ? `Around age ${Math.round(age)}` : bare ? 'After your spending is in' : 'Not in view yet',
      solid: !typical.size,
    },
  ];
  const NAMES = { pay: 'your pay', spend: 'your spending', owe: 'what you owe', have: 'what you have' },
    waiting = [...typical].map(k => NAMES[k]);
  return {
    lines,
    rough: typical.size > 0,
    summary:
      [
        left == null
          ? null
          : left < 0
            ? `About ${money(-left)} more goes out than comes in a month`
            : `About ${money(left)} left over a month`,
        age ? `work optional around age ${Math.round(age)}` : null,
      ]
        .filter(Boolean)
        .join(' \u00b7 ') || 'It fills in as you answer',
    note: waiting.length
      ? `Grey lines use typical numbers for ${waiting.join(', ').replace(/, ([^,]*)$/, ' and $1')}. They fill in as you answer.`
      : 'Every line is from your own answers.',
  };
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
