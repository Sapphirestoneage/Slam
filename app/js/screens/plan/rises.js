// SPDX-License-Identifier: AGPL-3.0-only
// What a goal or a spending group costs later, in one line, with the pace to tap and the math (math/plan/rises.js). On a
// goal's card (screens/plan/goals.js) and on each spending group of the values plan (screens/plan/valuesplan.js).
import { h, chip, taps, math, status } from '../../ui.js?v=13ce9e6d';
import * as store from '../../store.js?v=13ce9e6d';
import { PACES } from '../../math/plan/rises.js?v=13ce9e6d';

// Draw a page again after a tap and leave the person where they were on it (mount goes to the top). draw: the redraw,
// done at once or after a file has loaded. What matters to you, Joy per dollar and the values plan use it too.
export const stay = draw => {
  const y = window.scrollY;
  return Promise.resolve(draw()).then(() => window.scrollTo(0, y));
};

/** x: from goalPrice or groupPrice. name: what goes up, for the Undo row and a screen reader. redraw: draws the page
 * again. */
export function riseBlock(id, name, x, redraw) {
  const label = `How fast the price of ${name} goes up`,
    pick = pace => () => {
      store.change(pp => {
        const all = ((pp.life ??= {}).pace ??= {});
        if (pace.step) all[id] = pace.id;
        else delete all[id];
      }, `${label}: ${pace.name}`);
      stay(redraw);
    };
  return h(
    'div',
    { class: 'pre' },
    h('p', { class: 'small' }, x.say, ' ', status('guess')),
    h('div', { class: 'label' }, 'How fast its price goes up'),
    taps(
      label,
      PACES.map(c => chip(c.name, c.sub, x.pace === c.id, pick(c))),
      'three'
    ),
    math(x.how)
  );
}
