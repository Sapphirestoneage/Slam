// SPDX-License-Identifier: AGPL-3.0-only
// The rough plan: from the moment age and work are known, a plan built from typical numbers, shown greyed. Each
// answer replaces a typical number with the person's own, and a line turns solid once every number under it is theirs.
// The same math as the real plan runs on a copy, so when every answer is in the rough plan IS the plan.
<<<<<<< HEAD
import { REF } from './ref.js?v=2412c027';
import { RULES } from './rules.js?v=2412c027';
import { taxOn } from './tax.js?v=2412c027';
import { takeHome, leftOver, realDebts, SPEND_KEYS, val } from './picture.js?v=2412c027';
import { outlook } from './outlook.js?v=2412c027';
import { rankGuesses } from './sharpen.js?v=2412c027';
import { money, monthYear, addMonths } from './fmt.js?v=2412c027';
=======
import { REF } from './ref.js?v=990e79a4';
import { RULES } from './rules.js?v=990e79a4';
import { taxOn } from './tax.js?v=990e79a4';
import { takeHome, leftOver, realDebts, SPEND_KEYS, val } from './picture.js?v=990e79a4';
import { outlook } from './outlook.js?v=990e79a4';
import { rankGuesses } from './sharpen.js?v=990e79a4';
import { money, monthYear, addMonths } from './fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

// Typical take-home a month: the median full-time pay (BLS, in the reference file) after tax for one person.
export const typicalPay = () =>
  Math.round(taxOn({ gross: REF.typicalPay.weekly * 52, filing: 'single' }).takeHome / 12 / 50) * 50;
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
    Object.assign(a, { pay_every: 'month', pay_amt: typicalPay() });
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
    age = bare ? null : (o.planAge ?? o.fiAge);
  const lines = [
    {
      id: 'left',
      label: 'Left over each month',
      value: left == null ? 'After what comes in and goes out is in' : `About ${money(left)}`,
      solid: !has('pay', 'spend'),
    },
    {
      id: 'debt',
      label: 'Debt-free',
      value: !realDebts(q).length
        ? has('owe')
          ? 'After your debts are in'
          : 'Nothing owed'
        : o.debtFree != null
          ? `Around ${monthYear(addMonths(now, o.debtFree))}`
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
        left == null ? null : `About ${money(left)} left over a month`,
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
        line: `This is a rough plan. ${top.length === 1 ? '1 number' : `${top.length} numbers`} would sharpen it most.`,
        top,
      }
    : null;
}
