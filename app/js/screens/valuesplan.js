// SPDX-License-Identifier: AGPL-3.0-only
// The values plan (`#/valuesplan`), after the money plan: the spending groups in one list, in the order picked (most
// important, most joy, easiest to cut). A group opens to its three facts, what its price does and the pace of that
// (math/valuesplan.js, math/rises.js). Under it: the month beside what matters, or the real floor.
import { h, btn, chip, taps, stmt, rail, mount, math, back } from '../ui.js?v=5b3d6728';
import * as store from '../store.js?v=5b3d6728';
import { valuesPlan, firstOrder, ORDERS } from '../math/valuesplan.js?v=5b3d6728';
import { money } from '../math/fmt.js?v=5b3d6728';
import { riseBlock, stay } from './rises.js?v=5b3d6728';
import { matchCard, floorCard, openPart } from './values.js?v=5b3d6728';

let order = null; // the order picked
const open = new Set(); // the groups open now, kept over a redraw
export function valuesplan(root, go) {
  const p = store.get(),
    now = order ?? firstOrder(p),
    v = valuesPlan(p, now);
  const again = () => valuesplan(root, go);
  const need = x => [
    h('p', {}, x.say),
    btn(
      x.label,
      () => {
        if (x.part != null) openPart(x.part);
        go(x.to.startsWith('q/') ? `${x.to}?from=valuesplan` : x.to);
      },
      'primary'
    ),
  ];
  const row = (r, i) =>
    h(
      'li',
      {},
      h(
        'details',
        {
          class: 'fold goalrow',
          open: open.has(r.id) || null,
          ontoggle: e => open[e.target.open ? 'add' : 'delete'](r.id),
        },
        h(
          'summary',
          {},
          h(
            'span',
            {},
            h('strong', {}, `${i + 1}. ${r.name}: ${money(r.amt)} a month`),
            h('small', { class: 'muted' }, r.why)
          )
        ),
        stmt(r.facts),
        riseBlock(r.id, r.name, r.price, again)
      )
    );
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan' },
      btn('\u2190 Back', back, 'ghost small'),
      h('h1', {}, 'Your values plan'),
      h(
        'p',
        { class: 'muted' },
        'Your spending in the order you pick, from answers you gave. What to make of it is yours: it changes no number.'
      ),
      h(
        'section',
        { class: 'card' },
        taps(
          'The order of the list',
          ORDERS.map(([id, name]) => chip(name, null, now === id, () => ((order = id), stay(again)))),
          'three'
        ),
        v.need
          ? need(v.need)
          : [
              h('p', { class: 'muted small' }, v.uses),
              h('ol', { class: 'list' }, v.rows.map(row)),
              math(v.how),
              h(
                'div',
                { class: 'row' },
                btn('Change what matters to you', () => go('values'), 'ghost small'),
                btn('Change your joy taps', () => go('joy'), 'ghost small')
              ),
            ]
      ),
      now === 'cut' ? floorCard(p) : matchCard(p)
    )
  );
}
