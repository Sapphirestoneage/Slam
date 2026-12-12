// SPDX-License-Identifier: AGPL-3.0-only
// Spending after work stops, as two lines added together (Eli, Dec 12 2026). Everyday spending eases with age
// (RULES.phases: all of it, 80% from 75, 70% from 85). Health and insurance has its own price at each age: your own
// cover before Medicare, then Medicare's premiums, a supplement and what you pay out of pocket, each person.
// Long-term care late in life is a what-if. Each health number starts typical, with its year; the person's own
// number (kept in p.quotes) replaces it. Pure.
import { REF } from './ref.js?v=fa05307f';
import { RULES, RETIRE_SPEND } from './rules.js?v=fa05307f';
import { val, couple, spending } from './picture.js?v=fa05307f';
import { money, pct, short } from './fmt.js?v=fa05307f';
/** @typedef {import('../types.js').Plan} Plan */

const LATER = REF.health.later,
  CURVE = REF.health.curve,
  curveAt = age => CURVE.ratios[Math.max(0, Math.min(CURVE.ratios.length - 1, Math.round(age) - CURVE.from))];

// The typical health numbers, as a card shows them: grey until the person's own replaces one.
export const HEALTH_NUMS = [
  ['partB', 'Medicare Part B, a month'],
  ['partD', 'A Medicare drug plan (Part D), a month'],
  ['supplement', 'A Medicare supplement, a month'],
  ['pocket', 'Out of pocket on Medicare, a month'],
  ['care', 'Long-term care, a year'],
].map(([k, label]) => ({ k, key: `after.${k}`, label, v: LATER[k].v, date: LATER[k].asOf, source: LATER[k].shown }));
/** @param {Plan} p */
export const healthNum = (p, k) => p.quotes?.[`after.${k}`] ?? LATER[k].v;

// The ages of the household in the year you are yourAge: you, and your partner when there is one.
/** @param {Plan} p */
const agesAt = (p, yourAge) => {
  const age = val(p, 'age') ?? yourAge;
  return [yourAge, ...(couple(p) ? [yourAge + (val(p, 'p_age') ?? age) - age] : [])];
};

// Health insurance before Medicare: the household's benchmark price a month when you are yourAge. The benchmark is
// for a 40-year-old; in most states the price rises with age along the federal curve (about double by 60). New
// York does not price by age. Each person is priced at their own age and leaves the plan at 65.
/** @param {Plan} p */
export function benchmarkAt(p, yourAge) {
  const place = ['NY', 'NYC'].includes(p.a?.state) ? 'NY' : 'us',
    flat = CURVE.noAgeRating.includes(place);
  return agesAt(p, yourAge)
    .filter(a => a < RULES.medicareAge)
    .reduce((sum, a) => sum + REF.health[place] * (flat ? 1 : curveAt(a) / curveAt(40)), 0);
}

// From 65, a month for the household: Part B, a drug plan, a supplement and out of pocket, for each person on it.
/** @param {Plan} p */
export const medicareMonth = p => ['partB', 'partD', 'supplement', 'pocket'].reduce((s, k) => s + healthNum(p, k), 0);
/** @param {Plan} p */
export const medicareAt = (p, yourAge) =>
  agesAt(p, yourAge).filter(a => a >= RULES.medicareAge).length * medicareMonth(p);

// The share of everyday spending at an age: all of it, then 80% from 75 and 70% from 85.
export const everydayPart = age => (RULES.phases.find(x => age >= x.from && age < x.to) ?? RULES.phases.at(-1)).part;

// Your own cover a month before 65, as the plan counts it: what was picked on After work stops, else the benchmark
// plan when work stops, else nothing when you already buy your own (it is in your spending).
/** @param {Plan} p */
export const ownCover = (p, stop) =>
  p.later?.health ?? (p.a?.health === 'market' ? 0 : Math.round(benchmarkAt(p, stop)));

// The part of the FI number that is for health and insurance (Eli, Dec 12 2026, answer to 681e). From 65 the cost
// lasts for life, so it is sized like everyday spending: a year of it divided by the share you take each year.
// Before 65, buying your own cover is a cost for those years only, so each of those years is counted once. With
// two people both are counted from the day work stops (a younger partner a little early, which errs on the safe
// side). draw: the share taken each year. own: your own cover a month in the first year.
/** @param {Plan} p */
export function healthPile(p, draw, stop = val(p, 'retire_age') ?? RULES.retireAge, own = ownCover(p, stop)) {
  const people = couple(p) ? 2 : 1,
    yearly = medicareMonth(p) * 12 * people,
    lasting = draw ? yearly / draw : 0,
    bench0 = benchmarkAt(p, stop);
  let bridge = 0,
    years = 0;
  for (let a = stop; bench0 > 0 && a < RULES.planToAge && benchmarkAt(p, a) > 0; a += 1) {
    bridge += ((own * benchmarkAt(p, a)) / bench0) * 12;
    years += 1;
  }
  const how =
    `Health and insurance: from ${RULES.medicareAge}, ${money(yearly)} a year (Medicare premiums, a supplement and ` +
    `out of pocket${people > 1 ? ', for two' : ''}) / ${pct(draw, 1)} = ${money(lasting)}.` +
    (bridge > 0
      ? ` Before ${RULES.medicareAge}, your own cover for the ${years} ${years === 1 ? 'year' : 'years'} from ` +
        `${stop}: ${money(bridge)}, each year counted once.`
      : '');
  return { v: lasting + bridge, lasting, bridge, yearly, years, how };
}
// The FI number in words, as its two parts (Eli's example: "$1.1M for everyday life, plus $240k for health").
export const fiSay = (everyday, health) => `${short(everyday)} for everyday life, plus ${short(health)} for health`;

// The two lines, stretch by stretch, from the age work stops to the age the plan runs to. A new stretch starts
// where either line changes: at 75 and 85, and when each person reaches Medicare.
/** @param {Plan} p */
export function twoLines(p) {
  const base = (spending(p).v ?? 0) * (RETIRE_SPEND[p.a?.ret_spend] ?? 1),
    stop = val(p, 'retire_age') ?? RULES.retireAge,
    end = RULES.planToAge;
  if (!base) return null;
  const own = ownCover(p, stop),
    bench0 = benchmarkAt(p, stop),
    theirs = agesAt(p, stop)[1],
    cuts = [stop, RULES.medicareAge, theirs == null ? null : stop + RULES.medicareAge - theirs, end]
      .concat(RULES.phases.map(x => x.from))
      .filter(a => a != null && a >= stop && a <= end),
    marks = [...new Set(cuts)].sort((a, b) => a - b);
  const rows = marks.slice(0, -1).map((from, i) => {
    const everyday = base * everydayPart(from),
      // Before 65 the price you picked moves with the benchmark for the household's ages then.
      cover = bench0 > 0 ? (own * benchmarkAt(p, from)) / bench0 : 0,
      health = cover + medicareAt(p, from);
    return {
      name: RULES.phases.find(x => x.part === everydayPart(from)).name,
      from,
      to: marks[i + 1],
      everyday,
      health,
    };
  });
  const years = end - stop,
    avg = rows.reduce((s, r) => s + (r.to - r.from) * everydayPart(r.from), 0) / years;
  return {
    base,
    stop,
    avg,
    medicare: medicareMonth(p),
    rows: rows.map(r => [
      `${r.name}: age ${r.from} to ${r.to}`,
      `${money(r.everyday)} + ${money(r.health)} health = ${money(r.everyday + r.health)} a month`,
    ]),
    lines: rows,
    words: { avg: pct(avg), base: money(base), medicare: money(medicareMonth(p)), care: money(healthNum(p, 'care')) },
  };
}
