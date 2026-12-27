// SPDX-License-Identifier: AGPL-3.0-only
// What still waits for a balance. A line on the lists with no number yet is not zero: every ratio and every one of
// the five numbers (five.js) that reads it says so instead of counting on it.
import { blankDebts, blankAccounts, soFar, business, leftOver, val } from './picture.js?v=90ae650d';
import { nameIn } from './flow.js?v=90ae650d';
import { money, listed } from './fmt.js?v=90ae650d';
import { isRetired, blankSources, sourceName } from './income.js?v=90ae650d';
/** @typedef {import('../types.js').Plan} Plan */

// What each ratio reads from the lists. A balance not given yet is not zero, so the ratio waits for it instead of
// coming out too good (no debt payments) or too bad (no emergency fund).
const READS = {
  debt: ['save', 'needs', 'debt', 'back', 'cushion', 'cashcards', 'd2a', 'nw', 'draw'],
  cash: ['cushion', 'cashcards', 'd2a', 'nw', 'invshare'],
  invested: ['retire', 'fi', 'years', 'coast', 'quiet', 'd2a', 'nw', 'invshare', 'draw'],
  home: ['d2a', 'nw', 'invshare'],
};
/** @param {Plan} p */
export function waiting(p) {
  const out = [];
  if (blankDebts(p).length || (!p.a?.debts_done && !(p.debts ?? []).length)) out.push('debt');
  if (blankAccounts(p, ['cash']).length) out.push('cash');
  if (blankAccounts(p, ['retire', 'invest']).length) out.push('invested');
  if (blankAccounts(p, ['home']).length) out.push('home');
  return out;
}
// What goes to retirement before pay lands, for someone with pay who has not said: a blank, so not a zero.
/** @param {Plan} p */
export const retireBlank = p => ['job', 'gigs', 'self'].includes(p.a?.work) && val(p, 'retire_monthly') == null;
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
    return g.length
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
// what: 'have' (blank accounts: everything owned), 'owed' and 'left' (blank debts: the total owed, and what is left
// each month after their payments), 'cash' and 'starter' (blank cash accounts), 'paid' and 'full' (a debt's date
// waits for the starter fund, and the full emergency fund comes after the debt: both), 'invested', and 'nw' and 'fi'
// (every blank line).
const few = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** @param {Plan} p */
export function notCounted(p) {
  const debts = blankDebts(p),
    accts = blankAccounts(p),
    pay = blankSources(p), // money coming in with no amount: what is left each month waits for it, and so do the dates
    cash = blankAccounts(p, ['cash']),
    lists = [...debts, ...accts],
    all = [...lists, ...pay],
    invested = blankAccounts(p, ['retire', 'invest']),
    // With nothing owed the debt date needs no month.
    paid = [...debts, ...cash, ...((p.debts ?? []).length ? pay : [])],
    on = {
      owed: debts,
      left: [...debts, ...pay],
      have: accts,
      cash,
      starter: cash,
      paid,
      full: [...debts, ...cash, ...pay],
      invested,
      nw: lists,
      fi: all,
    },
    // What is counted so far, for "at least": the lines that do have an amount.
    own = () => ['cash', 'retire', 'invest', 'home'].reduce((s, b) => s + soFar(p, b), 0),
    part = {
      have: own,
      invested: () => soFar(p, 'retire') + soFar(p, 'invest'),
      nw: () => own() + business(p).net - soFar(p, 'owed'),
    },
    of = what => on[what] ?? blankAccounts(p, [what]); // or one bucket by its name
  // Two lines of one name ("Credit card") are told apart the way their list numbers them: #1, #2.
  const listOf = x => (pay.includes(x) ? 'sources' : debts.includes(x) ? 'debts' : 'accounts'),
    named = x => (pay.includes(x) ? sourceName(x) : nameIn(p[listOf(x)], x));
  // "2 debts and 1 income line have no amount yet", or '' for none.
  const tell = xs =>
    listed(
      [
        [debts, 'debt'],
        [accts, 'account'],
        [pay, 'income line'],
      ]
        .map(([l, w]) => [/** @type {any[]} */ (l).filter(x => xs.includes(x)).length, w])
        .filter(([n]) => n)
        .map(([n, w]) => few(n, w))
    ) + (xs.length ? ` ${xs.length === 1 ? 'has' : 'have'} no amount yet` : '');
  const needs = what => (of(what).length ? `needs ${few(of(what).length, 'amount')}` : null);
  return {
    n: all.length,
    // One line each, to tap: the list it is on and its id open that line.
    lines: all.map(x => ({ id: x.id, list: listOf(x), label: named(x) })),
    say: tell(all),
    why: what => tell(of(what)), // the same, only the lines that one number waits for
    needs,
    // A total in words: v when every line is in. With a line missing it is "at least" what is counted so far. Net
    // worth with a blank debt has no floor, so it waits; so does a total with nothing in it, and what is left a month.
    total: (what, v) => {
      const sum = what === 'left' ? 0 : (part[what]?.() ?? soFar(p, what));
      if (!of(what).length) return money(v === undefined ? sum : v);
      return (what === 'nw' ? !debts.length : sum > 0) ? `at least ${money(sum)}` : needs(what);
    },
  };
}
// A month that is short closes its gap first: until then no debt, fund or goal has a date (the one-page plan's rule). Not
// for someone retired on savings, or between jobs: there the plan counts what covers the month. null: no gap.
/** @param {Plan} p */
export const gapFirst = p =>
  leftOver(p).v < 0 && !isRetired(p) && p.a?.work !== 'between' ? 'once your monthly gap closes' : null;
// A thing to do keeps its place on the list, but a date worked out from the lists waits while an amount is missing.
/** @param {Plan} p @param {any[]} moves */
export const undated = (p, moves) => {
  const nc = notCounted(p),
    reads = m => (m.id === 'littlee' ? 'starter' : m.id === 'bige' ? 'full' : m.pays ? 'paid' : 'fi'),
    dated = m => m.pays || m.waits || ['littlee', 'bige', 'invest'].includes(m.id);
  return nc.n
    ? moves.map(m => (dated(m) && nc.needs(reads(m)) ? { ...m, date: null, needs: nc.needs(reads(m)) } : m))
    : moves;
};

// What you have and what you owe, in words, for a row that shows one total: "at least" with a line missing.
/** @param {Plan} p */
export const totals = p => ({ have: notCounted(p).total('have'), owe: notCounted(p).total('owed') });

// What each Sim reads from the lists. One that reads a line with no amount has no honest answer yet. A Sim not named
// here shows the plan beside its answer (left over, work optional), so it reads every line. null: reads none.
export const SIM_READS = {
  joblost: 'full',
  rentbuy: 'cash',
  payoff: 'paid',
  order: 'paid',
  loans: 'owed',
  refi: 'owed',
  fees: 'invested',
  afford: 'full',
  roth: null,
  split: null,
  becomes: null,
};
/** @param {Plan} p */
export function simWaits(p, id) {
  const nc = notCounted(p),
    needs = SIM_READS[id] === null ? null : nc.needs(SIM_READS[id] ?? 'fi');
  if (!needs) return null;
  const first = nc.lines[0];
  return {
    line: `This ${needs} first. ${nc.say}, and a line with no amount is not counted as zero.`,
    rows: [],
    how: '',
    go: 'Add an amount',
    to: `q/${first.list}?from=plan&open=${first.id}`,
  };
}
