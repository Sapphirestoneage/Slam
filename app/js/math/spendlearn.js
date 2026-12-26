// SPDX-License-Identifier: AGPL-3.0-only
// Learning to spend: for a plan within five years of the day work stops, or already past it. Three things, all of
// them counting only (no money moves): who it shows for, practice spends sized from the safe amount, and a meter
// of how much of the safe amount this month's spending has used (from the money log and bank files). Pure.
import { RULES } from './rules.js?v=7af22985';
import { val, spending, leftOver } from './picture.js?v=7af22985';
import { isRetired } from './income.js?v=7af22985';
import { retiredDraw } from './flow.js?v=7af22985';
import { drawOf } from './retire.js?v=7af22985';
import { freeToSpend, spentThisMonth } from './safe.js?v=7af22985';
import { money, pct } from './fmt.js?v=7af22985';
/** @typedef {import('../types.js').Plan} Plan */

/** @param {Plan} p */
export const learnsToSpend = p =>
  isRetired(p) ||
  (val(p, 'age') != null && (val(p, 'retire_age') ?? RULES.retireAge) - val(p, 'age') <= RULES.spendNear);

// The safe amount for a month: the money for wants (safe.js, freeToSpend). Once work has stopped, what the plan's
// draw rate lets savings pay each month is counted as coming in, the same as on the rest of the plan.
/** @param {Plan} p */
function safeAmount(p) {
  const free = freeToSpend(p),
    d = retiredDraw(p);
  if (free.v == null || !d) return free;
  const draw = (d.invested * drawOf(p)) / 12,
    fun = val(p, 'spend_fun'),
    v = Math.max(0, fun + Math.min(0, leftOver(p).v) + draw);
  return {
    v,
    how:
      `${money(fun)} your plan has for fun and everything else, less the ${money(d.gap)} a month already coming ` +
      `from savings, plus ${money(draw)} a month savings can pay at ${pct(drawOf(p), 1)} a year ` +
      `(${money(d.invested)} invested x ${pct(drawOf(p), 1)} / 12) = ${money(v)}.`,
  };
}

// Practice spends: shares of the safe amount (RULES.practiceShares), none larger than one guardrail step
// (RULES.guardStep of a month's spending: the most the guardrails move spending at one time).
/** @param {Plan} p */
export function practice(p) {
  const safe = safeAmount(p);
  if (!safe.v) return { state: safe.v == null ? 'none' : 'zero', math: safe.how };
  const cap = RULES.guardStep * spending(p).v,
    names = ['A small one', 'A medium one', 'A large one'],
    held = s => (s * safe.v > cap ? ', held at one guardrail step' : ''),
    sizes = RULES.practiceShares.map(s => Math.round(Math.min(s * safe.v, cap)));
  return {
    state: 'ok',
    safe: money(safe.v),
    sizes,
    rows: RULES.practiceShares.map((s, i) => [`${names[i]}: ${pct(s)} of the safe amount${held(s)}`, money(sizes[i])]),
    math:
      `The safe amount: ${safe.how} Each practice spend is a share of it. None is larger than ${money(cap)}: ` +
      `${pct(RULES.guardStep)} of a month's spending of ${money(spending(p).v)}, one guardrail step.`,
  };
}

// The meter: the share of this month's safe amount already spent on wants. With nothing logged it says what it
// needs: it never shows 0%.
/** @param {Plan} p */
export function meter(p, now = new Date()) {
  const safe = safeAmount(p),
    spent = spentThisMonth(p, now);
  if (!safe.v) return { state: safe.v == null ? 'none' : 'zero', math: safe.how };
  if (!spent.any) return { state: 'log', safe: money(safe.v), math: `The safe amount: ${safe.how}` };
  const used = spent.g.spend_fun,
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
