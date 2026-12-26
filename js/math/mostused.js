// SPDX-License-Identifier: AGPL-3.0-only
// "Most used" on the tools page (SLAM-TOOLS-1, Part A). The database hands over how many times each tool was opened
// in the last 30 days (tool_counts: a tool's short code and a count, nothing about a person). This picks the six to
// show. Until the opens add up to the line in the rules (20), the fixed list shows. Pure: no DOM, no network.
import { RULES } from '../registry/assumptions.js';

// counts: [{ item, opens }]. fixed: the list to show until there are enough opens, in order. ids: every tool that
// has a card on the page (a code that is not one of them is left out). Returns { from: 'counts' or 'fixed', total,
// ids }. Most opened first; a tie keeps the order of the fixed list, then of the page. Fewer than n tools with an
// open: the rest come from the fixed list.
export function mostUsed(counts, { fixed = [], ids = [], min = RULES.mostUsedMinOpens, n = 6 } = {}) {
  const known = new Set(ids), by = new Map();
  for (const c of Array.isArray(counts) ? counts : []) {
    const id = String(c?.item ?? ''), k = Math.floor(Number(c?.opens));
    if (known.has(id) && Number.isFinite(k) && k > 0) by.set(id, (by.get(id) ?? 0) + k);
  }
  const total = [...by.values()].reduce((a, b) => a + b, 0), base = fixed.filter(id => known.has(id)).slice(0, n);
  if (total < min) return { from: 'fixed', total, ids: base };
  const place = id => (fixed.includes(id) ? fixed.indexOf(id) : fixed.length + ids.indexOf(id));
  const top = [...by.keys()].sort((a, b) => by.get(b) - by.get(a) || place(a) - place(b)).slice(0, n);
  for (const id of base) if (top.length < n && !top.includes(id)) top.push(id);
  return { from: 'counts', total, ids: top };
}
