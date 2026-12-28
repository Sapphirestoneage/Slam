// SPDX-License-Identifier: AGPL-3.0-only
// Three states for every main number. Now: the saved answers, with no life change counted. Planned: the same math
// once the saved life changes (p.stretches) are in. Could be: with the open Sim (the first of p.scen that holds
// something) on top. Each state is a copy of the plan handed to the math the screens already show, so a number that
// waits, waits in all three. All in today's dollars. The retirement number comes from the whole plan run forward. Pure.
import { takeHome, spending, netWorth } from '../core/picture.js?v=de841513';
import { timeline, forecast, worthAt, timeOff } from './forecast.js?v=de841513';
import { simPlan, openSim, what } from '../whatif/scen.js?v=de841513';
import { five } from '../today/five.js?v=de841513';
import { debtDates } from './outlook.js?v=de841513';
import { debtPlan } from '../today/moves.js?v=de841513';
import { goalPlans, afterGoals, paidFrom } from './goalplans.js?v=de841513';
import { isRetired } from '../core/income.js?v=de841513';
import { money, short, cap, monthYear, addMonths } from '../core/fmt.js?v=de841513';
import { gapFirst, noDate } from '../core/waits.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

export const STATE_KEYS = ['gap', 'cushion', 'debt', 'future', 'worth', 'income', 'spending'];
const sum = (list, k) => list.reduce((t, e) => t + (e[k] ?? 0), 0);
const signed = v => `${v < 0 ? '-' : '+'}${money(Math.abs(v))}`;

// One state as two copies of the plan. whole: the plan with its life changes, for the math that runs forward.
// flow: the plan as one month looks in the month the last change begins (at: months from now), so a change with an
// end (a break) is read while it is in force, and one that is over by then is no longer counted. far: the month net
// worth is read for, 12 months after that or the month that change ends, so the change shows.
// from: read no sooner than this many months from now.
function side(p, whole, w, now, at0 = null, from = 0) {
  const life = timeline(whole, now).filter(e => e.life),
    live = e => e.income || e.spend || e.invest,
    first = e => Math.max(0, Math.min(...life.filter(x => x.id === e.id).map(x => x.from))),
    at = at0 ?? Math.max(from, ...life.map(first)),
    on = life.filter(e => e.from <= at && at < e.to),
    mine = (list, e) => list.filter(x => x.id === e.id && live(x)),
    over = e => !mine(on, e).length && mine(life, e).some(x => x.to <= at),
    far = at + Math.min(12, ...on.filter(e => first(e) === at && live(e)).map(e => e.to - at)),
    flowOf = list => {
      const inc = (w.earn ?? 0) + sum(list, 'income'),
        out = sum(list, 'spend') - (w.spend ?? 0);
      return { inc, out, flow: structuredClone({ ...p, a: { ...p.a, adj_in: inc, adj_out: out }, stretches: [] }) };
    },
    // temp: a change in force that month that ends (a break). after: the month as it looks once it has ended.
    temp = on.find(e => live(e) && e.to < Infinity),
    names = [...new Set(life.map(e => e.life + (over(e) ? ', over by then' : '')))];
  return { whole, at, far, names, temp, ...flowOf(on), after: temp && flowOf(on.filter(e => e.to === Infinity)) };
}

// The three states of a plan, worked out once for every number on a screen.
/** @param {Plan} p */
export function three(p, now = new Date()) {
  const main = { ...p, stretches: [] },
    sim = openSim(p),
    // Time off this month: Now is the month without that pay, and Planned the month it is back (or a later change begins).
    off = timeOff(p, now);
  return {
    ...{ sim, off, _like: /** @type {any} */ (null) },
    now: side(p, main, { earn: -(off?.lost ?? 0) }, now),
    planned: (p.stretches ?? []).length ? side(p, p, {}, now, null, off?.months) : null,
    could: sim ? side(p, simPlan(p, sim.s), sim.s.w ?? {}, now) : null,
    // The plan with no Sim, read for the Sim's own month: what Could be is held against, like with like.
    get like() {
      return (this._like ??= side(p, p, {}, now, this.could.at));
    },
  };
}

// A row of the five numbers on a copy of the plan. null while it waits or stands on typical numbers.
const fiveRow = (q, id, now) => {
  /** @type {any} */
  const x = five(q, now).find(r => r.id === id);
  return !x || ['wait', 'typical'].includes(x.state) || x.rest ? null : x;
};
const perMonth = v => (v == null ? null : `${money(v)} a month`);
// A number that stands before the debt payments keeps its mark in every state.
const marked = x => (x ? x.value + (x.state === 'rough' ? ` (${x.sub.toLowerCase()})` : '') : null);

// Each number in words for one state. null: it waits.
const READ = {
  income: s => perMonth(takeHome(s.flow).v),
  spending: s => perMonth(spending(s.flow).v),
  gap: (s, now) => marked(fiveRow(s.flow, 'gap', now)),
  cushion: (s, now) => marked(fiveRow(s.flow, 'cushion', now)),
  // High-interest debt: the month it is gone, from the plan run forward. With a month that comes up short there is no
  // honest date.
  debt: (s, now) => {
    const x = fiveRow(s.whole, 'debt', now);
    if (!x || x.value === 'None') return x ? 'None' : null;
    const m = debtDates(s.whole, now).heavy;
    return m == null ? cap(noDate(s.whole, 'paid', now) ?? 'No end date yet') : `Gone ${monthYear(addMonths(now, m))}`;
  },
  // The retirement number with the age the plan reaches it. Already retired: the share taken from savings.
  future: (s, now) => {
    if (isRetired(s.flow)) return fiveRow(s.flow, 'future', now)?.value ?? null;
    const x = fiveRow(s.whole, 'future', now),
      fc = x?.how ? forecast(s.whole, now) : null;
    if (!x) return null;
    if (!fc) return x.value; // no balances yet: the number alone, as the five numbers show it
    const none = gapFirst(s.whole, now) ? 'dated once your monthly gap closes' : 'no date in view',
      age = `, ${fc.fiAge ? `age ${Math.round(fc.fiAge)}` : none}`;
    return short(fc.fi) + (x.state === 'solid' ? age : '');
  },
  // Net worth m months on (s.far; 0 is today): today's, plus what cash and investments grow by, plus what the debts
  // come down by (the same sum the life view's net worth marks use, math/plan/life.js). With a month that is short, or a line
  // with no amount, there is only today's.
  worth: (s, now, m = s.far) => {
    const nw = fiveRow(s.whole, 'worth', now) ? netWorth(s.whole).v : null,
      gap = m ? noDate(s.whole, 'fi', now) : null,
      fc = nw == null || !m ? null : forecast(s.whole, now),
      owed = debtPlan(s.whole, now).owed ?? [0];
    if (nw == null || gap) return nw == null ? null : cap(gap);
    if (!fc) return money(nw);
    m = Math.min(m, fc.liquid.length - 1);
    return `${money(worthAt(nw, fc, owed, m))} by ${monthYear(addMonths(now, m))}`;
  },
};
// A goal ('goal:<id>'): what goes to it a month and the one date its card shows, from the plan run forward. A goal after
// work stops is a spend at an age, from the retirement money.
const goalSay = id => (s, now) => {
  const g = goalPlans(s.whole, now).find(x => x.id === id),
    later = g ? null : afterGoals(s.whole).find(x => x.id === id);
  if (later) return `${money(later.net)} at ${later.by}, ${paidFrom(s.whole, now)}`;
  if (!g) return null;
  if (g.at == null) return g.waits ? null : cap(g.undated);
  return `${g.putSay} by ${g.by}, ${g.fits ? 'fits' : `later than ${g.want}`}`;
};
const TAIL = {
  cushion: ' Cash is today\u2019s. The months are counted on what goes out in that month.',
  debt: ' The payoff plan is run month by month, with every change in the months it covers.',
  future: ' The retirement number and its age come from the whole plan run forward, month by month.',
  worth: ' Net worth then is today\u2019s, plus what cash and investments grow by, plus what the debts come down by.',
};

// Work has stopped: the number is what comes out of savings, not one to get to.
const DRAWN = ' What comes out of savings in a year is held against what is invested.';

// Now, Planned and Could be for one number (a key of STATE_KEYS, or 'goal:<id>'), each as words, with one sentence
// that says how. wait: the number still waits for an answer, so no state has a value.
/** @param {Plan} p */
export function threeStates(p, key, now = new Date(), t = three(p, now)) {
  const read = key.startsWith('goal:') ? goalSay(key.slice(5)) : READ[key],
    base = read?.(t.now, now, 0) ?? null;
  if (base == null)
    return { wait: true, now: null, planned: null, could: null, how: 'This number still waits for an answer.' };
  const month = m => monthYear(addMonths(now, m)),
    // The numbers read from the whole plan run forward, as every other screen shows them.
    run = ['debt', 'future'].includes(key) || key.startsWith('goal:');
  // One state, held against the same month with its change left out (t[versus]). A change that ends (a break) is
  // named with its span, then: the number once it has ended. One still ahead says the month it starts.
  const state = (k, none, versus) => {
    const s = t[k];
    if (!s) return { say: none, none: true };
    const say = read(s, now),
      flow = ['income', 'spending', 'gap'].includes(key),
      then = s.temp && flow ? read(s.after, now) : say,
      span = then === say ? '' : `during ${s.temp.life}, ${month(Math.max(0, s.temp.from))} to ${month(s.temp.to - 1)}`;
    if (say == null) return { say: 'Waits', wait: true };
    if (say === read(t[versus], now, s.far)) return { say: 'Same', same: true };
    if (say === base) return { say: 'Same as now', same: true };
    if (span) return { say, when: span, then: `After it: ${then === base ? 'the same as now' : then}` };
    // Run forward, the change is named by itself: the date already counts the months it covers.
    if (run && key !== 'future') return { say, when: `with ${s.names.join(', ')}` };
    return { say, when: s.at && flow ? `from ${month(s.at)}` : '' };
  };
  const when = s =>
      (run
        ? 'the plan run month by month'
        : `read for ${monthYear(addMonths(now, s.at))}` +
          (s.at ? ', the month the last change has begun' : '') +
          ` (${signed(s.inc)} in and ${signed(s.out)} out a month)`) +
      (key === 'worth' && !noDate(p, 'fi', now) ? `. With nothing changed it would be ${read(t.now, now, s.far)}` : ''),
    how =
      `Now: your saved answers, ${monthYear(now)}. ${t.off && !run ? `${t.off.say}. ` : ''}` +
      (t.planned
        ? `Planned: with what you saved ahead (${t.planned.names.join(', ')}), ${when(t.planned)}. `
        : 'Planned: no life changes are saved. ') +
      (t.could
        ? `Could be: ${t.sim.name} (${what(t.sim.s).join(', ')}) on top, ${when(t.could)}. `
        : 'Could be: no Sim is open. ') +
      'All in today\u2019s dollars.' +
      (key === 'future' && isRetired(p) ? DRAWN : (TAIL[key] ?? ''));
  return {
    wait: false,
    now: { say: base },
    planned: state('planned', 'No life changes saved', 'now'),
    could: { ...state('could', 'No Sim open', 'like'), name: t.sim?.name ?? null },
    // The state the number above the chips shows: the plan as saved for a number run forward, today for the rest.
    shown: run && t.planned ? 'planned' : 'now',
    how,
  };
}
