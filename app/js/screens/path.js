// SPDX-License-Identifier: AGPL-3.0-only
// The path: the nine steps in order. Done steps are a tick, the step you are on is open with its numbers and its
// move, later steps carry their date. Each step holds the details that belong to it (money flow under step 1,
// debts under heavy debt, taxes under retiring on time, the chart under FI). The rest of the plan is folded below.
// Views never calculate: every number here comes from math/.
<<<<<<< HEAD
import { h, btn, tile, tabs, mount } from '../ui.js?v=2412c027';
import * as store from '../store.js?v=2412c027';
import { leftOver, savingsRate, savedNow, slowLeft } from '../math/picture.js?v=2412c027';
import { returnOf, drawOf } from '../math/retire.js?v=2412c027';
import { pathView } from '../math/today.js?v=2412c027';
import { nextMoves } from '../math/moves.js?v=2412c027';
import { safety } from '../math/outlook.js?v=2412c027';
import { goalsCard } from './goals.js?v=2412c027';
import { overTime, sharpenCard, lifeCard } from './outlook.js?v=2412c027';
import { taxCard, debtCard, ratioCard, flowCard, bizCard, sharpen } from './plan-cards.js?v=2412c027';
import { moveCard } from './plan.js?v=2412c027';
import { money, pct } from '../math/fmt.js?v=2412c027';
=======
import { h, btn, tile, tabs, mount } from '../ui.js?v=990e79a4';
import * as store from '../store.js?v=990e79a4';
import { leftOver, savingsRate, savedNow, slowLeft } from '../math/picture.js?v=990e79a4';
import { returnOf, drawOf } from '../math/retire.js?v=990e79a4';
import { pathView } from '../math/today.js?v=990e79a4';
import { nextMoves } from '../math/moves.js?v=990e79a4';
import { safety } from '../math/outlook.js?v=990e79a4';
import { goalsCard } from './goals.js?v=990e79a4';
import { overTime, sharpenCard, lifeCard } from './outlook.js?v=990e79a4';
import { taxCard, debtCard, ratioCard, flowCard, bizCard, sharpen } from './plan-cards.js?v=990e79a4';
import { moveCard } from './plan.js?v=990e79a4';
import { money, pct } from '../math/fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0

export function pathScreen(root, data, go) {
  const p = store.get(),
    now = new Date(),
    steps = pathView(p, now),
    cur = steps.find(s => s.state === 'now') ?? steps.find(s => s.state === 'unknown'),
    move = nextMoves(p, now, 1)[0],
    left = leftOver(p);
  // A card drawn here that says "back to the plan" comes back to this screen.
  const stay = to => go(to === 'plan' ? 'path' : to);
  const link = (label, to) => btn(label, () => go(to), 'ghost small');

  // What sits inside each step when it is open.
  const inside = {
    cover: () => [
      flowCard(p),
      bizCard(p),
      row(link('Joy per dollar', 'joy'), link('Add a bank or card file', 'actual')),
    ],
    littlee: () => [row(link('Update my balances', 'q/accounts?from=plan'))],
    match: () => [row(link('Try pre-tax or Roth with my numbers', 'sims/roth'))],
    heavy: () => [debtCard(p, left.v), row(link('Update what I owe', 'q/debts?from=plan'))],
    bige: () => [row(link('Update my balances', 'q/accounts?from=plan'))],
    invest: () => [taxCard(p, go)],
    fi: () => [overTime(p, now), row(link('After work stops: will the money last?', 'later'))],
  };

  const step = (s, i) =>
    h(
      'details',
      { class: `step ${s.state}`, open: s === cur ? true : null },
      h(
        'summary',
        {},
        h('span', { class: 'mark' }, s.state === 'done' ? '✓' : String(i + 1)),
        h('span', { class: 'what' }, h('strong', {}, s.act), h('small', {}, s.name)),
        h('span', { class: 'when' }, s.whenText)
      ),
      h(
        'div',
        { class: 'body' },
        h('p', { class: 'muted' }, s.get),
        s.share == null
          ? null
          : h(
              'div',
              { class: 'stepfill', role: 'img', 'aria-label': s.figure ?? '' },
              h('i', { style: `width:${Math.round(s.share * 100)}%` })
            ),
        s.figure ? h('p', { class: 'figure' }, s.figure) : null,
        s === cur && move ? h('ol', { class: 'moves' }, moveCard(move, 0, go)) : null,
        (inside[s.id]?.() ?? []).filter(Boolean)
      )
    );

  const sn = savedNow(p),
    sr = savingsRate(p),
    sl = slowLeft(p),
    net = safety(p);
  const numbers = h(
    'section',
    { class: 'tiles' },
    sn.v != null
      ? tile(
          'Savings rate',
          pct(sn.v),
          `What you save now. Could be ${pct(sr.v)}`,
          `${sn.how} If everything left over got saved: ${sr.how}`
        )
      : tile('Savings rate', pct(sr.v), 'If what is left over gets saved', sr.how),
    sl.v != null
      ? tile('In a slow month', money(sl.v), sl.v >= 0 ? 'Still covered' : 'Comes from your cushion', sl.how)
      : null,
    tile(
      'Safety net',
      `${net.have} of ${net.of}`,
      'Protections in place',
      net.items.map(i => `${i.ok ? '✓' : '○'} ${i.label}`).join('  '),
      net.have === net.of ? 'good' : ''
    )
  );

  mount(
    root,
    tabs('path', go),
    h(
      'main',
      { class: 'pathpage' },
      h(
        'section',
        { class: 'hero' },
        h('h1', {}, 'Your path'),
        h(
          'p',
          { class: 'muted' },
          cur
            ? `Nine steps, in order. You are on step ${steps.indexOf(cur) + 1}. Tap any step to open it.`
            : 'Every step is done. Work is a choice.'
        )
      ),
      h('div', { class: 'steps' }, steps.map(step)),
      h('h2', { class: 'more' }, 'More in your plan'),
      fold('Sharpen your plan', [sharpenCard(p, data, go, now), sharpen(p, data, go)]),
      fold('Goals', [goalsCard(p, go, () => pathScreen(root, data, go))]),
      fold('Life ahead', [lifeCard(p, stay)]),
      fold('More numbers', [numbers]),
      fold('Ratios', [ratioCard(p, stay)]),
      btn('Change my answers', () => go('profile'), 'ghost small'),
      h(
        'p',
        { class: 'muted small' },
        `Numbers are in today\u2019s dollars. Returns assume ${pct(returnOf(p))} a year after inflation and a ` +
          `${pct(drawOf(p), 1)} withdrawal rate. Not investment advice.`
      )
    )
  );
}

const row = (...kids) => h('div', { class: 'row' }, kids);

// A part of the plan, closed until asked for. Nothing to show means no row at all.
function fold(title, kids) {
  const list = kids.filter(Boolean);
  return list.length ? h('details', { class: 'card fold' }, h('summary', {}, title), list) : null;
}
