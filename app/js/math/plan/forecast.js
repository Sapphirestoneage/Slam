// SPDX-License-Identifier: AGPL-3.0-only
// The forecast: what happens, month by month, if every left-over dollar follows the path. First the hub buffer and
// little e (the cash ladder in flow.js), then the
// heavy debt, then big e, then investing. Payments freed by a debt that is gone join in. Life changes saved into the
// plan (p.stretches: a kid, a break, a move) change the months they cover. "Today's pace" (retire.js) counts only
// what already goes to retirement; this counts the whole plan. Pure.
import { RULES, RETIRE_SPEND, DEBT_KINDS } from '../core/rules.js?v=3f1b98be';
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
  bucket,
} from '../core/picture.js?v=3f1b98be';
import { goalPlans, afterGoals, goalPile, stopAge, wayOf } from './goalplans.js?v=3f1b98be';
import { ladder } from '../core/flow.js?v=3f1b98be';
import { basics, monthsTo, returnOf } from '../retire/retire.js?v=3f1b98be';
import { healthPlan, healthPile } from '../retire/after.js?v=3f1b98be';
import { debtPlan } from '../today/moves.js?v=3f1b98be';
import { EFFECTS } from '../whatif/sims.js?v=3f1b98be';
import { moveOut } from '../core/edges.js?v=3f1b98be';
import { sources, monthly, withoutExtra, isExtra, tempLeft } from '../core/income.js?v=3f1b98be';
import { forWork } from '../whatif/timeoff.js?v=3f1b98be';
import { gapFirst } from '../core/waits.js?v=3f1b98be';
import { money, addMonths, monthYear } from '../core/fmt.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

// Whole months from now to the first of a month written as "2027-06".
export const monthsUntil = (yearMonth, now) => {
  const [y, m] = String(yearMonth).split('-').map(Number);
  return m ? (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()) : 0; // a start that is no month counts as now
};
export const monthOf = (now, monthsAhead) => {
  const d = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// A saved life change that is the move out of a free home. The title: a plan saved before Jan 1 2027 has no `takes`.
const isMoveOut = s => s.takes === 'move_out' || (s.sim === 'event' && s.title === 'Moving out on your own');
const span = (start, e) => {
  const from = start + (e.after ?? 0);
  return { ...e, from, to: e.months == null ? Infinity : from + e.months };
};
// Everything but the goals before work stops that changes the months ahead: life changes (time off, a move, a child), the
// next job, the rent after a free home, money that ends, and goals after work stops. The debts and the goals are planned
// around this one list (debt.js, goalplans.js), and timeline adds the goals to it.
/** @param {Plan} p */
export function lifeChanges(p, now = new Date()) {
  const out = [],
    add = (start, e) => out.push(span(start, e)),
    // The same move said two ways: in the answers ("I will move out in a year") and as a life change added on What
    // if ("Moving out on your own"). The added change takes the place of the one from the answers: its month and
    // its rent are the ones in the forecast, one time. counted: the FI number already has the rent (fi.js).
    move = moveOut(p),
    added = move?.more ? (p.stretches ?? []).filter(isMoveOut) : [];
  for (const s of p.stretches ?? []) {
    // life: the name of the saved change, so the three states of a number (math/plan/states.js) can tell it from the rest.
    // The way picked on the map (Lean, Usual, Comfortable) is a share of what the change costs, never of what it
    // brings in.
    const k = wayOf(p, s.id).share,
      cost = v => (v > 0 ? v * k : v);
    for (const e of EFFECTS[s.sim]?.(p, s.x) ?? []) {
      const sized = { ...e, ...(e.once ? { once: cost(e.once) } : {}), ...(e.spend ? { spend: cost(e.spend) } : {}) },
        rent = added.includes(s) && e.months == null && e.spend > 0 ? { counted: true } : {};
      add(monthsUntil(s.start, now), { ...sized, ...rent, id: s.id, life: s.title ?? 'A life change' });
    }
  }
  // Between jobs: the pay of the next job starts when it is expected to, in place of the income that lasts.
  const nextPay = val(p, 'next_pay'),
    job = p.a?.work === 'between' && nextPay != null ? (MONTHS_TO_JOB[p.a.next_when] ?? 9) : Infinity;
  if (job < Infinity) add(job, { months: null, income: nextPay - (takeHome(withoutExtra(p)).v ?? 0) });
  // Moving out of a home that costs nothing: the rent starts then. counted: the FI number already has it.
  if (move?.more && !added.length) add(move.months, { months: null, spend: move.more, counted: true });
  // Temporary money (school money, unemployment, a gig that ends) stops the month it ends, whatever was said about
  // where it goes; unemployment stops when the next job starts, if that is sooner. Spent while it lasts, it never
  // reaches the plan.
  const offs = out.filter(e => e.pause);
  for (const s of sources(p).filter(x => isExtra(x) && monthly(x) > 0)) {
    const end = s.goes === 'spend' ? 0 : Math.min(tempLeft(s, now), s.kind === 'unemp' ? job : Infinity);
    add(end, { months: null, income: -monthly(s) });
    // Time off stops it too (timeoff.js): in the months where it had ended anyway it is taken off once, not twice.
    for (const e of offs.filter(
      x => end < x.to && forWork(s) && stopsPay([x.pause], s.who === 'partner' ? 'p_' : '')
    )) {
      const from = Math.max(end, e.from);
      add(from, { months: e.to - from, income: monthly(s) });
    }
  }
  // A goal after work stops leaves savings at its age, whether or not work has stopped by then.
  const age = val(p, 'age') ?? 0;
  for (const g of afterGoals(p))
    for (let k = 0; k < g.years; k += 1) add(Math.round((g.age + k - age) * 12), { months: 0, once: g.net });
  return out;
}

const pot = p => (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0);
// Whose pay stops. pauses: 'me', 'partner' or 'both' for each break in force (sims.js EFFECTS); pre: '' or 'p_'.
const stopsPay = (pauses, pre) => pauses.some(w => w === 'both' || (w === 'partner') === (pre === 'p_'));
// What goes into retirement a month, with the match on it, out of the pay that still comes in.
const PUTS = ['retire_monthly', 'match_amt'];
/** @param {Plan} p */
export const putsIn = (p, pauses = []) =>
  (couple(p) ? ['', 'p_'] : [''])
    .filter(pre => !stopsPay(pauses, pre))
    .reduce((s, pre) => s + PUTS.reduce((t, k) => t + (val(p, pre + k) ?? 0), 0), 0);

// Time off, `m` months from now: the plan as that month stands (without the pay that stopped, and what is saved out of it),
// and the month pay is back. null in a month with every pay. The cards about this month read it, so none moves money out of
// a paycheck that does not come. stops(pre): does that pay stop? With two incomes the other one still lands. lost: the pay
// that does not come. out: what goes out. short: the part of it this month's pay does not cover (0: the other pay does).
// held: the part of that which cash, then investments, carry until pay is back.
/** @param {Plan} p */
export function timeOff(p, now = new Date(), m = 0) {
  const on = lifeChanges(p, now).filter(e => e.pause && e.from <= m && m < e.to),
    t = takeHome(p).v;
  if (!on.length || !t) return null; // nothing that comes in has stopped
  const months = Math.max(...on.map(e => e.to)),
    when = addMonths(now, months),
    back = monthYear(when),
    pauses = on.map(e => e.pause),
    lost = Math.min(
      t,
      on.reduce((s, e) => s - e.income, 0)
    ),
    none = ['', 'p_'].filter(pre => stopsPay(pauses, pre)).flatMap(pre => PUTS.map(k => [pre + k, 0])),
    say = lost < t ? `Only ${money(t - lost)} a month comes in until ${back}` : `No pay comes in until ${back}`,
    plan = { ...p, a: { ...p.a, ...Object.fromEntries(none), adj_in: (p.a.adj_in ?? 0) - lost, adj_say: say } },
    left = leftOver(plan).v ?? 0,
    short = Math.max(0, -left),
    have = (usableCash(p) ?? 0) + pot(p);
  return {
    ...{ months, when, back, plan, pauses, lost, short, say, out: t - lost - left },
    held: Math.min(short, have / (months - m)),
    stops: pre => stopsPay(pauses, pre),
  };
}
// The plan as this month stands: what comes in now and what is left of it.
/** @param {Plan} p */
export const thisMonth = (p, now = new Date()) => timeOff(p, now)?.plan ?? p;

// The whole list, goals included: { from, to, income, spend, invest, once, pause, goal }. from and to are months from now;
// to is Infinity when the change is for good.
/** @param {Plan} p */
export function timeline(p, now = new Date()) {
  const out = lifeChanges(p, now);
  // Each goal with a cost and a date: what the goal calendar sets aside, month by month (goalplans.js). The cash it
  // already has leaves on the day it is spent.
  for (const goal of goalPlans(p, now)) {
    for (const [from, to, spend] of goal.runs) out.push({ from, to, spend, goal: true });
    if (goal.mine && goal.at != null) out.push({ from: goal.at, to: goal.at, once: goal.mine });
  }
  return out;
}

// Net worth m months on: today's, plus what cash and investments grow by (forecast's liquid), plus what the debts come
// down by (debtPlan's owed). The one sum behind the marks on the life line, the call page and the three states.
export const worthAt = (nw, { liquid }, owed, m) =>
  nw + liquid[Math.min(m, liquid.length - 1)] - liquid[0] + owed[0] - owed[Math.min(m, owed.length - 1)];

// The debts whose payment is freed once they are gone: [the month it is gone, the payment, heavy]. A mortgage's payment
// is in Home spending.
export const freed = (p, plan) =>
  toPay(p)
    .filter(d => !d.pif && !(DEBT_KINDS[d.kind] ?? {}).inSpending)
    .map(d => ({
      gone: plan.debts.find(x => x.id === d.id)?.doneAt ?? Infinity,
      pay: minimumOf(d),
      heavy: isHeavy(d),
    }));

// The one walk through the months that every date reads: the debts (debt.js), the goals (goalplans.js) and the forecast
// below. Each month's free money goes, in order, to money that had to be found or borrowed (owed), the hub's month of
// bills, the starter emergency fund, high-interest debt (until heavyGone), the goals, the full emergency fund, then
// investing. A shortfall comes out of cash, then investments; what is still missing has to be found, and is paid back
// first (with no interest counted). open: each month's free money once the starter fund is full. each: called at the
// start of a month with the money as it stands then.
/** @param {Plan} p */
export function walk(p, { changes, debts = [], heavyGone = 0, months = RULES.maxMonths, each = null }) {
  const left = leftOver(p).v,
    ld = ladder(p),
    little = littleE(p),
    big = bigE(p).v ?? 0,
    growth = (1 + returnOf(p)) ** (1 / 12),
    monthly = putsIn(p) + (p.a?.adj_invest ?? 0),
    s = {
      kept: ld.buffer.have,
      cash: (usableCash(p) ?? 0) - ld.buffer.have,
      invested: pot(p),
      owed: p.a?.adj_owed ?? 0,
    },
    out = { open: [], cash: [], missing: s.owed };
  // A shortfall of cash: the hub's month of bills, then investments, then what has to be found.
  const cover = () => {
    for (const k of ['kept', 'invested']) {
      const from = Math.min(s[k], Math.max(0, -s.cash));
      s[k] -= from;
      s.cash += from;
    }
    if (s.cash < 0) {
      s.owed -= s.cash;
      s.cash = 0;
    }
    out.missing = Math.max(out.missing, s.owed);
  };
  for (let m = 0; m < months; m += 1) {
    each?.(m, s);
    let free = (left ?? 0) + debts.filter(d => d.gone <= m).reduce((sum, d) => sum + d.pay, 0),
      put = monthly,
      aside = 0;
    const pauses = [];
    for (const e of changes) {
      if (e.once && e.from === m) s.cash -= e.once;
      if (m < e.from || m >= e.to) continue;
      if (e.goal) aside += e.spend;
      else free += (e.income ?? 0) - (e.spend ?? 0);
      put += e.invest ?? 0;
      if (e.pause) pauses.push(e.pause);
    }
    const pay = (k, most) => {
      const v = Math.max(0, Math.min(free, most));
      s[k] += k === 'owed' ? -v : v;
      free -= v;
    };
    if (free < 0) {
      s.cash += free;
      free = 0;
    }
    pay('owed', s.owed);
    if (s.kept < ld.buffer.need || s.cash < little) {
      pay('kept', ld.buffer.need - s.kept);
      pay('cash', Infinity);
    }
    out.open.push(left == null ? 0 : free);
    // To the heavy debt: already counted in the payoff plan.
    if (m < heavyGone) free = 0;
    else {
      free -= aside;
      if (s.cash < big || free < 0) s.cash += free;
      else s.invested += free;
    }
    cover();
    out.cash.push(s.cash);
    // With no pay nothing goes in; with one of two pays stopped, the other one's saving goes on.
    if (pauses.length) put = ['', 'p_'].every(pre => stopsPay(pauses, pre)) ? 0 : put - putsIn(p) + putsIn(p, pauses);
    s.invested = s.invested * growth + put;
  }
  return out;
}

/** @param {Plan} p */
export function forecast(p, now = new Date()) {
  const ret = basics(p);
  if (!ret) return null;
  const { age, R, W } = ret,
    plan = debtPlan(p, now),
    changes = timeline(p, now),
    debts = freed(p, plan);
  const heavyGone = Math.max(0, ...debts.filter(d => d.heavy).map(d => d.gone));
  // A change in spending that lasts for good changes the FI number too.
  const lasting = changes.filter(e => e.to === Infinity && !e.counted).reduce((sum, e) => sum + (e.spend ?? 0), 0);
  // The FI number for stopping m months from now: everyday life, plus health and insurance for someone who stops
  // then (the part for Medicare marked down to that day, and your own cover from that day to 65).
  const more = (lasting * (RETIRE_SPEND[p.a?.ret_spend] ?? 1) * 12) / W,
    everyday = (ret.s * 12) / W,
    health = healthPlan(p, { draw: W, grow: R, from: age }),
    // Goals after work stops are paid from the retirement money, so the number holds them too (math/plan/goalplans.js).
    later = afterGoals(p),
    fiFor = m => Math.max(0, everyday + more + health(m).v + goalPile(later, age + m / 12, R));
  const little = littleE(p),
    big = bigE(p).v ?? 0;
  // liquid: cash and investments together at the start of each month, for the net worth marks (math/plan/life.js). inv: what is
  // invested at the start of each month, less any money still to be paid back. missing: the most that has to be found
  // or borrowed along the way.
  /** @type {any} */
  const out = {
    ...{ fi: null, more: 0, goals: 0, paceAge: null, littleAt: null, bigAt: null, fiAt: null },
    ...{ ages: [], vals: [], liquid: [], inv: [], missing: 0 },
  };
  const lastMonth = Math.min(RULES.maxMonths, Math.round((90 - age) * 12));
  out.missing = walk(p, {
    ...{ changes, debts, heavyGone, months: lastMonth + 1 },
    each(m, s) {
      if (out.littleAt == null && !s.owed && s.cash >= little) out.littleAt = m;
      if (out.bigAt == null && !s.owed && s.cash >= big) out.bigAt = m;
      if (out.fiAt == null && !s.owed && s.invested >= fiFor(m)) out.fiAt = m;
      out.liquid.push(s.kept + s.cash + s.invested - s.owed);
      out.inv.push(s.invested - s.owed);
      if (m % 12 === 0) {
        out.ages.push(Math.floor(age) + m / 12);
        out.vals.push(Math.round(s.invested));
      }
    },
  }).missing;
  // A month that is short closes its gap first, so no fund and no age has a date yet (waits.js).
  const gap = gapFirst(p, now);
  if (gap) Object.assign(out, { littleAt: null, bigAt: null, fiAt: null });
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
  out.paceAge = pace == null || gap ? null : age + pace / 12;
  // A partner who keeps working after you stop (5 or 10 more years): you can stop sooner. The pile has to cover
  // only what their take-home does not for those years, and still grow to the FI number by the end of them.
  const years = couple(p) && !gap ? ({ y5: 5, y10: 10 }[p.a?.p_stop] ?? 0) : 0;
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
