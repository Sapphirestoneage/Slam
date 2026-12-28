// SPDX-License-Identifier: AGPL-3.0-only
// What matters to you (p.values): weights for six life areas from "which matters more" taps, the real floor, where
// the month goes beside what matters, and the order of the goals. Nothing here judges. Pure.
import { RULES } from '../core/rules.js?v=de841513';
import { val, both, spending } from '../core/picture.js?v=de841513';
import { GROUPS } from '../money/actual.js?v=de841513';
import { AREAS, PAIRS, COUNTS_AS, GOAL_AREA, tagsFor } from './valuelist.js?v=de841513';
import { money, pct, num } from '../core/fmt.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

/** @param {string[]} pair */
export const pairKey = pair => pair.join('|');

// The next pair to ask, or null when all ten have an answer.
/** @param {Plan} p */
export const nextPair = p => PAIRS.find(pr => !p.values?.pairs?.[pairKey(pr)]) ?? null;

// The weights. Each area's score is (times picked + 1) / (times asked + 2): its share of the pairs it won, pulled a
// little toward one half so an area that lost every pair still counts (paired comparison with add-one smoothing,
// the rule of succession). A weight is the score over the sum of the six, so with no taps every area weighs the same.
/** @param {Plan} p */
export function weights(p) {
  const said = p.values?.pairs ?? {},
    rows = AREAS.map(([id, name]) => {
      // A pair that was skipped has no pick, so it is not counted as asked.
      const mine = PAIRS.filter(pr => pr.includes(id) && pr.includes(said[pairKey(pr)])),
        wins = mine.filter(pr => said[pairKey(pr)] === id).length;
      return { id, name, wins, asked: mine.length, score: (wins + 1) / (mine.length + 2), w: 0 };
    }),
    sum = rows.reduce((t, r) => t + r.score, 0),
    answered = PAIRS.filter(pr => pr.includes(said[pairKey(pr)])).length;
  for (const r of rows) r.w = r.score / sum;
  return {
    rows,
    answered,
    of: PAIRS.length,
    how:
      rows
        .map(r => `${r.name}: picked ${r.wins} of ${r.asked}, (${r.wins} + 1) / (${r.asked} + 2) = ${num(r.score, 2)}`)
        .join('. ') +
      `. Each one over their sum (${num(sum, 2)}) is its weight. The + 1 and + 2 keep an area from reading as nothing ` +
      'after a few taps.',
  };
}

// The one or two areas that matter most: picked at least once, the heaviest first.
/** @param {Plan} p */
export const topAreas = p =>
  weights(p)
    .rows.filter(r => r.wins > 0)
    .sort((a, b) => b.w - a.w)
    .slice(0, 2);

// How much "Could trim" trims: the person's own share (0 to 100%), else the house guess.
/** @param {Plan} p */
export const trimRate = p => Math.min(1, Math.max(0, p.values?.trim ?? RULES.valuesTrim));

// The real floor: a month of spending if every group marked Could trim came down by the trim share and every group
// marked Could drop went to zero. Everything else stays as it is. said: at least one group has a mark.
/** @param {Plan} p */
export function realFloor(p) {
  const now = spending(p).v,
    rate = trimRate(p),
    tags = p.values?.groups ?? {},
    parts = GROUPS.map(([k, name]) => {
      const was = val(p, k) ?? 0,
        // A mark the group cannot have (Could drop on Home) reads as the nearest one it can: Could trim.
        tag = !tags[k] || tagsFor(k).some(t => t[0] === tags[k]) ? (tags[k] ?? null) : 'trim',
        cut = tag === 'drop' ? was : tag === 'trim' ? Math.round(was * rate) : 0;
      return { id: k, name, was, tag, cut };
    }),
    cut = parts.reduce((t, x) => t + x.cut, 0),
    said = parts.some(x => x.tag),
    known = parts.reduce((t, x) => t + x.was, 0),
    // Spending given as one total: the groups hold no amounts, so what a mark would take off is not known.
    needs = now == null ? 'Needs your spending.' : said && !known ? 'Needs your spending by group first.' : null;
  if (needs) return { v: null, now, cut: 0, rate, parts, said, how: needs };
  const v = Math.max(0, now - cut),
    moved = parts.filter(x => x.cut > 0);
  return {
    v,
    now,
    cut: now - v,
    rate,
    parts,
    said,
    how:
      `${money(now)} a month now` +
      moved
        .map(x => ` - ${money(x.cut)} (${x.name}, ${x.tag === 'drop' ? 'dropped' : `trimmed ${pct(rate)}`})`)
        .join('') +
      ` = ${money(v)}. ` +
      (now > known ? `${money(now - known)} of it is in no group, so it stays as it is. ` : '') +
      (p.values?.trim == null
        ? `Trimming by ${pct(rate)} is a guess (SLAM's own share for trimming one line). Pick your own beside it.`
        : `You set the trim at ${pct(rate)}.`),
  };
}

const lineAmounts = p => ({
  ...Object.fromEntries(GROUPS.map(([k]) => [k, val(p, k) ?? 0])),
  support: [].concat(p.a?.dependents ?? []).includes('parent') ? (val(p, 'support_amt') ?? 0) : 0,
  giving: p.a?.giving_on === 'yes' ? Math.round((val(p, 'giving_year') ?? 0) / 12) : 0,
  retire: both(p, 'retire_monthly'),
  save: val(p, 'save_now') ?? 0,
});

// For each area, its share of the month beside its weight: two numbers side by side, no verdict. ready: at least one
// pair has an answer, and a spending group has an amount (with one total, only what is put away could be shared out).
/** @param {Plan} p */
export function match(p) {
  const amt = lineAmounts(p),
    w = weights(p),
    sums = Object.fromEntries(AREAS.map(([id]) => [id, 0]));
  for (const [line, shares] of Object.entries(COUNTS_AS))
    for (const [area, part] of Object.entries(shares)) sums[area] += (amt[line] ?? 0) * part;
  const total = Object.values(sums).reduce((t, x) => t + x, 0);
  return {
    ready: w.answered > 0 && GROUPS.some(([k]) => amt[k] > 0),
    total,
    rows: w.rows.map(r => ({
      id: r.id,
      name: r.name,
      amt: Math.round(sums[r.id]),
      share: total ? sums[r.id] / total : 0,
      w: r.w,
    })),
    how:
      `Of ${money(total)} a month (the five spending groups, what goes to family and giving, and what you put away), ` +
      AREAS.map(([id, name]) => `${name} ${money(sums[id])}`).join(', ') +
      '. Food counts 70% as Home and 30% as Fun; getting around half Work, half Freedom; bills half Safety, half ' +
      'Fun; fun 70% Fun and 30% People; retirement saving is Freedom, other saving is Safety. That split is a guess ' +
      'for everyone, so read the bars as a rough picture.',
  };
}

// The order of goals nobody ranked by hand: firm on both price and date first, then firm on one, then by the weight
// of the area the goal leans on. A higher number comes first. 0 until something was said.
/** @param {Plan} p @param {{id: string, kind?: string}} g */
export function goalLean(p, g) {
  if (!p.values) return 0;
  const f = p.values.goals?.[g.id] ?? {},
    firm = (f.price === 'firm' ? 1 : 0) + (f.date === 'firm' ? 1 : 0),
    w = weights(p).rows.find(r => r.id === GOAL_AREA[g.kind])?.w ?? 0;
  return firm + w; // a weight is under 1, so being firm always comes first
}

// What the taps changed, said when Done is tapped: [words, the screen that shows it]. order: the names of the goals
// in their order now (math/plan/life.js rankedGoals). A rank made by hand on Goals and life stays, and the line says so.
/** @param {Plan} p @param {string[]} order */
export function valuesSaid(p, order) {
  const top = topAreas(p).map(r => r.name),
    f = realFloor(p);
  return [
    top.length && [
      `What matters most now: ${top.join(' and ')}. Your values plan puts your spending in that order.`,
      'valuesplan',
    ],
    f.said && f.v != null && [`Your real floor is ${money(f.v)} a month. Money out shows it.`, 'out'],
    order.length > 1 && [
      `Your goals ${p.life?.rank?.length ? 'stay in the order you ranked' : 'are now in this order'}: ` +
        `${order.join(', ')}. Goals and life shows it.`,
      'life',
    ],
  ].filter(Boolean);
}
// A goal's Firm or Flexible in words, for its card ("Price firm, date flexible"). '' until one is said.
export const firmSay = (p, id) => {
  const f = p.values?.goals?.[id] ?? {},
    said = ['price', 'date'].filter(k => f[k]).map(k => `${k} ${f[k] === 'firm' ? 'firm' : 'flexible'}`);
  return said.join(', ').replace(/^./, c => c.toUpperCase());
};
// One line for Goals and life while what the person said, not a rank made by hand, sets the order of the goals.
export const orderSay = (p, goals) =>
  goals.some(g => !(p.life?.rank ?? []).includes(g.id) && goalLean(p, g) > 0)
    ? 'What you said matters sets the order of your goals: firm ones first. Rank your goals, just below, changes it.'
    : '';

// Where the taps stand, for the row on Today and the top of the screen.
/** @param {Plan} p */
export function valuesProgress(p) {
  const v = p.values ?? {},
    pairs = weights(p).answered,
    groups = Object.keys(v.groups ?? {}).length;
  return {
    started: pairs + groups + (v.ideal ?? []).length > 0,
    done: !!v.done,
    line: `${pairs} of ${PAIRS.length} pairs, ${groups} of ${GROUPS.length} spending groups`,
    top: topAreas(p).map(r => r.name),
  };
}
