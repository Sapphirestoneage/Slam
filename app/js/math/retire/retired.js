// SPDX-License-Identifier: AGPL-3.0-only
// Already retired: the numbers that say whether the money lasts, in place of the ones about saving up. Pure.
import { isRetired } from '../core/income.js?v=b047a86d';
import { retiredDraw } from '../core/flow.js?v=b047a86d';
import { row } from '../plan/ratios.js?v=b047a86d';
import { RULES } from '../core/rules.js?v=b047a86d';
import { money, pct } from '../core/fmt.js?v=b047a86d';
/** @typedef {import('../../types.js').Plan} Plan */

// Retired: the number that says whether the money lasts is the share taken from savings each year.
/** @param {Plan} p */
export function drawTile(p) {
  const d = isRetired(p) ? retiredDraw(p) : null;
  if (!d || !Number.isFinite(d.share)) return null;
  const most = p.assume?.withdrawal ?? RULES.withdrawal;
  return {
    label: 'Taken from savings each year',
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
    v = d && Number.isFinite(d.share) ? d.share : null;
  return [
    row(
      'draw',
      'Taken from savings each year',
      v,
      pct(v, 1),
      v <= most,
      `${pct(most, 1)} or less`,
      'The 4% rule (Trinity Study)',
      d ? `${money(d.gap)} a month from savings x 12 / ${money(d.invested)} invested.` : '',
      most
    ),
    ...rows.filter(r => ['cushion', 'debt', 'd2a', 'util', 'cashcards'].includes(r.id)),
  ];
}
