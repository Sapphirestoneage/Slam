// SPDX-License-Identifier: AGPL-3.0-only
// The three statements (net worth, monthly cash flow, key dates) and "which date do you want to be more sure about?",
// which ranks the guesses that move that date. Numbers come from math/; this file only lays them out.
<<<<<<< HEAD
import { h, btn, chip, bar, mount, math } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { ACCOUNT_KINDS, GONE } from '../math/rules.js?v=2412c027';
import { takeHome, leftOver, netWorth, minimums, realDebts, business, couple } from '../math/picture.js?v=2412c027';
import { payRows } from '../math/tax.js?v=2412c027';
import { keyDates } from '../math/outlook.js?v=2412c027';
import { rankFor } from '../math/sharpen.js?v=2412c027';
import { steps } from '../flow.js?v=2412c027';
import { labelOf } from '../math/flow.js?v=2412c027';
import { money, monthYear, addMonths } from '../math/fmt.js?v=2412c027';
=======
import { h, btn, chip, bar, mount, math } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { ACCOUNT_KINDS, GONE } from '../math/rules.js?v=990e79a4';
import { takeHome, leftOver, netWorth, minimums, realDebts, business, couple } from '../math/picture.js?v=990e79a4';
import { payRows } from '../math/tax.js?v=990e79a4';
import { keyDates } from '../math/outlook.js?v=990e79a4';
import { rankFor } from '../math/sharpen.js?v=990e79a4';
import { steps } from '../flow.js?v=990e79a4';
import { labelOf } from '../math/flow.js?v=990e79a4';
import { money, monthYear, addMonths } from '../math/fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

const line = (label, amt, cls = '') => h('li', { class: cls }, h('span', {}, label), h('strong', {}, money(amt)));
let picked = null;

export function statements(root, go, data) {
  const p = store.get(),
    now = new Date();
  const accts = (p.accounts || []).filter(x => !x.biz && !GONE.includes(x.status) && typeof x.bal === 'number');
  const debts = realDebts(p),
    biz = business(p),
    nw = netWorth(p);
  const groups = [
    ['cash', 'Cash'],
    ['retire', 'Retirement'],
    ['invest', 'Investments'],
    ['home', 'Home'],
  ];
  // The shape of it: each kind of thing you have, and what you owe, as bars on one scale.
  const sum = xs => xs.reduce((t, x) => t + x.bal, 0),
    shape = [
      ...groups.map(([b, name]) => [name, sum(accts.filter(x => (ACCOUNT_KINDS[x.kind] ?? {}).bucket === b))]),
      ['Owed', sum(debts)],
    ].filter(x => x[1] > 0);
  const top = Math.max(1, ...shape.map(x => x[1]));
  const when = m => (m == null ? 'not in view' : monthYear(addMonths(now, m)));
  const dates = keyDates(p, now);
  const chosen = dates.find(d => d.id === picked);
  const ranked = chosen ? rankFor(p, chosen.metric, now) : [];

  mount(
    root,
    bar('Your statements', () => go('plan')),
    h(
      'main',
      { class: 'plan' },
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Net worth'),
        h(
          'ul',
          { class: 'flow' },
          shape.map(([l, v]) =>
            h(
              'li',
              {},
              h('div', { class: 'frow' }, h('span', {}, l), h('strong', {}, money(v))),
              h('div', { class: 'fbar' }, h('i', { style: `width:${Math.round((100 * v) / top)}%` }))
            )
          )
        ),
        h(
          'ul',
          { class: 'list stmt' },
          h('li', { class: 'head' }, h('span', {}, 'What you have')),
          groups.map(([b, name]) => {
            const xs = accts.filter(x => (ACCOUNT_KINDS[x.kind] ?? {}).bucket === b);
            return xs.length
              ? [h('li', { class: 'sub' }, h('span', {}, name)), xs.map(x => line(labelOf(x), x.bal))]
              : null;
          }),
          biz.any ? line('Your business (what it has minus what it owes)', biz.net) : null,
          h('li', { class: 'head' }, h('span', {}, 'What you owe')),
          debts.map(d => line(labelOf(d), -d.bal)),
          line('Net worth', nw.v, 'total')
        ),
        math(nw.how)
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Cash flow, a month'),
        h(
          'ul',
          { class: 'list stmt' },
          (payRows(p) ?? []).map(([l, v]) => line(l, v)),
          line(couple(p) ? 'Take-home pay (both of you)' : 'Take-home pay', takeHome(p).v, payRows(p) ? 'total' : ''),
          [
            ['spend_home', 'Home'],
            ['spend_food', 'Food'],
            ['spend_move', 'Getting around'],
            ['spend_bills', 'Bills and subscriptions'],
            ['spend_fun', 'Fun and everything else'],
          ].map(([k, l]) => line(l, -(p.a[k] ?? 0))),
          line('Debt minimums', -(minimums(p).v ?? 0)),
          line('Left over', leftOver(p).v, 'total')
        ),
        math(leftOver(p).how),
        btn('Check it against a real month', () => go('actual'), 'ghost small')
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Key dates'),
        h(
          'ul',
          { class: 'list stmt' },
          dates.map(d => h('li', {}, h('span', {}, d.label), h('strong', {}, when(d.m))))
        ),
        h('h2', {}, 'Which date do you want to be more sure about?'),
        h(
          'div',
          { class: 'chips wrap' },
          dates.map(d =>
            chip(d.label, null, picked === d.id, () => {
              picked = picked === d.id ? null : d.id;
              statements(root, go, data);
            })
          )
        ),
        chosen
          ? ranked.length
            ? h(
                'ul',
                { class: 'list' },
                ranked.slice(0, 5).map(g =>
                  h(
                    'li',
                    {},
                    h(
                      'div',
                      {},
                      h(
                        'strong',
                        {},
                        g.item
                          ? `${g.field === 'rate' ? 'Rate on' : 'Balance of'} ${labelOf(g.item)}`
                          : (steps(p, data).find(s => s.key === g.key)?.ask ?? g.key)
                      ),
                      h(
                        'small',
                        {},
                        `Can move "${chosen.label}" by up to ${Math.round(g.swing)} ${Math.round(g.swing) === 1 ? 'month' : 'months'}`
                      )
                    ),
                    btn(
                      'Make it exact',
                      () => go(g.item ? `q/${g.path[0]}?from=plan` : `q/${g.key}?from=plan`),
                      'ghost small'
                    )
                  )
                )
              )
            : h('p', { class: 'muted' }, 'None of your guesses moves this date. It is as sure as your numbers.')
          : null
      ),
      btn('Back to my plan', () => go('plan'), 'ghost wide')
    )
  );
}
