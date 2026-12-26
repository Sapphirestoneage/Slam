// SPDX-License-Identifier: AGPL-3.0-only
// The card math of the card vault: is this card right for me, from the plan's own spending and debts. Pure.
import { val, realDebts, isHeavy, spending, takeHome } from '../core/picture.js?v=b047a86d';
import { money } from '../core/fmt.js?v=b047a86d';
/** @typedef {import('../../types.js').Plan} Plan */

// Is this card right for me? Each check is plain: true, false, or null (something to look up yourself).
/** @param {Plan} p */
export function cardFit(p, card, lib) {
  const unit = lib.units[card.unit] ?? { v: 0.01, n: 'points' },
    bonus = Math.round((card.amt ?? 0) * unit.v),
    fee = card.fee ?? 0;
  // Money sent to a parent or relative is not card spending.
  const sent = [].concat(p.a?.dependents ?? []).includes('parent') ? (val(p, 'support_amt') ?? 0) : 0,
    noPay = takeHome(p).v === 0,
    everyday = Math.max(0, (spending(p).v ?? 0) - (val(p, 'spend_home') ?? 0) - sent),
    need = card.spend && card.months ? card.spend / card.months : 0,
    heavy = realDebts(p).some(isHeavy);
  const checks = [
    [
      'No high-interest debt first',
      !heavy,
      heavy ? 'Rewards are worth 1 to 5%. Card interest is 20% and up. Clear it first.' : 'Nothing at 8% or more.',
    ],
    noPay && fee
      ? [
          'Money coming in to cover the fee',
          false,
          `Nothing comes in right now, and this card costs ${money(fee)} a year. A card with no fee can wait with you.`,
        ]
      : null,
    need
      ? [
          'You reach the spending without spending more',
          everyday >= need,
          `It needs ${money(need)} a month for ${card.months} months. Your everyday spending is ` +
            `about ${money(everyday)}.`,
        ]
      : null,
    [
      'Worth more than its fee in year one',
      bonus - fee > 0 || (!fee && !bonus),
      `${money(bonus)} welcome offer${unit.cash ? '' : ` (in ${unit.n}, at a low-end value)`} ` +
        `minus the ${money(fee)} yearly fee.`,
    ],
    card.bank === lib.rule?.issuer
      ? [`${lib.rule.issuer}'s ${lib.rule.slots}/${lib.rule.months} rule`, null, `${lib.rule.words}. Count yours.`]
      : null,
    card.min && card.min !== 'none'
      ? [
          'Your credit score',
          null,
          `Usually needs ${card.min} credit ` +
            `(${card.min === 'excellent' ? lib.scoreBands.excellent : lib.scoreBands.good} and up).`,
        ]
      : null,
  ]
    .filter(Boolean)
    .map(([label, ok, note]) => ({ label, ok, note }));
  return { value: bonus - fee, bonus, fits: checks.every(c => c.ok !== false), checks };
}
