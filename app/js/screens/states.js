// SPDX-License-Identifier: AGPL-3.0-only
// Now, Could be, Planned: three small chips under a number (math/states.js). A tap on any of them opens the one
// sentence that says how each was read. A number that still waits gets no chips: its own line says what it needs.
import { h } from '../ui.js?v=4fcc0573';
import { three, threeStates } from '../math/states.js?v=4fcc0573';

// The chips for one plan: statesOf(p)('income') is the row for a number, or null while that number waits.
export function statesOf(p, now = new Date()) {
  const t = three(p, now);
  return key => {
    const s = threeStates(p, key, now, t);
    if (s.wait) return null;
    const how = h('p', { class: 'muted small', hidden: true }, s.how),
      row = h('div', { class: 'states' });
    const tap = () => {
      how.hidden = !how.hidden;
      for (const b of row.children) b.setAttribute('aria-expanded', String(!how.hidden));
    };
    const one = (name, x) =>
      h(
        'button',
        {
          class: `state${x.say === s.now.say ? '' : ' quiet'}`,
          type: 'button',
          'aria-expanded': 'false',
          onclick: tap,
        },
        h('span', { class: 'label' }, name),
        h('span', {}, x.say)
      );
    row.append(one('Now', s.now), one(s.could.name ? `Could be, ${s.could.name}` : 'Could be', s.could));
    row.append(one('Planned', s.planned));
    return h('div', { class: 'statebox', title: 'Show the math' }, row, how);
  };
}
