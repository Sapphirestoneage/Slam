// SPDX-License-Identifier: AGPL-3.0-only
// Plan cards that look ahead: your money over time (growth, payoff, milestones), What if, and the money-feeling
// check-in. Every number comes from math/outlook.js; this file lays them out.
<<<<<<< HEAD
import { h, btn, chip, math } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { lineChart } from '../chart.js?v=2412c027';
import { keyDates, growth, debtCurve, whatIf, outlook, RETURNS, WITHDRAWALS } from '../math/outlook.js?v=2412c027';
import { returnOf, drawOf } from '../math/retire.js?v=2412c027';
import { rangeFor } from '../math/sharpen.js?v=2412c027';
import { steps, answered, laterLevels } from '../flow.js?v=2412c027';
import { short, money, pct, monthYear, addMonths } from '../math/fmt.js?v=2412c027';
=======
import { h, btn, chip, math } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { lineChart } from '../chart.js?v=990e79a4';
import { keyDates, growth, debtCurve, whatIf, outlook, RETURNS, WITHDRAWALS } from '../math/outlook.js?v=990e79a4';
import { returnOf, drawOf } from '../math/retire.js?v=990e79a4';
import { rangeFor } from '../math/sharpen.js?v=990e79a4';
import { steps, answered, laterLevels } from '../flow.js?v=990e79a4';
import { short, money, pct, monthYear, addMonths } from '../math/fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

const span = m => (m < 12 ? `${m} mo` : `${Math.floor(m / 12)} yr${m % 12 ? ` ${m % 12} mo` : ''}`);
let tab = 'growth';

export function overTime(p, now = new Date()) {
  const g = growth(p, now),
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
  // How sure each date is: the range the guesses allow. Worked out only when the Milestones tab is opened.
  const could = d => {
    const r = rangeFor(p, d.metric, now);
    if (!r || Math.round(r.high) - Math.round(r.low) < 2) return null;
    const from = monthYear(addMonths(now, Math.max(0, Math.round(r.low)))),
      to = monthYear(addMonths(now, Math.round(r.high)));
    return h('small', { class: 'muted' }, `Your guesses put it between ${from} and ${to}.`);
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
    body.replaceChildren(
      ...[
        tab === 'growth'
          ? [
              lineChart({
                title: 'Invested money by age',
                xs: g.ages,
                ys: g.plan,
                ys2: g.vals,
                names: ['Following your plan', 'At today\u2019s pace'],
                xLabel: a => `Age ${a}`,
                yLabel: short,
                cap: g.fi * 1.6,
                target: { y: g.fi, label: `FI: ${short(g.fi)}` },
                tip: i => `Age ${g.ages[i]}: ${money(g.plan[i])} (today\u2019s pace ${money(g.vals[i])})`,
              }),
              h(
                'p',
                { class: 'muted small' },
                g.planAge
                  ? `Follow your plan and you cross the FI line around age ${Math.round(g.planAge)}` +
                      (g.fiAge
                        ? `. At today\u2019s pace: age ${Math.round(g.fiAge)}.`
                        : '. Today\u2019s pace alone does not get there.')
                  : 'The line stays under FI for now. The What if tab shows what moves it.'
              ),
            ]
          : tab === 'debt'
            ? [
                lineChart({
                  title: 'What you owe, month by month',
                  xs: dc.months,
                  ys: dc.vals,
                  xLabel: m => monthYear(addMonths(now, m)),
                  yLabel: short,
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
                    h('span', {}, `${monthYear(addMonths(now, d.m))} · in ${span(d.m)}`),
                    could(d)
                  )
                )
              ),
      ].flat()
    );
  };
  draw();
  return h('section', { class: 'card p1' }, h('h2', {}, 'Your money over time'), seg, body);
}

const ageOf = fiAge => (fiAge ? `age ${Math.round(fiAge)}` : 'not in view');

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
    row('Work optional, following your plan', base.planAge, after.planAge, ageOf),
    row('Work optional, at today\u2019s pace', base.fiAge, after.fiAge, ageOf),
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

// The levels after onboarding, on the plan: the first one with questions still open, with what each question
// changes. Level 2 sharpens the plan; Level 3 is pay and taxes. When all are done, the answers can be changed.
const BASE = 'slam_l2_base';
// slim: one row with one button (Today).
export function sharpenCard(p, data, go, now = new Date(), slim = false) {
  const levels = laterLevels(data).map(level => {
    const list = steps(p, data, level);
    return {
      level,
      list,
      open: list.filter(s => !answered(s, p)),
      title: data.rounds.find(r => r.level === level)?.title,
    };
  });
  const cur = levels.find(l => l.open.length);
  const begin = key => {
    try {
      sessionStorage.setItem(BASE, JSON.stringify(outlook(p, now)));
    } catch {
      /* fine without the before/after */
    }
    go(`q/${key}?from=l2`);
  };
  if (!cur && slim) return null;
  if (!cur) {
    const all = levels.flatMap(l => l.list).filter(s => !['goal_kind', 'state'].includes(s.q.if?.[0]));
    return h(
      'details',
      { class: 'card l2' },
      h(
        'summary',
        {},
        h('strong', {}, 'Your plan is sharpened \u25b8'),
        h('small', { class: 'muted' }, 'Change an answer')
      ),
      h(
        'div',
        { class: 'chips wrap' },
        all.map(s => btn(s.ask, () => go(`q/${s.key}?from=plan`), 'ghost small'))
      )
    );
  }
  const done = cur.list.length - cur.open.length,
    count = cur.open.length === 1 ? 'One quick question' : `${cur.open.length} quick questions`;
  if (slim)
    return h(
      'section',
      { class: 'card slim' },
      h(
        'div',
        {},
        h('strong', {}, `Level ${cur.level}: ${cur.title}`),
        h('small', { class: 'muted' }, `${count}. Each one makes a date or number more true to you.`)
      ),
      btn(done ? 'Keep going' : 'Start', () => begin(cur.open[0].key), 'ghost small')
    );
  return h(
    'section',
    { class: 'card l2' },
    h('div', { class: 'label' }, `Level ${cur.level} \u00b7 ${done} of ${cur.list.length} done`),
    h('h2', {}, cur.title),
    h('p', { class: 'muted small' }, `${count}. Each one makes a date or number more true to you.`),
    h(
      'ol',
      { class: 'l2list' },
      cur.open
        .slice(0, 3)
        .map(s => h('li', {}, h('span', {}, s.ask), h('small', { class: 'muted' }, `Sharpens: ${s.q.moves}`)))
    ),
    btn(done ? 'Keep going' : 'Start', () => begin(cur.open[0].key), 'primary wide')
  );
}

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
  if (before && Math.round(before.planAge ?? 0) !== Math.round(after.planAge ?? 0))
    bits.push(`work optional ${ageOf(before.planAge)} → ${ageOf(after.planAge)}`);
  if (before && before.left !== after.left) bits.push(`left over ${money(before.left)} → ${money(after.left)}`);
  return `Your plan is sharper${bits.length ? `: ${bits.join(', ')}` : ''}.`;
}

// Life ahead: the changes saved into the plan (a kid, a break, a move). Each covers its own stretch of months and
// is counted in the forecast. Added from the What if tab.
export function lifeCard(p, go) {
  const list = p.stretches ?? [];
  const remove = s => () => {
    store.change(pp => {
      pp.stretches = (pp.stretches ?? []).filter(x => x.id !== s.id);
    }, `Removed from your plan: ${s.title}`);
    go('plan');
  };
  const starts = s => monthYear(new Date(`${s.start}-15T12:00:00`));
  return h(
    'section',
    { class: 'card' },
    h('div', { class: 'label' }, 'Life ahead'),
    list.length
      ? h(
          'ul',
          { class: 'list' },
          list.map(s =>
            h(
              'li',
              { class: 'skill' },
              h(
                'div',
                {},
                h('strong', {}, s.title),
                h('small', { class: 'muted' }, `From ${starts(s)}. Counted in your dates.`)
              ),
              btn('Remove', remove(s), 'ghost small')
            )
          )
        )
      : h('p', { class: 'muted small' }, 'A kid, a move, time off: try one, then add it so your dates count it.'),
    btn(list.length ? 'Add another' : 'Try a life change', () => go('sims'), 'ghost small')
  );
}
