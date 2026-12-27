// SPDX-License-Identifier: AGPL-3.0-only
// Tags on the Budget's lines, for the coach app (spec F100, F102, F103; Dec 27 2026). Pure: no DOM. It reads the plan
// through its own engine (js/math/metrics.js, js/enough.js spendLinesOf) and hands plain rows to js/math/tags.js.
//   On a line: values.need (Need or Want), values.whose (Me, Partner, Family, Other), values.serves (a word of the list).
//   In the plan, once: profile.whatMatters, the short list of what matters most, the first one first.
import { tgTotals, tgMatters, tgOfPay } from './math/tags.js';
import { spendLinesOf, looseSpendOf } from './enough.js';
import { isFaded, categoryKeyOf, categoryName } from './math/spending.js';

export const mattersOf = doc => tgMatters(doc?.profile?.whatMatters);

// Every line a tag can go on, in the view the screen is in: the lines the Budget counts (your share a month), and the
// ones you started with no amount yet (amt null). A faded starter line is not a line yet, a payment to a debt or to
// saving is not spending, and a line counted elsewhere (Same as your card payment) is counted once, there.
export function tagLinesOf(m) {
  const x = m.inputs, counted = new Map(spendLinesOf(m).map(l => [l.id, l]));
  return (x.typedLines || []).filter(l => counted.has(l.id) || (l.amount == null && !isFaded(l) && l.status !== 'Not for me' && !['Debt', 'Retirement'].includes(l.draftt) && !x.dupOf?.[l.id]))
    .map(l => { const c = counted.get(l.id), key = categoryKeyOf(l); return { id: l.id, name: c?.name ?? (l.name || l.category || 'A line'), amt: c ? c.amt : null, key, group: categoryName(key), need: l.need ?? null, whose: l.whose ?? null, serves: l.serves ?? null, decision: l.decision ?? null }; });
}
// The month by tag: the three questions, what is not tagged, and needs and wants next to take-home pay.
export function lineTagsOf(doc, m) {
  const lines = tagLinesOf(m), groups = looseSpendOf(m);
  const T = tgTotals(lines, { matters: mattersOf(doc), loose: groups.reduce((s, c) => s + c.amt, 0) });
  const month = id => T.need.rows.find(r => r.id === id).amt;
  return { ...T, lines, looseGroups: groups, pay: tgOfPay({ need: month('Need'), want: month('Want'), takeHome: m.inputs.takeHome ?? null }) };
}
