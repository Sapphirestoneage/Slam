// SPDX-License-Identifier: AGPL-3.0-only
// What still waits for a balance. A line on the lists with no number yet is not zero: every ratio and every one of
// the five numbers (five.js) that reads it says so instead of counting on it.
import { blankDebts, blankAccounts } from './picture.js?v=54998e68';
import { labelOf } from './flow.js?v=54998e68';
import { money } from './fmt.js?v=54998e68';
/** @typedef {import('../types.js').Plan} Plan */

// What each ratio reads from the lists. A balance not given yet is not zero, so the ratio waits for it instead of
// coming out too good (no debt payments) or too bad (no emergency fund).
const READS = {
  debt: ['save', 'needs', 'debt', 'back', 'cushion', 'cashcards', 'd2a', 'nw', 'draw'],
  cash: ['cushion', 'cashcards', 'd2a', 'nw', 'invshare'],
  invested: ['retire', 'fi', 'years', 'coast', 'quiet', 'd2a', 'nw', 'invshare', 'draw'],
  home: ['d2a', 'nw', 'invshare'],
};
// A rough total stands in for the lines under it until they have their own balances (math/guess.js), so a blank
// line of a list with a total holds nothing back: the total counts it. What you have is a total of cash alone.
const rough = (p, k) => typeof p.a?.[k] === 'number',
  openDebts = p => (rough(p, 'owe_total') ? [] : blankDebts(p)),
  openAccounts = (p, buckets = null) => {
    const cash = rough(p, 'have_total') ? blankAccounts(p, ['cash']) : [];
    return blankAccounts(p, buckets).filter(x => !cash.includes(x));
  };
/** @param {Plan} p */
export function waiting(p) {
  const out = [];
  if (openDebts(p).length || (!p.a?.debts_done && !(p.debts ?? []).length)) out.push('debt');
  if (openAccounts(p, ['cash']).length) out.push('cash');
  if (blankAccounts(p, ['retire', 'invest']).length) out.push('invested');
  if (blankAccounts(p, ['home']).length) out.push('home');
  return out;
}
const WAITS_FOR = {
  debt: 'what you owe',
  cash: 'your cash',
  invested: 'what you have invested',
  home: 'your home value',
};
/** @param {Plan} p @param {any[]} rows */
export const untilKnown = (p, rows) => {
  const gaps = waiting(p),
    say = notCounted(p).say;
  return rows.map(r => {
    const g = gaps.filter(k => READS[k].includes(r.id)).map(k => WAITS_FOR[k]);
    return g.length && r.v != null
      ? {
          ...r,
          v: null,
          show: 'Needs your balances',
          ok: null,
          bar: null,
          how: `Waits for ${g.join(' and ')}.${say && ` ${say}.`}`,
        }
      : r;
  });
};

// What the plan does not count yet: every debt and account on the lists with no amount. A blank is never zero, so a
// total that leaves a line out reads "at least", and a date that depends on one is not shown as a date.
// what: 'owed' (blank debts), 'cash' and 'starter' (blank cash accounts), 'full' (the full emergency fund comes after
// the debt: both), 'invested', and 'nw' and 'fi' (every blank line).
const few = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** @param {Plan} p */
export function notCounted(p) {
  const debts = openDebts(p),
    accts = openAccounts(p),
    cash = openAccounts(p, ['cash']),
    all = [...debts, ...accts],
    invested = openAccounts(p, ['retire', 'invest']),
    on = { owed: debts, cash, starter: cash, full: [...debts, ...cash], invested, nw: all, fi: all },
    of = what => on[what] ?? openAccounts(p, [what]); // or one bucket by its name
  const needs = what => (of(what).length ? `needs ${few(of(what).length, 'amount')}` : null);
  return {
    n: all.length,
    // One line each, to tap: the list it is on and its id open that line.
    lines: all.map(x => ({ id: x.id, list: debts.includes(x) ? 'debts' : 'accounts', label: labelOf(x) })),
    say: all.length
      ? [debts.length && few(debts.length, 'debt'), accts.length && few(accts.length, 'account')]
          .filter(Boolean)
          .join(' and ') + ` ${all.length === 1 ? 'has' : 'have'} no amount yet`
      : '',
    needs,
    // A total in words. Net worth with a blank debt has no floor, so it waits; so does a total with nothing in it.
    total: (what, v) =>
      !of(what).length ? money(v) : (what === 'nw' ? !debts.length : v > 0) ? `at least ${money(v)}` : needs(what),
  };
}
// A thing to do keeps its place on the list, but a date worked out from the lists waits while an amount is missing.
/** @param {Plan} p @param {any[]} moves */
export const undated = (p, moves) => {
  const nc = notCounted(p),
    reads = m => (m.id === 'littlee' ? 'starter' : m.id === 'bige' ? 'full' : m.pays ? 'owed' : 'fi'),
    dated = m => m.pays || m.waits || ['littlee', 'bige', 'invest'].includes(m.id);
  return nc.n
    ? moves.map(m => (dated(m) && nc.needs(reads(m)) ? { ...m, date: null, needs: nc.needs(reads(m)) } : m))
    : moves;
};
