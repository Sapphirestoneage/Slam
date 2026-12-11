// SPDX-License-Identifier: AGPL-3.0-only
// Where the money goes each month, by account: paycheck into the main hub, then out to bills, card payments, everyday
// spending and savings. Also the buffer the hub keeps so nothing bounces: a month of the bills that come out of it.
import { DEBT_KINDS, ACCOUNT_KINDS, GONE } from './rules.js?v=c00c4af7';
import { val, takeHome, leftOver, minimums } from './picture.js?v=c00c4af7';
import { money } from './fmt.js?v=c00c4af7';
/** @typedef {import('../types.js?v=c00c4af7').Plan} Plan */

const live = xs => (xs || []).filter(x => !GONE.includes(x.status) && !x.biz);
export const labelOf = x =>
  x.name || [x.inst, ((ACCOUNT_KINDS[x.kind] ?? DEBT_KINDS[x.kind]) || {}).name].filter(Boolean).join(' ');
/** @param {Plan} p */
export const withJob = (p, list, job) => live(p[list]).find(x => x.role === job) ?? null;
/** @param {Plan} p */
export function saveFor(p, bucket) {
  const saves = live(p.accounts).filter(x => x.role === 'save');
  return saves.find(x => x.bucket === bucket) ?? saves[0] ?? live(p.accounts).find(x => x.kind === 'savings') ?? null;
}

/** @param {Plan} p */
export function hubBuffer(p) {
  const hub = withJob(p, 'accounts', 'hub'),
    home = val(p, 'spend_home'),
    bills = val(p, 'spend_bills'),
    m = minimums(p).v;
  if (!hub || [home, bills, m].includes(null)) return { v: null, hub, how: 'Needs a main hub and your spending.' };
  const v = home + bills + m;
  return {
    v,
    hub,
    short: Math.max(0, v - (hub.bal ?? 0)),
    how:
      `${money(home)} home + ${money(bills)} bills + ${money(m)} debt minimums = ${money(v)}: ` +
      `one month of what comes out of ${labelOf(hub)}.`,
  };
}

/** @param {Plan} p */
export function moneyFlow(p) {
  const t = takeHome(p).v,
    left = leftOver(p).v;
  if (t == null || left == null) return null;
  const hub = withJob(p, 'accounts', 'hub'),
    card = withJob(p, 'debts', 'main'),
    spendAcct = withJob(p, 'accounts', 'spend');
  const billsCard = withJob(p, 'debts', 'bills'),
    save = saveFor(p, 'littlee');
  const hubName = hub ? labelOf(hub) : 'your checking';
  const sp = k => val(p, k) ?? 0;
  const outs = [
    { label: 'Home', amt: sp('spend_home'), via: hubName },
    {
      label: 'Bills and subscriptions',
      amt: sp('spend_bills'),
      via: billsCard ? labelOf(billsCard) : hubName,
    },
    { label: 'Debt payments', amt: minimums(p).v ?? 0, via: hubName },
    {
      label: 'Food, getting around, fun',
      amt: sp('spend_food') + sp('spend_move') + sp('spend_fun'),
      via: card ? labelOf(card) : spendAcct ? labelOf(spendAcct) : hubName,
    },
    {
      label: left >= 0 ? 'Left to save' : 'Short each month',
      amt: Math.abs(left),
      via: left >= 0 ? (save ? labelOf(save) : 'savings') : 'from your cash',
    },
  ].filter(o => o.amt > 0);
  return { inflow: t, hub: hubName, outs };
}
