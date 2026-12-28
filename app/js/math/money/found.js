// SPDX-License-Identifier: AGPL-3.0-only
// Money found: a running list of the dollars the work has brought in or saved, next to what the coaching cost. A
// thing to do marked "I did this" adds its own line when that tap makes its dollars real (COUNTS below); a line can
// also be added by hand (a card bonus, a bill that was cut). What only protects money, or grows later, is not counted:
// the total is money a person can point at.
import { worthOf } from '../today/worth.js?v=fdb502f6';
import { money, cap, localDay, dayYear } from '../core/fmt.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

// What a line added by hand can be: [id, name, per]. per: 'once', or 'year' for money that comes back every year.
export const FOUND_KINDS = [
  ['bonus', 'A card or bank bonus', 'once'],
  ['cut', 'A bill or subscription cut', 'year'],
  ['fee', 'A fee removed', 'year'],
  ['rate', 'A lower interest rate', 'year'],
  ['match', 'More match from work', 'year'],
  ['tax', 'A tax saving or refund', 'once'],
  ['other', 'Something else', 'once'],
];
export const FOUND_AMOUNTS = [50, 100, 200, 300, 500, 750, 1000, 2000];
export const FEES = [500, 2500, 4000];

// Which finished things add their dollars. Only those that are true once they are done: the rest of a match, a fee
// stopped, a bonus paid, cash moved to an account that pays, a debt paid from cash today. "I am paying extra" on a debt,
// a payment set before a 0% ends and closing a monthly gap save money over the months that follow, and finding out if
// there is a match brings in nothing yet: those are added by hand once they happened.
const COUNTS = {
  match: p => p.a?.match === 'partly',
  heavy: (p, m) => /^Put \$| now, from cash/.test(m.title),
  fee: () => true,
  mfee: () => true,
  bonus: () => true,
  hysa: () => true,
};
// The line a finished thing to do adds, or null when it adds none. m: the move as it stood before it was marked (its
// debt may be gone a moment later).
/** @param {Plan} p */
export function foundFrom(p, m, now = new Date()) {
  const w = COUNTS[m.id.split('-')[0]]?.(p, m) ? worthOf(p, m, now) : null;
  return w && { id: m.id, what: m.title, v: w.v, per: w.per, est: !!w.est, at: localDay(now) };
}
// A line added by hand.
export const foundBy = (kind, v, now = new Date()) => {
  const k = FOUND_KINDS.find(x => x[0] === kind) ?? FOUND_KINDS.at(-1);
  return { id: `own-${now.getTime()}`, what: k[1], v, per: k[2], at: localDay(now) };
};

// The whole list with its totals. first: what the first year brings (the one-time money and a year of the yearly
// money). times: how many times over that covers the fee, once a fee is in and it is covered. An estimate in the list
// makes its total "about".
/** @param {Plan} p */
export function found(p) {
  const rows = p.found ?? [],
    of = per => rows.filter(r => r.per === per),
    sum = list => list.reduce((s, r) => s + r.v, 0),
    say = list => `${list.some(r => r.est) ? 'about ' : ''}${money(sum(list))}`,
    [once, year] = [sum(of('once')), sum(of('year'))],
    first = once + year,
    fee = typeof p.fee === 'number' && p.fee > 0 ? p.fee : null;
  const line = !rows.length
    ? 'Nothing is listed yet. Tap "I did this" on a fee, a bonus or a match, and its dollars show here.'
    : `${cap(say(rows))} found in the first year` +
      (year ? `, and ${once ? `${say(of('year'))} of it` : 'all of it'} comes back every year` : '') +
      (fee
        ? `. The coaching cost ${money(fee)}` + (first < fee ? `: ${money(fee - first)} more covers it.` : '.')
        : '.');
  return {
    rows: rows.map(r => ({
      ...r,
      day: dayYear(r.at),
      amount: money(r.v) + (r.per === 'year' ? ' a year' : '') + (r.est ? ' (about)' : ''),
    })),
    once,
    year,
    first,
    big: cap(say(rows)),
    fee,
    times: fee && first >= fee ? Math.round((first / fee) * 10) / 10 : null,
    line,
    how: `${money(once)} once + ${money(year)} a year = ${money(first)} in the first year.`,
  };
}
