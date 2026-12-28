// SPDX-License-Identifier: AGPL-3.0-only
// One rough total, and the real lines under it. The guess stays the total until the lines fill it: guess $2,500 with
// rent $1,400 and food $500 is "$1,900 identified, $600 not yet accounted for". When the lines pass the guess, the
// lines win and the overage shows. The same rule for money in, money out, what you owe and the cash you have.
import { money, pct } from './fmt.js?v=13ce9e6d';
import { ACCOUNT_KINDS, DEBT_KINDS, GONE, RULES, levelPayment } from './rules.js?v=13ce9e6d';
// picture.js reads this file too: each uses the other only inside a function, never while loading.
import { minimumOf } from './picture.js?v=13ce9e6d';
/** @typedef {import('../../types.js').Plan} Plan */

// The answer that holds each rough total, by what it is the total of.
export const TOTAL = { in: 'in_total', out: 'spend_total', debts: 'owe_total', accounts: 'have_total' };

/** @param {number | null | undefined} guess @param {number} identified */
export function fill(guess, identified) {
  if (typeof guess !== 'number') return null;
  return {
    guess,
    identified,
    rest: Math.max(0, guess - identified),
    over: Math.max(0, identified - guess),
    total: Math.max(guess, identified),
  };
}

// The split in words, for the line under a list or a group of questions.
export const fillSay = f =>
  f.over > 0
    ? `${money(f.identified)} identified, ${money(f.over)} over your guess of ${money(f.guess)}. The lines win.`
    : f.rest > 0
      ? `${money(f.identified)} identified, ${money(f.rest)} not yet accounted for.`
      : `${money(f.identified)} identified. That is all of your guess.`;

// The lines of a list that count against its guess: your own debts, and the cash accounts (the guess for what you
// have is cash, since the first steps of the path are about cash).
const counts = (list, x) =>
  !x.rough &&
  !x.biz &&
  !GONE.includes(x.status) &&
  typeof x.bal === 'number' &&
  (list === 'debts' || (ACCOUNT_KINDS[x.kind] ?? {}).bucket === 'cash');

/** @param {Plan} p @param {'debts' | 'accounts'} list */
export const listFill = (p, list) =>
  fill(
    p.a?.[TOTAL[list]],
    (p[list] || []).filter(x => counts(list, x)).reduce((s, x) => s + x.bal, 0)
  );

// A rough total of what is owed takes the kinds the person picked, the way a planner reads it. The kinds with no
// balance yet share what is left of the total. With a mortgage among them, each other kind takes its typical balance
// (rules.js), together no more than half, and the mortgage takes the rest. With no mortgage the typical balances are
// the shares. In steps of $100, so a guess looks like one. Every line has its balance: the rest goes with the largest
// of them. Nothing on the list: "other". A line that is the only one of its kind lends its lender and its rate.
const shares = (p, rest) => {
  const mine = (p.debts || []).filter(d => !d.rough && !d.biz && !GONE.includes(d.status)),
    open = mine.filter(d => typeof d.bal !== 'number' && !d.pif),
    typ = k => DEBT_KINDS[k].typ ?? 0,
    kinds = [...new Set(open.map(d => (DEBT_KINDS[d.kind] ? d.kind : 'other')))].sort((a, b) =>
      a === 'mortgage' ? 1 : b === 'mortgage' ? -1 : typ(a) - typ(b)
    ),
    sum = kinds.reduce((s, k) => s + typ(k), 0),
    pool = kinds.at(-1) === 'mortgage' ? Math.min(sum, rest / 2) : rest;
  if (!kinds.length) {
    const kind = [...mine].sort((a, b) => (b.bal ?? 0) - (a.bal ?? 0))[0]?.kind ?? 'other';
    return [{ id: 'rest-debts', kind, name: 'Not yet accounted for', bal: rest }];
  }
  let left = rest;
  return kinds
    .map(k => {
      const same = open.filter(d => d.kind === k),
        // The last (the mortgage, else the largest kind) takes what is left, so the parts add up to the total.
        bal = k === kinds.at(-1) ? left : Math.min(left, Math.round((pool * typ(k)) / sum / 100) * 100);
      left -= bal;
      const one = same.length === 1 ? same[0] : {},
        name = `${one.name || [one.inst, DEBT_KINDS[k].name].filter(Boolean).join(' ')} (a guess)`;
      return { ...one, id: `rest-debts-${k}`, kind: k, name, bal };
    })
    .filter(d => d.bal > 0);
};
// The same in words, for "Show the math". '' when no part of a rough total stands in for a debt.
/** @param {Plan} p */
export function shareSay(p) {
  const xs = (p.debts || []).filter(d => d.rough),
    of = d => `${money(d.bal)} ${DEBT_KINDS[d.kind].name.toLowerCase()}`,
    last = xs.at(-1);
  if (!last) return '';
  const first = xs.slice(0, -1).map(of).join(', ');
  return (
    (!first
      ? `${money(last.bal)} of your rough total is counted as one kind: ${DEBT_KINDS[last.kind].name.toLowerCase()}` +
        (last.kind === 'other' ? `, at a middle rate of ${pct(DEBT_KINDS.other.rate)}` : '')
      : `Your rough total takes the kinds you picked: ${first} ` +
        (last.kind === 'mortgage'
          ? `(from typical balances) and what is left, ${of(last)}`
          : `and ${of(last)}, by their typical balances`)) + '. A guess until each balance is in.'
  );
}

// Keeps lines in each list for the part of the guess no line accounts for yet, so every number of the plan (net
// worth, minimums, the cash steps) counts the whole guess. The store runs this after each change. The line for cash
// has no bank and no job, so on the cash ladder it is cash outside the hub account.
/** @param {Plan} p */
export function settle(p) {
  if (!p.a) return p;
  for (const list of /** @type {const} */ (['debts', 'accounts'])) {
    const old = (p[list] || []).find(x => x.rough),
      real = (p[list] || []).filter(x => !x.rough);
    // A rough total from before this rule (one line, no guess): it becomes the guess.
    if (old && p.a[TOTAL[list]] === undefined && typeof old.bal === 'number') {
      p.a[TOTAL[list]] = old.bal + real.filter(x => counts(list, x)).reduce((s, x) => s + x.bal, 0);
      (p.st ??= {})[TOTAL[list]] = 'guess';
    }
    const f = listFill(p, list);
    if (!old && !(f && f.rest > 0)) continue;
    p[list] = real;
    if (!(f && f.rest > 0)) continue;
    const parts =
      list === 'debts'
        ? shares(p, f.rest)
        : [{ id: 'rest-accounts', kind: 'savings', name: 'Not yet accounted for', bal: f.rest }];
    p[list].push(...parts.map(x => /** @type {any} */ ({ ...x, rough: true, st: { ...x.st, bal: 'guess' } })));
  }
  // "No, I left it out": the mortgage payment goes into Home once, and into the rough total Home is a part of.
  if (p.a.home_loan_in === 'no') {
    const x = leftOut(p);
    delete p.a.home_loan_in;
    if (x) {
      if (typeof p.a.spend_total === 'number') p.a.spend_total += x.pay;
      p.a.spend_home = x.home + x.pay;
      (p.st ??= {}).spend_home = 'guess';
    }
  }
  return p;
}

// A mortgage payment belongs in Home spending, like rent: every spending question says so. The plan can see that it was
// left out when Home is less than the least that payment can be: the one typed, else level payments over 30 years at
// the lowest rate on record. all: the rough total Home was read from. null: nothing to ask.
/** @param {Plan} p */
export function leftOut(p) {
  const loans = (p.debts || []).filter(
      d => DEBT_KINDS[d.kind]?.inSpending && !d.biz && !GONE.includes(d.status) && d.bal > 0
    ),
    sum = f => loans.reduce((s, d) => s + f(d), 0),
    pay = Math.round(sum(d => minimumOf(d))),
    home = p.a?.spend_home ?? splitOf(p)?.rows.find(r => r.k === 'spend_home').v;
  if (!pay || home == null || home >= sum(d => d.min ?? levelPayment(d.bal, RULES.lowestMortgage))) return null;
  return { home, all: p.a.spend_home == null ? p.a.spend_total : null, bal: sum(d => d.bal), pay };
}
// What the plan sees, above the question that asks about it.
/** @param {Plan} p */
export const leftOutSay = p => {
  const x = leftOut(p);
  return x
    ? `You gave ${money(x.all ?? x.home)} a month for ${x.all == null ? 'Home' : 'everything'}. ` +
        `A mortgage of ${money(x.bal)} is about ${money(x.pay)} a month.`
    : null;
};

// The rough total for spending, split into its groups: each group with no number yet gets its typical share of what
// the others leave, in steps of $5, and together they add up to the total. Gives null with no total to split.
// rows: [{ k, v, typical }]. typical: a stand-in, not the person's own number yet.
/** @param {Plan} p */
export function splitOf(p) {
  const total = p.a?.spend_total,
    keys = Object.keys(RULES.roughSpend),
    own = k => typeof p.a[k] === 'number',
    open = keys.filter(k => !own(k));
  if (typeof total !== 'number') return null;
  const known = keys.filter(own).reduce((s, k) => s + p.a[k], 0),
    rest = Math.max(0, total - known),
    shares = open.reduce((s, k) => s + RULES.roughSpend[k], 0);
  let given = 0;
  const rows = keys.map(k => {
    if (own(k)) return { k, v: p.a[k], typical: false };
    // The last open group takes what is left, so the rows always add up.
    const v = k === open.at(-1) ? rest - given : Math.round((rest * RULES.roughSpend[k]) / shares / 5) * 5;
    given += v;
    return { k, v, typical: true };
  });
  return { rows, total, over: Math.max(0, known - total) };
}
