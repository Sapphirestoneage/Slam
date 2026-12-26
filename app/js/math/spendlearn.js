// SPDX-License-Identifier: AGPL-3.0-only
// Learning to spend: for a plan within five years of the day work stops, or already past it. Three things, all of
// them counting only (no money moves): who it shows for, practice spends sized from the safe amount, and a meter
// of how much of the safe amount this month's spending has used (from the money log and bank files). Pure.
import { RULES } from './rules.js?v=54e725ae';
import { val, spending } from './picture.js?v=54e725ae';
import { isRetired } from './income.js?v=54e725ae';
import { freeToSpend, spentThisMonth } from './safe.js?v=54e725ae';
import { money, pct } from './fmt.js?v=54e725ae';
/** @typedef {import('../types.js').Plan} Plan */

/** @param {Plan} p */
export const learnsToSpend = p =>
  isRetired(p) ||
  (val(p, 'age') != null && (val(p, 'retire_age') ?? RULES.retireAge) - val(p, 'age') <= RULES.spendNear);

// Practice spends: shares of the safe amount (RULES.practiceShares), none larger than RULES.practiceCap of a
// month's spending. Both are SLAM's own guess.
/** @param {Plan} p */
export function practice(p) {
  const safe = freeToSpend(p);
  if (!safe.v) return { state: safe.v == null ? 'none' : 'zero', math: safe.how };
  const cap = RULES.practiceCap * spending(p).v,
    names = ['A small one', 'A medium one', 'A large one'],
    held = s => (s * safe.v > cap ? `, held at ${pct(RULES.practiceCap)} of a month\u2019s spending` : ''),
    sizes = RULES.practiceShares.map(s => Math.round(Math.min(s * safe.v, cap)));
  return {
    state: 'ok',
    safe: money(safe.v),
    sizes,
    rows: RULES.practiceShares.map((s, i) => [`${names[i]}: ${pct(s)} of the safe amount${held(s)}`, money(sizes[i])]),
    math:
      `The safe amount: ${safe.how} Each practice spend is a share of it. None is larger than ${money(cap)}: ` +
      `${pct(RULES.practiceCap)} of a month's spending of ${money(spending(p).v)}. That cap is SLAM\u2019s own guess.`,
  };
}

// The meter: the share of this month's safe amount already spent on wants. With nothing logged it says what it
// needs: it never shows 0%.
/** @param {Plan} p */
export function meter(p, now = new Date()) {
  const safe = freeToSpend(p),
    spent = spentThisMonth(p, now);
  if (!safe.v) return { state: safe.v == null ? 'none' : 'zero', math: safe.how };
  if (!spent.any) return { state: 'log', safe: money(safe.v), math: `The safe amount: ${safe.how}` };
  const used = Math.max(0, spent.g.spend_fun || 0), // a refund larger than the spending reads as nothing spent
    share = used / safe.v;
  return {
    state: 'ok',
    v: share,
    share: pct(share),
    spent: money(used),
    safe: money(safe.v),
    left: money(Math.max(0, safe.v - used)),
    rows: [
      ['Spent so far this month', money(used)],
      ['The safe amount', money(safe.v)],
    ],
    math: `${money(used)} spent on fun and everything else this month / ${money(safe.v)} = ${pct(share)}. ${safe.how}`,
  };
}
