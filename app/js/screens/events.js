// SPDX-License-Identifier: AGPL-3.0-only
// Several moves of the money log under one event, with one total (math/keep.js events). A fold on the money log: tap the
// moves, tap a ready name or type your own.
import { h, btn, chip, math } from '../ui.js?v=e13e00cd';
import * as store from '../store.js?v=e13e00cd';
import { moneyLog, tagEvent, events, eventNames } from '../math/keep.js?v=e13e00cd';
import { money } from '../math/fmt.js?v=e13e00cd';

let picked = null; // the moves tapped so far; null while the fold is closed

export function eventsFold(p, again, now = new Date()) {
  const all = moneyLog(p, now).rows,
    rows = all.slice(0, 40),
    list = events(p);
  if (!rows.length) return null;
  const on = picked ?? [];
  const put = (ids, name, said) => {
    store.change(pp => tagEvent(pp, ids, name), said);
    picked = [];
    again();
  };
  const own = h('input', {
      type: 'text',
      maxlength: 40,
      'aria-label': 'Name of the event',
      placeholder: 'Your own name',
    }),
    names = [...new Set([...list.map(e => e.name), ...eventNames(now)])];
  return h(
    'details',
    { class: 'math', open: picked ? true : null, ontoggle: e => (picked = e.target.open ? (picked ?? []) : null) },
    h('summary', {}, list.length ? `Events: ${list.length}` : 'Several costs, one event'),
    list.map(e =>
      h(
        'div',
        { class: 'pre' },
        h(
          'div',
          { class: 'row' },
          h('strong', {}, `${e.name}: ${money(e.total)}`),
          h('small', { class: 'muted' }, e.when)
        ),
        math(e.how),
        btn(
          'Take it apart',
          () =>
            put(
              all.filter(r => r.ev === e.name).map(r => r.id),
              null,
              'The moves are single again.'
            ),
          'ghost small'
        )
      )
    ),
    h('div', { class: 'label' }, 'Tap the moves that belong together'),
    h(
      'div',
      { class: 'chips' },
      rows.map(r =>
        chip(r.text, r.ev ? `${r.day} · ${r.ev}` : r.day, on.includes(r.id), () => {
          picked = on.includes(r.id) ? on.filter(x => x !== r.id) : [...on, r.id];
          again();
        })
      )
    ),
    on.length
      ? [
          h('div', { class: 'label' }, `Put ${on.length === 1 ? 'this move' : `these ${on.length} moves`} under`),
          h(
            'div',
            { class: 'chips wrap' },
            names.map(n => chip(n, null, false, () => put(on, n, `Added to ${n}.`)))
          ),
          h(
            'div',
            { class: 'row' },
            own,
            btn('Use this name', () => own.value.trim() && put(on, own.value, 'Added.'), 'primary small')
          ),
        ]
      : null
  );
}
