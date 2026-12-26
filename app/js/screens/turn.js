// SPDX-License-Identifier: AGPL-3.0-only
// "Turn it", under the growth chart: every version of the plan as a layer (math/layers.js), each a small line chart
// on one shared scale. Three faces, turned with the arrows: money, life (goals) and both. Closed until tapped.
import { h, btn, chip, math } from '../ui.js?v=7af5cedd';
import { lineChart } from '../chart.js?v=7af5cedd';
import { layers } from '../math/layers.js?v=7af5cedd';
import { short, money } from '../math/fmt.js?v=7af5cedd';

const FACES = [
  ['Money over time', 'Your invested money by age, on each version of your plan. All on one scale.'],
  ['Life over time', 'What your goals cost, added up as you reach each one. Joy is one figure, not year by year.'],
  ['Money and life', 'Your invested money by age, with each goal marked where it lands.'],
];
let [face, picked, shown] = [0, 0, false]; // kept while the page lives, so a redraw of the screen does not close it

export function turnIt(p, now = new Date()) {
  const box = h('div', { class: 'turn' }),
    open = btn('Turn it', () => draw(!shown), 'ghost small', { title: 'See each version of your plan as a layer' }),
    turn = by => () => draw(true, (face = (face + by + FACES.length) % FACES.length)),
    arrow = (by, title) => btn(by < 0 ? '\u2190' : '\u2192', turn(by), 'ghost small', { title, 'aria-label': title });
  const draw = show => {
    open.setAttribute('aria-expanded', String((shown = show)));
    const L = show ? layers(p, now) : null;
    if (!L?.layers.length) return box.replaceChildren(L ? h('p', { class: 'muted small' }, L.say) : '');
    picked = Math.min(picked, L.layers.length - 1);
    // One layer: its name (tap it for its readout), then the line chart on the scale all the layers share.
    const layer = (l, k) => {
      const ys = face === 1 ? l.life : l.vals,
        top = face === 1 ? L.lifeTop : L.top;
      return h(
        'div',
        {},
        chip(l.name, null, k === picked, () => draw(true, (picked = k))),
        lineChart({
          title: `${l.name}: ${FACES[face][0]}`,
          xs: L.ages,
          ys,
          top,
          cap: top,
          xLabel: a => `Age ${a}`,
          yLabel: short,
          marks: face ? l.goals.map(m => ({ x: m.age, y: face === 1 ? m.sum : m.v, n: m.n })) : [],
          tip: i => `Age ${L.ages[i]}${ys[i] == null ? '' : `: ${money(ys[i])}`}`,
        }),
        k === picked && h('p', { class: 'small' }, [face !== 1 && l.say, face && l.lifeSay].filter(Boolean).join(' '))
      );
    };
    box.replaceChildren(
      h(
        'div',
        { class: 'faces' },
        arrow(-1, 'The face before'),
        h('strong', { 'aria-live': 'polite' }, `${FACES[face][0]} (${face + 1} of ${FACES.length})`),
        arrow(1, 'The next face')
      ),
      h('p', { class: 'muted small' }, `${FACES[face][1]} Tap a name to read that layer.`),
      h('div', { class: 'stack' }, L.layers.map(layer)),
      math(L.how)
    );
  };
  draw(shown);
  return h('div', {}, open, box);
}
