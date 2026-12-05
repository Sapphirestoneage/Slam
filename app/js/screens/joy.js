// SPDX-License-Identifier: AGPL-3.0-only
// Joy per dollar: tap how much joy each part of your spending brings, and see where the money and the joy line up.
// The taps are kept with the plan (p.joy). Nothing here changes the plan's numbers.
import { h, btn, chip, tabs, mount, math } from '../ui.js?v=d699842d';
import * as store from '../store.js?v=d699842d';
import { joy, JOYS } from '../math/joy.js?v=d699842d';
import { money, num, pct } from '../math/fmt.js?v=d699842d';

export function joyScreen(root, go) {
  const p = store.get(),
    j = joy(p),
    again = () => joyScreen(root, go);
  const rate = (id, v) => {
    store.change(pp => void ((pp.joy ??= {})[id] = v), null, true, false);
    again();
  };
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
        { class: 'chips' },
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
    tabs('menu', go),
    h(
      'main',
      { class: 'plan' },
      btn('← Back to my plan', () => go('plan'), 'ghost small'),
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
            h(
              'ul',
              { class: 'list stmt' },
              j.ranked.map(l => h('li', {}, h('span', {}, l.name), h('strong', {}, `${num(l.per100)} joy per $100`))),
              h('li', {}, h('span', {}, 'Money on what you rated 4 or 5'), h('strong', {}, pct(j.lovedShare)))
            ),
            math(j.how)
          )
        : null,
      h('section', { class: 'card' }, h('h2', {}, 'Your spending'), h('ul', { class: 'list' }, j.groups.map(line))),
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
        : h(
            'section',
            { class: 'card' },
            h('p', { class: 'muted' }, 'Add a bank or card file and each bill that repeats shows up here to rate.'),
            btn('Add a file', () => go('actual'), 'ghost small')
          )
    )
  );
}
