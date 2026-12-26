// SPDX-License-Identifier: AGPL-3.0-only
// BL.4: the plan's milestones and accounts, handed to js/math/goalfund.js. No math here.
import { gfFunding } from './math/goalfund.js';

const alive = r => !r.deleted && r.status !== 'Not for me';
// A milestone's date counts when it is set "At a date"; its amount is its own Amount box.
export function goalFundingOf(records, now = new Date()) {
  const goals = records.filter(r => r.kind === 'milestone' && alive(r)).map(r => ({ id: r.id, name: r.name || (r.type !== 'Custom' ? r.type : null), amount: r.amount ?? null, date: (r.values?.mode || 'when') === 'date' ? r.values?.date || null : null }));
  const accounts = records.filter(r => r.kind === 'account' && alive(r)).map(r => ({ id: r.id, name: r.name || r.type, tags: r.values?.tags || [] }));
  return gfFunding(goals, accounts, { now });
}
// What "Add to Goals" writes for a loose tag: a dated goal with the tag's name, price and date.
export const goalFromTag = t => ({ name: t.name, amount: t.target ?? null, values: { mode: 'date', date: t.date ? `${t.date.slice(0, 7)}-01` : null } });
