// SPDX-License-Identifier: AGPL-3.0-only
// One rough total, for someone who does not know each line yet (math/guess.js keeps the rule: the guess stays the
// total until the lines fill it). On a list it is a fold over the lines. On a question it is one button.
import { h, btn } from '../ui.js?v=2290ca62';
import * as store from '../store.js?v=2290ca62';
import { money } from '../math/fmt.js?v=2290ca62';
import { listFill, fillSay, shareSay } from '../math/guess.js?v=2290ca62';
import { takeHome, spending } from '../math/picture.js?v=2290ca62';
import { amount } from './amount.js?v=2290ca62';

// Over a list of debts or accounts: give one rough total, or see how much of it the lines account for.
export function totalRow(q, list, redraw) {
  const p = store.get(),
    f = listFill(p, list);
  const save = (v, st) => {
    store.answer(q.id, v, st, 'your rough total');
    redraw();
  };
  const entry = () => amount({ key: q.id, q }, p, save, () => {}, false);
  if (!f)
    return h(
      'details',
      { class: 'fold total' },
      h('summary', {}, 'Not sure of each one? Give one rough total'),
      h('p', { class: 'muted small' }, q.i),
      entry()
    );
  return h(
    'div',
    { class: 'card total' },
    h('p', {}, h('strong', {}, `About ${money(f.guess)} all together. `), fillSay(f)),
    list === 'debts' && f.rest > 0 ? h('p', { class: 'muted small' }, shareSay(p)) : null,
    h(
      'details',
      { class: 'fold' },
      h('summary', {}, 'Change the rough total'),
      entry(),
      btn('Take the rough total away', () => save(null, null), 'ghost small')
    )
  );
}

// On an amount question that is one part of a total (pay, a spending group): the way to give only the total, or,
// once there is one, how much of it the parts account for.
const HOW = { in_total: takeHome, spend_total: spending };
export function totalLink(step, tq, p, go) {
  if (typeof p.a[tq.id] === 'number') return h('p', { class: 'muted small' }, HOW[tq.id](p).how);
  return btn(
    step.q.totalAsk,
    () => {
      store.answer(tq.if[0], 'total', null);
      go(`q/${tq.id}`);
    },
    'ghost wide'
  );
}
