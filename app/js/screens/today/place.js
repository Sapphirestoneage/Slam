// SPDX-License-Identifier: AGPL-3.0-only
// The page of one of the five places (places.js): its screens as a list of rows. A whole row is the target. On My
// money each row carries its number, so the page is also the picture at a glance.
import { page, soft } from '../../parts.js?v=b047a86d';
import { h, btn } from '../../ui.js?v=b047a86d';
import * as store from '../../store.js?v=b047a86d';
import { PLACES } from '../../places.js?v=b047a86d';
import { moneyIn, moneyOut, have } from '../../math/money/stuff.js?v=b047a86d';
import { realDebts } from '../../math/core/picture.js?v=b047a86d';
import { money } from '../../math/core/fmt.js?v=b047a86d';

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
