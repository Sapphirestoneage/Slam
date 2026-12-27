// SPDX-License-Identifier: AGPL-3.0-only
// Lenses, for the coach app (SLAM-APP-ALL-1, sitting 3, Dec 27 2026). Pure: no DOM. It reads the household through the
// plan's own engine (js/math/metrics.js) and hands plain rows to js/math/lenses.js. Nothing here works a number out a
// second way. The person's own taps are kept in settings.lenses: screen choices, not money inputs of the plan.
import { lnPyramid } from './math/lenses.js';
import { spendLinesOf } from './enough.js';

export const lensChoicesOf = doc => doc?.settings?.lenses ?? {};

// The Life Pyramid: each category of the Budget (your share a month, the same lines Joy per dollar and the
// fulfillment curve read), on its level. Payments to a debt and to saving are not spending, so they are not in it.
// One sum with the Budget (the tester's major 2, sitting 3): an amount typed straight onto a Budget group, with no
// lines under it or more than its lines add up to, is in the Budget's total (metrics inputs.categories, the one
// place a group's amount is settled), so the part the lines do not cover is a row here too, under the group's name.
export function pyramidOf(doc, m) {
  const by = new Map(), covered = new Map();
  for (const l of spendLinesOf(m)) { const c = by.get(l.cat) ?? { cat: l.cat, key: l.key, amt: 0 }; c.amt += l.amt; by.set(l.cat, c); covered.set(l.key, (covered.get(l.key) ?? 0) + l.amt); }
  for (const c of m.inputs?.categories ?? []) {
    if (c.key === 'Debt' || c.key === 'Retirement' || c.amount == null) continue;
    const rest = c.amount - (covered.get(c.key) ?? 0);
    if (!(rest > 0.5)) continue;
    const row = by.get(c.name) ?? { cat: c.name, key: c.key, amt: 0 }; row.amt += rest; by.set(c.name, row);
  }
  return lnPyramid([...by.values()], lensChoicesOf(doc).pyramid ?? {});
}
