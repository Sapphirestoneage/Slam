// SPDX-License-Identifier: AGPL-3.0-only
// Ranked priorities for the coach app (spec F234; Dec 27 2026). Pure: no DOM. It reads the plan through its own engines
// and hands plain rows to js/math/ranked.js: the tagged lines (js/tags.js), a goal's month (js/goalfund.js for a goal a
// purpose tag funds, js/math/portfolio.js tagsOf for the rest, js/year.js sinkingOf for one you save for each month), and
// what is left in the month (M27). The order kept is settings.ranked: { fund, remove }, null for SLAM's own order.
import { rkFund, rkRemove, rkCover, rkFacts } from './math/ranked.js';
import { tagsOf } from './math/portfolio.js';
import { goalFundingOf } from './goalfund.js';
import { yearItems, sinkingOf } from './year.js';
import { tagLinesOf, lineDebtsOf, mattersOf } from './tags.js';
import { MILESTONES } from './plan.js';

// The goals money can be put toward: a milestone at a date, and an event you save for each month. A money milestone (FI,
// debt free) is reached by investing or by paying a debt: the FOO and Debt payoff order those, so it is not here.
export function rankGoalsOf(records, now = new Date()) {
  const alive = r => !r.deleted && r.status !== 'Not for me', funded = goalFundingOf(records, now).goals, year = yearItems(records, now).all;
  const milestones = records.filter(r => r.kind === 'milestone' && alive(r) && r.values?.mode === 'date' && (r.type === 'Custom' || !MILESTONES.includes(r.type))).map(r => {
    const f = funded.find(g => g.id === r.id), date = f?.date ?? r.values.date ?? null, target = f?.target ?? r.amount ?? null, saved = f?.saved ?? null;
    const row = tagsOf([{ target, dollars: saved ?? 0, date }], { now }).rows[0]; // nothing on file: the whole amount is still to come, and the row says so
    const past = row.months !== null && row.months < 0;
    return { id: r.id, name: r.name || r.type || 'A goal', tag: r.values.tag ?? null, date: date ? date.slice(0, 7) : null, target, saved, left: target === null ? null : Math.max(0, target - (saved ?? 0)), months: row.months, monthly: past ? null : row.monthly, past, setAside: false };
  });
  const events = records.filter(r => r.kind === 'event' && alive(r) && r.values?.sinking).map(r => {
    const item = year.find(x => x.id === r.id), s = sinkingOf(item, { records, now });
    return { id: r.id, name: r.name || r.type || 'A goal', tag: null, date: item.ym ?? null, target: s.target, saved: s.saved, left: s.target === null ? null : Math.max(0, s.target - (s.saved ?? 0)), months: s.months, monthly: s.monthly, past: false, setAside: r.amount != null && /^\d{4}-\d{2}/.test(r.values.month || '') };
  });
  return [...milestones, ...events];
}

export function rankedOf(doc, m, records, { now = new Date() } = {}) {
  const lines = tagLinesOf(m), owed = lineDebtsOf(doc, m), matters = mattersOf(doc), goals = rankGoalsOf(records, now), kept = doc.settings?.ranked ?? null;
  const fund = rkFund({ lines, matters, goals, kept: kept?.fund ?? null, debts: owed.amt }), remove = rkRemove({ lines, matters, kept: kept?.remove ?? null });
  return { lines: lines.length, owed, matters, fund, remove, kept: !!kept, cover: rkCover({ fund: fund.rows, remove: remove.rows, surplus: m.surplus?.value ?? null }), facts: rkFacts({ lines, matters }),
    ready: matters.length > 0 || goals.length > 0 || remove.rows.length > 0 || fund.rows[0].n > 0 };
}
