// SPDX-License-Identifier: AGPL-3.0-only
// What matters to you (p.values): weights for six life areas from "which matters more" taps, the real floor ("what
// you need if you trimmed what you said you could"), where the month goes beside what matters, and the order of the
// goals. Nothing here judges: it sets two shares side by side and leaves the reading to the person. Pure.
import { RULES } from './rules.js?v=8b8a0832';
import { val, both, spending } from './picture.js?v=8b8a0832';
import { GROUPS } from './actual.js?v=8b8a0832';
import { AREAS, PAIRS, COUNTS_AS, GOAL_AREA, tagsFor } from './valuelist.js?v=8b8a0832';
import { money, pct, num } from './fmt.js?v=8b8a0832';
/** @typedef {import('../types.js').Plan} Plan */

/** @param {string[]} pair */
export const pairKey = pair => pair.join('|');
const nameOf = Object.fromEntries(AREAS.map(([id, name]) => [id, name]));

// The next pair to ask, or null when all ten have an answer.
/** @param {Plan} p */
export const nextPair = p => PAIRS.find(pr => !p.values?.pairs?.[pairKey(pr)]) ?? null;

// The weights. Each area's score is (times picked + 1) / (times asked + 2): its share of the pairs it won, pulled a
// little toward one half so an area that lost every pair still counts for something, and one never asked about
// sits at one half (paired comparison with add-one smoothing, the rule of succession). A weight is the score over
// the sum of the six scores, so the weights add to 100%. With no taps every area weighs the same.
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

// How much "Could trim" trims: the person's own share, else the house guess.
/** @param {Plan} p */
export const trimRate = p => p.values?.trim ?? RULES.valuesTrim;

// The real floor: a month of spending if every group marked Could trim came down by the trim share and every group
// marked Could drop went to zero. Home is never dropped. A group with no mark, and everything outside the five
// groups (what goes to family, once-a-year costs), stays as it is. said: at least one group has a mark.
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
    said = parts.some(x => x.tag);
  if (now == null) return { v: null, now, cut: 0, rate, parts, said, how: 'Needs your spending.' };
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
      (p.values?.trim == null
        ? `Trimming by ${pct(rate)} is a guess (SLAM's own share for trimming one line). Pick your own beside it.`
        : `You set the trim at ${pct(rate)}.`),
  };
}

// Each line of the month in dollars, by its name in COUNTS_AS.
const lineAmounts = p => ({
  ...Object.fromEntries(GROUPS.map(([k]) => [k, val(p, k) ?? 0])),
  support: [].concat(p.a?.dependents ?? []).includes('parent') ? (val(p, 'support_amt') ?? 0) : 0,
  giving: p.a?.giving_on === 'yes' ? Math.round((val(p, 'giving_year') ?? 0) / 12) : 0,
  retire: both(p, 'retire_monthly'),
  save: val(p, 'save_now') ?? 0,
});

// Does your money match what matters: for each area, its share of the month beside its weight. No verdict: two
// numbers side by side. ready: there is money to share out and at least one pair has an answer.
/** @param {Plan} p */
export function match(p) {
  const amt = lineAmounts(p),
    w = weights(p),
    sums = Object.fromEntries(AREAS.map(([id]) => [id, 0]));
  for (const [line, shares] of Object.entries(COUNTS_AS))
    for (const [area, part] of Object.entries(shares)) sums[area] += (amt[line] ?? 0) * part;
  const total = Object.values(sums).reduce((t, x) => t + x, 0);
  return {
    ready: total > 0 && w.answered > 0,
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
    top: [...weights(p).rows]
      .sort((a, b) => b.w - a.w)
      .slice(0, 2)
      .map(r => nameOf[r.id]),
  };
}
