// SPDX-License-Identifier: AGPL-3.0-only
// On a call: one page for a coach and a client talking. The top says where the plan stands. "Ask next" is the short
// list of what to ask, the most useful first (math/coach.js askNext). Under it, everything they have told you, by
// area: tap an area, then Change on a line. Every question opened from here comes back here.
import { h, btn, rail, back, mount, status } from '../ui.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { askNext } from '../math/coach.js?v=fdb502f6';
import { profile } from '../math/audit.js?v=fdb502f6';
import { standing } from '../math/today.js?v=fdb502f6';
import { fiveList } from './five.js?v=fdb502f6';
import { passCard } from './pass.js?v=fdb502f6';
import { stillOpen } from '../flow.js?v=fdb502f6';

const here = to => to.replace(/from=\w+/, 'from=call');
// One line with one button: the whole row is the target (ui.js).
const row = (label, small, right, word, to, go) =>
  h(
    'li',
    { class: 'skill' },
    h('div', {}, h('strong', {}, label), small ? h('small', { class: 'muted' }, small) : null),
    right,
    btn(word, () => go(to), 'ghost small', { 'aria-label': `${word}: ${label}` })
  );

export function call(root, go, data, now = new Date()) {
  const p = store.get(),
    asks = askNext(p, data, now),
    so = stillOpen(p, data),
    left = [so.open ? `${so.open} not answered` : '', so.skipped ? `${so.skipped} skipped` : ''].filter(Boolean);
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place call' },
      btn('\u2190 Back', back, 'ghost small'),
      h('h1', {}, 'On a call'),
      h('p', { class: 'lead' }, standing(p, now).line),
      passCard(p, data, go, () => call(root, go, data, now)),
      h('section', { class: 'card five across', 'aria-label': 'The five numbers' }, fiveList(p, go)),
      left.length ? h('p', { class: 'muted' }, left.join(', ') + '.') : null,
      h('h2', {}, 'Ask next'),
      asks.some(x => x.worth)
        ? h('p', { class: 'muted small' }, 'The dollars are what changes in the plan if that number is 25% off.')
        : null,
      asks.length
        ? h(
            'ul',
            { class: 'list' },
            asks.map(x => row(x.label, [x.why, x.worth?.line].filter(Boolean).join(' \u00b7 '), null, 'Ask', x.to, go))
          )
        : h('p', { class: 'muted' }, 'Nothing is open. Every answer is in.'),
      h('h2', {}, 'What they told you'),
      profile(p, data, now).groups.map(g =>
        h(
          'details',
          { class: 'card fold' },
          h('summary', {}, g.title),
          h(
            'ul',
            { class: 'list' },
            g.rows.map(r =>
              row(r.label, null, h('span', { class: 'amt' }, r.value, status(r.sure)), 'Change', here(r.to), go)
            ),
            g.more ? row(g.more[0], null, null, 'Open', here(g.more[1]), go) : null
          )
        )
      )
    )
  );
}
