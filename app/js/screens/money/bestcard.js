// SPDX-License-Identifier: AGPL-3.0-only
// In the card vault, closed: the best card for each kind of spending (math/money/cardfit.js bestCards): the best one you have,
// the best with no yearly fee, and the one with a fee once your spending pays for it.
import { fine } from '../../parts.js?v=de841513';
import { h, math } from '../../ui.js?v=de841513';
import { bestCards } from '../../math/money/cardfit.js?v=de841513';

const SAYS = {
  blank:
    'This waits until every card and loan has an amount: with high-interest debt, paying it comes before any reward.',
  debt: 'High-interest debt first: it costs more than the $1 to $6 a card gives back on $100. This list opens once it is gone.',
};

export function bestFold(p, lib, asOf) {
  const b = bestCards(p, lib),
    line = (l, x) => (x ? h('small', {}, h('strong', {}, `${l}: `), x) : null);
  return h(
    'details',
    { class: 'card fold' },
    h('summary', {}, 'The best card for each kind of spending'),
    b.state !== 'ok'
      ? h('p', {}, SAYS[b.state])
      : [
          fine(
            b.known
              ? 'For a balance you pay in full every month.'
              : 'For a balance you pay in full every month. Give a card its full name on your debts list and it shows here as yours.'
          ),
          h(
            'ul',
            { class: 'list' },
            b.rows.map(r =>
              h(
                'li',
                {},
                h(
                  'div',
                  {},
                  h('strong', {}, r.label),
                  line('Yours', r.own),
                  line('No yearly fee', r.free),
                  line('With a fee', r.paid)
                )
              )
            )
          ),
          b.pick ? h('p', { class: 'small' }, b.pick) : null,
          math(
            `The rates are the banks' own, as of ${asOf}. Points count at the library's low-end cash value, so those lines are ` +
              'close, not exact. Cards that pay only in one airline, hotel or shop are left out, and so are welcome offers. ' +
              'A few need a membership. ' +
              'A fee pays for itself at the fee divided by the extra back on each dollar, divided by 12.'
          ),
        ]
  );
}
