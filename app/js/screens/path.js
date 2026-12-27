// SPDX-License-Identifier: AGPL-3.0-only
// The path: the nine steps in order. Done steps are a tick, the step you are on is open with its numbers and its
// move, later steps carry their date. Each step holds the details that belong to it (money flow under step 1,
// debts under heavy debt, taxes under retiring on time, the chart under FI). The rest of the plan is folded below.
// Views never calculate: every number here comes from math/.
import { h, btn, tile, rail, mount } from '../ui.js?v=90ae650d';
import * as store from '../store.js?v=90ae650d';
import { road, besideRoad, stepName } from './road.js?v=90ae650d';
import { leftOver, savingsRate, savedNow, slowLeft } from '../math/picture.js?v=90ae650d';
import { returnOf, drawOf } from '../math/retire.js?v=90ae650d';
import { pathView, standing } from '../math/today.js?v=90ae650d';
import { nextMoves } from '../math/moves.js?v=90ae650d';
import { safety } from '../math/outlook.js?v=90ae650d';
import { sharpenCard } from './outlook.js?v=90ae650d';
import { overTime } from './charts.js?v=90ae650d';
import { taxCard, debtCard, flowCard, bizCard, sharpen } from './plan-cards.js?v=90ae650d';
import { moveCard } from './plan.js?v=90ae650d';
import { money, pct } from '../math/fmt.js?v=90ae650d';

export function pathScreen(root, data, go) {
  const p = store.get(),
    now = new Date(),
    steps = pathView(p, now),
    cur = steps.find(s => s.state === 'now') ?? steps.find(s => s.state === 'unknown'),
    move = nextMoves(p, now, 1)[0],
    left = leftOver(p);
  const link = (label, to) => btn(label, () => go(to), 'ghost small');

  // What sits inside each step when it is open.
  const inside = {
    cover: () => [
      flowCard(p),
      bizCard(p),
      row(link('Joy per dollar', 'joy'), link('Add a bank or card file', 'actual')),
    ],
    littlee: () => [row(link('Update my balances', 'q/accounts?from=plan'))],
    match: () => [
      row(
        link('Try pre-tax or Roth with my numbers', 'sims/roth'),
        steps.find(s => s.id === 'match').state === 'skip' ? link('It applies to me now', 'q/match?from=plan') : null
      ),
    ],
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
        h(
          'span',
          { class: 'what' },
          h('strong', {}, s.act),
          h('small', {}, s.sub ? `${stepName(s)} · ${s.sub}` : stepName(s))
        ),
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
              // The bar is a picture of the figure in words under it. With no figure there is nothing to say aloud.
              s.figure
                ? { class: 'stepfill', role: 'img', 'aria-label': s.figure }
                : { class: 'stepfill', 'aria-hidden': 'true' },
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
      : tile('Savings rate', sr.say, sr.iff.replace(/^i/, 'I'), sr.how),
    sl.v != null
      ? tile('In a slow month', money(sl.v), sl.v >= 0 ? 'Still covered' : 'Comes from your emergency fund', sl.how)
      : null,
    tile(
      'Safety net',
      net.say,
      'Protections in place',
      net.items.map(i => `${i.ok ? '✓' : '○'} ${i.label}${i.needs ? ` (${i.needs})` : ''}`).join('  '),
      net.have === net.of ? 'good' : ''
    )
  );

  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'pathpage' },
      h(
        'section',
        { class: 'hero' },
        h('h1', {}, 'Your road'),
        h(
          'p',
          { class: 'muted' },
          cur
            ? `Nine steps, in order. You are on step ${steps.indexOf(cur) + 1}. Tap any step to open it.`
            : `Every step is done. ${standing(p, now).line}`
        )
      ),
      road(steps, (s, i) => {
        const el = root.querySelectorAll('.step')[i];
        el.open = true;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }),
      h('div', { class: 'steps' }, steps.map(step)),
      besideRoad(p, go, () => pathScreen(root, data, go)),
      h('h2', { class: 'more' }, 'More in your plan'),
      fold('Sharpen your plan', [sharpenCard(p, data, go, now), sharpen(p, data, go)]),
      fold('More numbers', [numbers]),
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
