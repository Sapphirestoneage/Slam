// SPDX-License-Identifier: AGPL-3.0-only
// The statements (net worth, monthly cash flow, investments, the money log, key dates) and "which date do you want to
// be more sure about?", which ranks the guesses that move that date. Numbers come from math/; this file only lays them out.
import { h, btn, chip, bar, mount, math } from '../ui.js?v=0d38b185';
import * as store from '../store.js?v=0d38b185';
import { ACCOUNT_KINDS, GONE } from '../math/rules.js?v=0d38b185';
import {
  takeHome,
  leftOver,
  netWorth,
  minimums,
  realDebts,
  bareDebts,
  soFar,
  business,
  couple,
} from '../math/picture.js?v=0d38b185';
import { payRows } from '../math/tax.js?v=0d38b185';
import { keyDates } from '../math/outlook.js?v=0d38b185';
import { notCounted } from '../math/waits.js?v=0d38b185';
import { rankFor } from '../math/sharpen.js?v=0d38b185';
import { answers } from '../flow.js?v=0d38b185';
import { labelOf, nameIn } from '../math/flow.js?v=0d38b185';
import { money, monthYear, addMonths } from '../math/fmt.js?v=0d38b185';
import { logCard, investCard } from './keep.js?v=0d38b185';
import { timeOff } from '../math/forecast.js?v=0d38b185';

const line = (label, amt, cls = '') => h('li', { class: cls }, h('span', {}, label), h('strong', {}, money(amt)));
let picked = null;

export function statements(root, go, data) {
  const p = store.get(),
    now = new Date();
  // A line with no amount is listed too ("not known yet"): it is not counted, and its total reads "at least".
  const accts = (p.accounts || []).filter(x => !x.biz && !GONE.includes(x.status)),
    nc = notCounted(p);
  const off = timeOff(p, now), // a pay that stopped this month: it comes off, so the lines still add up
    month = off?.plan ?? p,
    pays = payRows(p) ?? (off ? [['Pay', takeHome(p).v]] : null);
  const debts = [...realDebts(p), ...bareDebts(p)],
    biz = business(p),
    nw = netWorth(p);
  const groups = [
    ['cash', 'Cash'],
    ['retire', 'Retirement'],
    ['invest', 'Investments'],
    ['home', 'Home'],
  ];
  // The shape of it: each kind of thing you have, and what you owe, as bars on one scale.
  const shape = [...groups.map(([b, name]) => [name, soFar(p, b), b]), ['Owed', soFar(p, 'owed'), 'owed']].filter(
    x => x[1] > 0
  );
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
          shape.map(([l, v, k]) =>
            h(
              'li',
              {},
              h('div', { class: 'frow' }, h('span', {}, l), h('strong', {}, nc.total(k, v))),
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
              ? [h('li', { class: 'sub' }, h('span', {}, name)), xs.map(x => line(nameIn(p.accounts, x), x.bal))]
              : null;
          }),
          biz.any ? line('Your business (what it has minus what it owes)', biz.net) : null,
          h('li', { class: 'head' }, h('span', {}, 'What you owe')),
          debts.map(d => line(nameIn(p.debts, d), d.bal == null ? null : -d.bal)),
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
          (pays ?? []).map(([l, v]) => line(l, v)),
          off ? line(`Time off until ${off.back}`, -off.lost) : null,
          line(couple(p) ? 'Take-home pay (both of you)' : 'Take-home pay', takeHome(month).v, pays ? 'total' : ''),
          [
            ['spend_home', 'Home'],
            ['spend_food', 'Food'],
            ['spend_move', 'Getting around'],
            ['spend_bills', 'Bills and subscriptions'],
            ['spend_fun', 'Fun and everything else'],
          ].map(([k, l]) => line(l, p.a[k] == null ? null : -p.a[k])),
          line('Debt minimums', minimums(p).v == null ? null : -minimums(p).v),
          line('Left over', leftOver(month).v, 'total')
        ),
        math(leftOver(month).how),
        btn('Check it against a real month', () => go('actual'), 'ghost small')
      ),
      investCard(p),
      logCard(p, () => statements(root, go, data), now),
      h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Key dates'),
        h(
          'ul',
          { class: 'list stmt' },
          dates.map(d =>
            h(
              'li',
              {},
              h('span', {}, d.label, d.note ? h('small', { class: 'muted' }, ` ${d.note}`) : null),
              h('strong', {}, d.waits ?? when(d.m))
            )
          )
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
                          : (answers(p, data).find(s => s.key === g.key)?.ask ?? g.key)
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
