// SPDX-License-Identifier: AGPL-3.0-only
// Rank your goals: the one place their order is changed by hand (p.life.rank). It stands on Goals and life, right under
// the line that says what sets the order. With no rank, what the person said matters sets it (math/plan/values.js goalLean).
// Every screen that lists the goals reads that one order (math/plan/life.js goalsInOrder).
import { h, btn } from '../../ui.js?v=13ce9e6d';
import * as store from '../../store.js?v=13ce9e6d';
import { rankedGoals, rankCost } from '../../math/plan/life.js?v=13ce9e6d';
import { cap } from '../../math/core/fmt.js?v=13ce9e6d';
import { reorder } from '../money/jobs.js?v=13ce9e6d';
import { stay } from './rises.js?v=13ce9e6d';

// Drag, or the arrows. Each move says at once what it costs the others; the order is kept on Done.
export function rankGoals(p, redraw) {
  const goals = rankedGoals(p);
  if (goals.length < 2) return null;
  const cost = h('p', { class: 'muted small', role: 'status' }, 'Each move says what it does to the dates.');
  const keep = (rank, label) => {
    store.change(pp => {
      const l = (pp.life ??= {});
      if (rank) l.rank = rank;
      else delete l.rank;
    }, label);
    stay(redraw);
  };
  let order = goals.map(g => g.id);
  return h(
    'details',
    { class: 'fold' },
    h('summary', {}, 'Rank your goals'),
    cost,
    reorder(
      goals,
      g => cap(g.name),
      ids => {
        order = ids;
        cost.textContent = rankCost(p, ids) || 'No date moves with this order.';
      },
      () => keep(order, 'Your goals are ranked'),
      'Number 1 gets spare money first.'
    ),
    p.life?.rank?.length
      ? btn('Let what matters to you set the order', () => keep(null, 'What matters sets the order'), 'ghost small')
      : null
  );
}
