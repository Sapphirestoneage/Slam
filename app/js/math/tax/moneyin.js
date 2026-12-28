// SPDX-License-Identifier: AGPL-3.0-only
// What comes in over a year, sorted by how it is taxed. Pay from work (wages, gigs) has Social Security and
// Medicare tax on it and is kept here as take-home. Unemployment, a stipend and "something else" are taxed as income with no
// payroll tax (IRS Publication 525). Social Security is taxed by its own rule (Publication 915). Family help and a
// scholarship are not income at all. Pure.
import {  takeHome, payOf, couple, spending } from '../core/picture.js?v=fdb502f6';
import { sources, monthly, isRetired, MONTHS_FOR } from '../core/income.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

const isFree = s => s.kind === 'family' || (s.kind === 'school' && s.sub === 'grant');
// A fellowship or stipend is income, with no payroll tax (IRS Publication 970). Work-study and an assistantship are pay.
const isPlain = s => s.kind === 'other' || (s.kind === 'school' && !['grant', 'workstudy', 'assist'].includes(s.sub));

// pay: take-home from work, a year. taxed: income with no payroll tax. benefits: Social Security. free: not taxed.
// drawn: what a retired household takes from pre-tax savings. month: a month of everything but pay, while it lasts.
/** @param {Plan} p @param {boolean} [next] next year, when unemployment has run out */
export function moneyIn(p, next = false) {
  const x = p.taxx ?? {},
    all = sources(p).filter(s => (monthly(s) ?? 0) > 0),
    sum = (list, times = _ => 12) => list.reduce((n, s) => n + monthly(s) * times(s), 0),
    home = (takeHome(p).v ?? 0) * 12,
    gifts = all.filter(isFree),
    lost = all.filter(s => s.kind === 'unemp'),
    unemp = sum(lost, s => (next ? 0 : (MONTHS_FOR[s.ends] ?? 12))),
    free = sum(gifts);
  if (isRetired(p)) {
    // Work still in the house (a partner's pay, a gig) is pay. The rest counts as Social Security until Tax view says
    // how much of it is a pension, and savings cover what spending needs beyond it.
    const lines = ((payOf(p, '').v ?? 0) + (couple(p) ? (payOf(p, 'p_').v ?? 0) : 0)) * 12,
      work = all.filter(s => ['job', 'gig', 'biz'].includes(s.kind)),
      pay = Math.min(home, Math.max(0, lines - sum(all)) + sum(work)),
      life = Math.max(0, home - pay - free - sum(lost)),
      benefits = x.benefits ?? life,
      pension = x.pension ?? 0,
      need = (spending(p).v ?? 0) * 12,
      drawn = x.withdrawals ?? Math.max(0, need - pay - free - benefits - pension);
    return { pay, unemp, taxed: unemp + pension, pension, benefits, free, drawn, month: (home - pay) / 12 };
  }
  const life = all.filter(s => s.kind === 'life'),
    other = all.filter(isPlain),
    rest = sum(gifts) + sum(lost) + sum(life) + sum(other),
    taxed = unemp + sum(other);
  return {
    pay: Math.max(0, home - rest),
    unemp,
    taxed,
    pension: 0,
    benefits: sum(life),
    free,
    drawn: 0,
    month: rest / 12,
  };
}
