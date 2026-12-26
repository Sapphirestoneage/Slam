// SPDX-License-Identifier: AGPL-3.0-only
// The map (SLAM-VISION-1, part 6): the road as one layered flow chart that never leaves the page. Sections, then
// steps, then a step's numbers, then its details, then the question itself, each opening inside its box. Between the
// steps sit the stops and the life changes (screens/stops.js), and a plus that adds one. After a change the map says
// "Recalculating" and then what moved, and keeps a short list of it. The math is js/math/map.js.
import { h, btn, math } from '../ui.js?v=42c225c0';
import { map, moved } from '../math/map.js?v=42c225c0';
import { terms } from '../terms.js?v=42c225c0';
import { askIn } from './ask.js?v=42c225c0';
import { stepName } from './road.js?v=42c225c0';
import { stopBox, plusBox } from './stops.js?v=42c225c0';

// Kept over a redraw: which boxes are open, the question that is open, the map as it last was (to say what moved),
// what moved lately, and the box the last change came from.
const open = new Set(),
  log = [];
let asking = null,
  last = null,
  cause = null;

// A box that opens in place. key: its name in `open`. body(): built the first time it opens.
export function box(key, cls, head, body) {
  const d = h('details', { class: cls, open: open.has(key) || null }, h('summary', {}, head));
  let filled = false;
  const fill = () => {
    if (filled) return;
    filled = true;
    d.append(...[].concat(body()).flat(3).filter(Boolean));
  };
  if (open.has(key)) fill();
  d.addEventListener('toggle', () => (d.open ? (open.add(key), fill()) : open.delete(key)));
  return d;
}
// Open the section a step is in, and the step: a tap on the lit path does this.
export const openStep = (m, id) => {
  const sec = m.sections.find(s => s.steps.some(x => x.id === id));
  if (sec) open.add(`sec:${sec.id}`).add(`step:${id}`);
};

/** parts: { inside(step): the cards a step holds, move(): the next thing to do, for the step you are on }. */
export function mapView(p, data, go, again, parts = {}) {
  const now = new Date(),
    m = map(p, now, data),
    diff = last && last.plan === p.started ? moved(last.map, m) : [];
  last = { plan: p.started, map: m };
  if (diff.length) log.unshift({ at: now, lines: diff.map(d => d.say) });
  log.length = Math.min(log.length, 8);
  // A change made in a box: remember the box, draw again, say what moved there.
  const changed = from => {
    cause = from;
    asking = null;
    again();
  };
  const ctx = { p, data, now, box, changed, open };

  // "Recalculating", then what moved. It shows in the box the change came from, or over the map.
  const note = () => {
    const el = h('div', { class: 'mapnote', role: 'status' }, h('strong', {}, 'Recalculating'));
    setTimeout(
      () =>
        el.replaceChildren(
          ...[
            h('strong', {}, 'What moved'),
            h(
              'ul',
              {},
              diff.slice(0, 4).map(d => h('li', {}, d.say))
            ),
            diff.length > 4
              ? h('small', { class: 'muted' }, `And ${diff.length - 4} more, in the list over the map.`)
              : null,
          ].filter(Boolean)
        ),
      700
    );
    return el;
  };
  const still = () => h('div', { class: 'mapnote', role: 'status' }, 'Recalculated. Nothing on your path moved.');
  const noteIn = key => (cause !== key ? null : diff.length ? note() : still());

  // The questions behind a step. A tap opens the question right here; its answer redraws the map.
  const questions = s => {
    if (!s.asks.length) return null;
    const spot = h('div', { class: 'askspot' }),
      same = a => asking?.step === s.id && asking.key === a.key && asking.at === a.at;
    const paint = () => {
      const a = s.asks.find(same),
        q = a ? askIn(data, a.key, () => changed(`step:${s.id}`), a.at) : null;
      spot.replaceChildren(...(q ? [q, btn('Close this question', () => changed(null), 'ghost small')] : []));
    };
    paint();
    return h(
      'div',
      { class: 'masks' },
      h('div', { class: 'label' }, 'The answers this step is built on'),
      h(
        'ul',
        { class: 'list' },
        s.asks.map(a =>
          h(
            'li',
            {},
            h('span', {}, terms(a.ask)),
            btn(
              a.answered ? 'Change' : 'Answer',
              () => {
                asking = same(a) ? null : { step: s.id, key: a.key, at: a.at };
                paint();
              },
              'ghost small',
              { 'aria-label': `${a.answered ? 'Change' : 'Answer'}: ${a.ask}` }
            )
          )
        )
      ),
      spot
    );
  };

  const step = s =>
    box(
      `step:${s.id}`,
      `step ${s.state}`,
      [
        h('span', { class: 'mark' }, s.lit === 'done' ? '\u2713' : String(s.no)),
        h(
          'span',
          { class: 'what' },
          s.lit === 'here' ? h('span', { class: 'herepill' }, 'You are here') : null,
          h('strong', {}, s.act),
          h('small', {}, stepName(s), s.sub ? ` \u00b7 ${s.sub}` : '')
        ),
        h('span', { class: 'when' }, s.whenText),
      ],
      () => [
        h(
          'div',
          { class: 'body' },
          noteIn(`step:${s.id}`),
          h('p', { class: 'muted' }, s.get),
          s.share == null
            ? null
            : h(
                'div',
                { class: 'stepfill', 'aria-hidden': 'true' },
                h('i', { style: `width:${Math.round(s.share * 100)}%` })
              ),
          h(
            'ul',
            { class: 'list stmt' },
            s.numbers.map(n => h('li', {}, h('span', {}, n.label), h('strong', {}, n.value)))
          ),
          s.lit === 'here' ? parts.move?.() : null,
          box(`det:${s.id}`, 'fold mdet', 'Details', () => [math(s.how), parts.inside?.(s) ?? [], questions(s)])
        ),
      ]
    );

  // One section: its steps in order. Before a step: the stops and life changes that come first, and (between two
  // steps) the plus that adds one.
  const section = (sec, i) =>
    h(
      'li',
      { class: `msec ${sec.state}` },
      box(
        `sec:${sec.id}`,
        'msecbox',
        [
          h('span', { class: 'mark' }, sec.state === 'done' ? '\u2713' : String(i + 1)),
          h(
            'span',
            { class: 'what' },
            h('strong', {}, sec.name),
            h(
              'small',
              {},
              sec.sub,
              sec.stops ? ` \u00b7 ${sec.stops} ${sec.stops === 1 ? 'stop' : 'stops'} on the way` : ''
            )
          ),
          h('span', { class: 'when' }, sec.state === 'here' ? h('span', { class: 'herepill' }, sec.word) : sec.word),
        ],
        () =>
          h(
            'ol',
            { class: 'msteps' },
            sec.steps.map((s, k) =>
              h(
                'li',
                {},
                s.before.map(x => stopBox(x, ctx, noteIn(`stop:${x.id}`))),
                k ? plusBox(s.id, ctx) : null,
                step(s)
              )
            )
          )
      )
    );

  const el = h(
    'section',
    { class: 'map', 'aria-label': 'Your map' },
    diff.length && !open.has(cause) ? note() : null,
    log.length
      ? box('log', 'fold mlog', `What moved lately (${log.length})`, () =>
          log.map(e =>
            h(
              'div',
              {},
              h('div', { class: 'label' }, e.at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })),
              h(
                'ul',
                {},
                e.lines.map(l => h('li', {}, l))
              )
            )
          )
        )
      : null,
    h('ol', { class: 'msecs' }, m.sections.map(section)),
    m.after.length
      ? h(
          'div',
          { class: 'mafter' },
          h('div', { class: 'label' }, 'After work stops'),
          m.after.map(x => stopBox(x, ctx, noteIn(`stop:${x.id}`)))
        )
      : null
  );
  cause = null;
  return { el, m };
}
