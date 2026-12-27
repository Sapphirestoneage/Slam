// The ways to take money out that the retirement engine knows, with its settings for each, and the plan as the
// plain facts the adapter starts from. This file does not call the engine (js/math/retireplan.js is the one
// adapter that does).
import { RULES, ACCOUNT_KINDS, SIM } from './rules.js?v=5f77c53c';
import { couple, both, takeHome, val } from './picture.js?v=5f77c53c';
import { basics, monthlyFor } from './retire.js?v=5f77c53c';
import { isRetired } from './income.js?v=5f77c53c';
import { forecast } from './forecast.js?v=5f77c53c';
import { socialSecurity, payFacts } from './social.js?v=5f77c53c';
import { healthChoices } from './later.js?v=5f77c53c';
import { money } from './fmt.js?v=5f77c53c';
import { medicareMonth, onTop, pensionAt } from './after.js?v=5f77c53c';
import { afterGoals, goalYears } from './goalplans.js?v=5f77c53c';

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
// THE PLAN AS PLAIN FACTS, all in today's dollars. x can set stop, spend (a year), monthly, claim, stocks.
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
    stop,
    end: RULES.planToAge,
    retired,
    // What comes in now for someone already retired, a year, after tax.
    comes: retired ? (takeHome(p).v ?? 0) * 12 : 0,
    guessed,
    estimated: !!ss?.estimated,
    filing: t?.filing ?? (couple(p) ? 'joint' : 'single'),
    state: /^[A-Z]{2}$/.test(p.a?.state ?? '') ? p.a.state : '',
    gross: t?.gross ?? 0,
    have,
    // What goes in each year until work stops: [pre-tax, tax-free, regular account]. The match is pre-tax.
    add: { pre: put * (1 - rothShare), free: put * rothShare, taxable: (p.a?.adj_invest ?? 0) * 12 + extra },
    match: both(p, 'match_amt') * 12,
    // Everyday spending, with the saved life changes that last for good (the forecast's own count).
    spend: x.spend ?? b.s * 12 + (fc?.more ?? 0) * b.W,
    // Goals after work stops: [[from age, to age, a year, name]] (math/goalplans.js).
    goals: goalYears(afterGoals(p), stop),
    // Health: your own cover until Medicare, then Medicare premiums and out-of-pocket costs for each person.
    cover: Number(healthChoices(p, stop)?.[1]?.[0] ?? 0) * 12,
    medicare: medicareMonth(p) * 12 * onTop(p, stop).length,
    benefit: ss ? ss.people.reduce((sum, who) => sum + who.full + (who.topUp ?? 0), 0) : 0,
    claim,
    // A pension the person typed in, as the engine takes an income: before tax, from its start age. One with no
    // rise for prices is left to fade (the engine counts inflation itself).
    pension: pensionAt(p, RULES.planToAge - 1) > 0 ? pensionIncome(p) : null,
    stocks: x.stocks ?? 0.75,
    inflation: SIM.inflation,
    fixed: x.fixed ?? null,
  };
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
