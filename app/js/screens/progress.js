// SPDX-License-Identifier: AGPL-3.0-only
// How far you have come (math/progress.js): what changed since the first month, net worth as a line, and each month
// in a row: what came in, what went out, what was kept, and net worth with how it moved. A monthly check-in adds a
// month. A bank or card file makes a month's in and out real.
import { h, btn, rail, mount, tile } from '../ui.js?v=08b02cb0';
import { lineChart } from '../chart.js?v=08b02cb0';
import * as store from '../store.js?v=08b02cb0';
import { progress } from '../math/progress.js?v=08b02cb0';
import { checkin } from '../math/outlook.js?v=08b02cb0';
import { money, short, monthYear } from '../math/fmt.js?v=08b02cb0';

const month = ym => monthYear(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1));
// "+$1,200", "-$300" or "no change": a change, with its sign.
const change = v => (Math.round(v) === 0 ? 'no change' : `${v > 0 ? '+' : '-'}${money(Math.abs(v))}`);

function progressScreen(root, go, data, now = new Date()) {
  const p = store.get(),
    g = progress(p),
    known = g.rows.filter(r => r.nw != null),
    due = checkin(p, now).due,
    grew = g.grew;
  const lead = grew
    ? `Since ${month(grew.since)}: net worth ${change(grew.nw)}.`
    : g.start
      ? `${month(g.start.ym)} is your starting line. Check in next month and the first change shows here.`
      : 'Nothing is tracked yet. Your first monthly check-in sets the starting line.';
  const line = r =>
    [
      r.in != null ? `In ${money(r.in)}` : '',
      r.out != null ? `Out ${money(r.out)}` : '',
      r.kept != null ? `Kept ${money(r.kept)}` : '',
    ]
      .filter(Boolean)
      .join(' \u00b7 ') +
    (r.from === 'file'
      ? r.part
        ? ' (from your files, part of the month)'
        : ' (from your files)'
      : r.from === 'plan'
        ? ' (from your plan)'
        : '');
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'place progress' },
      h('h1', {}, 'How far you\u2019ve come'),
      h('p', { class: 'lead' }, lead),
      grew && g.streak > 1 ? h('p', { class: 'muted' }, `Net worth has gone up ${g.streak} check-ins in a row.`) : null,
      grew
        ? h(
            'div',
            { class: 'tiles' },
            tile('Net worth', change(grew.nw), `${money(g.start.nw)} then, ${money(known.at(-1).nw)} now`),
            tile('What you owe', change(grew.owe), `${money(g.start.owe)} then, ${money(known.at(-1).owe)} now`),
            tile('Cash and invested', change(grew.saved), `over ${grew.months} check-ins`)
          )
        : null,
      known.length > 1
        ? lineChart({
            title: 'Net worth by month',
            xs: known.map((_, i) => i),
            ys: known.map(r => r.nw),
            xLabel: i => month(known[i].ym).split(' ')[0],
            yLabel: short,
            tip: i => `${month(known[i].ym)}: ${money(known[i].nw)}`,
          })
        : null,
      h(
        'div',
        { class: 'row' },
        btn(
          due ? 'Check in for this month' : 'Check in now',
          () => go('checkin'),
          due ? 'primary small' : 'ghost small'
        ),
        btn('Add a bank or card file', () => go('actual'), 'ghost small')
      ),
      g.rows.length ? h('h2', {}, 'Month by month') : null,
      h(
        'ul',
        { class: 'list' },
        [...g.rows]
          .reverse()
          .map(r =>
            h(
              'li',
              { class: 'skill' },
              h('div', {}, h('strong', {}, month(r.ym)), line(r) ? h('small', { class: 'muted' }, line(r)) : null),
              r.nw != null
                ? h(
                    'span',
                    { class: 'amt' },
                    money(r.nw),
                    r.moved != null ? h('small', { class: 'muted' }, change(r.moved)) : null
                  )
                : null
            )
          )
      )
    )
  );
}
export { progressScreen as progress };
