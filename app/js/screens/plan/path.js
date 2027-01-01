// SPDX-License-Identifier: AGPL-3.0-only
// The path: the map (screens/plan/map.js) with the lit path over it. Sections open to steps, a step to its numbers, then
// its details: each step holds the cards that belong to it (money flow under step 1, debts under heavy debt, taxes
// under retiring on time, the chart under FI). The rest of the plan is folded below.
// Views never calculate: every number here comes from math/.
import { fine, inRow, soft } from '../../parts.js?v=3f1b98be';
import { h, btn, tile, rail, mount } from '../../ui.js?v=3f1b98be';
import * as store from '../../store.js?v=3f1b98be';
import { road, besideRoad } from './road.js?v=3f1b98be';
import { mapView, openStep } from './map.js?v=3f1b98be';
import { placeBlanks } from '../today/openbars.js?v=3f1b98be';
import { leftOver, savingsRate, savedNow, slowLeft } from '../../math/core/picture.js?v=3f1b98be';
import { returnOf, drawOf } from '../../math/retire/retire.js?v=3f1b98be';
import { pathView, allDone } from '../../math/today/today.js?v=3f1b98be';
import { nextMoves } from '../../math/today/moves.js?v=3f1b98be';
import { safety } from '../../math/plan/outlook.js?v=3f1b98be';
import { sharpenCard } from '../whatif/outlook.js?v=3f1b98be';
import { overTime } from './charts.js?v=3f1b98be';
import { taxCard, debtCard, flowCard, bizCard, sharpen } from './plan-cards.js?v=3f1b98be';
import { moveCard } from '../today/movecard.js?v=3f1b98be';
import { money, pct } from '../../math/core/fmt.js?v=3f1b98be';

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
    match: () => [row(link('Try pre-tax or Roth with my numbers', 'sims/roth'))],
    heavy: () => [debtCard(p, left.v)],
    invest: () => [taxCard(p, go)],
    fi: () => [overTime(p, now), row(link('After work stops: will the money last?', 'later'))],
  };

  // Draw again in place after a change made inside a box: the page keeps its spot.
  const again = () => {
    const y = window.scrollY;
    pathScreen(root, data, go);
    placeBlanks(root, go, 'path'); // the bar of blank lines stays over a redraw in place
    window.scrollTo(0, y);
  };
  const view = mapView(p, data, go, again, {
    inside: s => (inside[s.id]?.() ?? []).filter(Boolean),
    move: () => (move ? h('ol', { class: 'moves' }, moveCard(move, 0, go)) : null),
  });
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
        h('h1', {}, 'The road'),
        soft(
          cur
            ? `Four sections, nine steps, in order. You are on step ${steps.indexOf(cur) + 1}. Tap a box to open it.`
            : allDone(p, now)
        )
      ),
      road(steps, s => {
        openStep(view.m, s.id);
        again();
        root.querySelector(`.step.${s.state}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }),
      view.el,
      besideRoad(p, go, again),
      h('h2', { class: 'more' }, 'More in your plan'),
      fold('Sharpen your plan', [sharpenCard(p, data, go, now), sharpen(p, data, go)]),
      fold('More numbers', [numbers]),
      btn('Change my answers', () => go('profile'), 'ghost small'),
      fine(
        `Numbers are in today\u2019s dollars. Returns assume ${pct(returnOf(p))} a year after inflation and a ` +
          `${pct(drawOf(p), 1)} withdrawal rate. Not investment advice.`
      )
    )
  );
}

const row = (...kids) => inRow(kids);

// A part of the plan, closed until asked for. Nothing to show means no row at all.
function fold(title, kids) {
  const list = kids.filter(Boolean);
  return list.length ? h('details', { class: 'card fold' }, h('summary', {}, title), list) : null;
}
