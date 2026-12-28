// SPDX-License-Identifier: AGPL-3.0-only
// The five numbers beside the questions (math/today/five.js). On a wide screen they stand to the right and fill in with
// each answer, so a coach on a call sees them move. On a phone they are one slim line under the question.
import { h, btn, isWide, math } from '../../ui.js?v=13ce9e6d';
import { five, soFar } from '../../math/today/five.js?v=13ce9e6d';
import { openSim } from '../../math/whatif/scen.js?v=13ce9e6d';
import { statesOf } from '../plan/states.js?v=13ce9e6d';

// The retirement number, once someone asked to see it in a month that comes up short. It rests again on the next visit.
let shown = false,
  open = false;

export function fiveList(p, go, now = new Date()) {
  const list = h('ul', { class: 'fives' }),
    // Now, Could be, Planned: here only once a life change or a Sim is there to compare, so the five stay slim
    // beside a question. Money in, Money out and Goals show the chips always.
    st = (p.stretches ?? []).length || openSim(p) ? statesOf(p, now) : () => null;
  const draw = () =>
    list.replaceChildren(
      ...five(p, now).map(x => {
        const rest = x.rest && !shown;
        return h(
          'li',
          { class: rest ? 'wait' : x.state },
          h('span', { class: 'label' }, x.label),
          rest
            ? btn(
                'Show it',
                () => {
                  shown = true;
                  draw();
                },
                'ghost small'
              )
            : x.value
              ? h('strong', {}, x.value)
              : null,
          h('small', { class: 'muted' }, rest ? 'Waits until the month balances' : x.sub),
          rest ? null : st(x.id)
        );
      }),
      // One fold for all five, so the numbers stay close together.
      h(
        'li',
        { class: 'how' },
        math(
          five(p, now)
            .filter(x => x.how && !(x.rest && !shown))
            .map(x => `${x.label}: ${x.how}`)
            .join(' ')
        )
      )
    );
  draw();
  return list;
}

// The question with the five numbers beside it (wide) or under it (a phone). With no plan to show, just the question.
export function fiveBeside(p, go, main) {
  if (!p) return main;
  const gap = five(p)[0];
  if (isWide())
    return h(
      'div',
      { class: 'askrow' },
      main,
      h('aside', { class: 'card five', 'aria-label': 'The five numbers' }, fiveList(p, go))
    );
  main.append(
    h(
      'details',
      { class: 'card five', open: open || null, ontoggle: e => (open = e.target.open) },
      h(
        'summary',
        {},
        h('span', {}, soFar(p)),
        gap.value && gap.state !== 'typical' // a typical month is not theirs yet: it shows in the list, marked as typical
          ? h('strong', {}, `${gap.value}${gap.value.endsWith('short') ? '' : ' left'} a month`)
          : null
      ),
      fiveList(p, go)
    )
  );
  return main;
}
