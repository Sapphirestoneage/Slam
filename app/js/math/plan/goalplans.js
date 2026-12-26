// SPDX-License-Identifier: AGPL-3.0-only
// Goals with a cost and a date, each as a monthly amount: what others cover and cash above the cushion come off first,
// and a goal waits until the heavy debt is gone. Pure.
import { val, leftOver, toPay, isHeavy, minimumOf } from '../core/picture.js?v=b047a86d';
import { ladder } from '../core/flow.js?v=b047a86d';
import { debtPlan } from '../today/moves.js?v=b047a86d';
import { monthYear, addMonths } from '../core/fmt.js?v=b047a86d';
/** @typedef {import('../../types.js').Plan} Plan */

// Level 2: one goal (a home, a wedding...) as a monthly amount.
export const GOALS = {
  home: 'a home',
  wedding: 'the wedding',
  baby: 'a baby',
  car: 'a car',
  travel: 'the trip',
  school: 'school',
  tuition: 'the kids\u2019 tuition',
  other: 'your goal',
};
const GOAL_YEARS = { y1: 1, y2: 2, y3: 3, y5: 5 };
// Every goal with a cost and a date: the one from the sharpening questions, then any added on the plan
// (p.goals: [{ id, kind, cost, when }]). Each becomes a monthly amount. fits: this goal and the ones before it
// fit in what is left over.
/** @param {Plan} p */
export function goalPlans(p, now = new Date()) {
  const left = leftOver(p).v,
    /** @type {any} */
    first = {
      id: 'goal',
      kind: p.a?.goal_kind,
      cost: val(p, 'goal_amt'),
      when: p.a?.goal_when,
      help: val(p, 'goal_help') ?? 0,
    };
  // Heavy debt comes first (Eli's rule), so a goal starts the month it is gone, with the payments that frees.
  const heavy = toPay(p).filter(isHeavy),
    done = heavy.length && left > 0 ? debtPlan(p, now).debts.filter(d => heavy.some(x => x.id === d.id)) : [],
    wait = done.length && done.every(d => d.doneAt != null) ? Math.max(...done.map(d => d.doneAt)) : 0,
    room = (left ?? 0) + (wait ? heavy.reduce((s, d) => s + minimumOf(d), 0) : 0);
  // Cash above a full cushion counts toward the first goal, then the next.
  const ld = ladder(p);
  let used = 0,
    own = !ld.hold && ld.bige.done ? Math.max(0, ld.cash - ld.buffer.have - ld.bige.need) : 0;
  return [first, ...(p.goals ?? [])]
    .filter(g => GOALS[g.kind] && g.cost != null && GOAL_YEARS[g.when])
    .map(g => {
      const months = GOAL_YEARS[g.when] * 12,
        help = Math.min(g.cost, /** @type {any} */ (g).help ?? 0),
        mine = Math.round(Math.min(own, g.cost - help)),
        starts = wait < months ? wait : 0,
        monthly = Math.ceil((g.cost - help - mine) / (months - starts) / 10) * 10;
      own -= mine;
      used += monthly;
      return {
        id: g.id,
        name: GOALS[g.kind],
        cost: g.cost,
        months,
        monthly,
        help,
        mine,
        starts,
        by: monthYear(addMonths(now, months)),
        fits: left != null && used <= room && wait < months,
      };
    });
}
// What others put toward a home (a gift from family): on the first goal or on one added later.
/** @param {Plan} p */
export const homeHelp = p =>
  /** @type {any[]} */ ([{ kind: p.a?.goal_kind, help: val(p, 'goal_help') }, ...(p.goals ?? [])])
    .filter(g => g.kind === 'home')
    .reduce((n, g) => n + /** @type {any} */ (g.help ?? 0), 0);
// The first goal (the one the plan talks about most).
/** @param {Plan} p */
export const goalPlan = (p, now = new Date()) => goalPlans(p, now)[0] ?? null;
