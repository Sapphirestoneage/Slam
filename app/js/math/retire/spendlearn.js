// SPDX-License-Identifier: AGPL-3.0-only
// Learning to spend: for a plan within five years of the day work stops, or already past it. Three things, all of
// them counting only (no money moves): who it shows for, practice spends sized from the safe amount, and a meter
// of how much of the safe amount this month's spending has used (from the money log and bank files). Pure.
import { RULES } from '../core/rules.js?v=13ce9e6d';
import { val, spending } from '../core/picture.js?v=13ce9e6d';
import { isRetired } from '../core/income.js?v=13ce9e6d';
import { freeToSpend, safeToSpend } from '../today/safe.js?v=13ce9e6d';
import { money, pct } from '../core/fmt.js?v=13ce9e6d';
/** @typedef {import('../../types.js').Plan} Plan */

/** @param {Plan} p */
export const learnsToSpend = p =>
  isRetired(p) ||
  (val(p, 'age') != null && (val(p, 'retire_age') ?? RULES.retireAge) - val(p, 'age') <= RULES.spendNear);

// Practice spends: shares of the safe amount (RULES.practiceShares), none larger than RULES.practiceCap of a
// month's spending. Both are SLAM's own guess. When the cap holds the medium one too, it would be the same amount as the
// large one: then the two smaller ones are sized from the large one, in the same proportions, so there are still three.
/** @param {Plan} p */
export function practice(p, now = new Date()) {
  const safe = freeToSpend(p, now);
  if (!safe.v) return { state: safe.v == null ? 'none' : 'zero', math: safe.how };
  const cap = RULES.practiceCap * spending(p).v,
    names = ['A small one', 'A medium one', 'A large one'],
    shares = RULES.practiceShares,
    [mid, top] = shares.slice(-2),
    even = mid * safe.v >= cap,
    of = s =>
      even && s < top
        ? `${pct(s / top)} of the large one`
        : `${pct(s)} of the safe amount` +
          (s * safe.v > cap ? `, held at ${pct(RULES.practiceCap)} of a month\u2019s spending` : ''),
    sizes = shares.map(s => Math.round(even ? (cap * s) / top : Math.min(s * safe.v, cap)));
  return {
    state: 'ok',
    safe: money(safe.v),
    sizes,
    rows: shares.map((s, i) => [`${names[i]}: ${of(s)}`, money(sizes[i])]),
    math:
      `The safe amount: ${safe.how} Each practice spend is a share of it. None is larger than ${money(cap)}: ` +
      `${pct(RULES.practiceCap)} of a month's spending of ${money(spending(p).v)}. That cap is SLAM\u2019s own guess.` +
      (even
        ? ' It would hold the medium one at the same amount, so the two smaller ones are shares of the large one.'
        : ''),
  };
}

// The meter: the share of this month's safe amount already spent on wants. With nothing logged it says what it
// needs: it never shows 0%.
/** @param {Plan} p */
export function meter(p, now = new Date()) {
  const safe = freeToSpend(p, now),
    s = safeToSpend(p, now);
  if (!safe.v) return { state: safe.v == null ? 'none' : 'zero', math: safe.how };
  if (!s.any) return { state: 'log', safe: money(safe.v), math: `The safe amount: ${safe.how}` };
  // The same count as Safe to spend on Today. A refund larger than the spending reads as nothing spent.
  const used = Math.max(0, s.of + s.past - s.left || 0),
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
    math: `${money(used)} of this month's safe amount / ${money(safe.v)} = ${pct(share)}. ${s.how}`,
  };
}
