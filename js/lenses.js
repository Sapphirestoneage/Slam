// SPDX-License-Identifier: AGPL-3.0-only
// Lenses, for the coach app (SLAM-APP-ALL-1, sitting 3, Dec 27 2026). Pure: no DOM. It reads the household through the
// plan's own engine (js/math/metrics.js) and hands plain rows to js/math/lenses.js. Nothing here works a number out a
// second way. The person's own taps are kept in settings.lenses: screen choices, not money inputs of the plan.
import { lnPyramid } from './math/lenses.js';
import { spendLinesOf, looseSpendOf } from './enough.js';

export const lensChoicesOf = doc => doc?.settings?.lenses ?? {};

// The Life Pyramid: each category of the Budget (your share a month, the same lines Joy per dollar and the
// fulfillment curve read), on its level. Payments to a debt and to saving are not spending, so they are not in it.
// One sum with the Budget (the tester's major 2, sitting 3): what a group's lines do not cover of an amount typed
// straight onto it (js/enough.js looseSpendOf) is a row here too, under the group's name.
export function pyramidOf(doc, m) {
  const by = new Map(), lines = spendLinesOf(m);
  for (const l of lines) { const c = by.get(l.cat) ?? { cat: l.cat, key: l.key, amt: 0 }; c.amt += l.amt; by.set(l.cat, c); }
  for (const c of looseSpendOf(m, lines)) { const row = by.get(c.name) ?? { cat: c.name, key: c.key, amt: 0 }; row.amt += c.amt; by.set(c.name, row); }
  return lnPyramid([...by.values()], lensChoicesOf(doc).pyramid ?? {});
}
