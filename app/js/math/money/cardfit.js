// SPDX-License-Identifier: AGPL-3.0-only
// The card math of the card vault: is this card right for me, from the plan's own spending and debts. Pure.
import { val, realDebts, isHeavy, spending, takeHome, blankDebts } from '../core/picture.js?v=7736e8d6';
import { thisMonth } from '../plan/forecast.js?v=7736e8d6';
import { money, cents } from '../core/fmt.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

// Is this card right for me? Each check is plain: true, false, or null (something to look up yourself).
/** @param {Plan} p */
export function cardFit(p, card, lib) {
  const unit = lib.units[card.unit] ?? { v: 0.01, n: 'points' },
    bonus = Math.round((card.amt ?? 0) * unit.v),
    fee = card.fee ?? 0;
  // Money sent to a parent or relative is not card spending.
  const sent = [].concat(p.a?.dependents ?? []).includes('parent') ? (val(p, 'support_amt') ?? 0) : 0,
    noPay = takeHome(thisMonth(p)).v === 0,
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

// The best card for each kind of spending (ML.4), in dollars back on $100. The groups of the plan are wider than the kinds
// a card pays by, so each kind is named on its own.
const KINDS = [
  ['groceries', 'Groceries'],
  ['dining', 'Eating out'],
  ['gas', 'Gas'],
  ['transit', 'Trains and buses'],
  ['streaming', 'Streaming'],
  ['phone', 'Phone bill'],
  ['drugstore', 'Drugstore'],
  ['travel', 'Travel'],
  ['', 'Everything else'],
];
const MONTHS = { month: 1, quarter: 3, year: 12 };
// What one card gives back on $100 of a kind, and up to how much a month. A kind the holder picks counts as picked.
function backOn(card, kind, unit) {
  const e = card.earn ?? {},
    r = (e.rates ?? []).find(x => x.cat === kind),
    pick = (e.picks ?? []).find(x => (x.from ?? []).includes(kind)),
    best = kind && [r, pick].filter(Boolean).sort((a, b) => b.x - a.x)[0],
    x = Math.max(best ? best.x : 0, e.base ?? 0),
    top = best && best.x === x ? best : null;
  return {
    back: x * (unit.v === 1 ? 1 : unit.v * 100),
    cap: top?.cap ? top.cap / MONTHS[top.per] : null,
    picked: !!top && top === pick,
  };
}
// Which of the person's own cards the library knows: its name says the card, and its bank does not say another one.
const same = (d, c) => {
  const name = `${d.inst ?? ''} ${d.name ?? ''}`.toLowerCase().replace('amex', 'american express'),
    bank = c.bank.toLowerCase();
  return name.includes(c.n.toLowerCase()) && (!d.inst || name.includes(bank));
};
// Cards where the holder picks the kind are told once, not on every line: one card cannot be picked for all of them.
/** @param {Plan} p */
export function bestCards(p, lib) {
  const debts = realDebts(p),
    // Rewards that only pay for one airline, hotel or shop are left out: they are not money to everybody.
    list = lib.offers.filter(c => !c.biz && lib.units[c.unit]?.cash && c.earn),
    held = (p.debts ?? []).filter(d => d.kind === 'card' && !['closed', 'paid'].includes(d.status ?? '')),
    mine = held.map(d => list.filter(c => same(d, c)).sort((a, b) => b.n.length - a.n.length)[0]).filter(Boolean);
  if (blankDebts(p).length) return { state: 'blank', rows: [] };
  if (debts.some(isHeavy)) return { state: 'debt', rows: [] };
  const pickers = list.filter(c => !c.fee && c.earn.picks?.length),
    fixed = list.filter(c => !c.earn.picks?.length),
    top = (cards, kind) =>
      cards
        .map(c => ({ c, ...backOn(c, kind, lib.units[c.unit]) }))
        .sort((a, b) => b.back - a.back || (a.cap ? 1 : 0) - (b.cap ? 1 : 0))[0] ?? null,
    name = x => `${x.c.bank} ${x.c.n}`,
    says = x =>
      `${name(x)}: ${cents(x.back).replace('.00', '')} back on $100` +
      `${x.cap ? `, up to ${money(x.cap)} a month` : ''}${x.picked ? ', in the kind you pick' : ''}`;
  const rows = KINDS.map(([kind, label]) => {
    const free = top(
        fixed.filter(c => !c.fee),
        kind
      ),
      own = top(mine, kind),
      paid = top(
        fixed.filter(c => c.fee > 0),
        kind
      ),
      // The monthly spending at which a card with a fee gives back more than the best one without.
      from = paid && paid.back > free.back ? (paid.c.fee / (paid.back - free.back) / 12) * 100 : null;
    return {
      label,
      own: own ? says(own) : null,
      free: says(free),
      paid:
        from && (!paid.cap || from <= paid.cap)
          ? `${says(paid)}. Its ${money(paid.c.fee)} yearly fee pays for itself from ${money(Math.ceil(from))} a month here.`
          : null,
    };
  });
  const pick = pickers
    .map(c => ({ c, k: c.earn.picks[0] }))
    .sort((a, b) => b.k.x * lib.units[b.c.unit].v - a.k.x * lib.units[a.c.unit].v)[0];
  return {
    ...{ state: 'ok', rows, known: mine.length },
    pick: pick
      ? `One card lets one kind be the big one: ${pick.c.bank} ${pick.c.n}, no yearly fee. ${pick.c.earn.words}.`
      : null,
  };
}
