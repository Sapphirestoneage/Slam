// SPDX-License-Identifier: AGPL-3.0-only
// The Charts page (ticket 27): four charts, one at a time. Growth over time leads, then where your money goes, the
// milestone timeline and debt payoff. Each uses the person's own numbers and opens "Show the math". The numbers
// come from math/plan/outlook.js and math/core/flow.js; this file lays them out.
import { fine } from '../../parts.js?v=3ab1b293';
import { h, math } from '../../ui.js?v=3ab1b293';
import { lineChart, flowChart } from '../../chart.js?v=3ab1b293';
import { turnIt } from './turn.js?v=3ab1b293';
import { keyDates, growth, debtCurve } from '../../math/plan/outlook.js?v=3ab1b293';
import { moneyFlow } from '../../math/core/flow.js?v=3ab1b293';
import { gapFirst } from '../../math/core/waits.js?v=3ab1b293';
import { rangeFor } from '../../math/today/sharpen.js?v=3ab1b293';
import { short, money, cap, monthYear, addMonths } from '../../math/core/fmt.js?v=3ab1b293';

const span = m => (m < 12 ? `${m} mo` : `${Math.floor(m / 12)} yr${m % 12 ? ` ${m % 12} mo` : ''}`);
let tab = 'growth';

// The two line charts, for here and for the end of a part of the questions (part.js).
export const growthChart = g =>
  lineChart({
    title: 'Invested money by age',
    xs: g.ages,
    ys: g.plan,
    ys2: g.retired ? null : g.vals,
    names: ['Following your plan', 'At today\u2019s pace'],
    xLabel: a => `Age ${a}`,
    yLabel: short,
    target: g.retired || g.fi == null ? null : { y: g.fi, label: `Retirement number: ${short(g.fi)}` },
    cap: g.cap,
    capSay: g.capSay && 'Cut here: the line goes on higher',
    marks: g.marks.map(m => ({ x: m.age, y: m.v, n: m.n })),
    tip: i =>
      `Age ${g.ages[i]}: ${money(g.plan[i])}` +
      (g.retired || g.vals[i] == null ? '' : ` (today\u2019s pace ${money(g.vals[i])})`),
  });
// What each numbered mark on the growth chart is: the goal, its age and its cost.
export const growthMarks = g =>
  g.marks.length
    ? h(
        'ol',
        { class: 'cmarks' },
        g.marks.map(m => h('li', {}, `${cap(m.name)}, age ${m.age}: ${money(m.cost)}`))
      )
    : null;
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
  const note = text => fine(text);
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
      growthMarks(g),
      note(
        g.say ??
          (g.retired
            ? `The line is your savings paying for life, year by year, to age ${g.end}.`
            : g.planAge
              ? `Follow your plan and work is optional around age ${Math.round(g.planAge)}` +
                (g.fiAge
                  ? `. At today\u2019s pace: age ${Math.round(g.fiAge)}.`
                  : '. Today\u2019s pace alone does not get there.')
              : 'The line stays under your retirement number for now. The What if tab shows what moves it.')
      ),
      !g.retired && g.end > g.stop + 5
        ? note(`From ${g.stop} the line is the money paying for life after work, to age ${g.end}.`)
        : null,
      g.capSay ? note(g.capSay) : null,
      math(g.how),
      turnIt(p, now),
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
    body.replaceChildren(...CHARTS[tab]().filter(Boolean));
  };
  draw();
  return h('section', { class: 'card p1' }, h('h2', {}, 'Your money over time'), seg, body);
}
