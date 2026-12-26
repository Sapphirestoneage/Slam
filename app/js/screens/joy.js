// SPDX-License-Identifier: AGPL-3.0-only
// Joy per dollar: tap how much joy each part of your spending brings, and see where the money and the joy line up.
// The taps are kept with the plan (p.joy). Nothing here changes the plan's numbers.
import { h, btn, chip, rail, mount, math } from '../ui.js?v=fb51145c';
import * as store from '../store.js?v=fb51145c';
import { joy, enough, JOYS, STEPS } from '../math/joy.js?v=fb51145c';
import { matchCard } from './values.js?v=fb51145c';
import { money, num, pct } from '../math/fmt.js?v=fb51145c';

export function joyScreen(root, go) {
  const p = store.get(),
    j = joy(p),
    again = () => joyScreen(root, go);
  const rate = (id, v) => {
    store.change(pp => void ((pp.joy ??= {})[id] = v), null, true, false);
    again();
  };
  const e = enough(p);
  const place = (id, step) => {
    store.change(pp => void ((pp.curve ??= {})[id] = step), null, true, false);
    again();
  };
  // The fulfillment curve: one row a line, four steps to tap.
  const step = l =>
    h(
      'li',
      { class: 'vs' },
      h('strong', {}, l.name),
      h('small', { class: 'muted' }, ` ${money(l.amt)} a month`),
      h(
        'div',
        { class: 'chips steps4' },
        STEPS.map(([id, label]) => chip(label, null, l.at === id, () => place(l.id, id)))
      )
    );
  const curve = !e.open
    ? h(
        'section',
        { class: 'card slim' },
        h(
          'div',
          {},
          h('strong', {}, 'Your fulfillment curve and Enough number'),
          h(
            'small',
            { class: 'muted' },
            `Opens with three months of bank or card files, so it is built on real spending. You have ${e.months}.` +
              (j.bills.length ? '' : ' Each bill that repeats in a file also shows up here to rate.')
          )
        ),
        btn('Add a file', () => go('actual'), 'ghost small')
      )
    : h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Your fulfillment curve'),
        h(
          'p',
          { class: 'muted' },
          'Where does each part sit for you? Past enough means more of it no longer adds to your life. Only you can say.'
        ),
        e.ready
          ? [
              h(
                'div',
                { class: 'stepfill', role: 'img', 'aria-label': `${pct(e.meter)} still adds to your life` },
                h('i', { style: `width:${Math.round(e.meter * 100)}%` })
              ),
              h(
                'p',
                { class: 'figure' },
                `${pct(e.meter)} of what you placed still adds to the life you want. ${money(e.past)} a month is past enough.`
              ),
              e.number == null
                ? null
                : h(
                    'ul',
                    { class: 'list stmt' },
                    h('li', {}, h('span', {}, 'Your Enough number'), h('strong', {}, money(e.number))),
                    h('li', {}, h('span', {}, 'Your FI number today'), h('strong', {}, money(e.fi))),
                    h(
                      'li',
                      {},
                      h('span', {}, 'The plan reaches Enough'),
                      h('strong', {}, e.age == null ? 'Not yet in view' : `about age ${Math.round(e.age)}`)
                    )
                  ),
              math(e.how),
            ]
          : null,
        h('ul', { class: 'list' }, e.lines.map(step))
      );
  const line = l =>
    h(
      'li',
      { class: 'vs' },
      h('strong', {}, l.name),
      h(
        'small',
        { class: 'muted' },
        ` ${money(l.amt)} a month${l.hours == null ? '' : ` · ${num(l.hours)} hours of work`}`
      ),
      h(
        'div',
        { class: 'chips five', role: 'group', 'aria-label': `Joy from ${l.name}, 1 to 5` },
        JOYS.map(v => chip(String(v), null, l.joy === v, () => rate(l.id, v)))
      ),
      l.per100 == null
        ? null
        : h(
            'small',
            { class: 'muted' },
            `${num(l.per100)} joy per $100`,
            l.perHour == null ? '' : ` · ${num(l.perHour)} per hour of work`,
            l.share == null ? '' : ` · ${pct(l.share)} of the money, ${pct(l.joyShare)} of the joy`
          )
    );
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan' },
      btn('← What if', () => go('try'), 'ghost small'),
      h('h1', {}, 'Joy per dollar'),
      h(
        'p',
        { class: 'muted' },
        'How much joy does each part of your spending bring? Tap 1 (none) to 5 (love it). There is no right answer.'
      ),
      j.ready
        ? h(
            'section',
            { class: 'card big' },
            h('div', { class: 'label' }, `${j.rated} of ${j.of} rated, most joy per $100 first`),
            h('h2', {}, `An average dollar brings you ${num(j.dollarJoy)} of 5.`),
            j.tapLine ? h('p', {}, j.tapLine) : null,
            h(
              'ul',
              { class: 'list stmt' },
              j.ranked.map(l =>
                h(
                  'li',
                  {},
                  h('span', {}, `${l.name} (you tapped ${l.joy})`),
                  h('strong', {}, `${num(l.per100)} joy per $100`)
                )
              ),
              h('li', {}, h('span', {}, 'Money on what you rated 4 or 5'), h('strong', {}, pct(j.lovedShare)))
            ),
            math(j.how),
            // What to do with it: nothing here changes the plan, so the next step is a place that can.
            h(
              'div',
              { class: 'row' },
              btn('Try spending less on one', () => go('whatif'), 'ghost small'),
              btn('Change a number in Money out', () => go('out'), 'ghost small')
            )
          )
        : null,
      h('section', { class: 'card' }, h('h2', {}, 'Your spending'), h('ul', { class: 'list' }, j.groups.map(line))),
      // What matters to you (screens/values.js): the month beside the weights, or the way in while there are none.
      matchCard(p) ??
        h(
          'section',
          { class: 'card slim' },
          h(
            'div',
            {},
            h('strong', {}, 'What matters to you'),
            h('small', { class: 'muted' }, 'Ten taps, then your month beside it')
          ),
          btn('Open', () => go('values'), 'ghost small')
        ),
      curve,
      j.bills.length
        ? h(
            'section',
            { class: 'card' },
            h('h2', {}, 'Bills that repeat, from your files'),
            h(
              'p',
              { class: 'muted small' },
              'Each one is already inside a group above. Rate the ones you want a closer look at.'
            ),
            h('ul', { class: 'list' }, j.bills.map(line))
          )
        : e.open // one "Add a file" on the page: while the curve is still closed, its card carries this line
          ? h(
              'section',
              { class: 'card' },
              h('p', { class: 'muted' }, 'Add a bank or card file and each bill that repeats shows up here to rate.'),
              btn('Add a file', () => go('actual'), 'ghost small')
            )
          : null
    )
  );
}
