// SPDX-License-Identifier: AGPL-3.0-only
// One page for a whole list (debts or accounts). Lines group by bank; tap one to edit it. Each line asks only what fits
// its kind: the bank (from banks that make that kind), a nickname (from that bank's cards), the balance, and for debts
// the rate (a 0% rate asks about the promo) and the minimum. Every number gets
// Guess / Close / Exact. The add buttons sit under the list.
import { h, btn } from '../ui.js?v=0480f93b';
import * as store from '../store.js?v=0480f93b';
import { DEBT_KINDS, ACCOUNT_KINDS, STATUSES } from '../math/rules.js?v=0480f93b';
import { reorder } from './jobs.js?v=0480f93b';
import { itemName } from '../flow.js?v=0480f93b';
import { money } from '../math/fmt.js?v=0480f93b';
import { rough } from './rough.js?v=0480f93b';
import { lineEditor, missing } from './ledger-line.js?v=0480f93b';

const TOP = {
  debts: ['card', 'student', 'car', 'mortgage'],
  accounts: ['checking', 'savings', 'hysa', 'k401', 'roth'],
};
const OWNERS_ONLY = ['mortgage', 'home'];
const statusesOf = (x, isDebt) => (!isDebt ? STATUSES.accounts : x.kind === 'card' ? STATUSES.card : STATUSES.debt);
const statusName = (x, isDebt) => (statusesOf(x, isDebt).find(([k]) => k === x.status) ?? statusesOf(x, isDebt)[0])[1];
// only personal
const open = new Set(),
  more = new Set();
let newId = 0;

export function ledger(step, p, next, at = null) {
  if (at) (open.clear(), open.add(at)); // Profile and the audit link to one line by its id: show it open
  const list = step.q.list,
    isDebt = list === 'debts',
    KINDS = isDebt ? DEBT_KINDS : ACCOUNT_KINDS;
  const owner = p.a.home === 'own';
  const wrap = h('div', { class: 'ledger' });
  let all = false,
    picking = false,
    ordering = false,
    filt = null;
  const sel = new Map(); // kinds picked to add, with how many of each
  // Counters are filters: tap once to show only those lines, again to hide them, a third time to clear.
  // Counters are filters. Each tap moves one step: show only those, then hide those, then show all again.
  const tapCounter = key => {
    filt = filt?.key !== key ? { key, mode: 'only' } : filt.mode === 'only' ? { key, mode: 'hide' } : null;
    draw();
  };
  const picked = new Set();
  const empty = x => typeof x.bal !== 'number' && !x.inst && !x.name;
  const count = n => `${n} ${isDebt ? (n === 1 ? 'debt' : 'debts') : n === 1 ? 'account' : 'accounts'}`;
  const removePicked = () => {
    const n = picked.size;
    store.change(
      pp => {
        pp[list] = pp[list].filter(y => !picked.has(y.id));
      },
      `Removed ${count(n)}`
    );
    picked.clear();
    picking = false;
    draw();
  };
  // Pick several kinds, then add them all. Tap a kind to pick 1, then use the stepper (or type a number) for more.
  // Pick kinds to add: tap to pick one, then - and + (or type) for how many.
  const setKind = (k, n) => {
    n = Math.max(0, Math.min(30, Math.round(n) || 0));
    n ? sel.set(k, n) : sel.delete(k);
    draw();
  };
  const addPicked = () => {
    const lines = [...sel.entries()].flatMap(([k, n]) =>
      Array.from({ length: n }, () => ({ id: `${k}${Date.now().toString(36)}${newId++}`, kind: k, st: {} }))
    );
    store.change(
      pp => {
        pp[list] = [...(pp[list] || []), ...lines];
        pp.a[`${list}_done`] = false;
      },
      `Added ${count(lines.length)}`
    );
    sel.clear();
    open.clear();
    if (lines.length === 1) open.add(lines[0].id);
    draw();
  };
  const edit = (id, fn) => {
    const it = (store.get()[list] || []).find(y => y.id === id);
    store.change(
      pp => {
        const x = pp[list].find(y => y.id === id);
        if (x) fn(x);
        pp.a[`${list}_done`] = false;
      },
      `edit to ${it ? itemName(it, KINDS) : 'a line'}`,
      true
    );
    draw();
  };
  const set = (id, f, v, st) =>
    edit(id, x => {
      x[f] = v;
      x.st = { ...(x.st || {}), [f]: st };
    });

  function draw() {
    const items = store.get()[list] || [];
    const groups = new Map();
    for (const x of items) {
      const g = `${x.biz ? 'Business · ' : ''}${x.inst || ''}`;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(x);
    }
    const ready = items.every(x => !missing(x, isDebt).now.length);
    const readyN = items.filter(x => !missing(x, isDebt).now.length).length;
    const done = items.filter(x => {
      const m = missing(x, isDebt);
      return !m.now.length && !m.later.length;
    }).length;
    const counts = new Map();
    for (const x of items) counts.set(statusName(x, isDebt), (counts.get(statusName(x, isDebt)) || 0) + 1);
    const is = (x, key) => {
      const m = missing(x, isDebt);
      return key === 'ready'
        ? !m.now.length
        : key === 'done'
          ? !m.now.length && !m.later.length
          : key === 'todo'
            ? m.now.length + m.later.length > 0
            : statusName(x, isDebt) === key;
    };
    const shown = filt ? items.filter(x => (filt.mode === 'only') === is(x, filt.key)) : items;
    for (const [g, xs] of [...groups]) {
      const keep = xs.filter(x => shown.includes(x));
      keep.length ? groups.set(g, keep) : groups.delete(g);
    }
    const counter = (key, text, cls = '') =>
      h(
        'button',
        {
          type: 'button',
          class: `pill filter ${cls}${filt?.key === key ? ` ${filt.mode}` : ''}`,
          'aria-pressed': filt?.key === key ? 'true' : 'false',
          onclick: () => tapCounter(key),
        },
        text
      );
    const kinds = Object.entries(KINDS).filter(
      ([k]) => (owner || !OWNERS_ONLY.includes(k)) && (all || TOP[list].includes(k))
    );
    if (ordering) {
      wrap.replaceChildren(
        reorder(
          items,
          x => itemName(x, KINDS),
          ids =>
            store.change(pp => {
              pp[list] = ids.map(id => pp[list].find(y => y.id === id));
            }, 'New order saved'),
          () => {
            ordering = false;
            draw();
          }
        )
      );
      return;
    }
    wrap.replaceChildren(
      ...[
        items.length > 1
          ? h(
              'div',
              { class: 'row pickbar' },
              picking
                ? [
                    btn(
                      'Select empty ones',
                      () => {
                        items.filter(empty).forEach(x => picked.add(x.id));
                        draw();
                      },
                      'ghost small'
                    ),
                    btn(picked.size ? `Remove (${picked.size})` : 'Remove', removePicked, 'primary small', {
                      disabled: picked.size ? null : true,
                    }),
                    btn(
                      'Cancel',
                      () => {
                        picking = false;
                        picked.clear();
                        draw();
                      },
                      'link'
                    ),
                  ]
                : [
                    btn(
                      'Select to remove',
                      () => {
                        picking = true;
                        open.clear();
                        draw();
                      },
                      'ghost small'
                    ),
                    btn(
                      'Reorder',
                      () => {
                        ordering = true;
                        open.clear();
                        draw();
                      },
                      'ghost small'
                    ),
                  ]
            )
          : null,
        items.length
          ? h(
              'div',
              { class: 'counters' },
              counter('ready', `${readyN} of ${items.length} ready`, readyN === items.length ? 'exact' : 'guess'),
              counter('done', `${done} fully complete`),
              items.length - done ? counter('todo', `${items.length - done} with details left`) : null,
              [...counts.entries()].map(([k, n]) => counter(k, `${n} ${k.toLowerCase()}`))
            )
          : null,
        filt
          ? h(
              'div',
              { class: 'row filtbar' },
              h(
                'span',
                { class: 'muted small' },
                `${filt.mode === 'only' ? 'Showing only' : 'Hiding'}: ` +
                  `${{ ready: 'ready', done: 'fully complete', todo: 'details left' }[filt.key] ?? filt.key.toLowerCase()} ` +
                  `(${shown.length} of ${items.length} shown)`
              ),
              btn(
                'Clear',
                () => {
                  filt = null;
                  draw();
                },
                'link'
              )
            )
          : items.length > 2
            ? h('p', { class: 'muted small hint' }, 'Tap a count to see only those. Tap it again to hide them.')
            : null,
        [...groups.entries()]
          .sort(([a], [b]) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b))
          .map(([inst, xs]) =>
            h(
              'section',
              { class: 'group' },
              h(
                'div',
                { class: 'ghead' },
                h(
                  'strong',
                  {},
                  inst === 'Business · ' ? 'Business · bank not picked yet' : inst || 'Bank not picked yet'
                ),
                h('span', { class: 'muted small' }, `${xs.length} · ${money(xs.reduce((s, x) => s + (x.bal ?? 0), 0))}`)
              ),
              xs.map(item)
            )
          ),
        nudge(items),
        h(
          'div',
          { class: 'label' },
          `${items.length ? 'Add more' : 'Pick every kind you have'}: tap, then set how many`
        ),
        h(
          'div',
          { class: 'adds' },
          kinds.map(([k, v]) =>
            sel.get(k)
              ? h(
                  'span',
                  { class: 'stepper' },
                  h('span', { class: 'sname' }, `\u2713 ${v.name}`),
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'btn ghost small',
                      'aria-label': `One fewer ${v.name}`,
                      onclick: () => setKind(k, sel.get(k) - 1),
                    },
                    '\u2212'
                  ),
                  h('input', {
                    type: 'text',
                    inputmode: 'numeric',
                    class: 'num count',
                    value: String(sel.get(k)),
                    'aria-label': `How many ${v.name}`,
                    onchange: e => setKind(k, +e.target.value),
                  }),
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'btn ghost small',
                      'aria-label': `One more ${v.name}`,
                      onclick: () => setKind(k, sel.get(k) + 1),
                    },
                    '+'
                  )
                )
              : btn(`+ ${v.name}`, () => setKind(k, 1), 'ghost small add')
          ),
          all
            ? null
            : btn(
                'More kinds',
                () => {
                  all = true;
                  draw();
                },
                'link'
              )
        ),
        sel.size
          ? (n =>
              btn(
                `Add ${n} ${isDebt ? (n === 1 ? 'debt' : 'debts') : n === 1 ? 'account' : 'accounts'}`,
                addPicked,
                'primary wide pulse'
              ))([...sel.values()].reduce((a, b) => a + b, 0))
          : null,
        sel.size
          ? null
          : items.length
            ? btn(
                ready ? 'Done, next' : 'Fill in what each one needs first',
                () => {
                  store.change(pp => {
                    pp.a[`${list}_done`] = true;
                  });
                  next();
                },
                'primary wide',
                { disabled: ready ? null : true }
              )
            : [
                btn(
                  step.q.none,
                  () => {
                    store.change(pp => {
                      pp[list] = [];
                      pp.a[`${list}_done`] = true;
                    });
                    next();
                  },
                  'ghost wide'
                ),
                rough(list, next),
              ],
      ]
        .flat(2)
        .filter(Boolean)
    );
  }

  function nudge(items) {
    if (!owner) return null;
    if (isDebt && !items.some(x => x.kind === 'mortgage'))
      return h(
        'p',
        { class: 'tip' },
        'You own your home. Have a mortgage? Add it below. Its payment is already in Home ' +
          'spending, so it only counts toward what you owe.'
      );
    if (!isDebt && !items.some(x => x.kind === 'home'))
      return h('p', { class: 'tip' }, 'You own your home. Add its value below so your net worth is real.');
    return null;
  }

  // The line editor shares this page's state: which lines are open, how to edit one, how to redraw.
  const item = lineEditor({
    list,
    isDebt,
    KINDS,
    edit,
    set,
    draw,
    open,
    more,
    picked,
    empty,
    get picking() {
      return picking;
    },
  });

  draw();
  return wrap;
}
