// SPDX-License-Identifier: AGPL-3.0-only
// Between sessions: the money log (what came in, went out, or moved, from where to where), the investments
// statement, and "Here's where you're up to" with what changed since the last check-in. A logged move changes the
// balances it touches, so the ledger and the log never tell two stories.
import { ACCOUNT_KINDS, GONE } from './rules.js?v=67f7d817';
import { retirement, returnOf } from './retire.js?v=67f7d817';
import { labelOf } from './flow.js?v=67f7d817';
import { standing } from './today.js?v=67f7d817';
import { snapshot } from './outlook.js?v=67f7d817';
import { money, pct, dayMonth } from './fmt.js?v=67f7d817';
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

// "Here's where you're up to", for someone coming back: the step, what has been done, when the last check-in was,
// and what changed since then (today's balances next to the ones saved at that check-in, logged moves included).
/** @param {Plan} p */
export function upTo(p, now = new Date()) {
  const st = standing(p, now),
    done = Object.values(p.done ?? {}).filter(v => v === 'done').length,
    last = (p.history ?? []).at(-1),
    live = snapshot(p, now),
    days = last ? Math.floor((now.getTime() - new Date(last.at).getTime()) / 864e5) : null;
  const say = (label, d) => (Math.round(d) === 0 ? null : `${label} ${d > 0 ? 'up' : 'down'} ${money(Math.abs(d))}`);
  const moved = last
    ? [
        say('net worth', live.nw - last.nw),
        say('what you owe', live.owe - last.owe),
        say('cash', live.cash - last.cash),
        say('invested', live.inv - last.inv),
      ].filter(Boolean)
    : [];
  const day = last && dayMonth(new Date(`${last.at}T12:00:00`));
  return {
    step: st.cur ? `Step ${st.at} of ${st.of}: ${st.next}` : 'All 9 steps done',
    done: done ? `${done} ${done === 1 ? 'thing' : 'things'} done so far.` : 'Nothing ticked off yet.',
    last:
      days == null
        ? 'No check-in yet: the first one takes a minute.'
        : `Last check-in: ${days ? `${days} days ago` : 'today'}.`,
    since: !last ? null : moved.length ? `Since ${day}: ${moved.join(', ')}.` : `Nothing has moved since ${day}.`,
    due: days == null || days >= 30,
  };
}
