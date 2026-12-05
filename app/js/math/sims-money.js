// SPDX-License-Identifier: AGPL-3.0-only
// Two more simulators about where money goes: the order to pay debts in, and what a fee costs. Each takes the plan
// (p) and the taps (x) and returns { rows, line, how }, like the ones in sims.js. Pure.
import { RULES } from './rules.js?v=1fbe8b77';
import { val, bucket, both, realDebts } from './picture.js?v=1fbe8b77';
import { returnOf } from './retire.js?v=1fbe8b77';
import { payoff } from './debt.js?v=1fbe8b77';
import { labelOf } from './flow.js?v=1fbe8b77';
import { money, pct, months, monthYear, addMonths } from './fmt.js?v=1fbe8b77';

export const MONEY = {
  // Highest rate first (the avalanche) against smallest balance first (the snowball), with the same extra.
  order(p, x, now = new Date()) {
    const ds = realDebts(p);
    if (ds.length < 2)
      return {
        rows: [],
        line: 'With one debt or none there is no order to pick. Every extra dollar goes to it.',
        how: '',
      };
    const rate = payoff(ds, { extra: x.extra }),
      small = payoff(ds, { extra: x.extra, smallestFirst: true });
    if (rate.months == null || small.months == null)
      return { rows: [], line: 'With this extra the debts do not reach $0 in view. Try a bigger extra.', how: '' };
    const first = r => r.debts.reduce((a, b) => (b.doneAt < a.doneAt ? b : a)),
      name = r => labelOf(ds.find(d => d.id === first(r).id)),
      when = n => monthYear(addMonths(now, n)),
      saved = small.interest - rate.interest,
      sooner = first(rate).doneAt - first(small).doneAt;
    return {
      rows: [
        ['Highest rate first: debt free', when(rate.months)],
        ['Smallest first: debt free', when(small.months)],
        ['Highest rate first: interest', money(rate.interest)],
        ['Smallest first: interest', money(small.interest)],
        ['First debt gone, highest rate first', `${name(rate)}, ${when(first(rate).doneAt)}`],
        ['First debt gone, smallest first', `${name(small)}, ${when(first(small).doneAt)}`],
      ],
      line:
        saved < 1 && sooner <= 0
          ? 'For your debts the two orders come out the same. Pick either.'
          : `Highest rate first costs ${money(saved)} less. Smallest first clears a debt ` +
            `${sooner > 0 ? `${months(sooner)} sooner` : 'no sooner'}, and a first win helps many people keep going.`,
      how:
        `Both pay every minimum, put ${money(x.extra)} a month extra on one debt, and roll each finished payment ` +
        `into the next. Only the order changes.`,
    };
  },
  // The same investing with a higher yearly fee, to the age work stops.
  fees(p, x) {
    const age = val(p, 'age'),
      have = (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0),
      monthly = both(p, 'retire_monthly') + both(p, 'match_amt'),
      stop = val(p, 'retire_age') ?? RULES.retireAge;
    if (age == null) return { rows: [], line: 'This needs your age.', how: '' };
    const n = Math.max(1, stop - age) * 12,
      end = fee => {
        const g = (1 + returnOf(p) - fee) ** (1 / 12);
        let b = have;
        for (let i = 0; i < n; i += 1) b = b * g + monthly;
        return b;
      },
      low = end(RULES.indexFee),
      high = end(x.fee);
    return {
      rows: [
        [`At ${pct(RULES.indexFee, 2)} a year (an index fund), at ${stop}`, money(low)],
        [`At ${pct(x.fee, 2)} a year, at ${stop}`, money(high)],
        ['What the fee takes', money(low - high)],
      ],
      line:
        low - high < 1
          ? 'At this fee you keep all of it.'
          : `A ${pct(x.fee, 2)} fee takes ${money(low - high)} by ${stop}: ${pct((low - high) / low)} of what you would have.`,
      how:
        `${money(have)} invested today plus ${money(monthly)} a month, growing ${pct(returnOf(p))} a year after ` +
        `inflation, less the fee each year, for ${Math.round(n / 12)} years. Fund fees (expense ratios) and an ` +
        `advisor's yearly fee add together.`,
    };
  },
};
