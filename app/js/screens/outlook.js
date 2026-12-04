// SPDX-License-Identifier: AGPL-3.0-only
// Plan cards that look ahead: your money over time (growth, payoff, milestones), What if, and the money-feeling
// check-in. Every number comes from math/outlook.js; this file lays them out.
import { h, btn, chip, math } from '../ui.js?v=6b823cb3';
import * as store from '../store.js?v=6b823cb3';
import { lineChart } from '../chart.js?v=6b823cb3';
import { keyDates, growth, debtCurve, whatIf, outlook, RETURNS, WITHDRAWALS } from '../math/outlook.js?v=6b823cb3';
import { returnOf, drawOf } from '../math/retire.js?v=6b823cb3';
import { steps, answered } from '../flow.js?v=6b823cb3';
import { money, num, pct, monthYear, addMonths } from '../math/fmt.js?v=6b823cb3';

const k = v => (Math.abs(v) >= 1e6 ? `$${num(v / 1e6)}M` : Math.abs(v) >= 1e3 ? `$${Math.round(v / 1e3)}k` : money(v));
const span = m => (m < 12 ? `${m} mo` : `${Math.floor(m / 12)} yr${m % 12 ? ` ${m % 12} mo` : ''}`);
let tab = 'growth';

export function overTime(p, now = new Date()) {
  const g = growth(p),
    dc = debtCurve(p, now),
    dates = keyDates(p, now)
      .filter(d => d.m != null)
      .sort((a, b) => a.m - b.m);
  const tabs = [
    g && ['growth', 'Growth'],
    dc && ['debt', 'Debt payoff'],
    dates.length && ['dates', 'Milestones'],
  ].filter(Boolean);
  if (!tabs.length) return null;
  if (!tabs.some(([t]) => t === tab)) tab = tabs[0][0];
  const body = h('div', {}),
    seg = h('div', { class: 'seg mini', role: 'group', 'aria-label': 'Chart' });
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
    body.replaceChildren(
      ...[
        tab === 'growth'
          ? [
              lineChart({
                title: 'Invested money by age',
                xs: g.ages,
                ys: g.vals,
                xLabel: a => `Age ${a}`,
                yLabel: k,
                target: { y: g.fi, label: `FI: ${k(g.fi)}` },
                tip: i => `Age ${g.ages[i]}: ${money(g.vals[i])}`,
              }),
              h(
                'p',
                { class: 'muted small' },
                g.fiAge
                  ? `At today's pace you cross the FI line around age ${Math.round(g.fiAge)}.`
                  : 'At today’s pace the line stays under FI. The What if below shows what moves it.'
              ),
            ]
          : tab === 'debt'
            ? [
                lineChart({
                  title: 'What you owe, month by month',
                  xs: dc.months,
                  ys: dc.vals,
                  xLabel: m => monthYear(addMonths(now, m)),
                  yLabel: k,
                  tip: i => `${monthYear(addMonths(now, dc.months[i]))}: ${money(dc.vals[i])}`,
                }),
                h(
                  'p',
                  { class: 'muted small' },
                  dc.done != null
                    ? `Down to $0 by ${monthYear(addMonths(now, dc.done))}.`
                    : 'At today’s payments it doesn’t reach $0. Move 1 changes that.'
                ),
              ]
            : h(
                'ol',
                { class: 'tl' },
                dates.map(d =>
                  h(
                    'li',
                    {},
                    h('strong', {}, d.label),
                    h('span', {}, `${monthYear(addMonths(now, d.m))} · in ${span(d.m)}`)
                  )
                )
              ),
      ].flat()
    );
  };
  draw();
  return h('section', { class: 'card p1' }, h('h2', {}, 'Your money over time'), seg, body);
}

// Today's plan next to a changed one: only the rows that matter, each as before \u2192 after.
export function compare(base, after, now = new Date()) {
  const row = (label, a, b, fmt) =>
    h('li', {}, h('span', {}, label), h('strong', {}, a === b ? fmt(a) : `${fmt(a)} \u2192 ${fmt(b)}`));
  const date = m => (m == null ? 'not in view' : monthYear(addMonths(now, m)));
  return h(
    'ul',
    { class: 'list stmt' },
    row('Left over each month', base.left, after.left, money),
    base.heavyFree != null && base.heavyFree !== base.debtFree
      ? row('High-interest debt gone', base.heavyFree, after.heavyFree, date)
      : null,
    base.debtFree != null || after.debtFree != null ? row('Debt free', base.debtFree, after.debtFree, date) : null,
    row('Work optional', base.fiAge, after.fiAge, v => (v == null ? 'not in view' : `age ${Math.round(v)}`)),
    row('FI number', base.fi, after.fi, v => (v == null ? '?' : money(v)))
  );
}

// What if: nothing here is saved unless you keep the assumptions. Sliders redraw only the results.
let w = {};
export function whatIfCard(p, again, now = new Date()) {
  const base = outlook(p, now),
    out = h('div', {});
  const age = p.a.age ?? 30,
    stop0 = p.a.retire_age ?? 65;
  const redraw = () => out.replaceChildren(compare(base, outlook(whatIf(p, w), now), now));
  const slider = (label, key, min, max, step, start, fmt) => {
    const show = h('strong', {}, fmt(w[key] ?? start));
    const input = h('input', {
      type: 'range',
      min,
      max,
      step,
      value: w[key] ?? start,
      'aria-label': label,
      oninput: e => {
        w[key] = +e.target.value;
        show.textContent = fmt(w[key]);
        redraw();
      },
    });
    return h('label', { class: 'slide' }, h('span', { class: 'srow' }, h('span', {}, label), show), input);
  };
  const presets = (label, list, key, cur) => {
    const chips = h('div', { class: 'chips wrap' });
    const draw = () =>
      chips.replaceChildren(
        ...list.map(([v, l]) =>
          chip(l, null, (w[key] ?? cur) === v, () => {
            w[key] = v;
            draw();
            redraw();
          })
        )
      );
    draw();
    return h('div', { class: 'pre' }, h('span', { class: 'muted small' }, label), chips);
  };
  redraw();
  // Collapsed until opened: a tap on the title shows the sliders.
  return h(
    'details',
    { class: 'card whatif', open: Object.keys(w).length ? true : null },
    h(
      'summary',
      {},
      h('h2', {}, 'Quick sliders \u25b8'),
      h('span', { class: 'muted small' }, 'Spend less, earn more, retire sooner: see every date move')
    ),
    h(
      'p',
      { class: 'muted small' },
      'Try it. Nothing changes in your plan unless you keep it. Money freed up goes where your ' +
        'plan sends it: heavy debt first, then investing.'
    ),
    slider('Spend less each month', 'spend', 0, 1000, 50, 0, money),
    slider('Earn more each month', 'earn', 0, 3000, 100, 0, money),
    slider('Work optional by age', 'stop', Math.max(35, Math.ceil(age) + 5), 75, 1, stop0, v => `age ${v}`),
    presets('Return after inflation', RETURNS, 'realReturn', returnOf(p)),
    presets('Withdrawal rate', WITHDRAWALS, 'withdrawal', drawOf(p)),
    out,
    h(
      'div',
      { class: 'row' },
      btn(
        'Keep this return and withdrawal rate',
        () => {
          store.change(
            pp => {
              pp.assume = {
                ...pp.assume,
                ...(w.realReturn && { realReturn: w.realReturn }),
                ...(w.withdrawal && { withdrawal: w.withdrawal }),
              };
            },
            `Assumptions: ${pct(w.realReturn ?? returnOf(p))} return, ${pct(w.withdrawal ?? drawOf(p), 1)} withdrawal`
          );
          w = {};
          again();
        },
        'ghost small'
      ),
      btn(
        'Reset',
        () => {
          w = {};
          again();
        },
        'link'
      )
    ),
    math(
      `Today's plan uses a ${pct(returnOf(p))} return after inflation and a ` +
        `${pct(drawOf(p), 1)} withdrawal rate. A higher return or withdrawal rate makes every ` +
        `date sooner and the plan less sure.`
    )
  );
}

// Each move's date, one tap into Google Calendar (all day, with the why).
export function calLink(m) {
  if (!m.date) return null;
  const d = x => x.toISOString().slice(0, 10).replace(/-/g, ''),
    end = new Date(m.date.getTime() + 864e5);
  const details = `${m.why}\n\nhttps://play.stresslessaboutmoney.com/app/`;
  const url =
    'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    `&text=${encodeURIComponent(m.title)}&dates=${d(m.date)}/${d(end)}&details=${encodeURIComponent(details)}`;
  return h('a', { class: 'btn ghost small', href: url, target: '_blank', rel: 'noopener' }, 'Add to calendar');
}

// Level 2, on the plan: the sharpening questions picked from Level 1 answers, with what each one changes.
const BASE = 'slam_l2_base';
export function sharpenCard(p, data, go, now = new Date()) {
  const l2 = steps(p, data, 2),
    open = l2.filter(s => !answered(s, p)),
    done = l2.length - open.length;
  if (!l2.length) return null;
  const begin = key => {
    try {
      sessionStorage.setItem(BASE, JSON.stringify(outlook(p, now)));
    } catch {
      /* fine without the before/after */
    }
    go(`q/${key}?from=l2`);
  };
  return h(
    'section',
    { class: 'card l2' },
    h('div', { class: 'label' }, `Level 2 · ${done} of ${l2.length} done`),
    h('h2', {}, open.length ? 'Sharpen your plan' : 'Your plan is sharpened'),
    open.length
      ? [
          h(
            'p',
            { class: 'muted small' },
            `${open.length === 1 ? 'One quick question' : `${open.length} quick questions`}, picked ` +
              `from your answers. Each one makes a date or number more true to you.`
          ),
          h(
            'ol',
            { class: 'l2list' },
            open
              .slice(0, 3)
              .map(s => h('li', {}, h('span', {}, s.ask), h('small', { class: 'muted' }, `Sharpens: ${s.q.moves}`)))
          ),
          btn(done ? 'Keep going' : 'Start', () => begin(open[0].key), 'primary wide'),
        ]
      : [
          h('p', { class: 'muted small' }, 'Change an answer:'),
          h(
            'div',
            { class: 'chips wrap' },
            l2
              .filter(s => s.q.if?.[0] !== 'goal_kind')
              .map(s => btn(s.q.moves, () => go(`q/${s.key}?from=plan`), 'ghost small'))
          ),
        ]
  );
}

const ageOf = fiAge => (fiAge ? `age ${Math.round(fiAge)}` : 'not in view');

// After the last Level 2 answer: what changed, in one line.
export function sharpened(p, now = new Date()) {
  let before = null;
  try {
    before = JSON.parse(sessionStorage.getItem(BASE));
    sessionStorage.removeItem(BASE);
  } catch {
    /* no before */
  }
  const after = outlook(p, now),
    bits = [];
  if (before && Math.round(before.fiAge ?? 0) !== Math.round(after.fiAge ?? 0))
    bits.push(`work optional ${ageOf(before.fiAge)} → ${ageOf(after.fiAge)}`);
  if (before && before.left !== after.left) bits.push(`left over ${money(before.left)} → ${money(after.left)}`);
  return `Your plan is sharper${bits.length ? `: ${bits.join(', ')}` : ''}.`;
}
