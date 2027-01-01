// SPDX-License-Identifier: AGPL-3.0-only
// Spending after work stops, as two lines added together (Eli, Dec 12 2026). Everyday spending eases with age
// (RULES.phases: all of it, 80% from 75, 70% from 85). Health and insurance has its own price at each age: your own
// cover before Medicare, then Medicare's premiums and what you pay out of pocket, each person.
// Long-term care late in life is a what-if. Each health number starts typical, with its year; the person's own
// number (kept in p.quotes) replaces it. Pure.
import { REF } from '../core/ref.js?v=3ab1b293';
import { RULES, RETIRE_SPEND, SIM } from '../core/rules.js?v=3ab1b293';
import { val, couple, spending, takeHome } from '../core/picture.js?v=3ab1b293';
import { isRetired } from '../core/income.js?v=3ab1b293';
import { money, pct, short, num } from '../core/fmt.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

const LATER = REF.health.later,
  CURVE = REF.health.curve,
  curveAt = age => CURVE.ratios[Math.max(0, Math.min(CURVE.ratios.length - 1, Math.round(age) - CURVE.from))];

// The typical health numbers, as a card shows them: grey until the person's own replaces one.
// A supplement is not counted twice (Eli, Dec 12 2026): the out-of-pocket number is an average over people with and
// without one, so the typical supplement adds nothing. A person's own price for one is added when they give it.
const TYPICAL = k => (k === 'supplement' ? 0 : LATER[k].v);
export const HEALTH_NUMS = [
  ['partB', 'Medicare Part B, a month'],
  ['partD', 'A Medicare drug plan (Part D), a month'],
  ['supplement', 'A Medicare supplement, a month, if you buy one'],
  ['pocket', 'Out of pocket on Medicare, a month'],
  ['care', 'Long-term care, a year'],
].map(([k, label]) => ({ k, key: `after.${k}`, label, v: TYPICAL(k), date: LATER[k].asOf, source: LATER[k].shown }));
/** @param {Plan} p */
export const healthNum = (p, k) => p.quotes?.[`after.${k}`] ?? TYPICAL(k);

// The ages of the household in the year you are yourAge: you, and your partner when there is one.
/** @param {Plan} p */
const agesAt = (p, yourAge) => {
  const age = val(p, 'age') ?? yourAge;
  return [yourAge, ...(couple(p) ? [yourAge + ((val(p, 'p_age') ?? age) - age)] : [])];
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

// From 65, a month for each person: Part B, a drug plan and out of pocket (and a supplement, at their own price).
/** @param {Plan} p */
export const medicareMonth = p => ['partB', 'partD', 'supplement', 'pocket'].reduce((s, k) => s + healthNum(p, k), 0);
// Whose health costs from 65 are added on top of spending at an age: everyone, but not a retired person already on
// Medicare, whose costs are in what they say they spend now. One rule for the plan line, the replay, the FI number,
// the savings each year and the workbook.
/** @param {Plan} p */
export const onTop = (p, yourAge) => {
  const now = isRetired(p) ? agesAt(p, val(p, 'age') ?? yourAge) : [];
  return agesAt(p, yourAge).filter((a, i) => !(now[i] >= RULES.medicareAge));
};
/** @param {Plan} p */
export const medicareAt = (p, yourAge) =>
  onTop(p, yourAge).filter(a => a >= RULES.medicareAge).length * medicareMonth(p);

// The share of everyday spending at an age: all of it, then 80% from 75 and 70% from 85.
export const everydayPart = age => (RULES.phases.find(x => age >= x.from && age < x.to) ?? RULES.phases.at(-1)).part;

// Your own cover a month before 65, as the plan counts it: what was picked on After work stops, else the benchmark
// plan when work stops, else nothing when you already buy your own (it is in your spending).
/** @param {Plan} p */
export const ownCover = (p, stop) =>
  p.later?.health ?? (p.a?.health === 'market' ? 0 : Math.round(benchmarkAt(p, stop)));

// What a month of health insurance costs when work stops: the choices, with the benchmark plan for their state and
// age second (the default). Someone who already buys their own has it in their spending, so the default is nothing.
/** @param {Plan} p */
export function healthChoices(p, stop = val(p, 'age') ?? 40) {
  const bench = Math.round(benchmarkAt(p, stop)),
    own = p.a?.health === 'market';
  const list = [
    [0, 'Already in my spending'],
    [bench, `${money(bench)} (benchmark plan at ${Math.round(stop)})`],
    ...[1.5, 2].map(k => Math.round((bench * k) / 50) * 50).map(v => [v, money(v)]),
  ];
  return own ? [list[1], list[0], ...list.slice(2)] : list;
}

// A pension that someone still working expects (pension, pension_amt, pension_age, pension_cola): a year of it when
// you are yourAge, in today's dollars. Nothing before its start age. One that does not rise with prices buys less
// each year after it starts, by the planning number for inflation (SIM.inflation).
/** @param {Plan} p */
export function pensionAt(p, yourAge) {
  const amt = val(p, 'pension_amt'),
    from = val(p, 'pension_age') ?? RULES.retireAge;
  if (p.a?.pension !== 'yes' || !(amt > 0) || isRetired(p) || yourAge < from) return 0;
  return amt * 12 * (p.a?.pension_cola === 'yes' ? 1 : (1 + SIM.inflation) ** -Math.floor(yourAge - from));
}

// Money that keeps coming for life once work has stopped, so the pile does not have to cover it. Retired: what
// comes in now (Social Security, a pension), from today. Still working: the Social Security benefit the person
// typed in from their statement, for each person, from the age it is paid in full (RULES.ssAge), and a pension they
// typed in, from its start age (the average year of it to the age the plan runs to, when it does not rise with
// prices). An estimate is not counted, only a number the person gave. Never more than a year of spending plus
// Medicare: extra is not a pile.
/** @param {Plan} p @returns {{ year: number, from: number, name: string, full?: number }[]} */
export function lifeIncome(p) {
  const age = val(p, 'age') ?? 0,
    retired = isRetired(p);
  const rows = retired
    ? [{ year: (takeHome(p).v ?? 0) * 12, from: 0, name: 'what comes in now' }]
    : ['', ...(couple(p) ? ['p_'] : [])].map(pre => ({
        year: (val(p, `${pre}ss_pia`) ?? 0) * 12,
        from: RULES.ssAge + (pre ? age - (val(p, 'p_age') ?? age) : 0),
        name: 'Social Security',
      }));
  const most =
      (spending(p).v ?? 0) * (RETIRE_SPEND[p.a?.ret_spend] ?? 1) * 12 + medicareMonth(p) * 12 * onTop(p, age).length,
    start = val(p, 'pension_age') ?? RULES.retireAge,
    span = Math.max(1, RULES.planToAge - start);
  let pension = 0;
  for (let a = start; a < start + span; a += 1) pension += pensionAt(p, a) / span;
  rows.push({ year: pension, from: start, name: 'your pension' });
  const all = rows.reduce((s, x) => s + x.year, 0),
    part = all > most ? most / all : 1;
  return rows.filter(x => x.year > 0).map(x => ({ ...x, year: x.year * part, full: x.year }));
}

// The part of the FI number that is for health and insurance (Eli, Dec 12 2026, answers to 681 and 682), for
// every month work could stop from the age `from` on. It has two parts.
//   From 65, for life: a year of Medicare costs divided by the share taken each year, for each person. That money
//   is needed at 65, not on the day work stops, so it is marked down by the plan's own return for each year it has
//   to grow until that person is 65. At 65 or older there is no markdown.
//   Before 65: your own cover, from the month work stops until Medicare. It is marked down the same way (Eli,
//   answer to 683): the first year of cover is paid right away, the second has a year to grow, the third two, so
//   each year of cover is divided by (1 + the plan's return) once for each year it waits. Nothing when work stops
//   at 65 or later, when you already buy your own (it is in your spending), or with cover: false (part-time work
//   that pays for it, on Barista FI).
// x: draw (the share taken each year), grow (the plan's return), from (an age), own (your own cover a month in
// the first year, when one was picked). Returns m => the health part when work stops m months after `from`.
/** @param {Plan} p @param {{ draw: number, grow?: number, from: number, own?: number, cover?: boolean }} x */
export function healthPlan(p, { draw, grow = RULES.realReturn, from, own, cover = true }) {
  const one = draw ? (medicareMonth(p) * 12) / draw : 0,
    // The benchmark price for the household, month by month, until everyone is on Medicare. after[k]: all the
    // months from k on, added up at full price. down[k]: the same months for someone who stops in month k, each
    // year of them marked down for the years it waits (the first 12 months not at all, the next 12 by one year).
    bench = [];
  for (let k = 0, b; from + k / 12 < RULES.planToAge && (b = benchmarkAt(p, from + k / 12 + 1e-9)) > 0; k += 1)
    bench.push(b);
  const n = bench.length,
    after = [...bench, 0],
    down = Array(n + 1).fill(0);
  for (let k = n - 1; k >= 0; k -= 1) after[k] += after[k + 1];
  for (let k = n - 1; k >= 0; k -= 1) {
    const next = Math.min(n, k + 12);
    down[k] = after[k] - after[next] + down[next] / (1 + grow);
  }
  const paid = lifeIncome(p);
  return (m = 0) => {
    const at = from + m / 12,
      ages = onTop(p, at),
      // Income for life is worth a pile of its own, marked down the same way for the years until it starts.
      income = draw ? paid.reduce((s, x) => s + x.year / draw / (1 + grow) ** Math.max(0, x.from - at), 0) : 0,
      lasting = ages.reduce((sum, a) => sum + one / (1 + grow) ** Math.max(0, RULES.medicareAge - a), 0),
      // The price in the first month is the one picked, else the benchmark then; later months move with the benchmark.
      first = m < bench.length ? (own ?? p.later?.health ?? (p.a?.health === 'market' ? 0 : Math.round(bench[m]))) : 0,
      months = cover && first > 0 ? bench.length - m : 0,
      scale = months > 0 ? first / bench[m] : 0,
      bridge = months > 0 ? scale * down[m] : 0,
      // The same months at full price, for the math in words.
      bridgeFull = months > 0 ? scale * after[m] : 0,
      // A true year: twelve months added up. years[0] is the first, the last may be a part of a year.
      years = Array.from(
        { length: Math.ceil(months / 12) },
        (_, y) => scale * (after[m + 12 * y] - after[Math.min(n, m + 12 * y + 12)])
      );
    return {
      v: lasting + bridge - income,
      health: lasting + bridge,
      income,
      incomeName: [...new Set(paid.map(x => x.name))].join(' and ') || undefined,
      lasting,
      bridge,
      bridgeFull,
      years,
      months,
      full: one * ages.length,
      at,
      first,
      people: ages.length,
      ages,
    };
  };
}
const TYPED = {
    'Social Security': 'Social Security (the benefit you typed in)',
    'what comes in now': 'What comes in now',
  },
  cap = s => s.replace(/^./, c => c.toUpperCase());
// The same for one age, with the math in words.
/** @param {Plan} p @param {{ draw: number, grow?: number, at: number, own?: number, cover?: boolean }} x */
export function healthPile(p, x) {
  const h = healthPlan(p, { ...x, from: x.at })(0),
    wait = Math.max(0, RULES.medicareAge - x.at),
    years = Math.round((h.months / 12) * 10) / 10;
  const how =
    (h.people
      ? `Health and insurance: from ${RULES.medicareAge}, ${money(medicareMonth(p) * 12 * h.people)} a year (Medicare ` +
        `premiums and out of pocket${h.people > 1 ? ', for two' : ''}) / ${pct(x.draw, 1)} = ${money(h.full)}`
      : 'Health and insurance: your Medicare and health costs are in what you spend now, so nothing is added') +
    (h.lasting < h.full - 0.5
      ? `, needed at ${RULES.medicareAge}. Growing ${pct(x.grow ?? RULES.realReturn)} a year for the ` +
        `${num(wait)} ${wait === 1 ? 'year' : 'years'} from ${num(x.at)}, ${money(h.lasting)} is enough on the day work stops.`
      : '.') +
    (h.bridge > 0
      ? ` Before ${RULES.medicareAge}, your own cover for the ${num(years)} ${years === 1 ? 'year' : 'years'} from ` +
        `${num(x.at)}: ${money(h.bridgeFull)} at full price. Each year of it is marked down the same way for the ` +
        `years it waits, so ${money(h.bridge)} is enough on the day work stops.`
      : '') +
    (h.income > 0
      ? ` ${TYPED[h.incomeName] ?? `${cap(h.incomeName)} (the amounts you typed in)`}` +
        ` keeps coming for life, so the pile does not have to cover it: that takes ${money(h.income)} off` +
        (h.incomeName === 'Social Security'
          ? `, marked down for the years until ${RULES.ssAge}.`
          : TYPED[h.incomeName]
            ? '.'
            : ', marked down for the years until it starts.')
      : '');
  return { ...h, how };
}
// Stopping at an age when money that comes for life pays for the spending: said as a result (After work stops).
export const coveredSay = (stop, spend, draw, h) => ({
  covered: true,
  say:
    `When work stops at ${stop}, your spending is covered by ${h.incomeName ?? 'money that comes for life'}. ` +
    `Nothing has to come out of savings, so there is nothing to replay through history.`,
  how:
    `Spending of ${money(spend)} a year would need ${money(spend / draw)} invested. Money that comes for life takes ` +
    `${money(h.income)} off, and health adds ${money(h.health)}: ${money(Math.max(0, spend / draw + h.v))} is left to hold.`,
});
// The FI number in words, as its two parts (Eli's example: "$1.1M for everyday life, plus $240k for health").
// income: what money that comes for life takes off (Social Security, or what a retired person gets now).
// goals: what the goals after work stops add (math/plan/goalplans.js).
export const fiSay = (everyday, health, income = 0, name = 'Social Security', goals = 0) =>
  `${short(everyday)} for everyday life${health > 0.5 ? `, plus ${short(health)} for health` : ', health costs in it'}` +
  (income > 0 ? `, less ${short(income)} covered by ${name}` : '') +
  (goals > 0 ? `, plus ${short(goals)} for goals after work stops` : '');

// The two lines, stretch by stretch, from the age work stops to the age the plan runs to. A new stretch starts
// where either line changes: at 75 and 85, and when each person reaches Medicare.
/** @param {Plan} p */
export function twoLines(p, stop = val(p, 'retire_age') ?? RULES.retireAge) {
  const base = (spending(p).v ?? 0) * (RETIRE_SPEND[p.a?.ret_spend] ?? 1),
    end = RULES.planToAge;
  if (!base) return null;
  const own = ownCover(p, stop),
    bench0 = benchmarkAt(p, stop),
    theirs = agesAt(p, stop)[1],
    cuts = [stop, RULES.medicareAge, theirs == null ? null : stop + RULES.medicareAge - theirs, end]
      .concat(RULES.phases.map(x => x.from))
      .filter(a => a != null && a >= stop && a <= end),
    marks = [...new Set(cuts)].sort((a, b) => a - b);
  // Someone already retired spends what they spend now at the phase their age is in: later phases ease from there.
  const now0 = isRetired(p) ? everydayPart(stop) : 1;
  const rows = marks.slice(0, -1).map((from, i) => {
    const everyday = (base * everydayPart(from)) / now0,
      // Before 65 the price you picked moves with the benchmark for the household's ages then.
      cover = bench0 > 0 ? (own * benchmarkAt(p, from)) / bench0 : 0,
      health = cover + medicareAt(p, from),
      // The price of cover before 65 goes up with age: the amount shown is the one this stretch starts with.
      rises = cover > 0 && benchmarkAt(p, marks[i + 1] - 0.01) > benchmarkAt(p, from) + 0.5;
    return {
      name: RULES.phases.find(x => x.part === everydayPart(from)).name,
      from,
      to: marks[i + 1],
      everyday,
      health,
      rises,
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
      r.health > 0.5
        ? `${money(r.everyday)} + ${money(r.health)} health = ${money(Math.round(r.everyday) + Math.round(r.health))} a month` +
          (r.rises ? ' at first (health cover costs more with age)' : '')
        : `${money(r.everyday)} a month, health costs in it`,
    ]),
    lines: rows,
    words: { avg: pct(avg), base: money(base), medicare: money(medicareMonth(p)), care: money(healthNum(p, 'care')) },
  };
}
