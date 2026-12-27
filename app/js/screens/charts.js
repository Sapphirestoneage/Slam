// SPDX-License-Identifier: AGPL-3.0-only
// The Charts page (ticket 27): four charts, one at a time. Growth over time leads, then where your money goes, the
// milestone timeline and debt payoff. Each uses the person's own numbers and opens "Show the math". The numbers
// come from math/outlook.js and math/flow.js; this file lays them out.
import { h, math } from '../ui.js?v=01d74c9b';
import { lineChart, flowChart } from '../chart.js?v=01d74c9b';
import { keyDates, growth, debtCurve } from '../math/outlook.js?v=01d74c9b';
import { moneyFlow } from '../math/flow.js?v=01d74c9b';
import { gapFirst } from '../math/waits.js?v=01d74c9b';
import { rangeFor } from '../math/sharpen.js?v=01d74c9b';
import { short, money, monthYear, addMonths } from '../math/fmt.js?v=01d74c9b';

const span = m => (m < 12 ? `${m} mo` : `${Math.floor(m / 12)} yr${m % 12 ? ` ${m % 12} mo` : ''}`);
let tab = 'growth';

// The two line charts, for here and for the end of a part of the questions (part.js).
export const growthChart = g =>
  lineChart({
    title: 'Invested money by age',
    xs: g.ages,
    ys: g.plan,
    ys2: g.vals,
    names: ['Following your plan', 'At today\u2019s pace'],
    xLabel: a => `Age ${a}`,
    yLabel: short,
    target: g.fi == null ? null : { y: g.fi, label: `FI: ${short(g.fi)}` },
    tip: i => `Age ${g.ages[i]}: ${money(g.plan[i])} (today\u2019s pace ${money(g.vals[i])})`,
  });
export const debtChart = (dc, now) =>
  lineChart({
    title: 'What you owe, month by month',
    xs: dc.months,
    ys: dc.vals,
    xLabel: m => monthYear(addMonths(now, m)),
    yLabel: short,
    tip: i => `${monthYear(addMonths(now, dc.months[i]))}: ${money(dc.vals[i])}`,
  });

export function overTime(p, now = new Date()) {
  const g = growth(p, now),
    fl = moneyFlow(p),
    dc = debtCurve(p, now),
    dates = keyDates(p, now)
      .filter(d => d.m != null)
      .sort((a, b) => a.m - b.m);
  const tabs = [
    g && ['growth', 'Growth'],
    fl && ['flow', 'Where it goes'],
    dates.length && ['dates', 'Milestones'],
    dc && ['debt', 'Debt payoff'],
  ].filter(Boolean);
  if (!tabs.length) return null;
  if (!tabs.some(([t]) => t === tab)) tab = tabs[0][0];
  const body = h('div', {}),
    seg = h('div', { class: `seg mini${tabs.length > 3 ? ' two' : ''}`, role: 'group', 'aria-label': 'Chart' });
  const note = text => h('p', { class: 'muted small' }, text);
  // How sure each date is: the range the guesses allow. Worked out only when the Milestones tab is opened.
  const could = d => {
    const r = rangeFor(p, d.metric, now);
    if (!r || Math.round(r.high) - Math.round(r.low) < 2) return null;
    const from = monthYear(addMonths(now, Math.max(0, Math.round(r.low)))),
      to = monthYear(addMonths(now, Math.round(r.high)));
    return h('small', { class: 'muted' }, `Your guesses put it between ${from} and ${to}.`);
  };
  const CHARTS = {
    growth: () => [
      growthChart(g),
      note(
        g.say ??
          (g.planAge
            ? `Follow your plan and you cross the FI line around age ${Math.round(g.planAge)}` +
              (g.fiAge
                ? `. At today\u2019s pace: age ${Math.round(g.fiAge)}.`
                : '. Today\u2019s pace alone does not get there.')
            : 'The line stays under FI for now. The What if tab shows what moves it.')
      ),
      math(g.how),
    ],
    flow: () => [
      flowChart({
        title: 'Where your money goes each month',
        from: 'Comes in',
        total: fl.inflow,
        outs: fl.outs,
        fmt: money,
      }),
      note(`Each month, through ${fl.hub}. The thicker the band, the more goes there.`),
      math(fl.how),
    ],
    dates: () => [
      h(
        'ol',
        { class: 'tl' },
        dates.map(d =>
          h(
            'li',
            {},
            h('strong', {}, d.label),
            h('span', {}, `${monthYear(addMonths(now, d.m))} · in ${span(d.m)}`),
            could(d)
          )
        )
      ),
      math('Each date is the month your plan reaches it, counted from today with the numbers you gave.'),
    ],
    debt: () => [
      debtChart(dc, now),
      note(
        gapFirst(p)
          ? 'This is the path if every minimum gets paid, once your monthly gap closes.'
          : dc.done != null
            ? `Down to $0 by ${monthYear(addMonths(now, dc.done))}.`
            : 'At today\u2019s payments it doesn\u2019t reach $0. Move 1 changes that.'
      ),
      math(dc.how),
    ],
  };
  const draw = () => {
    seg.replaceChildren(
      ...tabs.map(([t, l]) =>
        h(
          'button',
          {
            type: 'button',
            class: tab === t ? 'on' : '',
            onclick: () => {
              tab = t;
              draw();
            },
          },
          l
        )
      )
    );
    body.replaceChildren(...CHARTS[tab]());
  };
  draw();
  return h('section', { class: 'card p1' }, h('h2', {}, 'Your money over time'), seg, body);
}
