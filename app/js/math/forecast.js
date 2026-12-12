// SPDX-License-Identifier: AGPL-3.0-only
// The forecast: what happens, month by month, if every left-over dollar follows the path. First the hub buffer and
// little e (the cash ladder in flow.js), then the
// heavy debt, then big e, then investing. Payments freed by a debt that is gone join in. Life changes saved into the
// plan (p.stretches: a kid, a break, a move) change the months they cover. "Today's pace" (retire.js) counts only
// what already goes to retirement; this counts the whole plan. Pure.
<<<<<<< HEAD
import { RULES, RETIRE_SPEND, DEBT_KINDS } from './rules.js?v=2412c027';
=======
import { RULES, RETIRE_SPEND, DEBT_KINDS } from './rules.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
import {
  val,
  usableCash,
  littleE,
  bigE,
  leftOver,
  takeHome,
  realDebts,
  isHeavy,
  minimumOf,
  goalPlans,
  MONTHS_TO_JOB,
  couple,
  payOf,
<<<<<<< HEAD
} from './picture.js?v=2412c027';
import { ladder } from './flow.js?v=2412c027';
import { retirement, returnOf, drawOf } from './retire.js?v=2412c027';
import { debtPlan } from './moves.js?v=2412c027';
import { EFFECTS } from './sims.js?v=2412c027';
=======
} from './picture.js?v=990e79a4';
import { ladder } from './flow.js?v=990e79a4';
import { retirement, returnOf, drawOf } from './retire.js?v=990e79a4';
import { debtPlan } from './moves.js?v=990e79a4';
import { EFFECTS } from './sims.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

// Whole months from now to the first of a month written as "2027-06".
const monthsUntil = (yearMonth, now) => {
  const [y, m] = yearMonth.split('-').map(Number);
  return (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth());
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
    for (const e of EFFECTS[s.sim]?.(p, s.x) ?? []) add(monthsUntil(s.start, now), e);
  }
  // Each goal with a cost and a date is set aside each month until then.
  for (const goal of goalPlans(p, now)) add(0, { months: goal.months, spend: goal.monthly });
  // Between jobs: the pay of the next job starts when it is expected to.
  const nextPay = val(p, 'next_pay');
  if (p.a?.work === 'between' && nextPay != null) {
    add(MONTHS_TO_JOB[p.a.next_when] ?? 9, { months: null, income: nextPay - (takeHome(p).v ?? 0) });
  }
  return out;
}

/** @param {Plan} p */
export function forecast(p, now = new Date()) {
  const ret = retirement(p),
    age = val(p, 'age');
  if (ret.fi == null || age == null) return null;
  const growth = (1 + returnOf(p)) ** (1 / 12),
    left = leftOver(p).v ?? 0,
    plan = debtPlan(p, now),
    changes = timeline(p, now);
  // Each debt: the month it is gone, and the payment that is freed then. A mortgage's payment is in Home spending.
  const debts = realDebts(p)
    .filter(d => !d.pif && !(DEBT_KINDS[d.kind] ?? {}).inSpending)
    .map(d => ({
      gone: plan.debts.find(x => x.id === d.id)?.doneAt ?? Infinity,
      pay: minimumOf(d),
      heavy: isHeavy(d),
    }));
  const heavyGone = Math.max(0, ...debts.filter(d => d.heavy).map(d => d.gone));
  // A change in spending that lasts for good changes the FI number too.
  const lasting = changes.filter(e => e.to === Infinity).reduce((sum, e) => sum + (e.spend ?? 0), 0);
  const fi = ret.fi + (lasting * (RETIRE_SPEND[p.a?.ret_spend] ?? 1) * 12) / drawOf(p);
  // The cash ladder: the hub keeps its buffer (kept), and the rest (cash) is what little e and big e are counted
  // from. Spare money tops the buffer up first.
  const ld = ladder(p),
    little = littleE(p),
    big = bigE(p).v ?? 0;
  let kept = ld.buffer.have,
    cash = (usableCash(p) ?? 0) - kept,
    invested = ret.invested;
  const out = { fi, paceAge: ret.fiAge, littleAt: null, bigAt: null, fiAt: null, ages: [], vals: [] };
  const lastMonth = Math.min(RULES.maxMonths, Math.round((90 - age) * 12));
  for (let m = 0; m <= lastMonth; m += 1) {
    if (out.littleAt == null && cash >= little) out.littleAt = m;
    if (out.bigAt == null && cash >= big) out.bigAt = m;
    if (out.fiAt == null && invested >= fi) out.fiAt = m;
    if (m % 12 === 0) {
      out.ages.push(Math.floor(age) + m / 12);
      out.vals.push(Math.round(invested));
    }
    let free = left + debts.filter(d => d.gone <= m).reduce((sum, d) => sum + d.pay, 0),
      toRetirement = ret.monthly,
      paused = false;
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
  // A partner who keeps working after you stop (5 or 10 more years): you can stop sooner. The pile has to cover
  // only what their take-home does not for those years, and still grow to the FI number by the end of them.
  const years = couple(p) ? ({ y5: 5, y10: 10 }[p.a?.p_stop] ?? 0) : 0;
  if (years) {
    const R = returnOf(p),
      G = (1 + R) ** years,
      theirs = (payOf(p, 'p_').v ?? 0) * 12,
      draw = Math.max(0, fi * drawOf(p) - theirs),
      target = (fi + (R ? (draw * (G - 1)) / R : draw * years)) / G,
      i = out.vals.findIndex(v => v >= target);
    out.solo = { years, theirs, target, age: i < 0 ? null : out.ages[i] };
  }
  return out;
}
