// SPDX-License-Identifier: AGPL-3.0-only
// Life after work stops: a stress test that replays every stretch of market history since 1871 against the plan,
// with Social Security (social.js), health insurance before Medicare, part-time pay, and the tax on what comes out
// of the pile. Also the kinds of FI. Everything is in today's dollars (the history file's returns are already
// after inflation). Pure: the history is handed in.
import { REF } from './ref.js?v=b055b5fe';
import { RULES, NEEDS, RETIRE_SPEND, ACCOUNT_KINDS } from './rules.js?v=b055b5fe';
import { val, couple, spending, both, payOf } from './picture.js?v=b055b5fe';
import { drawOf, returnOf, basics } from './retire.js?v=b055b5fe';
import { taxes, taxOn } from './tax.js?v=b055b5fe';
import { socialSecurity, heldBack, CLAIMS } from './social.js?v=b055b5fe';
import { forecast } from './forecast.js?v=b055b5fe';
import { money, pct } from './fmt.js?v=b055b5fe';
import {
  benchmarkAt,
  medicareAt,
  medicareMonth,
  everydayPart,
  healthNum,
  healthPile,
  healthPlan,
  fiSay,
} from './after.js?v=b055b5fe';
export { benchmarkAt };
/** @typedef {import('../types.js').Plan} Plan */

// The needs: spending never eases below these, and Lean FI is these alone.
/** @param {Plan} p */
const needsOf = p => NEEDS.reduce((n, k) => n + (val(p, k) ?? 0), 0);

export const WAYS = [
  ['steady', 'The same every year'],
  ['guard', 'Guardrails'],
  ['flex', 'Ease off after a down year'],
];
export const MIXES = [
  [1, 'All stocks'],
  [0.75, '75% stocks'],
  [0.6, '60% stocks'],
];

// One stretch of history. needs[i]: what the plan takes from the pile in year i before any easing (spending plus
// health, less Social Security). core[i]: the part of it that can flex. Returns the pile at the start of each year.
function run({ start, needs, core, way, stocks, floor }, history, from) {
  const pile = [start],
    rate0 = needs[0] / start;
  let b = start,
    ease = 1,
    low = 1,
    out = null;
  for (let i = 0; i < needs.length; i += 1) {
    const grew = stocks * history.stocks[from + i] + (1 - stocks) * history.bonds[from + i];
    if (way === 'guard' && i > 0 && b > 0) {
      const rate = (needs[i] - core[i] * (1 - ease)) / b;
      if (rate > rate0 * (1 + RULES.guardBand)) ease = Math.max(floor, ease * (1 - RULES.guardStep));
      else if (rate < rate0 * (1 - RULES.guardBand)) ease = Math.min(1, ease * (1 + RULES.guardStep));
    }
    if (way === 'flex') {
      const last = i ? stocks * history.stocks[from + i - 1] + (1 - stocks) * history.bonds[from + i - 1] : 0;
      ease = last < 0 ? Math.max(floor, 1 - RULES.flexCut) : 1;
    }
    low = Math.min(low, ease);
    b = (b - Math.max(0, needs[i] - core[i] * (1 - ease))) * (1 + grew);
    if (b <= 0 && out == null) out = i;
    b = Math.max(0, b);
    pile.push(b);
  }
  return { pile, out, low };
}

const middle = xs => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

// Replay every starting year in the history that has enough years after it.
// start: the pile. spend: a year of spending. age: when work stops. extra: [[fromAge, toAge, amount a year]] added
// to (or, negative, taken off) what the pile has to cover. way and stocks: see WAYS and MIXES. floor: the share of
// spending that easing never goes below (the needs).
export function stress({ start, spend, age, extra = [], way = 'steady', stocks = 0.75, floor = 0 }, history) {
  const n = Math.max(1, RULES.planToAge - Math.round(age)),
    ages = Array.from({ length: n + 1 }, (_, i) => Math.round(age) + i),
    core = Array.from({ length: n }, () => spend),
    needs = core.map(
      (c, i) => c + extra.reduce((sum, [a, z, amt]) => sum + (ages[i] >= a && ages[i] < z ? amt : 0), 0)
    );
  const last = history.stocks.length - n,
    runs = [];
  for (let from = 0; from <= last; from += 1) {
    runs.push({ year: history.first + from, ...run({ start, needs, core, way, stocks, floor }, history, from) });
  }
  if (!runs.length || !(start > 0)) return null;
  const lasted = runs.filter(r => r.out == null).length,
    worst = runs.reduce((w, r) => ((r.out ?? n + r.pile[n] / start) < (w.out ?? n + w.pile[n] / start) ? r : w));
  return {
    runs: runs.length,
    lasted,
    share: lasted / runs.length,
    ages,
    median: ages.map((_, i) => middle(runs.map(r => r.pile[i]))),
    worst: { year: worst.year, pile: worst.pile, outAge: worst.out == null ? null : ages[worst.out] },
    // The leanest year in any stretch: the share of normal spending that guardrails or easing off came down to.
    low: Math.min(...runs.map(r => r.low)),
    first: history.first,
    lastYear: history.first + last,
  };
}

// The same stretch of retirement, with the years of history drawn in a random order (each draw keeps a year's
// stocks and bonds together). seed makes a run repeatable.
export function stressRandom(args, history, seed = 7, draws = 20) {
  let s = seed,
    runs = 0,
    lasted = 0;
  const rand = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296,
    n = history.stocks.length;
  for (let d = 0; d < draws; d += 1) {
    const pick = Array.from({ length: n }, () => Math.floor(rand() * n)),
      mixed = { ...history, stocks: pick.map(i => history.stocks[i]), bonds: pick.map(i => history.bonds[i]) },
      t = stress(args, mixed);
    if (!t) return null;
    runs += t.runs;
    lasted += t.lasted;
  }
  return { runs, lasted, share: lasted / runs };
}

// Long-term care late in life, as a what-if: how many years of it at the end.
export const CARES = [
  [0, 'None'],
  [2, '2 years'],
  [4, '4 years'],
];
export const PARTS = [
  [0, 'None'],
  [1000, '$1,000'],
  [2000, '$2,000'],
  [3000, '$3,000'],
];

export const FATS = [1.5, 1.75, 2, 2.5, 3].map(v => [v, pct(v)]);

// The health part for one kind of FI, at the age that kind gets there (Eli, answer to 683). Lean FI is reached
// sooner than FI, so more years of your own cover are in it; Fat FI later, so fewer. Year by year: the first year
// what is invested covers the kind's everyday part plus the health part for stopping that year. A kind the plan
// does not reach is counted as stopping at 65 or later. cover: false leaves out your own cover before 65. health is
// the part to add, less what money for life takes off; FI's own age (to the year) is one the other kinds never cross.
/** @param {Plan} p */
export function ownHealth(p, fc, everyday, cover = true) {
  const age = val(p, 'age'),
    x = { draw: drawOf(p), grow: returnOf(p), cover },
    at = healthPlan(p, { ...x, from: age }),
    i = fc.vals.findIndex((v, k) => v >= everyday + at(k * 12).v);
  const h = i < 0 ? healthPile(p, { ...x, at: Math.max(age, RULES.medicareAge) }) : at(i * 12);
  return {
    health: h.v,
    gross: h.health,
    income: h.income,
    name: h.incomeName,
    age: i < 0 ? null : Math.round(fc.ages[i]),
  };
}

// The kinds of FI, smallest first, each with the age the plan's forecast reaches it. part: part-time pay a month
// for Barista FI (the pile only has to cover the rest). fat: Fat FI as a share of today's spending, 150% or more.
// covered: "My part-time work would cover my health insurance", so Barista FI leaves out your own cover before 65.
/** @param {Plan} p */
export function kinds(p, { part = 1000, fat = RULES.fatFi, covered = false } = {}, now = new Date()) {
  const fc = forecast(p, now),
    monthly = spending(p).v;
  if (!fc || monthly == null) return null;
  const draw = drawOf(p),
    year = (basics(p)?.s ?? monthly * (RETIRE_SPEND[p.a?.ret_spend] ?? 1)) * 12, // with a move out counted
    big = Math.max(RULES.fatFi, fat);
  // FI is the plan's one total: its health part is for the age the plan really gets there (math/after.js). Lean,
  // Barista and Fat each carry the health part for the age that kind gets there.
  const lean = (needsOf(p) * 12) / draw,
    some = Math.max(0, year - part * 12) / draw,
    barista = ownHealth(p, fc, some, !covered),
    pays = covered && ownHealth(p, fc, some).health > barista.health,
    hp = fc.hp,
    fiAge = fc.fiAge == null ? null : Math.round(fc.fiAge),
    fi = { health: hp.v, gross: hp.health, income: hp.income, name: hp.incomeName, age: fiAge },
    side = (h, f) => ({ ...h, age: h.age == null || fiAge == null ? h.age : f(h.age, fiAge) });
  const row = (id, name, everyday, note, h) => ({
    id,
    name,
    number: Math.max(0, everyday + h.health),
    everyday,
    health: h.gross,
    note: `${note} ${fiSay(everyday, h.gross, h.income, h.name)}.`,
    age: h.age,
  });
  return [
    row(
      'lean',
      'Lean FI',
      lean,
      'Your needs only: home, food, getting around, bills.',
      side(ownHealth(p, fc, lean), Math.min)
    ),
    row(
      'barista',
      'Barista FI',
      some,
      `With ${money(part)} a month from part-time work${pays ? ' that covers your health insurance' : ''}.`,
      side(barista, Math.min)
    ),
    row('fi', 'FI', year / draw, 'Everything you spend now.', fi),
    row(
      'fat',
      'Fat FI',
      (year * big) / draw,
      `${pct(big)} of what you spend now.`,
      side(ownHealth(p, fc, (year * big) / draw), Math.max)
    ),
  ].sort((a, b) => a.number - b.number);
}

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

// What the pile is made of when work stops: the share that is pre-tax (taxed coming out), tax-free (Roth, HSA) and
// in a regular investing account. Today's balances plus what goes in each year until then, by kind.
/** @param {Plan} p */
export function pileMix(p, stop) {
  const kindOf = k => ({ k401: 'pre', ira: 'pre', roth: 'free', hsa: 'free' })[k] ?? 'taxable',
    sums = { pre: 0, free: 0, taxable: 0 };
  for (const x of p.accounts ?? []) {
    if (['retire', 'invest'].includes(ACCOUNT_KINDS[x.kind]?.bucket)) sums[kindOf(x.kind)] += x.bal ?? 0;
  }
  const years = Math.max(0, stop - (val(p, 'age') ?? stop)),
    rothShare = { roth: 1, both: 0.5 }[p.a?.roth_split] ?? 0,
    put = both(p, 'retire_monthly') * 12 * years;
  sums.pre += put * (1 - rothShare) + both(p, 'match_amt') * 12 * years;
  sums.free += put * rothShare;
  const all = sums.pre + sums.free + sums.taxable;
  return all > 0
    ? { pre: sums.pre / all, free: sums.free / all, taxable: sums.taxable / all }
    : { pre: 1, free: 0, taxable: 0 };
}

// The plan's own test: the pile and age the forecast reaches, spending as planned, with health insurance,
// part-time pay, Social Security and tax counted year by year. x: the choices on the screen (draw, way, stocks,
// claim, scene, health a month, part-time pay a month).
/** @param {Plan} p */
export function afterWork(p, history, x = {}, now = new Date()) {
  const fc = forecast(p, now),
    monthly = spending(p).v,
    age = val(p, 'age');
  if (!fc || monthly == null || age == null) return null;
  const spend = monthly * (RETIRE_SPEND[p.a?.ret_spend] ?? 1) * 12,
    draw = x.draw ?? drawOf(p),
    stop = Math.max(age, Math.round(fc.fiAge ?? val(p, 'retire_age') ?? RULES.retireAge)),
    claim = x.claim ?? 67,
    scene = x.scene ?? 'full',
    ss = socialSecurity(p, { stop, claim, scene }, now),
    health = x.health ?? healthChoices(p, stop)[1][0],
    // The pile is the FI number: the everyday part plus the part for health and insurance at the age the plan gets
    // there (the same total as everywhere else), at the price for your own cover picked here when one is.
    hpile = healthPile(p, { draw, grow: returnOf(p), at: fc.fiAge ?? stop, own: x.health }),
    start = Math.max(0, spend / draw + hpile.v),
    // The price in later years moves with the benchmark for the household's ages then (older costs more outside
    // New York; a partner who reaches 65 leaves the plan).
    bench0 = benchmarkAt(p, stop),
    healthAt = a => (bench0 > 0 ? (health * benchmarkAt(p, a)) / bench0 : a < RULES.medicareAge ? health : 0),
    part = x.part ?? 0,
    ltc = x.care ?? 0,
    // A partner who keeps working after you stop: their take-home keeps coming in for those years.
    partnerYears = couple(p) ? ({ y5: 5, y10: 10 }[p.a?.p_stop] ?? 0) : 0,
    partnerPay = partnerYears ? (payOf(p, 'p_').v ?? 0) * 12 : 0,
    t = taxes(p),
    mix = pileMix(p, stop);
  // Tax on a year of what comes out, once filing status and state are known. The pile has to cover the tax too, so
  // the amount is found by going round a few times: take out more, owe a little more, until it settles.
  const where = t && { filing: t.filing, place: t.facts.place, stateRate: t.facts.stateRate, wages: false },
    taxFor = (cash, pay, benefits, at) => {
      if (!where || cash <= 0) return 0;
      // at: your age that year. From 65 the deductions are larger (one of them only through a set year).
      const then = { ...where, age: at, partnerAge: t.facts.partnerAge == null ? null : t.facts.partnerAge + at - age },
        alone = taxOn({ ...then, gross: pay, year: now.getFullYear() + at - age }).total;
      let out = cash;
      for (let i = 0; i < 8; i += 1) {
        const income = { gross: pay + mix.pre * out, gains: mix.taxable * out * RULES.gainShare, benefits };
        out = cash + taxOn({ ...then, ...income, year: now.getFullYear() + at - age }).total - alone;
      }
      return out - cash;
    };
  // Year by year: what the pile has to cover on top of spending (health, tax) or is spared (part-time pay, benefits).
  const years = Math.max(1, RULES.planToAge - stop),
    extra = [],
    taxes0 = [],
    cares = [];
  let heldAll = 0;
  for (let i = 0; i < years; i += 1) {
    const a = stop + i,
      care = healthAt(a) * 12,
      // The second line from 65 (Medicare premiums, out of pocket), long-term care at the end as a what-if,
      // and the first line easing with age (a minus).
      late = medicareAt(p, a) * 12 + (i >= years - ltc ? healthNum(p, 'care') : 0),
      ease = spend * (everydayPart(a) - 1),
      pay = i < RULES.partYears ? part * 12 : 0,
      theirs = i < partnerYears ? partnerPay : 0,
      // A benefit started before full retirement age is held back in part while that person still earns.
      held = ss ? heldBack(ss, a, [pay, i < partnerYears ? (ss.people[1]?.gross ?? 0) : 0]) : 0,
      benefits = ss ? ss.at(a) * 12 - held : 0,
      tax = taxFor(spend + ease + care + late - pay - benefits - theirs, pay, benefits, a);
    taxes0.push(tax);
    cares.push(care);
    heldAll += held;
    extra.push([a, a + 1, ease + care + late - pay - benefits - theirs + tax]);
  }
  const floor = Math.min(1, (needsOf(p) * 12) / spend),
    args = { start, spend, age: stop, extra, way: x.way ?? 'steady', stocks: x.stocks ?? 0.75, floor },
    test = stress(args, history);
  if (!test) return null;
  const careYears = cares.filter(c => c > 0),
    healthLine = careYears.length
      ? `, plus health insurance until Medicare at ${RULES.medicareAge} (${money(careYears[0])} in the first year` +
        (Math.abs(careYears.at(-1) - careYears[0]) > 50
          ? `, ${money(careYears.at(-1))} in the last: the price moves with age`
          : '') +
        `)`
      : '',
    lateLine =
      `, plus Medicare premiums and out-of-pocket costs from ${RULES.medicareAge} (${money(medicareMonth(p))} a ` +
      `month each person)` +
      (ltc ? `, plus ${ltc} years of long-term care at the end (${money(healthNum(p, 'care'))} a year)` : ''),
    heldLine =
      heldAll > 0
        ? `${money(heldAll)} of benefits is held back in the years someone has started Social Security before full ` +
          `retirement age and still earns over ${money(REF.socialSecurity.earningsTest.exempt)} a year (that raises ` +
          `the benefit later, which is not counted). `
        : '',
    ssLine = ss
      ? `, less Social Security from ${Math.max(ss.from, stop)} (${money(ss.v * 12)} a year once it has all started)`
      : '',
    partLine =
      (part > 0 ? `, less ${money(part * 12)} a year of part-time pay for ${RULES.partYears} years` : '') +
      (partnerPay > 0
        ? `, less ${money(partnerPay)} a year of your partner's take-home for ${partnerYears} years`
        : ''),
    taxLine = t
      ? `Tax on what comes out is counted: about ${money(taxes0[0])} in the first year and ${money(taxes0.at(-1))} in ` +
        `the last, with ${pct(mix.pre)} of the pile pre-tax, ${pct(mix.free)} tax-free and ${pct(mix.taxable)} in a ` +
        `regular investing account (half of that counted as growth). `
      : 'Tax on what you take out is not counted until the pay and tax questions are answered. ';
  return {
    ...test,
    random: stressRandom(args, history),
    start,
    spend,
    stop,
    draw,
    claim,
    scene,
    health,
    part,
    floor,
    mix,
    taxFirst: t ? taxes0[0] : null,
    healthYears: careYears.length,
    medicare: medicareMonth(p),
    care: ltc,
    careYear: healthNum(p, 'care'),
    held: heldAll,
    ss,
    v: test.share,
    how:
      `Start with ${money(start)} at ${stop} ` +
      `(${fiSay(spend / draw, hpile.health, hpile.income, hpile.incomeName)}). Each year the pile pays for ` +
      `everyday spending (all of it, ${pct(RULES.phases[1].part)} from ${RULES.phases[1].from}, ` +
      `${pct(RULES.phases[2].part)} from ${RULES.phases[2].from})${healthLine}${lateLine}${partLine}${ssLine}, then grows by ` +
      `what the market did that year. Tried from every starting year ${test.first} to ${test.lastYear}, to age ` +
      `${RULES.planToAge}. Returns are after inflation (Shiller). ${taxLine}${heldLine}Easing never takes spending below your ` +
      `needs (${pct(floor)} of it). Fees are not counted. The past is not a promise.`,
  };
}

// The same test at each age Social Security could start, side by side.
/** @param {Plan} p */
export function claimTable(p, history, x = {}, now = new Date()) {
  return CLAIMS.map(([claim]) => {
    const r = afterWork(p, history, { ...x, claim }, now);
    if (!r?.ss) return null;
    let total = 0;
    for (let a = r.stop; a < RULES.planToAge; a += 1) total += r.ss.at(a) * 12;
    // alone: what one of a couple keeps a month when the other dies (the larger benefit, not both).
    return { claim, monthly: r.ss.v, alone: r.ss.alone, lasted: r.lasted, runs: r.runs, total };
  }).filter(Boolean);
}
