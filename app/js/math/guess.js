// SPDX-License-Identifier: AGPL-3.0-only
// One rough total, and the real lines under it. The guess stays the total until the lines fill it: guess $2,500 with
// rent $1,400 and food $500 is "$1,900 identified, $600 not yet accounted for". When the lines pass the guess, the
// lines win and the overage shows. The same rule for money in, money out, what you owe and the cash you have.
<<<<<<< HEAD
import { money } from './fmt.js?v=2412c027';
import { ACCOUNT_KINDS, GONE } from './rules.js?v=2412c027';
=======
import { money } from './fmt.js?v=990e79a4';
import { ACCOUNT_KINDS, GONE } from './rules.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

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

// Keeps one line in each list for the part of the guess no line accounts for yet, so every number of the plan
// (net worth, minimums, the cash steps) counts the whole guess. The store runs this after each change. The line
// for cash has no bank and no job, so on the cash ladder it is cash outside the hub account.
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
    if (f && f.rest > 0)
      p[list].push(
        /** @type {any} */ ({
          id: `rest-${list}`,
          kind: list === 'debts' ? 'other' : 'savings',
          name: 'Not yet accounted for',
          rough: true,
          bal: f.rest,
          st: { bal: 'guess' },
        })
      );
  }
  return p;
}
