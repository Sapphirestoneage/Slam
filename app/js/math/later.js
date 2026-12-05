// SPDX-License-Identifier: AGPL-3.0-only
// Life after work stops: a Social Security estimate, health insurance before Medicare, and a stress test that
// replays every stretch of market history since 1871 against the plan. Everything is in today's dollars (the
// history file's returns are already after inflation). Same Social Security formulas as js/math/socialsecurity.js
// (checked in app/test/later.test.js). Pure: the history is handed in.
import { REF } from './ref.js?v=16177591';
import { RULES, RETIRE_SPEND } from './rules.js?v=16177591';
import { val, couple, spending } from './picture.js?v=16177591';
import { drawOf } from './retire.js?v=16177591';
import { taxes } from './tax.js?v=16177591';
import { forecast } from './forecast.js?v=16177591';
import { money, pct } from './fmt.js?v=16177591';

export const CLAIMS = [
  [62, 'At 62'],
  [67, 'At 67'],
  [70, 'At 70'],
  [0, 'Leave it out'],
];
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

// Full retirement age in months, from the birth year (Social Security's table).
function fullAge(birthYear) {
  let out = REF.socialSecurity.fra[0][1];
  for (const [from, m] of REF.socialSecurity.fra) if (birthYear >= from) out = m;
  return out;
}

// One person's benefit a month. gross: today's pay for a year. stop: the age work stops. claim: the age it starts.
// The rule: today's pay every year from 22 to the stop age, the best 35 years averaged (short careers count zeros).
export function benefit({ gross, stop, claim, birthYear }) {
  const ss = REF.socialSecurity,
    years = Math.max(0, Math.min(ss.computationYears, stop - ss.careerStartAge)),
    aime = (Math.min(gross, REF.tax.socialSecurityWageBase) * years) / ss.computationYears / 12;
  const b1 = ss.bendPoint1,
    b2 = ss.bendPoint2,
    full =
      ss.piaRate1 * Math.min(aime, b1) +
      ss.piaRate2 * Math.max(0, Math.min(aime, b2) - b1) +
      ss.piaRate3 * Math.max(0, aime - b2);
  const fra = fullAge(birthYear),
    at = Math.min(Math.max(claim, ss.earliestAge), ss.latestAge) * 12,
    early = fra - at;
  const factor =
    early <= 0
      ? 1 + (ss.delayedPerYear / 12) * -early
      : 1 - Math.min(early, 36) * ss.earlyFirst36 - Math.max(0, early - 36) * ss.earlyBeyond;
  return { full, factor, v: full * factor, years };
}

// The household's Social Security a month at a claim age, from the pay the tax questions gave. A couple's pay is
// split evenly between the two (each has their own record). null until the tax questions are answered.
export function socialSecurity(p, stop, claim, now = new Date()) {
  const t = taxes(p),
    age = val(p, 'age');
  if (!t || age == null || !claim) return null;
  const two = couple(p) ? 2 : 1,
    one = benefit({ gross: t.gross / two, stop, claim, birthYear: now.getFullYear() - age });
  const v = one.v * two;
  return {
    v,
    how:
      `Social Security: ${money(t.gross / two)} a year of pay${two === 2 ? ' each' : ''} from 22 to ${Math.round(stop)}, ` +
      `the best 35 years averaged, gives ${money(one.full * two)} a month at full retirement age. ` +
      `Starting at ${claim} that is ${pct(one.factor)} of it: ${money(v)} a month. ` +
      `If the law does not change, benefits drop to about ${pct(REF.socialSecurity.trustFund.payable)} ` +
      `from ${REF.socialSecurity.trustFund.year}. Your statement at ssa.gov has your real number.`,
  };
}

// One stretch of history. needs[i]: what the plan takes from the pile in year i before any easing (spending plus
// health, less Social Security). core[i]: the part of it that can flex. Returns the pile at the start of each year.
function run({ start, needs, core, way, stocks }, history, from) {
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
      if (rate > rate0 * (1 + RULES.guardBand)) ease = Math.max(RULES.guardFloor, ease * (1 - RULES.guardStep));
      else if (rate < rate0 * (1 - RULES.guardBand)) ease = Math.min(1, ease * (1 + RULES.guardStep));
    }
    if (way === 'flex') {
      const last = i ? stocks * history.stocks[from + i - 1] + (1 - stocks) * history.bonds[from + i - 1] : 0;
      ease = last < 0 ? 1 - RULES.flexCut : 1;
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
// to (or, negative, taken off) what the pile has to cover. way and stocks: see WAYS and MIXES.
export function stress({ start, spend, age, extra = [], way = 'steady', stocks = 0.75 }, history) {
  const n = Math.max(1, RULES.planToAge - Math.round(age)),
    ages = Array.from({ length: n + 1 }, (_, i) => Math.round(age) + i),
    core = Array.from({ length: n }, () => spend),
    needs = core.map(
      (c, i) => c + extra.reduce((sum, [a, z, amt]) => sum + (ages[i] >= a && ages[i] < z ? amt : 0), 0)
    );
  const last = history.stocks.length - n,
    runs = [];
  for (let from = 0; from <= last; from += 1) {
    runs.push({ year: history.first + from, ...run({ start, needs, core, way, stocks }, history, from) });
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

export const PARTS = [
  [0, 'None'],
  [1000, '$1,000'],
  [2000, '$2,000'],
  [3000, '$3,000'],
];

// The kinds of FI: each one's number, and the age the plan's own forecast reaches it. part: part-time pay a month
// for Barista FI (the pile only has to cover the rest).
export function kinds(p, part = 1000, now = new Date()) {
  const fc = forecast(p, now),
    monthly = spending(p).v;
  if (!fc || monthly == null) return null;
  const draw = drawOf(p),
    year = monthly * (RETIRE_SPEND[p.a?.ret_spend] ?? 1) * 12,
    needs = ['spend_home', 'spend_food', 'spend_move', 'spend_bills'].reduce((n, k) => n + (val(p, k) ?? 0), 0) * 12,
    ageAt = target => {
      const i = fc.vals.findIndex(v => v >= target);
      return i < 0 ? null : Math.round(fc.ages[i]);
    };
  return [
    ['lean', 'Lean FI', needs / draw, 'Your needs only: home, food, getting around, bills.'],
    ['barista', 'Barista FI', Math.max(0, year - part * 12) / draw, `With ${money(part)} a month from part-time work.`],
    ['fi', 'FI', year / draw, 'Everything you spend now.'],
    ['fat', 'Fat FI', (year * RULES.fatFi) / draw, `${pct(RULES.fatFi)} of what you spend now.`],
  ]
    .map(([id, name, number, note]) => ({ id, name, number, note, age: ageAt(number) }))
    .sort((a, b) => a.number - b.number);
}

// What a month of health insurance costs before Medicare: the choices, with the benchmark plan for their state
// second (the default). Someone who already buys their own has it in their spending, so the default is nothing.
export function healthChoices(p) {
  const place = ['NY', 'NYC'].includes(p.a?.state) ? 'NY' : 'us',
    bench = REF.health[place] * (couple(p) ? 2 : 1),
    own = p.a?.health === 'market';
  const list = [
    [0, 'Already in my spending'],
    [bench, `${money(bench)} (benchmark plan)`],
    ...[1.5, 2].map(k => Math.round((bench * k) / 50) * 50).map(v => [v, money(v)]),
  ];
  return own ? [list[1], list[0], ...list.slice(2)] : list;
}

// The plan's own test: the pile and age the forecast reaches, spending as planned, Social Security and health
// insurance counted. x: the choices on the screen (draw, way, stocks, claim, health a month).
export function afterWork(p, history, x = {}, now = new Date()) {
  const fc = forecast(p, now),
    monthly = spending(p).v,
    age = val(p, 'age');
  if (!fc || monthly == null || age == null) return null;
  const spend = monthly * (RETIRE_SPEND[p.a?.ret_spend] ?? 1) * 12,
    draw = x.draw ?? drawOf(p),
    start = spend / draw,
    stop = Math.max(age, Math.round(fc.fiAge ?? val(p, 'retire_age') ?? RULES.retireAge)),
    claim = x.claim ?? 67,
    ss = socialSecurity(p, stop, claim, now),
    health = x.health ?? healthChoices(p)[1][0];
  const part = x.part ?? 0,
    extra = [
      part > 0 && [stop, stop + RULES.partYears, -part * 12],
      stop < RULES.medicareAge && health > 0 && [stop, RULES.medicareAge, health * 12],
      ss && [Math.max(claim, stop), Infinity, -ss.v * 12],
    ].filter(Boolean);
  const test = stress({ start, spend, age: stop, extra, way: x.way ?? 'steady', stocks: x.stocks ?? 0.75 }, history);
  if (!test) return null;
  const healthLine =
      stop < RULES.medicareAge && health > 0
        ? `, plus ${money(health * 12)} a year of health insurance until ${RULES.medicareAge}`
        : '',
    ssLine = ss ? `, less ${money(ss.v * 12)} a year of Social Security from ${Math.max(claim, stop)}` : '',
    partLine = part > 0 ? `, less ${money(part * 12)} a year of part-time pay for ${RULES.partYears} years` : '';
  return {
    ...test,
    start,
    spend,
    stop,
    draw,
    claim,
    health,
    part,
    healthYears: Math.max(0, RULES.medicareAge - stop),
    ss,
    v: test.share,
    how:
      `Start with ${money(start)} at ${stop} (${money(spend)} a year / ${pct(draw, 1)}). Each year the pile pays for ` +
      `spending${healthLine}${partLine}${ssLine}, then grows by ` +
      `what the market did that year. Tried from every starting year ${test.first} to ${test.lastYear}, to age ` +
      `${RULES.planToAge}. Returns are after inflation (Shiller). Tax on what you take out and fees are not counted. ` +
      `The past is not a promise.`,
  };
}
