// SPDX-License-Identifier: AGPL-3.0-only
// Between sessions: the money log (what came in, went out, or moved, from where to where) and the investments
// statement. A logged move changes the balances it touches, so the ledger and the log never tell two stories.
import { ACCOUNT_KINDS, GONE } from './rules.js?v=fec26a7b';
import { retirement, returnOf } from './retire.js?v=fec26a7b';
import { labelOf } from './flow.js?v=fec26a7b';
import { money, pct } from './fmt.js?v=fec26a7b';
/** @typedef {import('../types.js').Plan} Plan */

const live = xs => (xs ?? []).filter(x => !GONE.includes(x.status));
// Everywhere money can sit or be owed: every account and every debt, by id. The two ends outside the plan are
// 'in' (pay, a gift, a refund) and 'out' (spent).
/** @param {Plan} p */
export const places = p => [
  ...live(p.accounts).map(x => ({ id: x.id, name: labelOf(x), debt: false })),
  ...live(p.debts).map(x => ({ id: x.id, name: labelOf(x), debt: true })),
];
const find = (p, id) => (p.accounts ?? []).find(x => x.id === id) ?? (p.debts ?? []).find(x => x.id === id);
// One end of a move changes one balance. Money leaving an account lowers it; a charge on a debt raises what is owed.
function touch(p, id, amt, leaving) {
  const x = find(p, id);
  if (!x) return;
  const owed = (p.debts ?? []).includes(x);
  const bal = Math.round(((x.bal ?? 0) + (leaving === owed ? amt : -amt)) * 100) / 100;
  x.bal = owed ? Math.max(0, bal) : bal;
}
// Log one move and change the balances it touches. Changes the plan it is given (store.change calls it).
/** @param {Plan} p */
export function logMove(p, { amt, from, to, at }) {
  if (!(amt > 0) || from === to) return;
  touch(p, from, amt, true);
  touch(p, to, amt, false);
  p.flows = [{ id: `f${Date.now().toString(36)}`, at, amt, from, to }, ...(p.flows ?? [])].slice(0, 200);
}
// Take a logged move back: the balances go back too.
/** @param {Plan} p */
export function unlog(p, id) {
  const f = (p.flows ?? []).find(x => x.id === id);
  if (!f) return;
  touch(p, f.from, f.amt, false);
  touch(p, f.to, f.amt, true);
  p.flows = p.flows.filter(x => x !== f);
}
// The log in words, newest first, and this month's totals: in, out, and moved between your own places.
/** @param {Plan} p */
export function moneyLog(p, now = new Date()) {
  const name = id =>
      id === 'in' ? null : id === 'out' ? null : find(p, id) ? labelOf(find(p, id)) : 'a closed account',
    kind = f => (f.from === 'in' ? 'in' : f.to === 'out' ? 'out' : 'moved'),
    month = now.toISOString().slice(0, 7);
  const rows = (p.flows ?? []).map(f => ({
    ...f,
    kind: kind(f),
    text:
      f.from === 'in'
        ? `In: ${money(f.amt)} to ${name(f.to)}`
        : f.to === 'out'
          ? `Out: ${money(f.amt)} from ${name(f.from)}`
          : `Moved: ${money(f.amt)} from ${name(f.from)} to ${name(f.to)}`,
  }));
  const sum = k => rows.filter(r => r.kind === k && r.at.startsWith(month)).reduce((s, r) => s + r.amt, 0);
  return { rows, in: sum('in'), out: sum('out'), moved: sum('moved') };
}

// The investments statement: each account that is invested, its share of the whole, what goes in each month, and
// the growth the plan assumes. Cash and a home are on the net worth statement, not here.
/** @param {Plan} p */
export function investments(p) {
  const rows = live(p.accounts)
      .filter(x => !x.biz && ['retire', 'invest'].includes((ACCOUNT_KINDS[x.kind] ?? {}).bucket) && x.bal > 0)
      .map(x => ({ id: x.id, name: labelOf(x), kind: ACCOUNT_KINDS[x.kind].name, bal: x.bal })),
    total = rows.reduce((s, r) => s + r.bal, 0),
    ret = retirement(p);
  if (!rows.length) return null;
  const going = ret.monthly ?? 0;
  return {
    rows: rows.map(r => ({ ...r, share: r.bal / total })),
    total,
    going,
    year: Math.round(total * returnOf(p) + going * 12),
    how:
      `${money(total)} invested. ${money(going)} a month goes in, the match included. The plan assumes ` +
      `${pct(returnOf(p))} a year after inflation, so about ${money(total * returnOf(p))} of growth this year.`,
  };
}
