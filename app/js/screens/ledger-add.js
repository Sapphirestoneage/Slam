// SPDX-License-Identifier: AGPL-3.0-only
// The foot of a list page (ledger.js): the buttons that add lines by kind, and the way on. The list is visited twice:
// first with no amounts ("just tap what you have"), later for the amounts. Neither visit holds anyone back: you can
// always go on, and a line with no balance waits on Profile under "Things to check".
<<<<<<< HEAD
import { h, btn } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
=======
import { h, btn } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

export function adder({ step, list, isDebt, kinds, sel, setKind, addPicked, items, blank, next, all, showAll }) {
  const things = n => (isDebt ? (n === 1 ? 'debt' : 'debts') : n === 1 ? 'account' : 'accounts'),
    picked = [...sel.values()].reduce((a, b) => a + b, 0);
  const goOn = () => {
    store.change(pp => {
      pp.a[`${list}_done`] = true;
      if (step.q.fill) pp.a[`${step.key}_done`] = true;
    });
    next();
  };
  const stepper = (k, v) =>
    h(
      'span',
      { class: 'stepper' },
      h('span', { class: 'sname' }, `✓ ${v.name}`),
      h(
        'button',
        {
          type: 'button',
          class: 'btn ghost small',
          'aria-label': `One fewer ${v.name}`,
          onclick: () => setKind(k, sel.get(k) - 1),
        },
        '−'
      ),
      h('input', {
        type: 'text',
        inputmode: 'numeric',
        class: 'num count',
        value: String(sel.get(k)),
        'aria-label': `How many ${v.name}`,
        onchange: e => setKind(k, +e.target.value),
      }),
      h(
        'button',
        {
          type: 'button',
          class: 'btn ghost small',
          'aria-label': `One more ${v.name}`,
          onclick: () => setKind(k, sel.get(k) + 1),
        },
        '+'
      )
    );
  return [
    h('div', { class: 'label' }, `${items.length ? 'Add more' : 'Pick every kind you have'}: tap, then set how many`),
    h(
      'div',
      { class: 'adds' },
      kinds.map(([k, v]) => (sel.get(k) ? stepper(k, v) : btn(`+ ${v.name}`, () => setKind(k, 1), 'ghost small add'))),
      all ? null : btn('More kinds', showAll, 'link')
    ),
    picked ? btn(`Add ${picked} ${things(picked)}`, addPicked, 'primary wide pulse') : null,
    picked
      ? null
      : items.length
        ? [
            btn(step.q.fill && blank ? 'Go on, I will fill the rest in later' : 'Done, next', goOn, 'primary wide'),
            step.q.fill
              ? null
              : h('p', { class: 'muted small hint' }, 'No amounts yet. Those come after a few more taps.'),
          ]
        : btn(
            step.q.none,
            () => {
              store.change(pp => {
                pp[list] = [];
                pp.a[`${list}_done`] = true;
              });
              next();
            },
            'ghost wide'
          ),
  ];
}
