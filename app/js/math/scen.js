// SPDX-License-Identifier: AGPL-3.0-only
// Experiments. Main is the saved plan. A sim (Sim 1, 2, 3 in p.scen) is Main plus what was tried on: slider
// choices (w) and life changes (stretches). Nothing in a sim touches Main until it is promoted. Also here: the
// levers for a goal (what each one buys in time). Pure, except tryIn and promote.
import { whatIf, outlook } from './outlook.js?v=8fbb2df4';
import { returnOf, drawOf } from './retire.js?v=8fbb2df4';
import { RULES, ACCOUNT_KINDS, GONE } from './rules.js?v=8fbb2df4';
import { EFFECTS } from './sims.js?v=8fbb2df4';
import { monthOf, forecast } from './forecast.js?v=8fbb2df4';
import { milestones } from './life.js?v=8fbb2df4';
import { realDebts, rateOf, isHeavy, blankDebts, usableCash, leftOver, val } from './picture.js?v=8fbb2df4';
import { trueWage } from './joy.js?v=8fbb2df4';
import { GROUPS } from './actual.js?v=8fbb2df4';
import { ladder, retiredDraw } from './flow.js?v=8fbb2df4';
import { money, pct, num, months, mo, monthYear, addMonths } from './fmt.js?v=8fbb2df4';
/** @typedef {import('../types.js').Plan} Plan */

export const SLOTS = ['Sim 1', 'Sim 2', 'Sim 3'];
const empty = s => !s || (!Object.keys(s.w ?? {}).length && !(s.stretches ?? []).length);

// The open Sim: the first of Sim 1, 2 and 3 that holds something. null: nothing is being tried on.
/** @param {Plan} p */
export const openSim = p => SLOTS.map((name, i) => ({ name, i, s: p.scen?.[i] })).find(x => !empty(x.s)) ?? null;

// The plan a sim stands for: Main with the sim's life changes and slider choices on top.
/** @param {Plan} p */
export const simPlan = (p, s) =>
  whatIf({ ...p, stretches: [...(p.stretches ?? []), ...(s?.stretches ?? [])] }, s?.w ?? {});

// Try something in a sim: slider choices replace the sim's own, a life change is added to it.
/** @param {Plan} p */
export function tryIn(p, i, { w = null, stretch = null } = {}) {
  const s = ((p.scen ??= [])[i] ??= { w: {}, stretches: [] }),
    main = { spend: 0, earn: 0, stop: p.a.retire_age, realReturn: returnOf(p), withdrawal: drawOf(p) };
  if (w) s.w = Object.fromEntries(Object.entries(w).filter(([k, v]) => v != null && v !== main[k]));
  if (stretch) s.stretches.push(stretch);
  return !empty(s); // false: nothing differs from Main, so there is nothing to try yet
}

// What a sim's life changes do to a month from the start (those that have begun), so "left over" shows them.
const atOnce = (p, s, now) =>
  s.stretches
    .filter(x => x.start <= monthOf(now, 0))
    .flatMap(x => EFFECTS[x.sim]?.(p, x.x) ?? [])
    .reduce((t, e) => t + (e.after ? 0 : (e.income ?? 0) - (e.spend ?? 0)), 0);

// What a sim holds, in words.
export const what = s =>
  [
    s.w.spend ? `Spend ${money(s.w.spend)} less a month` : null,
    s.w.earn ? `Earn ${money(Math.abs(s.w.earn))} ${s.w.earn < 0 ? 'less' : 'more'} a month` : null,
    s.w.stop != null ? `Work optional at ${s.w.stop}` : null,
    s.w.realReturn != null ? `${pct(s.w.realReturn)} return` : null,
    s.w.withdrawal != null ? `${pct(s.w.withdrawal, 1)} withdrawal` : null,
    ...s.stretches.map(x => x.title),
  ].filter(Boolean);

// Main and each sim that holds something, with the numbers What if compares.
/** @param {Plan} p */
export function scens(p, now = new Date()) {
  const sims = SLOTS.map((name, i) => ({ name, i, s: p.scen?.[i] })).filter(x => !empty(x.s));
  return [
    { name: 'Main', i: -1, what: [], o: outlook(p, now) },
    ...sims.map(x => {
      const o = outlook(simPlan(p, x.s), now);
      return { name: x.name, i: x.i, what: what(x.s), o: { ...o, left: o.left + atOnce(p, x.s, now) } };
    }),
  ];
}

// What "Keep this" will do to the real plan, in words, for a set of slider choices (w): what changes at once (the
// age asked for, the assumptions) and what goes on the list for the person to make real. any: false means the
// choices are the plan's own, so there is nothing to keep.
/** @param {Plan} p */
export function keepSays(p, w = {}) {
  const was = { stop: p.a?.retire_age ?? RULES.retireAge, realReturn: returnOf(p), withdrawal: drawOf(p) },
    moved = k => w[k] != null && w[k] !== was[k],
    plan = [
      moved('stop') ? `work optional by age ${w.stop} (it was ${was.stop})` : null,
      moved('realReturn') ? `a ${pct(w.realReturn)} return after inflation (it was ${pct(was.realReturn)})` : null,
      moved('withdrawal') ? `a ${pct(w.withdrawal, 1)} withdrawal rate (it was ${pct(was.withdrawal, 1)})` : null,
    ].filter(Boolean),
    todo = what({ w: { spend: w.spend, earn: w.earn }, stretches: [] }),
    any = plan.length + todo.length > 0;
  const says = [
    plan.length ? `Changes your real plan: ${plan.join('; ')}.` : null,
    todo.length ? `Adds to your to-do list: ${todo.join(', ')}.` : null,
  ].filter(Boolean);
  return {
    any,
    plan,
    todo,
    // After the tap (the toast): what was kept. Before it (line): the same, and what does not change.
    kept: `Kept. ${says.join(' ')}`,
    line: !any
      ? 'Nothing to keep yet. Move a slider first.'
      : says.join(' ') + (todo.length ? ' Your spending and pay stay as they are until you change them.' : ''),
  };
}

// Promote a sim: it becomes Main. What is a decision goes into the plan (the age, the assumptions, the life
// changes). What only the person can make real (spending less, earning more) goes on their list, and the plan
// follows once their numbers change. Returns what went on the list.
/** @param {Plan} p */
export function promote(p, i) {
  const s = p.scen?.[i];
  if (empty(s)) return [];
  if (s.w.stop != null) p.a.retire_age = s.w.stop;
  if (s.w.realReturn != null) p.assume = { ...p.assume, realReturn: s.w.realReturn };
  if (s.w.withdrawal != null) p.assume = { ...p.assume, withdrawal: s.w.withdrawal };
  p.stretches = [...(p.stretches ?? []), ...s.stretches];
  const todo = what({ w: { spend: s.w.spend, earn: s.w.earn }, stretches: [] });
  p.todos = [
    ...(p.todos ?? []),
    ...todo.map((text, n) => ({ id: `t${Date.now().toString(36)}${n}`, item: null, text, stage: 0, by: 'me' })),
  ];
  p.scen[i] = null;
  return todo;
}

// The plan with a one-time amount in hand: off the highest-rate debt when the goal is debt, else into savings.
const withCash = (p, once, toDebt) => {
  const q = structuredClone(p),
    d = toDebt ? realDebts(q).sort((a, b) => rateOf(b) - rateOf(a))[0] : null;
  if (d) d.bal = Math.max(0, d.bal - once);
  else (q.accounts ??= []).push({ id: 'lever', kind: 'savings', bal: once });
  return q;
};
// The plan with more coming in or less going out each month (the same two knobs What if turns).
const withMonthly = (p, { spend = 0, earn = 0 }) => {
  const q = structuredClone(p);
  q.a.adj_out = (q.a.adj_out ?? 0) - spend;
  q.a.adj_in = (q.a.adj_in ?? 0) + earn;
  return q;
};

// The milestone each goal is measured by. A full big e is what makes changing or leaving a job possible.
const MARK = { debtfree: 'debtfree', bige: 'bige', coast: 'coast', job: 'bige' };
const JOY = { '-1': 'Costs some joy', 0: 'Joy stays the same', 1: 'Often adds joy' };

// The levers for one goal: every option tagged for it, with the time it buys and what it does to joy. The biggest
// comes first; small everyday spending always comes last, whatever it buys.
/** @param {Plan} p */
export function levers(p, list, goal, now = new Date()) {
  // Debt-free is measured to the day the high-interest debt is gone while there is some: the plan keeps low-rate
  // debt on its minimums, so that date is the one money moves.
  const heavy = goal === 'debtfree' && outlook(p, now).heavyFree != null,
    at = q => {
      if (heavy) return outlook(q, now).heavyFree ?? 0;
      const all = milestones(q, now),
        m = goal === 'home' ? all.find(x => /a home/.test(x.label)) : all.find(x => x.id === MARK[goal]);
      return m?.can ?? null;
    },
    base = at(p);
  const rows = list
    .filter(l => l.goals.includes(goal))
    .map(l => {
      const after = at(l.w.once ? withCash(p, l.w.once, goal === 'debtfree') : withMonthly(p, l.w)),
        gain = base != null && after != null ? base - after : null;
      return {
        ...l,
        gain,
        time:
          gain > 0
            ? `${months(gain)} sooner`
            : base == null && after != null
              ? 'Brings it into view'
              : 'No sooner by itself',
        joyText: JOY[l.joy ?? 0],
      };
    })
    .sort((a, b) => (a.last ? 1 : 0) - (b.last ? 1 : 0) || (b.gain ?? 0) - (a.gain ?? 0));
  const best = rows.find(r => r.gain > 0 && !r.last),
    moves = rows.some(r => r.gain > 0 || r.time === 'Brings it into view');
  return {
    rows: moves ? rows : [],
    base,
    line:
      base == null && !moves
        ? 'This one is not on your road yet, so no lever has a date to move.'
        : best
          ? `Your biggest lever here: ${best.label.toLowerCase()}. ${best.time}${heavy ? ' for the high-interest debt' : ''}.`
          : goal === 'debtfree' && !moves
            ? 'Your plan keeps low-rate debt on its minimums, so more money does not move this date. ' +
              'It goes to the steps that pay you more.'
            : 'On your plan today these do not move this date. Spare money goes to the steps before it first.',
  };
}

// The levers turned round: what one choice costs elsewhere (Afford anything, not everything). The same plan with the money
// gone, once out of cash or every month, and how much later each milestone and work optional come. What is more than the
// cash there is has to be borrowed or found (short): the walk pays it back before anything else, so every date counts it.
// A choice nothing can pay for has no dates (cannot): a monthly one over what is left over, or money to pay back with none.
/** @param {Plan} p @param {{amt: number, how: string}} x @returns {any} */
export function elsewhere(p, { amt, how }, now = new Date()) {
  const every = how === 'monthly',
    cash = usableCash(p),
    left = leftOver(p).v;
  // A line with no amount is not zero, so nothing is worked out from it.
  if (left == null || cash == null || blankDebts(p).length) return null;
  const q = every ? withMonthly(p, { spend: -amt }) : structuredClone(p),
    short = every ? Math.max(0, amt - Math.max(0, left)) : Math.max(0, amt - cash),
    w = trueWage(p),
    base = { short, cash, left, hours: w?.real > 0 ? amt / w.real : null, moved: [], fi: 0, wait: null };
  if (short > 0 && (every || left <= 0)) return { ...base, cannot: true };
  if (!every) takeCash(q, amt - short);
  if (short) q.a.adj_owed = (q.a.adj_owed ?? 0) + short;
  const was = milestones(p, now),
    then = milestones(q, now),
    at = [forecast(p, now)?.fiAge, forecast(q, now)?.fiAge],
    age = val(p, 'age'),
    fiAt = at[1] == null ? null : (at[1] - age) * 12;
  // Both dates, so they can be read side by side: months when both are near, ages when one is far.
  const says = (m, far) =>
      far && age != null ? `about age ${Math.round(age + m / 12)}` : monthYear(addMonths(now, m)),
    pair = (from, to) => {
      const far = Math.max(from ?? 0, to ?? 0) >= 120;
      if (to == null) return 'out of view';
      if (from == null) return `ahead again: ${says(to, far)}`;
      return says(to, far) === says(from, far)
        ? `${months(to - from)} later`
        : `${says(to, far)}, was ${says(from, far)}`;
    };
  const moved = was
    .filter(m => m.can != null && !['half', 'nw0', 'fi'].includes(m.id))
    .map(m => {
      const to = then.find(x => x.id === m.id)?.can,
        // A step that now comes only when work is optional says so: the two are then one date.
        late = ['quiet', 'coast'].includes(m.id) && to != null && fiAt != null && to >= Math.round(fiAt);
      return {
        label: m.label,
        gap: to == null ? null : to - m.can,
        say: late ? `only once work is optional, was ${says(m.can, m.can >= 120)}` : pair(m.can, to),
      };
    })
    // A milestone that is behind you today and comes back ahead shows too: the emergency fund a big buy empties.
    .concat(
      then
        .filter(m => m.can > 0 && !was.some(x => x.id === m.id))
        .map(m => ({ label: m.label, gap: m.can, say: pair(null, m.can) }))
    )
    .filter(m => m.gap == null || m.gap > 0);
  const fi = at[0] == null ? 0 : at[1] == null ? null : Math.round((at[1] - at[0]) * 12);
  return {
    ...base,
    moved,
    wait: short > 0 ? Math.ceil(short / left) : null,
    fi,
    fiSay: fi == null ? 'out of view' : pair(Math.round((at[0] - age) * 12), Math.round(fiAt)),
  };
}
// A one-time amount out of the cash that can be reached, on a copy of the plan.
function takeCash(q, amt) {
  let owed = amt;
  for (const x of (q.accounts ?? []).filter(
    x => ACCOUNT_KINDS[x.kind]?.bucket === 'cash' && !x.biz && x.status !== 'locked' && !GONE.includes(x.status)
  )) {
    const take = Math.min(owed, x.bal ?? 0);
    x.bal = (x.bal ?? 0) - take;
    owed -= take;
  }
}
// A choice when a month already takes more than comes in: what it does to the money that covers the month. Retired and
// living on savings, it is the share taken from savings a year; otherwise, how many months the cash lasts.
/** @param {Plan} p */
function onSavings(p, { amt, how }, e) {
  const rd = retiredDraw(p),
    out = Math.max(0, -e.left),
    every = how === 'monthly';
  if (rd && rd.invested > 0) {
    const gap = Math.max(0, (every ? amt : 0) - e.left),
      pot = rd.invested - (every ? 0 : e.short),
      most = drawOf(p);
    if (pot > 0)
      return {
        state: (gap * 12) / pot <= most ? 'savings' : 'over',
        rows: [
          ...(every
            ? [['From your savings each month', `${money(gap)}, was ${money(out)}`]]
            : [
                ['Out of your cash', money(amt - e.short)],
                ...(e.short ? [['Out of your investments', `${money(e.short)}, before any tax on it`]] : []),
              ]),
          ['Share of your savings a year', `${pct((gap * 12) / pot, 1)}, was ${pct(rd.share, 1)}`],
          ['The most the plan counts on lasting', pct(most, 1)],
        ],
      };
  }
  const lasts = (cash, gone) => (cash < gone ? 'less than a month' : mo(cash / gone)),
    gone = every ? amt - e.left : out;
  return {
    state: e.short > 0 ? 'cannot' : 'cash',
    rows: [
      ...(every ? [['Short each month', `${money(gone)}, was ${out ? money(out) : 'nothing'}`]] : []),
      ...(e.short && !every ? [['To borrow or find', `${money(e.short)}: your cash is ${money(e.cash)}`]] : []),
      ...(gone > 0
        ? [
            [
              'Your cash lasts',
              lasts(every ? e.cash : Math.max(0, e.cash - amt), gone) + (out ? `, was ${lasts(e.cash, out)}` : ''),
            ],
          ]
        : []),
    ],
  };
}

const AMTS = [50, 200, 1000, 5000, 20000];
export const CHOICES = {
  choice(p, now, all, x = {}) {
    const amt = x.amt ?? 1000,
      how = x.how ?? 'once',
      taps = [
        { k: 'amt', label: 'How much', on: amt, opts: AMTS.map(v => [v, money(v)]) },
        {
          ...{ k: 'how', label: 'How often', on: how },
          opts: [
            ['once', 'Once'],
            ['monthly', 'Every month'],
          ],
        },
      ];
    const e = elsewhere(p, { amt, how }, now);
    if (!e) return { state: 'none' };
    const what = `${money(amt)} ${how === 'once' ? 'once' : 'a month'}`,
      hours = e.hours
        ? [['Hours of work', `${num(Math.round(e.hours))} hours${how === 'once' ? '' : ' a month'}`]]
        : [],
      from = how === 'once' ? `out of your ${money(e.cash)} in cash` : 'out of what is left over each month';
    // Nothing left over to carry it: what it does to the money the month already leans on, and no dates.
    if (e.cannot || e.left <= 0) {
      const s = onSavings(p, { amt, how }, e);
      return {
        ...{ state: s.state, taps, what, from, heavy: '' },
        rows: [...s.rows, ...hours],
        why:
          how === 'once'
            ? `${money(e.short)} of it is more than your cash, and nothing is left over each month to pay that back`
            : e.left > 0
              ? `it is ${money(e.short)} a month more than what is left over`
              : 'nothing is left over each month to pay for it',
      };
    }
    return {
      state: e.short ? 'borrow' : e.moved.length || e.fi !== 0 ? 'moves' : 'same',
      ...{ taps, what, from },
      short: money(e.short),
      rows: [
        ...(e.short
          ? [['To borrow or find', `${money(e.short)}, ${months(e.wait)} of what is left over to pay back`]]
          : []),
        ...e.moved.slice(0, 5).map(m => [m.label, m.say]),
        ...(e.fi === 0 ? [] : [['Work optional', e.fiSay]]),
        ...hours,
      ],
      heavy: realDebts(p).some(isHeavy)
        ? 'With high-interest debt open, that debt is what waits, so the choice costs its interest too.'
        : '',
    };
  },
  // Now and later on one slider: how much of what is left over is enjoyed now, and both lives beside it. Enjoying more now
  // raises what a month costs, so work optional needs more and gets less: the same rule as the spend-more number.
  selves(p, now, all, x = {}) {
    const left = leftOver(p).v,
      age = val(p, 'age'),
      base = blankDebts(p).length ? null : forecast(p, now)?.fiAge,
      l = ladder(p);
    if (left <= 0 && left != null) return { state: 'short', bare: true };
    if (left == null || age == null || base == null || l.littlee.done == null) return { state: 'none' };
    if (!l.littlee.done || realDebts(p).some(isHeavy)) return { state: 'wait', bare: true };
    const share = x.share ?? 0,
      amt = Math.round((left * share) / 100),
      big = GROUPS.map(g => g[0]).sort((a, b) => (val(p, b) ?? 0) - (val(p, a) ?? 0))[0],
      q = structuredClone(p);
    q.a[big] = (val(p, big) ?? 0) + amt;
    const then = forecast(q, now)?.fiAge,
      says = v => (v == null ? 'Not in view' : `about age ${Math.round(v)}`);
    return {
      state: share ? 'ok' : 'start',
      taps: [
        { k: 'share', label: 'Enjoy now', on: share, range: [0, 100, 10], show: `${share}%: ${money(amt)} a month` },
      ],
      rows: [
        ['You now', `${money(amt)} more a month to enjoy`],
        ['You later: work optional', says(then)],
        ...(share && then != null
          ? [
              ['Work it adds', then - base < 1 / 12 ? 'Less than a month' : months(Math.round((then - base) * 12))],
              ['Enjoyed by then', money(amt * 12 * (then - age))],
            ]
          : []),
      ],
      left: money(left),
      invest: money(Math.max(0, left - amt)),
      base: says(base),
      amt: money(amt),
    };
  },
};
