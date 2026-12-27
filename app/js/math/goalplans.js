// SPDX-License-Identifier: AGPL-3.0-only
// Goals with a cost and a date. A goal before work stops is a monthly amount: what others cover and cash above the
// emergency fund come off first, and it waits until the high-interest debt is gone. A goal after work stops is
// spending at an age, paid from the retirement money, so it is part of the retirement number. Pure.
import { val, leftOver, toPay, isHeavy, minimumOf } from './picture.js?v=f10261f9';
import { ladder } from './flow.js?v=f10261f9';
import { debtPlan } from './moves.js?v=f10261f9';
import { isRetired } from './income.js?v=f10261f9';
import { RULES, GOAL_SKILLS, WAYS } from './rules.js?v=f10261f9';
import { money, pct, monthYear, addMonths } from './fmt.js?v=f10261f9';
import { goalLean } from './values.js?v=f10261f9';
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
// The age work stops, for telling which side of it a goal sits on: the age the person picked (65 until they do).
// Someone already retired, or working past that age, is there now.
/** @param {Plan} p */
export const stopAge = p => {
  const age = val(p, 'age') ?? 0;
  return isRetired(p) ? age : Math.max(age, val(p, 'retire_age') ?? RULES.retireAge);
};
// When a goal comes and which side of work stopping it sits on. when: 'y1', 'y2', 'y3', 'y5' (years from now),
// 'age:70' (at that age), or with no date 'before' (saved up by the time work stops) or 'after' (the first year
// after it). The side follows from the date: at or past the age work stops is 'after'. null: no date to go by.
/** @param {Plan} p @param {string} when */
export function goalWhen(p, when) {
  const age = val(p, 'age'),
    stop = stopAge(p),
    at = /^age:(\d+)$/.exec(when ?? '')?.[1],
    open = ['before', 'after'].includes(when),
    years = GOAL_YEARS[when] ?? (age == null ? null : at ? Number(at) - age : open ? stop - age : null);
  if (years == null) return null;
  const after = age != null && (isRetired(p) || when === 'after' || (when !== 'before' && age + years >= stop));
  // past: the age picked is behind them, so the goal is counted as soon as it can be, and its date says so.
  return { years: Math.max(after ? 0 : 1, years), side: after ? 'after' : 'before', past: years < 0 };
}
// What a goal does for the person, one tap on its card (kept in p.life.tags by goal id).
export const TAGS = Object.entries({ adds: 'Adds something to your life', frees: 'Takes something off your plate' });
// The way to a stop the person picked on the map (p.life.ways, by the id of a goal or a life change): Usual until
// they pick. RULES WAYS has the three, each a guess.
/** @param {Plan} p */
export const wayOf = (p, id) => WAYS.find(w => w.id === p.life?.ways?.[id]) ?? WAYS[1];
// Three prices for a goal (RULES GOAL_SKILLS, every row a guess): full, with the skills marked done (p.skills) and
// with every skill listed for this kind of goal. Each skill takes the middle of its range off what is left after
// the one before, so two skills never take off more than the whole price.
// S: the skill tree (game/data/skills.js), for the names. Without it a skill is named by its id.
/** @param {Plan} p @param {{kind?: string, cost?: number}} g */
export function skillPrices(p, g, S = null) {
  const rows = (GOAL_SKILLS[g.kind] ?? []).map(r => {
      const [group, i] = r.skill.split(':');
      return {
        ...r,
        mid: (r.low + r.high) / 2,
        has: !!p.skills?.[r.skill],
        name: S?.[group]?.skills[i]?.[0] ?? r.skill,
      };
    }),
    cost = g.cost ?? 0,
    at = (list, k) => Math.round(cost * list.reduce((t, r) => t * (1 - r[k]), 1)),
    has = rows.filter(r => r.has),
    say = list => list.map(r => `${r.name} ${pct(r.mid, 1)} (${pct(r.low)} to ${pct(r.high)})`).join(', ');
  return {
    rows,
    full: cost,
    have: at(has, 'mid'),
    could: at(rows, 'mid'),
    // The range of the lowest price: every skill at the high end of its range, then at the low end.
    couldLow: at(rows, 'high'),
    couldHigh: at(rows, 'low'),
    how: !rows.length
      ? 'No skill is listed for this kind of goal yet.'
      : `Full price ${money(cost)}. ` +
        (has.length
          ? `With the skills you have: ${say(has)}, each taken off what is left, ${money(at(has, 'mid'))}. `
          : '') +
        `With every skill here: ${say(rows)}, ${money(at(rows, 'mid'))} (between ${money(at(rows, 'high'))} and ` +
        `${money(at(rows, 'low'))}). Each saving is a guess: the middle of a range, not a promise. ` +
        [...new Set(rows.map(r => r.source))].join('. ') +
        '.',
  };
}
// The dates to tap for a new goal: four spans, the round ages people plan for (the next six more than five years
// off), any other age (typed), no date. 'age' and 'open' are not kept: the age typed, or the side tapped next, is.
/** @param {Plan} p */
export function whenChoices(p) {
  const ages = [55, 60, 65, 70, 75, 80, 85, 90].filter(a => a > (val(p, 'age') ?? 99) + 5).slice(0, 6);
  return [
    ...Object.entries({ y1: 'Within a year', y2: 'About 2 years', y3: 'About 3 years', y5: 'About 5 years' }),
    ...ages.map(a => [`age:${a}`, `At ${a}`]),
    ['age', 'Another age'],
    ['open', 'No date yet'],
  ];
}
// Every goal with a cost and a date: the one from the sharpening questions, then any added on the plan
// (p.goals: [{ id, kind, cost, when, repeat }]), each with its side.
/** @param {Plan} p */
const dated = p =>
  /** @type {any[]} */ ([
    { id: 'goal', kind: p.a?.goal_kind, cost: val(p, 'goal_amt'), when: p.a?.goal_when, help: val(p, 'goal_help') },
    ...(p.goals ?? []),
  ])
    .filter(g => GOALS[g.kind] && g.cost != null && goalWhen(p, g.when))
    .map(g => {
      // usual: what the goal costs with the skills the person has. price: that, the way picked on the map.
      const usual = skillPrices(p, g).have,
        way = wayOf(p, g.id),
        price = Math.round(usual * way.share);
      const tag = TAGS.find(([k]) => k === p.life?.tags?.[g.id])?.[1] ?? null;
      return { ...g, usual, way: way.id, tag, price, help: Math.min(price, g.help ?? 0), ...goalWhen(p, g.when) };
    });
// What both sides of work stopping say about a goal.
const core = ({ id, kind, name, side, cost, price, usual, way, tag, help }) => {
  name ??= GOALS[kind]; // a goal the travel agent suggested (math/suggest.js) keeps its own name
  return { id, kind, name, side, cost, price, usual, way, tag, help };
};
// The goals before work stops, each as a monthly amount: the one source for whether a goal fits and when it can be
// ready (card, timeline, suggestions). Spare money goes in rank order (p.life.rank, then math/values.js goalLean).
// can: months until it can be ready: by its date when its monthly amount fits beside the ones before it, else after
// the left-over money has filled those first. fits: can is no later than the date picked. why: when it does not.
/** @param {Plan} p */
export function goalPlans(p, now = new Date()) {
  const left = leftOver(p).v;
  // Heavy debt comes first (Eli's rule), so a goal starts the month it is gone, with the payments that frees.
  const heavy = toPay(p).filter(isHeavy),
    done = heavy.length && left > 0 ? debtPlan(p, now).debts.filter(d => heavy.some(x => x.id === d.id)) : [],
    wait = done.length && done.every(d => d.doneAt != null) ? Math.max(...done.map(d => d.doneAt)) : 0,
    room = (left ?? 0) + (wait ? heavy.reduce((s, d) => s + minimumOf(d), 0) : 0),
    rank = p.life?.rank ?? [],
    at = g => (rank.includes(g.id) ? rank.indexOf(g.id) : rank.length),
    list = dated(p).filter(g => g.side === 'before'),
    lean = g => at(g) * 1e6 - goalLean(p, g) * 1e3 + list.indexOf(g),
    order = [...list].sort((a, b) => lean(a) - lean(b));
  // Cash above a full cushion counts toward the first goal, then the next.
  const ld = ladder(p);
  let used = 0,
    t = 0,
    own = !ld.hold && ld.bige.done ? Math.max(0, ld.cash - ld.buffer.have - ld.bige.need) : 0;
  const out = order.map((g, i) => {
    const months = Math.round(g.years * 12),
      mine = Math.round(Math.min(own, g.price - g.help)),
      starts = wait < months ? wait : 0,
      monthly = Math.ceil((g.price - g.help - mine) / (months - starts) / 10) * 10,
      by =
        monthYear(addMonths(now, months)) + (g.past ? ' (the age you picked has passed: counted within a year)' : '');
    own -= mine;
    used += monthly;
    t = room > 0 && t != null ? Math.max(t, wait) + Math.ceil((g.price - g.help - mine) / room) : null;
    const beside = left != null && used <= room && wait < months,
      can = beside ? Math.min(t, months) : t,
      fits = left != null && can != null && can <= months,
      ready = can == null ? '' : ` At your pace it can be ready ${monthYear(addMonths(now, can))}.`,
      why = fits
        ? ''
        : wait >= months
          ? `high-interest debt comes first, and it is gone ${monthYear(addMonths(now, wait))}, after ${by}.${ready}`
          : `it needs ${money(monthly)} a month until ${by}, more than is left over.${ready}`;
    return { ...core(g), when: g.when, months, monthly, mine, starts, by, fits, can, why, rank: i };
  });
  return list.map(g => out.find(o => o.id === g.id));
}
// The goals after work stops: each a spend at an age (years: how many years in a row, 1 for a one-time spend),
// less what others cover. They are not saved for month by month: the retirement money pays them.
/** @param {Plan} p */
export function afterGoals(p) {
  const age = val(p, 'age') ?? 0;
  return dated(p)
    .filter(g => g.side === 'after')
    .map(g => ({
      ...core(g),
      net: g.price - g.help,
      age: Math.round(age + g.years),
      years: Math.max(1, Math.min(RULES.planToAge - Math.round(age + g.years), Math.round(Number(g.repeat) || 1))),
      by: `age ${Math.round(age + g.years)}` + (g.past ? ' (the age you picked has passed: counted now)' : ''),
    }));
}
// Every goal, both sides: the ones before work stops first.
/** @param {Plan} p @returns {any[]} */
export const everyGoal = (p, now = new Date()) => [...goalPlans(p, now), ...afterGoals(p)];
// What the goals after work stops add to the retirement number for stopping at an age: each spend still ahead
// marked down to that age at the plan's return after inflation (the present value of a known cost, the planner's
// usual way to size a lump sum). A spend dated before that age has left savings already (math/forecast.js pays each
// at its age), so the number no longer holds it.
export function goalPile(list, at, R) {
  let sum = 0;
  for (const g of list)
    for (let k = 0; k < g.years; k += 1) if (g.age + k >= at) sum += g.net / (1 + R) ** (g.age + k - at);
  return sum;
}
// The same goals as years of spending for someone who stops at `stop`: [[from age, to age, a year, name]], the years
// still ahead of that age.
export const goalYears = (list, stop) =>
  list.filter(g => g.age + g.years > stop).map(g => [Math.max(g.age, stop), g.age + g.years, g.net, g.name]);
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
      const put = i >= g.starts && i < g.months ? Math.min(g.monthly, g.price - got[k]) : 0;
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
        ...due.map(g => `${g.name[0].toUpperCase()}${g.name.slice(1)}: ${money(g.price)} is due`),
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
