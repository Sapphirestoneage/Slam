// SPDX-License-Identifier: AGPL-3.0-only
// One page for a whole list (debts or accounts). Lines group by bank; tap one to edit it. Each line asks only what fits
// its kind: the bank (from banks that make that kind), a nickname (from that bank's cards), the balance, and for debts
// the rate (a 0% rate asks about the promo) and the minimum. Every number gets
// Guess / Close / Exact. The add buttons sit under the list.
import { h, btn } from '../ui.js?v=54998e68';
import * as store from '../store.js?v=54998e68';
import { DEBT_KINDS, ACCOUNT_KINDS, STATUSES } from '../math/rules.js?v=54998e68';
import { reorder } from './jobs.js?v=54998e68';
import { itemName } from '../flow.js?v=54998e68';
import { money } from '../math/fmt.js?v=54998e68';
import { adder } from './ledger-add.js?v=54998e68';
import { totalRow } from './total.js?v=54998e68';
import { lineEditor, missing } from './ledger-line.js?v=54998e68';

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

export function ledger(step, p, next, at = null, totalQ = null) {
  if (at) (open.clear(), open.add(at)); // Profile and the audit link to one line by its id: show it open
  // The kinds and their balances are one page (step.q.amounts). A line left blank waits on its own page (step.q.fill),
  // where the first line that still needs a balance is open.
  // On the way in the list takes taps only (step.q.taps): the kinds, how many, the bank of each. No balance is asked
  // there. Once the plan has been shown, the same page is the whole editor.
  const taps = !!step.q.taps && !at && !p.revealed,
    fill = !!step.q.fill || !!at || (!!step.q.taps && !taps),
    first = fill && !at && (p[step.q.list] || []).find(x => missing(x, step.q.list === 'debts').now.length);
  if (first) (open.clear(), open.add(first.id));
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
    if (fill || taps) open.add(lines[0].id);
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
    // The part of a rough total that no line accounts for is not a line to edit: the total row says it.
    const items = (store.get()[list] || []).filter(x => !x.rough);
    const groups = new Map();
    for (const x of items) {
      const g = `${x.biz ? 'Business · ' : ''}${x.inst || ''}`;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(x);
    }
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
    const blank = items.filter(x => missing(x, isDebt).now.length).length; // lines with no balance yet
    const showAll = () => {
      all = true;
      draw();
    };
    // Someone who owns their home sees the mortgage and the home among the first kinds, not behind "More kinds".
    const mine = k => OWNERS_ONLY.includes(k),
      // Where they live is not asked yet on the way in: a home and its mortgage wait under "More kinds".
      kinds = Object.entries(KINDS).filter(([k]) =>
        mine(k) ? owner || (all && p.a.home == null) : all || TOP[list].includes(k)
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
        // Removing several and the order are rare: both wait behind one small menu.
        items.length > 1 && !picking
          ? h(
              'details',
              { class: 'pickbar' },
              h('summary', { class: 'btn ghost small' }, 'Remove or reorder'),
              h(
                'div',
                { class: 'row' },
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
                )
              )
            )
          : null,
        picking
          ? h('div', { class: 'row pickbar' }, [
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
            ])
          : null,
        // The counts sort a long list. A short one is read at a glance.
        items.length >= 4 && !taps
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
          : items.length >= 4 && !taps
            ? h('p', { class: 'muted small hint' }, 'Tap a count to see only those. Tap it again to hide them.')
            : null,
        fill && totalQ ? totalRow(totalQ, list, draw) : null,
        [...groups.entries()]
          .sort(([a], [b]) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b))
          .map(([inst, xs]) =>
            h(
              'section',
              { class: 'group' },
              // Lines are grouped by bank. With no bank named on any of them there is one group, and no heading.
              groups.size > 1 || inst
                ? h(
                    'div',
                    { class: 'ghead' },
                    h('strong', {}, inst === 'Business · ' ? 'Business · no bank named' : inst || 'No bank named'),
                    // A line with no amount yet is not $0: the sum shows once every line of the group has its number.
                    h(
                      'span',
                      { class: 'muted small' },
                      xs.some(x => typeof x.bal !== 'number')
                        ? count(xs.length)
                        : `${count(xs.length)} · ${money(xs.reduce((s, x) => s + x.bal, 0))}`
                    )
                  )
                : null,
              xs.map(item)
            )
          ),
        nudge(items),
        adder({
          step,
          list,
          isDebt,
          kinds,
          sel,
          setKind,
          addPicked,
          items,
          blank: taps ? 0 : blank,
          next,
          all,
          showAll,
        }),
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
    taps,
    // Done with one line: the next one that still needs its balance (on the way in: its bank) opens by itself.
    onward: () => {
      const lines = (store.get()[list] || []).filter(x => !x.rough),
        n = taps
          ? lines.find(x => !x.inst && missing(x, isDebt).later.includes('bank'))
          : fill && lines.find(x => missing(x, isDebt).now.length);
      if (n) open.add(n.id);
    },
    picked,
    empty,
    get picking() {
      return picking;
    },
  });

  draw();
  return wrap;
}
