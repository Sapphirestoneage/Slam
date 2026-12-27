// SPDX-License-Identifier: AGPL-3.0-only
// What a goal or a spending group costs later, in one line, with the pace to tap and the math (math/rises.js). On a
// goal's card (screens/goals.js) and on each spending group of the values plan (screens/valuesplan.js).
import { h, chip, taps, math, status } from '../ui.js?v=5b3d6728';
import * as store from '../store.js?v=5b3d6728';
import { PACES } from '../math/rises.js?v=5b3d6728';

/** x: from goalPrice or groupPrice. name: what goes up, for the Undo row and a screen reader. redraw: draws the page
 * again, at once or after a file has loaded, and either way the person stays where they were on it. */
export function riseBlock(id, name, x, redraw) {
  const label = `How fast the price of ${name} goes up`,
    pick = pace => () => {
      const y = window.scrollY;
      store.change(pp => {
        const all = ((pp.life ??= {}).pace ??= {});
        if (pace.step) all[id] = pace.id;
        else delete all[id];
      }, `${label}: ${pace.name}`);
      Promise.resolve(redraw()).then(() => window.scrollTo(0, y));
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
