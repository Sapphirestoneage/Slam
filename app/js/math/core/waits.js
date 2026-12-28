// SPDX-License-Identifier: AGPL-3.0-only
// What still waits for a balance. A line on the lists with no number yet is not zero: every ratio and every one of
// the five numbers (five.js) that reads it says so instead of counting on it.
import {
  blankDebts,
  blankAccounts,
  soFar,
  business,
  leftOver,
  val,
  usableCash,
  invested,
} from './picture.js?v=de841513';
import { lifeChanges } from '../plan/forecast.js?v=de841513'; // each uses the other only inside a function
import { nameIn } from './flow.js?v=de841513';
import { money, months, monthYear, addMonths, listed } from './fmt.js?v=de841513';
import { isRetired, blankSources, sourceName } from './income.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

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
          how: `Waits for ${listed(g)}.${say && ` ${say}.`}`,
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
      pay,
      have: accts,
      cash,
      starter: cash,
      cushion: [...debts, ...cash], // how long cash lasts reads what goes out, not what comes in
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
// The lines a date reads, by its id: a step of the road, a key date, a milestone. One not named here is a debt or a goal.
export const DATE_READS = {
  ...{ littlee: 'starter', heavy: 'paid', bige: 'full', invest: 'invested', quiet: 'fi', coast: 'fi', fi: 'fi' },
  ...{ heavyfree: 'paid', debtfree: 'paid', half: 'paid', nw0: 'fi', nw100: 'fi' },
};
// What comes in, in the words of the pages that test the money of someone who has stopped work. A blank is not zero.
/** @param {Plan} p */
export function comesSay(p, year) {
  const open = notCounted(p).why('pay');
  return open ? `what comes in not counted yet (${open})` : `${money(year)} a year coming in`;
}
// Why a date is not given: a line it reads has no amount yet, or the month is short. null: it can be given.
/** @param {Plan} p */
export const noDate = (p, reads, now = new Date()) => notCounted(p).needs(reads) ?? gapFirst(p, now);
// The age work becomes optional, while a line has no amount: the sentence every screen has in its place, or null.
/** @param {Plan} p */
export function ageWaits(p) {
  const nc = notCounted(p);
  if (!nc.n) return null;
  return isRetired(p)
    ? `${nc.say}, so the line is drawn without ${nc.n === 1 ? 'it' : 'them'}.`
    : `The age work becomes optional ${nc.needs('fi')}: ${nc.say}.`;
}
// A month that is short closes its gap first: until then no debt, fund, goal or age has a date (the one-page plan's rule).
// The one check: forecast.js, debtDates and goalPlans leave their dates out by it, and these are the words in their place.
// Not for someone retired on savings, or between jobs: there the plan counts what covers the month. Nor when a saved change
// that lasts (a raise, a move) closes the gap itself and what they have carries the months until then. null: no gap.
/** @param {Plan} p */
export function gapFirst(p, now = new Date()) {
  const left = leftOver(p).v;
  if (!(left < 0) || isRetired(p) || p.a?.work === 'between') return null;
  let month = left,
    closes = Infinity;
  for (const e of lifeChanges(p, now)
    .filter(x => x.to === Infinity && (x.income || x.spend))
    .sort((a, b) => a.from - b.from)) {
    month += (e.income ?? 0) - (e.spend ?? 0);
    closes = month < 0 ? Infinity : Math.min(closes, Math.max(0, e.from));
  }
  return (usableCash(p) ?? 0) + (invested(p) ?? 0) >= -left * closes ? null : 'once your monthly gap closes';
}
// Someone short each month has no money building up, so After work stops and Random markets have no plan to test yet:
// what both say in place of a count. null: no gap.
/** @param {Plan} p */
export const gapNote = (p, now = new Date()) =>
  gapFirst(p, now) && {
    title: `First, close the ${money(-(leftOver(p).v ?? 0))} gap.`,
    line:
      'That much more goes out than comes in each month, so no money builds up yet and there is no plan to test. Once ' +
      'the gap closes, this page shows how long your money would last.',
  };
// A month from now, as a date. For someone short each month it is a length, counted from when the gap closes: bare leaves
// that part to the end of a longer line.
/** @param {Plan} p */
export const whenIn = (p, now = new Date()) =>
  gapFirst(p, now)
    ? (m, bare = false) => (m == null ? 'not in view' : `${months(m)}${bare ? '' : ' after the gap closes'}`)
    : m => (m == null ? 'not in view' : monthYear(addMonths(now, m)));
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
