// SPDX-License-Identifier: AGPL-3.0-only
// Now, Planned, Could be: three small chips under a number (math/plan/states.js). A tap on any of them opens the one
// sentence that says how each was read. A number that still waits gets no chips: its own line says what it needs.
import { h } from '../../ui.js?v=3ab1b293';
import { three, threeStates } from '../../math/plan/states.js?v=3ab1b293';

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
    // The lit chip is the state the number above shows. With no Sim, the chip is the way to one (Big decisions).
    const one = (name, x, k) =>
      h(
        k === 'could' && x.none ? 'a' : 'button',
        k === 'could' && x.none
          ? { class: 'state quiet', href: '#/sims' }
          : { class: `state${k === s.shown ? '' : ' quiet'}`, type: 'button', 'aria-expanded': 'false', onclick: tap },
        h('span', { class: 'label' }, name),
        h('span', {}, [x.say, x.when].filter(Boolean).join(' '), k === 'could' && x.none ? ': try one' : ''),
        x.then ? h('small', {}, x.then) : null
      );
    row.append(
      one(s.shown === 'planned' ? 'Now, with no life changes' : 'Now', s.now, 'now'),
      one('Planned', s.planned, 'planned'),
      one(s.could.name ? `Could be, ${s.could.name}` : 'Could be', s.could, 'could')
    );
    return h('div', { class: 'statebox', title: 'Show the math' }, row, how);
  };
}
