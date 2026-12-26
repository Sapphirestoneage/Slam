// SPDX-License-Identifier: AGPL-3.0-only
// Money found: a running list of the dollars the work has brought in or saved, next to what the coaching cost. A
// thing to do marked "Done" adds its own line when it has a dollar figure that comes in or is saved (math/worth.js);
// a line can also be added by hand (a card bonus, a bill that was cut). What only protects money, or grows later, is
// not counted: the total is money a person can point at.
import { worthOf } from './worth.js?v=25d1b278';
import { money } from './fmt.js?v=25d1b278';
/** @typedef {import('../types.js').Plan} Plan */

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

// The line a finished thing to do adds, or null when it has no dollars that come in or are saved. m: the move as
// it stood before it was marked (its debt may be gone a moment later).
/** @param {Plan} p */
export function foundFrom(p, m, now = new Date()) {
  const w = worthOf(p, m);
  if (!w || !['year', 'once'].includes(w.per)) return null;
  return { id: m.id, what: m.title, v: w.v, per: w.per, est: !!w.est, at: now.toISOString().slice(0, 10) };
}
// A line added by hand.
export const foundBy = (kind, v, now = new Date()) => {
  const k = FOUND_KINDS.find(x => x[0] === kind) ?? FOUND_KINDS.at(-1);
  return { id: `own-${now.getTime()}`, what: k[1], v, per: k[2], at: now.toISOString().slice(0, 10) };
};

// The whole list with its totals. first: what the first year brings (the one-time money and a year of the yearly
// money). times: how many times over that covers the fee, once a fee is in.
/** @param {Plan} p */
export function found(p) {
  const rows = p.found ?? [],
    once = rows.filter(r => r.per === 'once').reduce((s, r) => s + r.v, 0),
    year = rows.filter(r => r.per === 'year').reduce((s, r) => s + r.v, 0),
    first = once + year,
    fee = typeof p.fee === 'number' && p.fee > 0 ? p.fee : null,
    times = fee && first ? Math.round((first / fee) * 10) / 10 : null;
  const line = !rows.length
    ? 'Nothing is listed yet. A thing to do marked Done adds its dollars here.'
    : `${money(first)} found in the first year` +
      (year ? `, and ${money(year)} of it comes back every year` : '') +
      (fee ? `. The coaching cost ${money(fee)}.` : '.');
  return {
    rows: rows.map(r => ({
      ...r,
      amount: money(r.v) + (r.per === 'year' ? ' a year' : '') + (r.est ? ' (about)' : ''),
    })),
    once,
    year,
    first,
    fee,
    times,
    line,
    how: `${money(once)} once + ${money(year)} a year = ${money(first)} in the first year.`,
  };
}
