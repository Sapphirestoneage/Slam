// SPDX-License-Identifier: AGPL-3.0-only
// The page of one of the five places (places.js): its screens as a list of rows. A whole row is the target. On My
// money each row carries its number, so the page is also the picture at a glance.
import { h, btn, rail, mount } from '../ui.js?v=7af22985';
import * as store from '../store.js?v=7af22985';
import { PLACES } from '../places.js?v=7af22985';
import { moneyIn, moneyOut } from '../math/stuff.js?v=7af22985';
import { totals } from '../math/waits.js?v=7af22985';
import { money } from '../math/fmt.js?v=7af22985';

// The number beside a My money row: what the math says, or nothing when there is none yet.
function amounts(p) {
  const t = totals(p),
    per = v => (v ? `${money(v)} a month` : '');
  return {
    in: per(moneyIn(p).total.v),
    out: per(moneyOut(p).total.v),
    owe: t.owe === '$0' ? '' : t.owe,
    have: t.have === '$0' ? '' : t.have,
  };
}

export function place(root, go, id) {
  const here = PLACES.find(x => x.id === id),
    says = id === 'money' ? amounts(store.get()) : {};
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place' },
      h('h1', {}, here.name),
      here.says ? h('p', { class: 'muted' }, here.says) : null,
      h(
        'ul',
        { class: 'list' },
        here.lines.map(([to, name, what]) =>
          h(
            'li',
            { class: 'skill' },
            h('div', {}, h('strong', {}, name), what ? h('small', { class: 'muted' }, what) : null),
            says[to] ? h('span', { class: 'amt' }, says[to]) : null,
            btn('Open', () => go(to), 'ghost small', { 'aria-label': `Open: ${name}` })
          )
        )
      )
    )
  );
}
