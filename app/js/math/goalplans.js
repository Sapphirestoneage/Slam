// SPDX-License-Identifier: AGPL-3.0-only
// Goals with a cost and a date, each as a monthly amount: what others cover and cash above the cushion come off first,
// and a goal waits until the starter emergency fund is full and the heavy debt is gone. Pure.
import { val, bigE } from './picture.js?v=faa609b0';
import { ladder } from './flow.js?v=faa609b0';
import { debtPlan } from './moves.js?v=faa609b0';
// forecast.js reads this file too: each uses the other only inside a function, never while loading.
import { walk, freed, lifeChanges } from './forecast.js?v=faa609b0';
import { notCounted } from './waits.js?v=faa609b0';
import { monthYear, addMonths, money } from './fmt.js?v=faa609b0';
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
// A Want as months from now. null: no pick, or "as soon as I can".
/** @param {Plan} p */
export function wantMonths(p, w, now) {
  if (GOAL_YEARS[w]) return GOAL_YEARS[w] * 12;
  const age = /^age:(\d+)$/.exec(w ?? ''),
    month = /^(\d{4})-(\d\d)$/.exec(w ?? '');
  if (age && val(p, 'age') != null) return Math.max(0, Math.round((Number(age[1]) - val(p, 'age')) * 12));
  if (month) return Math.max(0, (Number(month[1]) - now.getFullYear()) * 12 + Number(month[2]) - 1 - now.getMonth());
  return null;
}
// Things in the order the person ranked them (p.life.rank holds the ids; one not in it yet comes after).
/** @param {Plan} p @param {any[]} list */
export const byRank = (p, list) => {
  const rank = p.life?.rank ?? [],
    at = g => (rank.includes(g.id) ? rank.indexOf(g.id) : rank.length);
  return [...list].sort((a, b) => at(a) - at(b));
};
// Every goal with a cost and a date: the one from the sharpening questions, then any added on the plan
// (p.goals: [{ id, kind, cost, when }]). Each is a monthly amount from the month the plan has money for goals (starts) to
// the month it is wanted, and `at` is the one date every screen shows: the month its money is in place. A goal that does
// not fit (fits: false) takes what is free, the one ranked first before the next, so its date comes later. runs: what
// goes in, as [from, to, a month]; put: that amount in the first of those months. waits: an
// amount on the lists is missing, so nothing is dated.
/** @param {Plan} p @returns {any[]} */
export function goalPlans(p, now = new Date()) {
  /** @type {any} */
  const first = {
    id: 'goal',
    kind: p.a?.goal_kind,
    cost: val(p, 'goal_amt'),
    when: p.a?.goal_when,
    help: val(p, 'goal_help') ?? 0,
  };
  const goals = [first, ...(p.goals ?? [])].filter(g => GOALS[g.kind] && g.cost != null && GOAL_YEARS[g.when]);
  if (!goals.length) return [];
  // Heavy debt comes first (Eli's rule), so a goal starts the month it is gone, with the payments that frees. Time off
  // and every other life change count: a month with no money free puts nothing in.
  const plan = debtPlan(p, now),
    debts = freed(p, plan),
    heavyGone = Math.max(0, ...debts.filter(d => d.heavy).map(d => d.gone)),
    waits = plan.waits ? notCounted(p).needs('paid') : null,
    path = walk(p, { changes: lifeChanges(p, now), debts, heavyGone }),
    open = path.open.map((v, m) => (m < heavyGone || waits ? 0 : Math.max(0, v))),
    from = open.findIndex(v => v > 0),
    starts = from < 0 ? null : from;
  // Cash above a full cushion counts toward the first goal, then the next, unless time off needs it before then.
  const ld = ladder(p);
  let own = waits || ld.hold || !ld.bige.done ? 0 : Math.max(0, ld.cash - ld.buffer.have - ld.bige.need);
  const done = byRank(p, goals).map(g => {
    const pick = p.life?.wants?.[g.id],
      asap = pick === 'asap',
      months = asap ? 1 : Math.max(1, wantMonths(p, pick, now) ?? GOAL_YEARS[g.when] * 12),
      help = Math.min(g.cost, g.help ?? 0),
      low = Math.min(...path.cash.slice(0, months)) - (bigE(p).v ?? 0),
      mine = Math.round(Math.max(0, Math.min(own, g.cost - help, low))),
      rest = g.cost - help - mine,
      over = open.slice(0, months).filter(v => v > 0).length || months,
      runs = [];
    let monthly = Math.ceil(rest / over / 10) * 10,
      need = rest,
      at = need > 0 ? null : months;
    for (let m = 0; m < open.length && need > 0; m += 1) {
      const put = Math.min(m < months ? monthly : need, need, open[m]);
      open[m] -= put;
      need -= put;
      if (need < 0.005) at = Math.max(months, m + 1);
      if (!put) continue;
      if (runs.at(-1)?.[1] === m && runs.at(-1)[2] === put) runs.at(-1)[1] = m + 1;
      else runs.push([m, m + 1, put]);
    }
    own -= mine;
    if (asap) monthly = Math.round(runs[0]?.[2] ?? monthly);
    const fits = at != null && (asap || at <= months),
      by = monthYear(addMonths(now, at ?? months)),
      from = starts > 0 ? monthYear(addMonths(now, starts)) : null;
    // The goal in one sentence, the same on the goals card and in the list of things to do.
    const say = waits
      ? `It ${waits} first, and high-interest debt is paid before it.`
      : at == null
        ? 'Nothing is free for it yet, so it has no date.'
        : !rest
          ? 'That covers it.'
          : (from
              ? `It starts in ${from}: your starter emergency fund, high-interest debt and any time off come first. `
              : '') +
            (fits
              ? 'It fits in what is left over.'
              : `That is more than what is free each month, so your plan has it in place by ${by}. A lower cost or more left ` +
                'over brings it closer.');
    return {
      ...{ id: g.id, name: GOALS[g.kind], cost: g.cost, when: g.when, months, monthly, help, mine, at, runs, waits },
      starts: rest > 0 || waits ? starts : 0,
      ...{ by, fits, say, put: Math.round(fits ? monthly : (runs[0]?.[2] ?? 0)) },
      want: monthYear(addMonths(now, months)),
    };
  });
  return goals.map(g => done.find(x => x.id === g.id));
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
    waits = goals.find(g => g.waits)?.waits,
    far = waits ? [] : goals.filter(g => g.at != null),
    end = far.length ? Math.max(...far.map(g => g.at)) : -1,
    got = far.map(g => g.mine + g.help),
    open = far.filter(g => g.runs.length),
    rows = [];
  for (let i = 0; i <= end; i += 1) {
    const at = addMonths(now, i),
      parts = [];
    far.forEach((g, k) => {
      const put = g.runs.find(([from, to]) => i >= from && i < to)?.[2] ?? 0;
      if (put > 0) parts.push({ name: g.name, amt: put });
      got[k] += put;
    });
    const due = far.filter(g => g.at === i),
      saved = far.reduce((s, g, k) => s + (g.at > i ? got[k] : 0), 0);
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
  const start = open.length ? Math.min(...open.map(g => g.runs[0][0])) : 0,
    help = goals.reduce((s, g) => s + g.help, 0);
  // From the first month something goes in or is due: the months before that are said in one line, not as empty rows.
  const from = rows.findIndex(r => r.total > 0 || r.due),
    shown = rows.slice(Math.max(0, from));
  return {
    // A page is twelve months; the last page holds what is left.
    pages: Array.from({ length: Math.ceil(shown.length / 12) }, (_, i) => shown.slice(i * 12, i * 12 + 12)),
    note: [
      waits && `This ${waits} first: high-interest debt is paid before you save for a goal, and a blank is not zero.`,
      !waits && goals.some(g => g.at == null) && 'Nothing is free for a goal yet, so there is no month to show for it.',
      start > 0 &&
        `Setting aside starts in ${monthYear(addMonths(now, start))}: your starter emergency fund, high-interest debt and ` +
          'any time off come first.',
      far.length > 0 && !open.length && 'What you have already covers it, so there is nothing to set aside.',
      help > 0 && `In place counts the ${money(help)} from others from the start.`,
    ]
      .filter(Boolean)
      .join(' '),
    how:
      'Each goal: its cost, less what others cover and what you already have, over the months with money free until its ' +
      'date, rounded up to $10. The starter emergency fund and high-interest debt go first, and a month of time off puts ' +
      'nothing in. When that is more than what is left over, the goal takes what is free and its date comes later. Close, ' +
      'not exact: a goal\u2019s date is the year you tapped, counted from today.',
  };
}
