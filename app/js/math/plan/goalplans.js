// SPDX-License-Identifier: AGPL-3.0-only
// Goals with a cost and a date. A goal before work stops is a monthly amount: what others cover and cash above the
// emergency fund come off first, and it waits until the starter emergency fund is full and the high-interest debt is
// gone. A goal after work stops is spending at an age, paid from the retirement money, so it is part of the retirement
// number. Pure.
import { val, bigE } from '../core/picture.js?v=de841513';
import { ladder } from '../core/flow.js?v=de841513';
import { debtPlan } from '../today/moves.js?v=de841513';
// forecast.js reads this file too: each uses the other only inside a function, never while loading.
import { walk, freed, lifeChanges } from './forecast.js?v=de841513';
import { notCounted, gapFirst } from '../core/waits.js?v=de841513';
import { isRetired } from '../core/income.js?v=de841513';
import { RULES, GOAL_SKILLS, WAYS } from '../core/rules.js?v=de841513';
import { money, pct, monthYear, addMonths } from '../core/fmt.js?v=de841513';
import { goalLean } from './values.js?v=de841513';
import { goalPrice } from './rises.js?v=de841513';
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
const dated = (p, now = new Date()) =>
  /** @type {any[]} */ ([
    { id: 'goal', kind: p.a?.goal_kind, cost: val(p, 'goal_amt'), when: p.a?.goal_when, help: val(p, 'goal_help') },
    ...(p.goals ?? []),
  ])
    .filter(g => GOALS[g.kind] && g.cost != null && goalWhen(p, g.when))
    .map(g => {
      // usual: what the goal costs with the skills the person has. price: that, the way picked on the map, at the
      // goal's date (rise: how fast such a price goes up next to other prices, math/plan/rises.js).
      const usual = skillPrices(p, g).have,
        way = wayOf(p, g.id),
        rise = goalPrice(p, g, Math.round(usual * way.share), now),
        price = rise.v;
      const tag = TAGS.find(([k]) => k === p.life?.tags?.[g.id])?.[1] ?? null;
      return { ...g, usual, way: way.id, tag, price, rise, help: Math.min(price, g.help ?? 0), ...goalWhen(p, g.when) };
    });
// The line beside a goal's price, the same on every page: the way picked and the full price it comes from. null: nothing
// was picked and no skill takes anything off, so the price is the full price.
const priceSay = ({ way, usual, cost }) =>
  way === 'usual' && usual === cost
    ? null
    : `The ${WAYS.find(w => w.id === way).name} way${usual < cost ? ', with the skills you have' : ''}. ` +
      `The full price is ${money(cost)}.`;
// What both sides of work stopping say about a goal.
const core = ({ id, kind, name, side, cost, price, rise, usual, way, tag, help }) => {
  name ??= GOALS[kind]; // a goal the travel agent suggested (math/plan/suggest.js) keeps its own name
  return { id, kind, name, side, cost, price, rise, usual, way, tag, help, priceSay: priceSay({ way, usual, cost }) };
};
// The goals before work stops, each as a monthly amount from the month the plan has money for goals (starts) to the month
// it is wanted, and `at` is the one date every screen shows: the month its money is in place. Money goes in rank order
// (p.life.rank, then math/plan/values.js goalLean), and a goal that does not fit (fits: false) takes what is free, so its date
// comes later. runs: what goes in, as [from, to, a month]. put: the one monthly amount every page shows, what really goes
// in from the month it starts (starts, 0: now), the same as the goal calendar; putSay: that in words; each: with its month.
// monthly: what the date wanted would take, for the math. waits: an amount on the lists is missing, so nothing is dated.
// undated: the words where a date would stand (null: it has one).
/** @param {Plan} p @returns {any[]} */
export function goalPlans(p, now = new Date()) {
  const list = dated(p, now).filter(g => g.side === 'before');
  if (!list.length) return [];
  const rank = p.life?.rank ?? [],
    at = g => (rank.includes(g.id) ? rank.indexOf(g.id) : rank.length),
    lean = g => at(g) * 1e6 - goalLean(p, g) * 1e3 + list.indexOf(g),
    order = [...list].sort((a, b) => lean(a) - lean(b));
  // Heavy debt comes first (Eli's rule), so a goal starts the month it is gone, with the payments that frees. Time off
  // and every other life change count: a month with no money free puts nothing in.
  const plan = debtPlan(p, now),
    debts = freed(p, plan),
    heavyGone = Math.max(0, ...debts.filter(d => d.heavy).map(d => d.gone)),
    waits = plan.waits ? notCounted(p).needs('paid') : null,
    gap = gapFirst(p, now),
    path = walk(p, { changes: lifeChanges(p, now), debts, heavyGone }),
    open = path.open.map((v, m) => (m < heavyGone || waits || gap ? 0 : Math.max(0, v))),
    free = open.findIndex(v => v > 0); // the first month with money for goals
  // Cash above a full cushion counts toward the first goal, then the next, unless time off needs it before then.
  const ld = ladder(p);
  let own = waits || gap || ld.hold || !ld.bige.done ? 0 : Math.max(0, ld.cash - ld.buffer.have - ld.bige.need);
  const done = order.map((g, rank) => {
    const pick = p.life?.wants?.[g.id],
      asap = pick === 'asap',
      months = asap ? 1 : Math.max(1, wantMonths(p, pick, now) ?? Math.round(g.years * 12)),
      low = Math.min(...path.cash.slice(0, months)) - (bigE(p).v ?? 0),
      mine = Math.round(Math.max(0, Math.min(own, g.price - g.help, low))),
      rest = g.price - g.help - mine,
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
    // The first amount that goes in more than once: what the goal before it left in one month is not the amount.
    const main = runs.find(([a, b]) => b - a > 1) ?? runs[0],
      starts = !rest && !waits ? 0 : runs[0]?.[0] ? main[0] : (runs[0]?.[0] ?? null),
      later = runs.slice(runs.indexOf(main) + 1, -1), // up to the last month, which takes what is left
      // At first: more goes in as debts end, or less while a goal ahead of it is paid.
      putSay = `${money(main?.[2] ?? 0)} a month` + (later.some(r => Math.abs(r[2] - main[2]) >= 1) ? ' at first' : ''),
      from = starts > 0 ? monthYear(addMonths(now, starts)) : null,
      want = monthYear(addMonths(now, months)),
      fits = at != null && (asap || at <= months),
      by =
        monthYear(addMonths(now, at ?? months)) +
        (g.past ? ' (the age you picked has passed: counted within a year)' : '');
    // The goal in one sentence, the same on the goals card and in the list of things to do.
    const say = waits
      ? `It ${waits} first, and high-interest debt is paid before it.`
      : at == null
        ? 'Nothing is free for it yet, so it has no date.'
        : !rest
          ? 'That covers it.'
          : (from
              ? `It starts in ${from}: your starter emergency fund, high-interest debt` +
                `${runs[0][0] > free ? ', any time off and the goals ranked before it' : ' and any time off'} come first. `
              : '') +
            (fits
              ? 'It fits in what is left over.'
              : `To have it by ${want} takes more than what is free each month, so your plan has it in place by ${by}. ` +
                'A lower cost or more left over brings it closer.');
    return {
      ...{ ...core(g), when: g.when, months, monthly, mine, at, runs, waits, rank },
      ...{ starts, by, want, fits, say, put: Math.round(main?.[2] ?? 0) },
      ...{ putSay, each: putSay + (from ? `${/first$/.test(putSay) ? ',' : ''} from ${from}` : '') },
      undated: at == null ? (waits ?? gap ?? 'no date in view yet') : null,
    };
  });
  return list.map(g => done.find(x => x.id === g.id));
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
// What pays a goal after work stops, in words. While more goes out than comes in, that money is not on its way yet.
/** @param {Plan} p */
export const paidFrom = (p, now = new Date()) =>
  ['from your retirement money', gapFirst(p, now)].filter(Boolean).join(', ');
// Every goal, both sides: the ones before work stops first.
/** @param {Plan} p @returns {any[]} */
export const everyGoal = (p, now = new Date()) => [...goalPlans(p, now), ...afterGoals(p)];
// What the goals after work stops add to the retirement number for stopping at an age: each spend still ahead
// marked down to that age at the plan's return after inflation (the present value of a known cost, the planner's
// usual way to size a lump sum). A spend dated before that age has left savings already (math/plan/forecast.js pays each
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
        ...due.map(g => `${g.name[0].toUpperCase()}${g.name.slice(1)}: ${money(g.price)} is due`),
      ].join('. '),
      due: due.length > 0,
      saved,
    });
  }
  const start = open.length ? Math.min(...open.map(g => g.runs[0][0])) : 0,
    help = goals.reduce((s, g) => s + g.help, 0);
  // From the first month something goes in or is due: the months before that are said in one line, not as empty rows.
  const from = rows.findIndex(r => r.total > 0 || r.due),
    shown = rows.slice(Math.max(0, from)),
    first = rows.findIndex(r => r.total > 0);
  return {
    // What the goals take together the first month something goes in.
    together:
      first < 0 ? null : `${money(rows[first].total)} a month at first${first ? `, from ${rows[first].month}` : ''}`,
    // A page is twelve months; the last page holds what is left.
    pages: Array.from({ length: Math.ceil(shown.length / 12) }, (_, i) => shown.slice(i * 12, i * 12 + 12)),
    note: [
      waits && `This ${waits} first: high-interest debt is paid before you save for a goal, and a blank is not zero.`,
      !waits && goals.some(g => g.at == null) && goals.find(g => g.at == null).say.replace('it yet', 'a goal yet'),
      start > 0 &&
        `Setting aside starts in ${monthYear(addMonths(now, start))}: your starter emergency fund, high-interest debt and ` +
          'any time off come first.',
      far.length > 0 && !open.length && 'What you have already covers it, so there is nothing to set aside.',
      help > 0 && `In place counts the ${money(help)} from others from the start.`,
    ]
      .filter(Boolean)
      .join(' '),
    how:
      'Each goal: what it costs at its date, less what others cover and what you already have, over the months with money ' +
      'free until then, rounded up to $10. The starter emergency fund and high-interest debt go first, and a month of time off puts ' +
      'nothing in. When that is more than what is left over, the goal takes what is free and its date comes later. Close, ' +
      'not exact: a goal\u2019s date is the year you tapped, counted from today.',
  };
}
