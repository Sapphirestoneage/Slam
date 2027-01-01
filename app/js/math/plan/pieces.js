// SPDX-License-Identifier: AGPL-3.0-only
// What a planner asks for: the checklist of pieces behind the one-page plan (math/plan/onepage.js), each with the question
// that adds it. Pure.
import {
  val,
  takeHome,
  bucket,
  realDebts,
  blankDebts,
  listed,
  SPEND_KEYS,
  rateAssumed,
  rateOf,
} from '../core/picture.js?v=3f1b98be';
import { everyGoal } from './goalplans.js?v=3f1b98be';
import { unnamed } from '../today/gaps.js?v=3f1b98be';
import { isRetired } from '../core/income.js?v=3f1b98be';
import { GONE } from '../core/rules.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

const counts = p => [].concat(p.a?.dependents ?? []).some(x => !['none', 'pet'].includes(x));

// Each piece: is it in (true), is it still to find out (false), and the question that adds it. A piece that does not
// apply to this person is not on the list.
/** @param {Plan} p */
export function pieces(p) {
  const a = p.a ?? {},
    earning = ['job', 'gigs', 'self'].includes(a.work),
    retired = isRetired(p),
    told = k => a[k] !== undefined && a[k] !== null && !['unsure', 'idk'].includes(a[k]),
    debts = realDebts(p).filter(d => !d.pif),
    has = (p.accounts ?? []).filter(x => !GONE.includes(x.status)),
    split = SPEND_KEYS.every(k => val(p, k) != null) && unnamed(p) < 100;
  return [
    ['Money in', takeHome(p).v != null, a.pay_amt == null && earning ? 'pay_amt' : 'sources'],
    earning && a.work !== 'job' ? ['Taxes on your own pay', told('tax_aside'), 'tax_aside'] : null,
    ['Spending, by group', split, SPEND_KEYS.find(k => val(p, k) == null) ?? 'actual'],
    ['Costs that come once a year', told('yearly'), 'yearly'],
    debts.length || blankDebts(p).length || !listed(p, 'debts')
      ? [
          'Each debt, with its rate',
          // A debt on the list with no balance yet keeps this piece open.
          listed(p, 'debts') &&
            !blankDebts(p).length &&
            debts.every(d => !d.rough && (!rateAssumed(d) || rateOf(d) === 0)),
          'debts',
        ]
      : null,
    [
      'Each account and its balance',
      listed(p, 'accounts') && has.every(x => typeof x.bal === 'number' && !x.rough),
      'accounts',
    ],
    a.work === 'job' ? ['Match at work', told('match'), 'match'] : null,
    ['Health insurance', told('health'), 'health'],
    counts(p) && !retired
      ? ['Life insurance', a.life === 'no' || val(p, 'life_amt') != null, a.life ? 'life_amt' : 'life']
      : null,
    earning ? ['Pay if you cannot work', told('disability'), 'disability'] : null,
    bucket(p, 'retire') > 0 ? ['Who gets your accounts', told('benef'), 'benef'] : null,
    ['Will', told('will'), 'will'],
    ['Someone to decide for you', told('proxy'), 'proxy'],
    [
      'Big goals ahead',
      a.goal_kind === 'none' || everyGoal(p).length > 0,
      a.goal_kind ? (a.goal_amt == null ? 'goal_amt' : 'goal_when') : 'goal_kind',
    ],
    retired ? null : ['When work is optional', told('retire_age'), 'retire_age'],
    retired ? null : ['A pension', a.pension != null, 'pension'],
    ['How you file, and your state', !!a.filing && !!a.state, a.filing ? 'state' : 'filing'],
  ]
    .filter(Boolean)
    .map(([label, ok, to]) => ({ label, ok: !!ok, to: to === 'actual' ? to : `q/${to}?from=onepage` }));
}
