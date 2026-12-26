// SPDX-License-Identifier: AGPL-3.0-only
// What still waits for a balance. A line on the lists with no number yet is not zero: every ratio and every one of
// the five numbers (five.js) that reads it says so instead of counting on it.
import { blankDebts, blankAccounts } from './picture.js?v=b047a86d';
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
const WAITS_FOR = {
  debt: 'what you owe',
  cash: 'your cash',
  invested: 'what you have invested',
  home: 'your home value',
};
/** @param {Plan} p @param {any[]} rows */
export const untilKnown = (p, rows) => {
  const gaps = waiting(p);
  return rows.map(r => {
    const g = gaps.filter(k => READS[k].includes(r.id)).map(k => WAITS_FOR[k]);
    return g.length && r.v != null
      ? { ...r, v: null, show: 'Needs your balances', ok: null, bar: null, how: `Waits for ${g.join(' and ')}.` }
      : r;
  });
};
