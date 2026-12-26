// SPDX-License-Identifier: AGPL-3.0-only
// The page of one of the five places (places.js): its screens as a list of rows. A whole row is the target. On My
// money each row carries its number, so the page is also the picture at a glance.
import { page, soft } from '../parts.js?v=0479a4fe';
import { h, btn } from '../ui.js?v=0479a4fe';
import * as store from '../store.js?v=0479a4fe';
import { PLACES } from '../places.js?v=0479a4fe';
import { moneyIn, moneyOut, have } from '../math/stuff.js?v=0479a4fe';
import { realDebts } from '../math/picture.js?v=0479a4fe';
import { money } from '../math/fmt.js?v=0479a4fe';

// The number beside a My money row: what the math says, or nothing when there is none yet.
function amounts(p) {
  const owed = realDebts(p).reduce((n, d) => n + (d.bal ?? 0), 0),
    owned = have(p).groups.reduce((n, g) => n + (g.sum ?? 0), 0),
    per = v => (v ? `${money(v)} a month` : '');
  return {
    in: per(moneyIn(p).total.v),
    out: per(moneyOut(p).total.v),
    owe: owed ? money(owed) : '',
    have: owned ? money(owned) : '',
  };
}

export function place(root, go, id) {
  const here = PLACES.find(x => x.id === id),
    says = id === 'money' ? amounts(store.get()) : {};
  page(
    root,
    go,
    { title: here.name, kind: 'place' },
    here.says ? soft(here.says) : null,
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
  );
}
