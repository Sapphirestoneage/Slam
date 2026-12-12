// SPDX-License-Identifier: AGPL-3.0-only
// The moves that come from the three quick checks at the start (health coverage, a debt that is past due, how long the
// bills are covered). "I don't know" is an answer here: it becomes one small thing to find out, never a dead end.
<<<<<<< HEAD
import { addDays } from './fmt.js?v=2412c027';
=======
import { addDays } from './fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

/** @param {Plan} p */
export function checkMoves(p, now = new Date()) {
  const out = [];
  if (p.a?.behind === 'yes')
    out.push({
      id: 'behind',
      title: 'Call about the debt that is past due',
      why:
        'Ask what it takes to be up to date and whether they offer a payment plan. ' +
        'Lenders say yes more often than people expect, and it stops the fees.',
      date: addDays(now, 7),
    });
  if (p.a?.behind === 'idk')
    out.push({
      id: 'behind',
      title: 'Check your credit report for anything past due',
      why:
        'It is free at annualcreditreport.com and does not touch your score. ' +
        'It lists every account and whether a payment is late or in collections.',
      date: addDays(now, 7),
    });
  if (p.a?.health === 'idk')
    out.push({
      id: 'health',
      title: 'Find out if you have health coverage',
      why:
        'Look for an insurance card, a line on your pay stub, or ask whoever might cover you. ' +
        'One hospital stay with no coverage can undo every other move.',
      date: addDays(now, 7),
    });
  return out;
}
