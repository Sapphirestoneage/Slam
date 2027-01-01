// The ways to take money out that the retirement engine knows, with its settings for each, and the plan as the
// plain facts the adapter starts from. This file does not call the engine (js/math/retire/retireplan.js is the one
// adapter that does).
import { RULES, ACCOUNT_KINDS, SIM } from '../core/rules.js?v=3f1b98be';
import { couple, both, takeHome, val } from '../core/picture.js?v=3f1b98be';
import { basics, monthlyFor } from './retire.js?v=3f1b98be';
import { isRetired } from '../core/income.js?v=3f1b98be';
import { forecast } from '../plan/forecast.js?v=3f1b98be';
import { socialSecurity, payFacts } from './social.js?v=3f1b98be';
import { healthChoices, pileMix } from './later.js?v=3f1b98be';
import { money, pct } from '../core/fmt.js?v=3f1b98be';
import { medicareMonth, onTop, pensionAt } from './after.js?v=3f1b98be';
import { afterGoals, goalYears } from '../plan/goalplans.js?v=3f1b98be';

// The ways to take money out: id, name, one plain line. The first is the one the plan uses.
export const WAYS = [
  [
    'fixed_real',
    'The same amount each year',
    'Take the same amount each year, raised for prices, whatever the market does.',
  ],
  [
    'guyton_klinger',
    'Guardrails',
    'Start at your need. Cut 10% when the share you take drifts too high. Raise 10% when it drifts low.',
  ],
  [
    'vanguard_dynamic',
    'Follow the market, gently',
    'Move with the market, but no more than 5% up or 2.5% down in one year.',
  ],
  [
    'vpw',
    'A share of what is left',
    'Take a set share of what is left each year, by your age. It does not run out, but the amount moves.',
  ],
  [
    'rmd_method',
    'The IRS table',
    'Each year take the share the IRS sets for your age: its table for required withdrawals. Small early, more later.',
  ],
  [
    'arva',
    'Annuity math',
    'Each year spend what a payout for life (an annuity) would pay on the money that is left. It moves with the market.',
  ],
  [
    'kitces_ratchet',
    'Ratchet up',
    'Start at your need. Raise spending 10% when the money grows past a line. Never cut.',
  ],
  [
    'risk_based',
    'Aim for a band',
    'Cut or raise spending 5% at a time, aiming for between 70 and 95 of 100 working. It does not always get there.',
  ],
];

// His withdrawal strategy type. rate: the share of the money taken in the first year.
export function strategy(way, rate) {
  const r = Math.max(0.01, Math.min(0.15, rate || RULES.withdrawal)),
    params = {
      fixed_real: { withdrawalRate: r },
      guyton_klinger: { initialRate: r, ceilingMultiplier: 0.2, floorMultiplier: 0.2, adjustmentPercent: 0.1 },
      vanguard_dynamic: { initialRate: r, ceilingPercent: 0.05, floorPercent: 0.025 },
      vpw: {},
      rmd_method: { smoothingYears: 3 },
      arva: { realDiscountRate: 0.02 },
      kitces_ratchet: { initialRate: r, ratchetThreshold: 0.5, ratchetIncrease: 0.1 },
      risk_based: { targetSuccessLow: 0.7, targetSuccessHigh: 0.95, adjustmentStep: 0.05, initialRate: r },
    };
  const type = params[way] ? way : 'fixed_real';
  return { type, params: params[type], useSpendingSmile: false };
}

// His asset mix from a stock share. Stocks split like his own default. The rest is bonds.
export const mixOf = stocks => ({
  usLargeCap: stocks * 0.7,
  usSmallCap: stocks * 0.15,
  intlDeveloped: stocks * 0.15,
  intlEmerging: 0,
  usBonds: (1 - stocks) * 0.85,
  tips: (1 - stocks) * 0.15,
  cash: 0,
});

/** @typedef {any} Facts */
// THE PLAN AS PLAIN FACTS, all in today's dollars. x can set stop, spend (a year), monthly, claim, stocks, health (your
// own cover a month).
// Returns null until the plan has an age, spending and investments. Someone who has already stopped work starts
// today with the money they have, and what comes in now (after tax, as it lands) keeps coming every year: their
// benefit is in it, so none is added. Pay before tax is a guess until filing status and state are answered.
export function factsOf(p, x = {}, now = new Date()) {
  const b = basics(p);
  if (!b) return null;
  const fc = forecast(p, now),
    { t, guessed } = payFacts(p),
    retired = isRetired(p),
    age = Math.round(b.age),
    stop = Math.round(Math.max(age, retired ? age : (x.stop ?? fc?.fiAge ?? b.stop))),
    claim = x.claim ?? 67,
    ss = socialSecurity(p, { stop, claim }, now),
    rothShare = { roth: 1, both: 0.5 }[p.a?.roth_split] ?? 0,
    put = (x.monthly ?? both(p, 'retire_monthly')) * 12,
    kindOf = k => ({ k401: 'pre', ira: 'pre', roth: 'free', hsa: 'free' })[k] ?? 'taxable',
    have = { pre: 0, free: 0, taxable: 0 };
  for (const a of p.accounts ?? []) {
    if (['retire', 'invest'].includes(ACCOUNT_KINDS[a.kind]?.bucket)) have[kindOf(a.kind)] += a.bal ?? 0;
  }
  // Money with no account behind it (a typed total) counts as pre-tax, the most common kind.
  const listed = have.pre + have.free + have.taxable;
  if (b.invested > listed) have.pre += b.invested - listed;
  const // The plan's own forecast invests what is left over once debts and cash goals are done. The same pace goes in
    // here, so both answers are about one plan: the money the forecast has at the stop age, as an even amount a
    // month. What is over the retirement money from pay goes to a regular investing account.
    onPace = x.monthly == null && fc ? fc.vals[stop - age] : null,
    pace = onPace > b.invested && stop > age ? (monthlyFor(b.invested, onPace, (stop - age) * 12, b.R) ?? 0) : 0,
    extra = Math.max(0, pace * 12 - put - both(p, 'match_amt') * 12 - (p.a?.adj_invest ?? 0) * 12);
  return {
    name: 'Your plan',
    age,
    // The year of birth stays theirs in a run that starts at a later age: two of the rules go by it.
    born: now.getFullYear() - age,
    stop,
    end: RULES.planToAge,
    retired,
    // What comes in now for someone already retired, a year, after tax.
    comes: retired ? (takeHome(p).v ?? 0) * 12 : 0,
    guessed,
    estimated: !!ss?.estimated,
    filing: t?.filing ?? (couple(p) ? 'joint' : 'single'),
    state: /^[A-Z]{2}$/.test(p.a?.state ?? '') ? p.a.state : '',
    gross: t ? t.pay || (retired ? 0 : t.month * 12) : 0,
    have,
    // What goes in each year until work stops: [pre-tax, tax-free, regular account]. The match is pre-tax.
    add: { pre: put * (1 - rothShare), free: put * rothShare, taxable: (p.a?.adj_invest ?? 0) * 12 + extra },
    match: both(p, 'match_amt') * 12,
    // Everyday spending, with the saved life changes that last for good (the forecast's own count).
    spend: x.spend ?? b.s * 12 + (fc?.more ?? 0) * b.W,
    // Goals after work stops: [[from age, to age, a year, name]] (math/plan/goalplans.js).
    goals: goalYears(afterGoals(p), stop),
    // Health: your own cover until Medicare, then Medicare premiums and out-of-pocket costs for each person.
    cover: Number(x.health ?? healthChoices(p, stop)?.[1]?.[0] ?? 0) * 12,
    medicare: medicareMonth(p) * 12 * onTop(p, stop).length,
    benefit: ss ? ss.people.reduce((sum, who) => sum + who.full + (who.topUp ?? 0), 0) : 0,
    claim,
    // A pension the person typed in, as the engine takes an income: before tax, from its start age. One with no
    // rise for prices is left to fade (the engine counts inflation itself).
    pension: pensionAt(p, RULES.planToAge - 1) > 0 ? pensionIncome(p) : null,
    stocks: x.stocks ?? 0.75,
    inflation: SIM.inflation,
    fixed: x.fixed ?? null,
    // What the plan itself has at the stop age, and the one steady return it counts on until then.
    plan: fc?.vals[stop - age] ?? null,
    grow: b.R,
  };
}

export const totalOf = f => f.have.pre + f.have.free + f.have.taxable;
const yearly = f => f.add.pre + f.add.free + f.add.taxable + f.match;

// FROM THE DAY WORK STOPS: the same facts with the years until then behind them. After work stops (real history) and
// Random markets start here, so both are asked one question: this balance, at this age. start: the balance the replay
// starts from (math/retire/later.js afterWork), split by tax kind as it splits it. name: what that amount is (math/retire/fi.js
// startWords). Already retired: today is that day.
export function fromStop(p, f, start, name) {
  if (f.retired) return f;
  const mix = pileMix(p, f.stop),
    have = { pre: start * mix.pre, free: start * mix.free, taxable: start * mix.taxable };
  return { ...f, age: f.stop, have, add: { pre: 0, free: 0, taxable: 0 }, match: 0, placed: name };
}

// What was picked on After work stops that random markets do not count, in words: the one reason left why the two could
// differ. '' when there is none. x: the picks (p.later).
export function leftOut(x = {}) {
  const not = [
    x.way && x.way !== 'steady' && 'how you take the money',
    x.part > 0 && 'part-time pay',
    x.scene && x.scene !== 'full' && 'a smaller Social Security',
    x.care > 0 && 'long-term care',
  ].filter(Boolean);
  if (!not.length) return '';
  const last = not.pop();
  return `Picked on After work stops and not counted here: ${not.length ? `${not.join(', ')} and ` : ''}${last}.`;
}

// Why the two tests can still differ from one start, in words: what an average year adds after inflation, in the made-up
// markets (market: the engine's own numbers for each kind of stock and bond) and in real history, for the same mix.
export function harderSay(market, history, stocks) {
  const made = Object.entries(mixOf(stocks)).reduce((sum, [kind, part]) => sum + part * market[kind].arithmeticMean, 0),
    years = history.stocks.map((s, i) => stocks * s + (1 - stocks) * history.bonds[i]),
    real = years.reduce((sum, y) => sum + y, 0) / years.length;
  return (
    `An average year adds ${pct(made, 1)} after inflation in these markets. In real history it added ${pct(real, 1)}, ` +
    `so this is the ${made < real ? 'harder' : 'easier'} test of the two.`
  );
}

// Where a run starts, in words.
export const startSay = f =>
  f.placed
    ? `Start at ${f.stop} with ${money(totalOf(f))} (${f.placed}), as After work stops does. `
    : `Start today with ${money(totalOf(f))}` +
      (f.age < f.stop ? `, add ${money(yearly(f) / 12)} a month (the pace of your plan)` : '') +
      (f.retired ? '. ' : ` and stop work at ${f.stop}. `);

// The steady growth a year that takes what is there now, with the same amount added each month, to `end`.
export function growthOf(have, monthly, years, end) {
  const at = r =>
    have * r ** years + (r === 1 ? monthly * years * 12 : (monthly * (r ** years - 1)) / (r ** (1 / 12) - 1));
  let [lo, hi] = [0.7, 1.3];
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (at(mid) < end) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2 - 1;
}

// THE YEARS BEFORE WORK STOPS, in words. s: what a run from today gave (runPlan). The plan counts on one steady return.
// In the middle one of the made-up markets the same money grew at another pace, and that is why the two differ.
export function beforeSay(f, s) {
  const years = f.stop - f.age;
  if (years <= 0 || !(s.atStop > 0) || !(f.plan > 0)) return '';
  const grew = growthOf(totalOf(f), yearly(f) / 12, years, s.atStop);
  return (
    `Your plan counts on ${pct(f.grow)} a year after inflation, every year. In the middle one of these markets the same ` +
    `money grew about ${pct(grew, 1)} a year, so it has ${s.atStop < f.plan ? 'less' : 'more'} at ${f.stop}.`
  );
}

const pensionIncome = p => ({
  id: 'pension',
  owner: 'self',
  label: 'Pension',
  type: 'pension',
  annualAmount: val(p, 'pension_amt') * 12,
  startAge: val(p, 'pension_age') ?? RULES.retireAge,
  inflationAdjusted: p.a?.pension_cola === 'yes',
  growthRate: 0,
  taxable: true,
  endsAtRetirement: false,
});

// Income after work in words: what comes in now (already retired), a benefit, or the plain fact that none is counted.
export const incomeSay = f =>
  f.comes > 0
    ? `, less the ${money(f.comes)} a year that comes in now`
    : f.benefit > 0
      ? `, less Social Security from ${f.claim}` +
        (f.pension ? ` and your pension from ${f.pension.startAge}` : '') +
        (f.estimated ? ' (an estimate from take-home pay, until filing status and state are answered)' : '')
      : '. Social Security is not counted: the plan has no pay and no benefit from a statement to go by';
