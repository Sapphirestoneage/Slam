// SPDX-License-Identifier: AGPL-3.0-only
// The page of one of the five places (places.js): its screens as a list of rows. A whole row is the target. On My
// money each row carries its number, so the page is also the picture at a glance.
import { page, soft } from '../../parts.js?v=fdb502f6';
import { h, btn,   } from '../../ui.js?v=fdb502f6';
import * as store from '../../store.js?v=fdb502f6';
import { PLACES } from '../../places.js?v=fdb502f6';
import { moneyIn, moneyOut } from '../../math/money/stuff.js?v=fdb502f6';
import { totals } from '../../math/core/waits.js?v=fdb502f6';
import { money } from '../../math/core/fmt.js?v=fdb502f6';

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
  page(root, go, { title: here.name, kind: 'place' },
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
