// SPDX-License-Identifier: AGPL-3.0-only
// Tags on the Budget's lines, for the coach app (spec F100, F102, F103; Dec 27 2026). Pure: no DOM. It reads the plan
// through its own engine (js/math/metrics.js, js/enough.js spendLinesOf) and hands plain rows to js/math/tags.js.
//   On a line: values.need (Need or Want), values.whose (Me, Partner, Family, Other), values.serves (a word of the list).
//   In the plan, once: profile.whatMatters, the short list of what matters most, the first one first.
import { tgTotals, tgMatters, tgOfPay, tgDebts } from './math/tags.js';
import { spendLinesOf, looseSpendOf } from './enough.js';
import { isFaded, categoryKeyOf, categoryName, myShare } from './math/spending.js';

export const mattersOf = doc => tgMatters(doc?.profile?.whatMatters);

// Every line a tag can go on, in the view the screen is in: the lines the Budget counts (your share a month), and the
// ones you started with no amount yet (amt null). A faded starter line is not a line yet, a payment to a debt or to
// saving is not spending, and a line counted elsewhere (Same as your card payment) is counted once, there.
export function tagLinesOf(m) {
  const x = m.inputs, counted = new Map(spendLinesOf(m).map(l => [l.id, l]));
  return (x.typedLines || []).filter(l => counted.has(l.id) || (l.amount == null && !isFaded(l) && l.status !== 'Not for me' && !['Debt', 'Retirement'].includes(l.draftt) && !x.dupOf?.[l.id]))
    .map(l => { const c = counted.get(l.id), key = categoryKeyOf(l); return { id: l.id, name: c?.name ?? (l.name || l.category || 'A line'), amt: c ? c.amt : null, key, group: categoryName(key), need: l.need ?? null, whose: l.whose ?? null, serves: l.serves ?? null, decision: l.decision ?? null }; });
}
// The payments to debts, which count as needs (js/math/tags.js tgDebts), read the way the Budget counts them: the lines
// From Debt, the ones typed in its Debt group, and what is typed on the group itself. A line is the same payment as a
// debt when the Budget is asking "Same as your ...?" about it (js/math/linked.js), or when it is the home payment (Rent or
// mortgage) of someone who owns, as the housing share reads it (M2A). A line you said is not the same is not.
export function lineDebtsOf(doc, m) {
  const x = m.inputs, mine = l => myShare(l, { roommates: x.roommates ?? 0 }).value ?? 0;
  const debts = x.debts.filter(d => !d.inFull && d.balance !== 0), home = debts.filter(d => d.type === 'Mortgage'), own = doc?.profile?.housing === 'Own';
  const open = (x.typedLines || []).filter(l => !x.dupOf?.[l.id] && l.status !== 'Not for me' && l.draftt !== 'Retirement');
  const typed = open.filter(l => l.draftt === 'Debt' && !isFaded(l)).map(l => ({ id: l.id, name: l.name || 'A debt payment', amt: l.amount == null ? null : mine(l) }));
  const same = open.filter(l => l.amount != null).map(l => {
    const asked = debts.find(d => d.id === x.askOf?.[l.id]?.sourceId), amt = mine(l), no = new Set(l.notSame ?? []);
    const house = l.category !== 'Rent or mortgage' ? null : home.filter(d => !no.has(d.id)).sort((a, b) => Math.abs((a.payment ?? 0) - amt) - Math.abs((b.payment ?? 0) - amt)).find(d => own || Math.abs((d.payment ?? 0) - amt) < 1);
    const debt = asked ?? house ?? null;
    return debt && { debt: debt.id, name: l.name || l.category || 'A line', amt };
  }).filter(Boolean);
  const counted = debts.reduce((s, d) => s + (d.payment ?? 0), 0) + typed.reduce((s, l) => s + (l.amt ?? 0), 0), group = (x.categories ?? []).find(c => c.key === 'Debt')?.amount ?? 0;
  return tgDebts({ debts, lines: typed, rest: group - counted > 0.5 ? group - counted : 0, same });
}
// The month by tag: the three questions, what is not tagged, and needs and wants next to take-home pay.
// budget: the Budget's own total. apart: what it counts past this month (a payment it has two times), 0 when they agree.
export function lineTagsOf(doc, m) {
  const lines = tagLinesOf(m), groups = looseSpendOf(m), debts = lineDebtsOf(doc, m);
  const T = tgTotals(lines, { matters: mattersOf(doc), loose: groups.reduce((s, c) => s + c.amt, 0), debts: debts.amt });
  const [need, want] = T.need.rows, any = need.lines !== null || want.amt !== null, budget = m.inputs.lineTotal ?? null; // no tag with an amount yet: nothing to compare with pay
  return { ...T, lines, looseGroups: groups, owed: debts, budget, apart: budget === null || Math.abs(budget - T.total) < 1 ? 0 : budget - T.total,
    pay: tgOfPay({ need: any ? need.amt : null, want: want.amt, takeHome: m.inputs.takeHome ?? null }) };
}
