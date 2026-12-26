// SPDX-License-Identifier: AGPL-3.0-only
// Three states for every main number (SLAM-VISION-1, part 1). Now: the saved answers, today, with no life change
// counted. Planned: the same math once the saved life changes (p.stretches) are in. Could be: the same math with the
// open Sim (the first of p.scen that holds something) on top. Nothing new is worked out here: each state is a copy
// of the plan handed to the math the screens already show. A number that waits for an answer waits in all three.
// The date: a monthly number (income, spending, what is left, the emergency fund, the debt date, a goal) is read
// for the month the last life change has begun, so the month is compared like with like, in today's dollars. The
// retirement number comes from the whole plan run forward. Net worth is read for that same month. Pure.
import { takeHome, spending, netWorth } from './picture.js?v=8b8a0832';
import { timeline, forecast } from './forecast.js?v=8b8a0832';
import { simPlan, openSim, what } from './scen.js?v=8b8a0832';
import { five } from './five.js?v=8b8a0832';
import { debtDates } from './outlook.js?v=8b8a0832';
import { debtPlan } from './moves.js?v=8b8a0832';
import { goalPlans, afterGoals } from './goalplans.js?v=8b8a0832';
import { isRetired } from './income.js?v=8b8a0832';
import { money, short, monthYear, addMonths } from './fmt.js?v=8b8a0832';
/** @typedef {import('../types.js').Plan} Plan */

export const STATE_KEYS = ['gap', 'cushion', 'debt', 'future', 'worth', 'income', 'spending'];
const sum = (list, k) => list.reduce((t, e) => t + (e[k] ?? 0), 0);
const signed = v => `${v < 0 ? '-' : '+'}${money(Math.abs(v))}`;

// One state as two copies of the plan. whole: the plan with its life changes, for the math that runs forward.
// flow: the plan as one month looks once the last change has begun (at: months from now), for the monthly math.
function side(p, whole, w, now) {
  const life = timeline(whole, now).filter(e => e.life),
    at = Math.max(0, ...life.map(e => e.from)),
    on = life.filter(e => e.from <= at && at < e.to),
    inc = (w.earn ?? 0) + sum(on, 'income'),
    out = sum(on, 'spend') - (w.spend ?? 0),
    flow = structuredClone({ ...p, stretches: [] });
  flow.a.adj_in = inc;
  flow.a.adj_out = out;
  return { whole, flow, at, inc, out, names: [...new Set(life.map(e => e.life))] };
}

// The three states of a plan. Worked out once and handed to threeStates for each number on a screen.
/** @param {Plan} p */
export function three(p, now = new Date()) {
  const main = { ...p, stretches: [] },
    sim = openSim(p);
  return {
    sim,
    now: side(p, main, {}, now),
    planned: (p.stretches ?? []).length ? side(p, p, {}, now) : null,
    could: sim ? side(p, simPlan(p, sim.s), sim.s.w ?? {}, now) : null,
  };
}

// A row of the five numbers on a copy of the plan. null while it waits or stands on typical numbers.
const fiveRow = (q, id, now) => {
  /** @type {any} */
  const x = five(q, now).find(r => r.id === id);
  return !x || ['wait', 'typical'].includes(x.state) || x.rest ? null : x;
};
const perMonth = v => (v == null ? null : `${money(v)} a month`);

// Each number in words for one state. null: it waits.
const READ = {
  income: s => perMonth(takeHome(s.flow).v),
  spending: s => perMonth(spending(s.flow).v),
  gap: (s, now) => fiveRow(s.flow, 'gap', now)?.value ?? null,
  cushion: (s, now) => fiveRow(s.flow, 'cushion', now)?.value ?? null,
  // High-interest debt: the month it is gone. With a month that comes up short there is no honest date.
  debt: (s, now) => {
    const x = fiveRow(s.flow, 'debt', now),
      m = x && x.value !== 'None' && !/No end date/.test(x.sub) ? debtDates(s.flow, now).heavy : null;
    return !x
      ? null
      : x.value === 'None'
        ? 'None'
        : m == null
          ? 'No end date yet'
          : `Gone ${monthYear(addMonths(now, m))}`;
  },
  // The retirement number with the age the plan reaches it. Already retired: the share taken from savings.
  future: (s, now) => {
    if (isRetired(s.flow)) return fiveRow(s.flow, 'future', now)?.value ?? null;
    const x = fiveRow(s.whole, 'future', now),
      fc = x?.how ? forecast(s.whole, now) : null;
    if (!x) return null;
    if (!fc) return x.value; // no balances yet: the number alone, as the five numbers show it
    const age = fc.fiAge ? `, age ${Math.round(fc.fiAge)}` : ', no date in view';
    return short(fc.fi) + (x.state === 'solid' ? age : '');
  },
  // Net worth for that month: today's, plus what cash and investments grow by, plus what the debts come down by
  // (the same sum the life view's net worth marks use, math/life.js).
  worth: (s, now) => {
    const nw = fiveRow(s.whole, 'worth', now) ? netWorth(s.whole).v : null,
      fc = nw == null || !s.at ? null : forecast(s.whole, now),
      owed = debtPlan(s.whole, now).owed ?? [0],
      m = Math.min(s.at, (fc?.liquid.length ?? 1) - 1);
    if (nw == null) return null;
    if (!fc) return money(nw);
    const then = nw + fc.liquid[m] - fc.liquid[0] + owed[0] - owed[Math.min(m, owed.length - 1)];
    return `${money(then)} by ${monthYear(addMonths(now, m))}`;
  },
};
// A goal ('goal:<id>'): its monthly amount, and whether it fits in what is left that month, after the heavy debt.
// A goal after work stops is not saved for month by month: it is a spend at an age, from the retirement money.
const goalSay = id => (s, now) => {
  const g = goalPlans(s.flow, now).find(x => x.id === id),
    later = g ? null : afterGoals(s.flow).find(x => x.id === id);
  if (later) return `${money(later.net)} at ${later.by}, from the retirement money`;
  return g ? `${money(g.monthly)} a month, ${g.fits ? 'fits' : 'a date or a cost may need to move'}` : null;
};
const TAIL = {
  cushion: ' Cash is today\u2019s. The months are counted on what goes out in that month.',
  debt: ' The payoff plan is run on what is left over in that month.',
  future: ' The retirement number and its age come from the whole plan run forward, month by month.',
  worth: ' Net worth then is today\u2019s, plus what cash and investments grow by, plus what the debts come down by.',
};

// Now, Planned and Could be for one number (a key of STATE_KEYS, or 'goal:<id>'), each as words, with one sentence
// that says how. wait: the number still waits for an answer, so no state has a value.
/** @param {Plan} p */
export function threeStates(p, key, now = new Date(), t = three(p, now)) {
  const read = key.startsWith('goal:') ? goalSay(key.slice(5)) : READ[key],
    base = read?.(t.now, now) ?? null;
  if (base == null)
    return { wait: true, now: null, planned: null, could: null, how: 'This number still waits for an answer.' };
  const state = (s, none) => {
    if (!s) return { say: none, none: true };
    const say = read(s, now);
    return say == null ? { say: 'Waits', wait: true } : say === base ? { say: 'Same', same: true } : { say };
  };
  const when = s =>
      `read for ${monthYear(addMonths(now, s.at))}` +
      (s.at ? ', the month the last change has begun' : '') +
      ` (${signed(s.inc)} in and ${signed(s.out)} out a month)` +
      // Net worth is compared like with like: the same month with nothing changed.
      (key === 'worth' && s.at ? `. With nothing changed it would be ${READ.worth({ ...t.now, at: s.at }, now)}` : ''),
    how =
      `Now: your saved answers, ${monthYear(now)}. ` +
      (t.planned
        ? `Planned: with what you saved ahead (${t.planned.names.join(', ')}), ${when(t.planned)}. `
        : 'Planned: no life changes are saved. ') +
      (t.could
        ? `Could be: ${t.sim.name} (${what(t.sim.s).join(', ')}) on top, ${when(t.could)}. `
        : 'Could be: no Sim is open. ') +
      'All in today\u2019s dollars.' +
      (TAIL[key] ?? '');
  return {
    wait: false,
    now: { say: base },
    planned: state(t.planned, 'No life changes saved'),
    could: { ...state(t.could, 'No Sim open'), name: t.sim?.name ?? null },
    how,
  };
}
