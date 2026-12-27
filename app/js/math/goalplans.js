// SPDX-License-Identifier: AGPL-3.0-only
// Goals with a cost and a date, each as a monthly amount: what others cover and cash above the cushion come off first,
// and a goal waits until the heavy debt is gone. Pure.
import { val, leftOver, toPay, isHeavy, minimumOf } from './picture.js?v=ae7b4221';
import { ladder } from './flow.js?v=ae7b4221';
import { debtPlan } from './moves.js?v=ae7b4221';
import { monthYear, addMonths, money } from './fmt.js?v=ae7b4221';
/** @typedef {import('../types.js').Plan} Plan */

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

// The goal calendar (BL.9): month by month, what to set aside for which goal, what is saved so far, and the month each goal
// is paid. Each goal's last month is smaller when its monthly amount was rounded up, so what is saved never passes the cost.
/** @param {Plan} p */
export function goalMonths(p, now = new Date()) {
  const goals = goalPlans(p, now),
    end = Math.max(0, ...goals.map(g => g.months)),
    got = goals.map(g => g.mine + g.help),
    rows = [];
  for (let i = 0; i <= end; i += 1) {
    const at = addMonths(now, i),
      parts = [];
    goals.forEach((g, k) => {
      const put = i >= g.starts && i < g.months ? Math.min(g.monthly, g.cost - got[k]) : 0;
      if (put > 0) parts.push({ name: g.name, amt: put });
      got[k] += put;
    });
    const due = goals.filter(g => g.months === i),
      saved = goals.reduce((s, g, k) => s + (g.months > i ? got[k] : 0), 0);
    rows.push({
      month: monthYear(at),
      total: parts.reduce((s, x) => s + x.amt, 0),
      what: [
        ...parts.map(x => `${money(x.amt)} for ${x.name}`),
        ...due.map(g => `${g.name[0].toUpperCase()}${g.name.slice(1)}: ${money(g.cost)} is due`),
      ].join('. '),
      due: due.length > 0,
      saved,
    });
  }
  return {
    // A page is twelve months; the last page holds what is left.
    pages: Array.from({ length: Math.ceil(rows.length / 12) }, (_, i) => rows.slice(i * 12, i * 12 + 12)),
    how:
      'Each goal: its cost, less what others cover and what you already have, over the months until its date, rounded up to ' +
      '$10. High-interest debt goes first, so a goal starts the month that debt is gone. A goal due ' +
      'before that is counted from now, and its date or cost may need to move. Close, not exact: a goal\u2019s date is ' +
      'the year you tapped, counted from today.',
  };
}
