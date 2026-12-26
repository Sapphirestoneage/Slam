// SPDX-License-Identifier: AGPL-3.0-only
// BL.4 (SLAM-APP-ALL-1, sitting 3, Dec 27 2026): a purpose tag on an account funds the goal of the same name on
// Plan, Goals. Pure. The funded share and the monthly amount still needed are the purpose tag engine's own
// (js/math/portfolio.js tagsOf): this file only adds up the tags that carry a goal's name and hands the sum to it.
//
// The rule: a tag funds the goal whose name it carries (capitals and spaces at the ends do not matter). Tags of the
// same name on several accounts add up. A tag with no goal of its name is "loose": the view offers to add the goal.
// Empty is not zero: a goal with no price shows no share.
import { tagsOf } from './portfolio.js';

const gfKey = s => String(s ?? '').trim().toLowerCase();
const gfNum = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// goals: [{ id, name, amount, date }] (date: YYYY-MM or YYYY-MM-DD, or null).
// accounts: [{ id, name, tags: [{ name, dollars, target, date }] }].
export function gfFunding(goals = [], accounts = [], { now = new Date() } = {}) {
  const tags = accounts.flatMap(a => (a.tags || []).filter(t => gfKey(t.name)).map(t => ({ accountId: a.id, account: a.name ?? null, name: String(t.name).trim(), dollars: gfNum(t.dollars), target: gfNum(t.target), date: t.date || null })));
  if (!tags.length) return { ready: false, goals: [], loose: [], tagged: 0 };
  const named = new Set(goals.map(g => gfKey(g.name)).filter(Boolean));
  const funded = goals.filter(g => gfKey(g.name) && tags.some(t => gfKey(t.name) === gfKey(g.name))).map(g => {
    const mine = tags.filter(t => gfKey(t.name) === gfKey(g.name)), known = mine.filter(t => t.dollars !== null);
    const saved = known.length ? known.reduce((s, t) => s + t.dollars, 0) : null;
    const own = gfNum(g.amount), tagTargets = mine.filter(t => t.target !== null);
    const target = own ?? (tagTargets.length ? tagTargets.reduce((s, t) => s + t.target, 0) : null), date = g.date || mine.find(t => t.date)?.date || null;
    const row = tagsOf([{ name: g.name, target, dollars: saved, date }], { now }).rows[0];
    return { id: g.id, name: g.name, target, targetFrom: own !== null ? 'goal' : target !== null ? 'tag' : null, date, dateFrom: g.date ? 'goal' : date ? 'tag' : null, saved,
      from: mine.map(t => ({ accountId: t.accountId, account: t.account, dollars: t.dollars })), months: row.months, funded: row.funded, left: target !== null && saved !== null ? Math.max(0, target - saved) : null, monthly: row.monthly };
  });
  const loose = tags.filter(t => !named.has(gfKey(t.name))).map(t => { const row = tagsOf([t], { now }).rows[0]; return { ...t, months: row.months, funded: row.funded, monthly: row.monthly }; });
  return { ready: true, goals: funded, loose, tagged: tags.reduce((s, t) => s + (t.dollars ?? 0), 0) };
}
