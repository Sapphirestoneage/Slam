// SPDX-License-Identifier: AGPL-3.0-only
// Today's two (math/daily.js): one or two small things a day, and how many days in a row. Each opens its question
// and comes back here. No pressure: a day missed is never named.
import { h, btn, rail, mount } from '../ui.js?v=cd113284';
import * as store from '../store.js?v=cd113284';
import { run, two } from '../math/daily.js?v=cd113284';

export function daily(root, go, data, now = new Date()) {
  const p = store.get(),
    r = run(p, now, data),
    list = two(p, data, now);
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place daily' },
      h('h1', {}, 'Today\u2019s two'),
      h('p', { class: 'lead' }, r.words),
      h('p', { class: 'muted' }, r.note),
      h(
        'ul',
        { class: 'list' },
        list.map(x =>
          h(
            'li',
            {},
            h('strong', {}, x.label),
            h('p', { class: 'muted small' }, x.why),
            btn('Open', () => go(x.to), 'ghost small', { 'aria-label': `Open: ${x.label}` })
          )
        )
      ),
      h(
        'p',
        { class: 'muted small' },
        `${r.total} ${r.total === 1 ? 'day' : 'days'} in all, ${r.month} this month. A day counts when you answer, tick or log anything.`
      ),
      btn('Your year so far', () => go('deck/wrapped'), 'ghost')
    )
  );
}
