// The ways to take money out that the retirement engine knows, and its settings for each. Plain data: this file
// does not call the engine (js/math/retireplan.js is the one adapter that does).
import { RULES } from './rules.js?v=afc8da44';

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
  ['rmd_method', 'The IRS table', 'Take what the IRS table for required withdrawals says, each year.'],
  ['arva', 'Annuity math', 'Spend what an annuity would pay on what is left, each year.'],
  ['kitces_ratchet', 'Ratchet up', 'Start low. Raise spending 10% when the money grows past a line. Never cut.'],
  ['risk_based', 'Keep the count in a band', 'Move spending so the plan stays between 70 and 95 of 100 working.'],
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
