// SPDX-License-Identifier: AGPL-3.0-only
// The end of a part of the questions: one graph to stop and talk about, then on. After the last of the four, the plan
// is ready, and what is left only makes it sharper. The numbers come from math/today/five.js.
import { h, btn, bar, mount, math, isWide } from '../../ui.js?v=de841513';
import * as store from '../../store.js?v=de841513';
export { passes } from './pass.js?v=de841513';
import { nextOpen, steps } from '../../flow.js?v=de841513';
import { partGraph } from '../../math/today/five.js?v=de841513';
import { lineChart, flowChart } from '../../chart.js?v=de841513';
import { growthChart, growthMarks, debtChart } from '../plan/charts.js?v=de841513';
import { fiveBeside } from './five.js?v=de841513';
import { short, money, localDay } from '../../math/core/fmt.js?v=de841513';

const DRAW = {
  spend: ({ flow: f }) => [
    flowChart({
      title: 'Where the money goes each month',
      from: 'Comes in',
      total: f.inflow,
      outs: f.outs,
      fmt: money,
    }),
    math(f.how),
  ],
  have: ({ cushion: c }) =>
    lineChart({
      title: 'Cash left, month by month, if pay stopped today',
      xs: c.months,
      ys: c.vals,
      xLabel: m => (m ? `Month ${m}` : 'Today'),
      yLabel: short,
      tip: i => `Month ${c.months[i]}: ${money(c.vals[i])}`,
    }),
  debt: ({ debt: d }, now) => [debtChart(d, now), math(d.how)],
  future: ({ growth: g }) => [growthChart(g), growthMarks(g), math(g.how)],
};

export function partScreen(root, data, go, part, now = new Date()) {
  const p = store.get(),
    g = partGraph(p, part, now),
    n = nextOpen(p, data),
    on = () => go(n ? `q/${n.key}` : p.revealed ? 'plan' : 'reveal');
  if (!g) return on();
  if (!p.saw?.[part]) store.change(pp => (pp.saw = { ...pp.saw, [part]: localDay(now) }));
  const last = steps(p, data)
      .filter(s => s.round === part)
      .pop(),
    after = h('div', {}),
    chart = h('div', {});
  const draw = () => chart.replaceChildren(h('p', { class: 'lead' }, g.line), ...[DRAW[part](g, now)].flat());
  if (g.rest)
    chart.replaceChildren(
      h(
        'p',
        { class: 'lead' },
        'This one can wait. Getting the month to balance comes first, and it moves this the most.'
      ),
      btn('Show it anyway', draw, 'ghost')
    );
  else draw();
  after.replaceChildren(
    ...(part === 'future' && !p.revealed
      ? [
          btn('See the plan', () => go('reveal'), 'primary wide'),
          n ? btn('Keep going and make it sharper', on, 'ghost wide') : null,
        ].filter(Boolean)
      : [btn('Next', on, 'primary wide')])
  );
  mount(
    root,
    bar('Am I okay?', () => (last ? go(`q/${last.key}`) : history.back())),
    fiveBeside(isWide() ? p : null, go, h('main', { class: 'ask part' }, h('h1', {}, g.title), chart, after))
  );
}
