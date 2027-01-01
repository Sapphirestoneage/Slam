// SPDX-License-Identifier: AGPL-3.0-only
// Already retired: the numbers that say whether the money lasts, in place of the ones about saving up. Pure.
import { isRetired } from '../core/income.js?v=3ab1b293';
import { retiredDraw, incomeCovers } from '../core/flow.js?v=3ab1b293';
import { row } from '../plan/ratios.js?v=3ab1b293';
import { RULES } from '../core/rules.js?v=3ab1b293';
import { money, pct } from '../core/fmt.js?v=3ab1b293';
import { notCounted } from '../core/waits.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

// Retired: the number that says whether the money lasts is the share taken from savings each year.
/** @param {Plan} p */
export function drawTile(p) {
  const d = isRetired(p) ? retiredDraw(p) : null,
    label = 'Taken from savings each year',
    nc = notCounted(p);
  if (isRetired(p) && nc.needs('left'))
    return { label, value: nc.needs('left'), sub: nc.why('left'), how: `${nc.why('left')}.` };
  if (!d || !Number.isFinite(d.share)) return null;
  const most = p.assume?.withdrawal ?? RULES.withdrawal,
    cover = incomeCovers(p);
  if (cover) return { label, value: 'Nothing', sub: 'What comes in covers it', how: cover.say };
  return {
    label,
    value: pct(d.share, 1),
    sub: `${d.ok ? 'Inside' : 'Above'} the ${pct(most, 1)} your plan is built on`,
    how: `${money(d.gap)} a month from savings x 12 / ${money(d.invested)} invested = ${pct(d.share, 1)}.`,
  };
}

// Retired: the rows about saving up for later are behind them. What matters is how much comes out of savings each
// year, how long cash would last, and what is owed.
/** @param {Plan} p */
export function retiredRows(p, rows) {
  const d = retiredDraw(p),
    most = p.assume?.withdrawal ?? RULES.withdrawal,
    cover = incomeCovers(p),
    v = d && Number.isFinite(d.share) ? d.share : null;
  return [
    row(
      'draw',
      'Taken from savings each year',
      v,
      cover ? 'Nothing' : pct(v, 1),
      v <= most,
      `${pct(most, 1)} or less`,
      'The 4% rule (Trinity Study)',
      cover?.say ?? (d ? `${money(d.gap)} a month from savings x 12 / ${money(d.invested)} invested.` : ''),
      most
    ),
    ...rows.filter(r => ['cushion', 'debt', 'd2a', 'util', 'cashcards'].includes(r.id)),
  ];
}
