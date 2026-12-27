// SPDX-License-Identifier: AGPL-3.0-only
// The forecast: what happens, month by month, if every left-over dollar follows the path. First the hub buffer and
// little e (the cash ladder in flow.js), then the
// heavy debt, then big e, then investing. Payments freed by a debt that is gone join in. Life changes saved into the
// plan (p.stretches: a kid, a break, a move) change the months they cover. "Today's pace" (retire.js) counts only
// what already goes to retirement; this counts the whole plan. Pure.
import { RULES, RETIRE_SPEND, DEBT_KINDS } from './rules.js?v=5f77c53c';
import {
  val,
  usableCash,
  littleE,
  bigE,
  leftOver,
  takeHome,
  toPay,
  isHeavy,
  minimumOf,
  MONTHS_TO_JOB,
  couple,
  payOf,
} from './picture.js?v=5f77c53c';
import { goalPlans, afterGoals, goalPile, stopAge, wayOf } from './goalplans.js?v=5f77c53c';
import { ladder } from './flow.js?v=5f77c53c';
import { basics, monthsTo } from './retire.js?v=5f77c53c';
import { healthPlan, healthPile } from './after.js?v=5f77c53c';
import { debtPlan } from './moves.js?v=5f77c53c';
import { EFFECTS } from './sims.js?v=5f77c53c';
import { moveOut } from './edges.js?v=5f77c53c';
import { sources, monthly, withoutExtra, isExtra, tempLeft } from './income.js?v=5f77c53c';
/** @typedef {import('../types.js').Plan} Plan */

// Whole months from now to the first of a month written as "2027-06".
export const monthsUntil = (yearMonth, now) => {
  const [y, m] = String(yearMonth).split('-').map(Number);
  return m ? (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()) : 0; // a start that is no month counts as now
};
export const monthOf = (now, monthsAhead) => {
  const d = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// Everything that changes the months ahead, as one list: { from, to, income, spend, invest, once, pause }.
// from and to are months from now; to is Infinity when the change is for good.
/** @param {Plan} p */
export function timeline(p, now = new Date()) {
  const out = [];
  const add = (start, e) => {
    const from = start + (e.after ?? 0);
    out.push({ ...e, from, to: e.months == null ? Infinity : from + e.months });
  };
  for (const s of p.stretches ?? []) {
    // life: the name of the saved change, so the three states of a number (math/states.js) can tell it from the rest.
    // The way picked on the map (Lean, Usual, Comfortable) is a share of what the change costs, never of what it
    // brings in.
    const k = wayOf(p, s.id).share,
      cost = v => (v > 0 ? v * k : v);
    for (const e of EFFECTS[s.sim]?.(p, s.x) ?? []) {
      const sized = { ...e, ...(e.once ? { once: cost(e.once) } : {}), ...(e.spend ? { spend: cost(e.spend) } : {}) };
      add(monthsUntil(s.start, now), { ...sized, id: s.id, life: s.title ?? 'A life change' });
    }
  }
  // Each goal with a cost and a date is set aside each month until then.
  // It starts once the heavy debt is gone. The cash it already has leaves on the day it is spent.
  for (const goal of goalPlans(p, now)) {
    add(goal.starts, { months: goal.months - goal.starts, spend: goal.monthly });
    if (goal.mine) add(goal.months, { months: 0, once: goal.mine });
  }
  // Between jobs: the pay of the next job starts when it is expected to, in place of the income that lasts.
  const nextPay = val(p, 'next_pay'),
    job = p.a?.work === 'between' && nextPay != null ? (MONTHS_TO_JOB[p.a.next_when] ?? 9) : Infinity;
  if (job < Infinity) add(job, { months: null, income: nextPay - (takeHome(withoutExtra(p)).v ?? 0) });
  // Moving out of a home that costs nothing: the rent starts then. counted: the FI number already has it.
  const move = moveOut(p);
  if (move?.more) add(move.months, { months: null, spend: move.more, counted: true });
  // Temporary money (school money, unemployment, a gig that ends) stops the month it ends, whatever was said about
  // where it goes; unemployment stops when the next job starts, if that is sooner. Spent while it lasts, it never
  // reaches the plan.
  for (const s of sources(p).filter(x => isExtra(x) && monthly(x) > 0)) {
    const end = s.goes === 'spend' ? 0 : Math.min(tempLeft(s, now), s.kind === 'unemp' ? job : Infinity);
    add(end, { months: null, income: -monthly(s) });
  }
  return out;
}

// Net worth m months on: today's, plus what cash and investments grow by (forecast's liquid), plus what the debts come
// down by (debtPlan's owed). The one sum behind the marks on the life line, the call page and the three states.
export const worthAt = (nw, { liquid }, owed, m) =>
  nw + liquid[Math.min(m, liquid.length - 1)] - liquid[0] + owed[0] - owed[Math.min(m, owed.length - 1)];

/** @param {Plan} p */
export function forecast(p, now = new Date()) {
  const ret = basics(p);
  if (!ret) return null;
  const { age, R, W } = ret,
    growth = (1 + R) ** (1 / 12),
    left = leftOver(p).v ?? 0,
    plan = debtPlan(p, now),
    changes = timeline(p, now);
  // Each debt: the month it is gone, and the payment that is freed then. A mortgage's payment is in Home spending.
  const debts = toPay(p)
    .filter(d => !d.pif && !(DEBT_KINDS[d.kind] ?? {}).inSpending)
    .map(d => ({
      gone: plan.debts.find(x => x.id === d.id)?.doneAt ?? Infinity,
      pay: minimumOf(d),
      heavy: isHeavy(d),
    }));
  const heavyGone = Math.max(0, ...debts.filter(d => d.heavy).map(d => d.gone));
  // A change in spending that lasts for good changes the FI number too.
  const lasting = changes.filter(e => e.to === Infinity && !e.counted).reduce((sum, e) => sum + (e.spend ?? 0), 0);
  // The FI number for stopping m months from now: everyday life, plus health and insurance for someone who stops
  // then (the part for Medicare marked down to that day, and your own cover from that day to 65).
  const more = (lasting * (RETIRE_SPEND[p.a?.ret_spend] ?? 1) * 12) / W,
    everyday = (ret.s * 12) / W,
    health = healthPlan(p, { draw: W, grow: R, from: age }),
    // Goals after work stops are paid from the retirement money, so the number holds them too (math/goalplans.js).
    later = afterGoals(p),
    fiFor = m => Math.max(0, everyday + more + health(m).v + goalPile(later, age + m / 12, R));
  // The cash ladder: the hub keeps its buffer (kept), and the rest (cash) is what little e and big e are counted
  // from. Spare money tops the buffer up first.
  const ld = ladder(p),
    little = littleE(p),
    big = bigE(p).v ?? 0;
  let kept = ld.buffer.have,
    cash = (usableCash(p) ?? 0) - kept,
    invested = ret.invested;
  // liquid: cash and investments together at the start of each month, for the net worth marks (math/life.js).
  const out = {
    fi: null,
    more: 0,
    goals: 0,
    paceAge: null,
    littleAt: null,
    bigAt: null,
    fiAt: null,
    ages: [],
    vals: [],
    liquid: [],
  };
  const lastMonth = Math.min(RULES.maxMonths, Math.round((90 - age) * 12));
  for (let m = 0; m <= lastMonth; m += 1) {
    if (out.littleAt == null && cash >= little) out.littleAt = m;
    if (out.bigAt == null && cash >= big) out.bigAt = m;
    if (out.fiAt == null && invested >= fiFor(m)) out.fiAt = m;
    out.liquid.push(kept + cash + invested);
    if (m % 12 === 0) {
      out.ages.push(Math.floor(age) + m / 12);
      out.vals.push(Math.round(invested));
    }
    let free = left + debts.filter(d => d.gone <= m).reduce((sum, d) => sum + d.pay, 0),
      toRetirement = ret.monthly,
      paused = false;
    // A goal after work stops leaves savings at its age, whether or not work has stopped by then.
    for (const g of later)
      for (let k = 0; k < g.years; k += 1) if (Math.round((g.age + k - age) * 12) === m) cash -= g.net;
    for (const e of changes) {
      if (e.once && e.from === m) cash -= e.once;
      if (m < e.from || m >= e.to) continue;
      free += (e.income ?? 0) - (e.spend ?? 0);
      toRetirement += e.invest ?? 0;
      paused ||= !!e.pause;
    }
    // Where this month's free money goes, in the order of the path. A shortfall comes out of cash, then investments.
    if (free < 0) cash += free;
    else if (kept < ld.buffer.need) {
      const top = Math.min(free, ld.buffer.need - kept);
      kept += top;
      cash += free - top;
    } else if (cash < little) cash += free;
    else if (m < heavyGone)
      free = 0; // to the heavy debt: already counted in the payoff plan
    else if (cash < big) cash += free;
    else invested += free;
    // Short: the hub's buffer goes next, then investments.
    if (cash < 0 && kept > 0) {
      const from = Math.min(kept, -cash);
      kept -= from;
      cash += from;
    }
    if (cash < 0) {
      invested += cash;
      cash = 0;
    }
    invested = Math.max(0, invested) * growth + (paused ? 0 : toRetirement);
  }
  out.fiAge = out.fiAt == null ? null : age + out.fiAt / 12;
  // The one total: the number for the age the plan gets there. A plan that does not get there in view is counted as
  // stopping at 65 or later: no cover before Medicare, no markdown.
  out.hp = healthPile(p, { draw: W, grow: R, at: out.fiAge ?? Math.max(age, RULES.medicareAge) });
  // more: what lasting life changes add. goals: what the goals after work stops add (for a plan with no age in
  // view, as if work stopped at the age the person picked).
  out.more = more;
  out.goals = goalPile(later, out.fiAge ?? stopAge(p), R);
  const fi = Math.max(0, everyday + more + out.hp.v + out.goals),
    pace = monthsTo(ret.invested, ret.monthly, fi - more, R);
  out.fi = fi;
  out.paceAge = pace == null ? null : age + pace / 12;
  // A partner who keeps working after you stop (5 or 10 more years): you can stop sooner. The pile has to cover
  // only what their take-home does not for those years, and still grow to the FI number by the end of them.
  const years = couple(p) ? ({ y5: 5, y10: 10 }[p.a?.p_stop] ?? 0) : 0;
  if (years) {
    const G = (1 + R) ** years,
      theirs = (payOf(p, 'p_').v ?? 0) * 12,
      // While they work the pile covers everyday spending only: the health part of the FI number is for later.
      draw = Math.max(0, (fi - out.hp.v) * W - theirs),
      target = (fi + (R ? (draw * (G - 1)) / R : draw * years)) / G,
      i = out.vals.findIndex(v => v >= target);
    out.solo = { years, theirs, target, age: i < 0 ? null : out.ages[i] };
  }
  return out;
}
