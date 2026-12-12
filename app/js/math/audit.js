// SPDX-License-Identifier: AGPL-3.0-only
// The audit: is every number in the plan still true? Each number has an age (the day it last changed) and a sureness
// (Guess, Close, Exact). Balances go stale after about a month, pay and spending after six, the rest after a year.
// Also the card math: is this card right for me. Pure.
import { steps, answered, laterLevels } from '../flow.js?v=89977548';
import { labelOf } from './flow.js?v=89977548';
import { GONE, DEBT_KINDS } from './rules.js?v=89977548';
import { REF } from './ref.js?v=89977548';
import { val, realDebts, isHeavy, spending, afterRate } from './picture.js?v=89977548';
import { money, pct } from './fmt.js?v=89977548';
/** @typedef {import('../types.js').Plan} Plan */

export const STALE = { balance: 35, flow: 180, other: 365 };
export const HOW =
  `Balances: every month (the check-in does it). Pay and spending: twice a year, or when ` +
  `they change. Everything else: once a year.`;
const days = (iso, now) =>
  iso ? Math.max(0, Math.floor((now - new Date(`${String(iso).slice(0, 10)}T12:00:00`).getTime()) / 864e5)) : null;

/** @param {Plan} p */
export function audit(p, data, now = new Date()) {
  const since = p.started,
    items = [];
  const add = (label, to, age, limit, sure, note = null) => {
    const state = sure === 'guess' ? 'guess' : age != null && age > limit ? 'stale' : note ? 'assumed' : 'ok';
    items.push({
      label,
      to,
      age,
      state,
      note:
        state === 'guess'
          ? 'A guess. Make it exact when you can.'
          : state === 'stale'
            ? `Last updated ${age} days ago.`
            : note,
    });
  };
  for (const s of steps(p, data, 1).filter(
    x => ['amount', 'rate'].includes(x.q.type) && typeof p.a?.[x.key] === 'number'
  ))
    add(
      s.ask,
      `q/${s.key}?from=plan`,
      days(p.when?.[s.key] ?? since, now),
      /^(p_)?(pay_amt|spend_|between_in)/.test(s.key) ? STALE.flow : STALE.other,
      p.st?.[s.key]
    );
  for (const [list, isDebt] of /** @type {[string, boolean][]} */ ([
    ['accounts', false],
    ['debts', true],
  ]))
    for (const x of (p[list] ?? []).filter(y => !GONE.includes(y.status))) {
      const kind = DEBT_KINDS[x.kind] ?? {},
        noRate = isDebt && (x.bal ?? 0) > 0 && !kind.inSpending && !x.pif && typeof x.rate !== 'number';
      add(
        `${labelOf(x)}: balance`,
        `q/${list}?from=plan`,
        days(x.at ?? since, now),
        STALE.balance,
        x.st?.bal,
        noRate ? 'The rate is a typical one for this kind of debt. Add yours.' : null
      );
    }
  // Lines on the Owe list that look unfinished or out of step with their job.
  const check = (label, note) => items.push({ label, to: 'q/debts?from=plan', age: null, state: 'assumed', note });
  for (const d of (p.debts ?? []).filter(y => !GONE.includes(y.status))) {
    if (typeof d.bal !== 'number')
      check(`${labelOf(d)}: no balance yet`, 'Added to the list, with nothing on it. Add what you owe, or remove it.');
    else if (d.kind === 'card' && d.role === 'backup' && d.bal > 0 && !d.pif)
      check(
        `${labelOf(d)}: a balance on a backup card`,
        `${money(d.bal)} on a card kept just in case. If you use it now, give it the job it does.`
      );
    if (d.promo && (d.bal ?? 0) > 0 && typeof d.after !== 'number')
      check(
        `${labelOf(d)}: the rate after the 0% ends`,
        `Not typed, so ${pct(afterRate(d), 0)} stands in. Your statement shows the real one.`
      );
  }
  const open = laterLevels(data)
    .flatMap(l => steps(p, data, l))
    .filter(s => !answered(s, p)).length;
  if (open)
    items.push({
      label: `${open} sharpening ${open === 1 ? 'question' : 'questions'} still open`,
      to: 'plan',
      age: null,
      state: 'assumed',
      note: 'The plan uses a stand-in until you answer.',
    });
  // The tax tables and limits are for one year. Past it, say so until they are updated (README: once a year).
  if (now.getFullYear() > REF.year)
    items.push({
      label: `Tax brackets and limits are for ${REF.year}`,
      to: 'plan',
      age: null,
      state: 'assumed',
      note: `The ${now.getFullYear()} numbers are not in yet. Rates and limits move a little each year.`,
    });
  // Old balances are one job, not many: the check-in refreshes them all at once.
  const old = items.filter(i => i.state === 'stale' && i.label.endsWith(': balance'));
  const order = { stale: 0, guess: 1, assumed: 2, ok: 3 };
  items.sort((a, b) => order[a.state] - order[b.state] || (b.age ?? 0) - (a.age ?? 0));
  const todo = items.filter(i => i.state !== 'ok' && !old.includes(i));
  if (old.length)
    todo.unshift({
      label: `${old.length} ${old.length === 1 ? 'balance is' : 'balances are'} over a month old`,
      to: null,
      age: null,
      state: 'stale',
      note: 'The check-in refreshes them all at once.',
    });
  return { items, ok: items.filter(i => i.state === 'ok').length, of: items.length, todo };
}

// Is this card right for me? Each check is plain: true, false, or null (something to look up yourself).
/** @param {Plan} p */
export function cardFit(p, card, lib) {
  const unit = lib.units[card.unit] ?? { v: 0.01, n: 'points' },
    bonus = Math.round((card.amt ?? 0) * unit.v),
    fee = card.fee ?? 0;
  const everyday = (spending(p).v ?? 0) - (val(p, 'spend_home') ?? 0),
    need = card.spend && card.months ? card.spend / card.months : 0,
    heavy = realDebts(p).some(isHeavy);
  const checks = [
    [
      'No high-interest debt first',
      !heavy,
      heavy ? 'Rewards are worth 1 to 5%. Card interest is 20% and up. Clear it first.' : 'Nothing at 8% or more.',
    ],
    need
      ? [
          'You reach the spending without spending more',
          everyday >= need,
          `It needs ${money(need)} a month for ${card.months} months. Your everyday spending is ` +
            `about ${money(everyday)}.`,
        ]
      : null,
    [
      'Worth more than its fee in year one',
      bonus - fee > 0 || (!fee && !bonus),
      `${money(bonus)} welcome offer${unit.cash ? '' : ` (in ${unit.n}, at a low-end value)`} ` +
        `minus the ${money(fee)} yearly fee.`,
    ],
    card.bank === lib.rule?.issuer
      ? [`${lib.rule.issuer}'s ${lib.rule.slots}/${lib.rule.months} rule`, null, `${lib.rule.words}. Count yours.`]
      : null,
    card.min && card.min !== 'none'
      ? [
          'Your credit score',
          null,
          `Usually needs ${card.min} credit ` +
            `(${card.min === 'excellent' ? lib.scoreBands.excellent : lib.scoreBands.good} and up).`,
        ]
      : null,
  ]
    .filter(Boolean)
    .map(([label, ok, note]) => ({ label, ok, note }));
  return { value: bonus - fee, bonus, fits: checks.every(c => c.ok !== false), checks };
}
