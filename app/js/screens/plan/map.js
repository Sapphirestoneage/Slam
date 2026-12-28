// SPDX-License-Identifier: AGPL-3.0-only
// The map: the road as one layered flow chart that never leaves the page. Sections, then steps, then a step's
// numbers, its details and the question itself, each opening inside its box. Between the steps sit the stops and the
// life changes (screens/plan/stops.js), and a plus that adds one. After a change the map says "Recalculating", then what
// moved, and keeps a short list of it. The math is js/math/plan/map.js.
import { fine, soft } from '../../parts.js?v=13ce9e6d';
import { h, btn, math, stmt } from '../../ui.js?v=13ce9e6d';
import { map, moved } from '../../math/plan/map.js?v=13ce9e6d';
import { terms } from '../../terms.js?v=13ce9e6d';
import { askIn } from '../ask/ask.js?v=13ce9e6d';
import { stepName } from './road.js?v=13ce9e6d';
import { stopBox, plusBox } from './stops.js?v=13ce9e6d';

// Kept over a redraw: which boxes are open, the question that is open, the map as it last was (to say what moved),
// what moved lately, and the box the last change came from.
const open = new Set(),
  log = [];
let asking = null,
  last = null,
  cause = null;

const ul = lines => h('ul', {}, ...lines.map(l => h('li', {}, l))),
  bar = share =>
    h('div', { class: 'stepfill', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(share * 100)}%` }));
// A box that opens in place. key: its name in `open`. body(): built the first time it opens.
export function box(key, cls, head, body) {
  const d = h('details', { class: cls, open: open.has(key) || null, 'data-key': key }, h('summary', {}, head));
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
// The head of a section or a step: its mark, its name over a small line, and its date or state on the right.
const head = (mark, name, sub, when, pill = null) => [
  h('span', { class: 'mark' }, mark),
  h('span', { class: 'what' }, pill, h('strong', {}, name), h('small', {}, sub)),
  h('span', { class: 'when' }, when),
];
const herePill = word => h('span', { class: 'herepill' }, word);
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
  const changed = from => {
    cause = from;
    asking = null;
    again();
  };
  const ctx = { p, data, now, box, changed, open };
  // A change made in a stop's box can move the stop to another section: its new section opens and the box, with
  // "Recalculating" and what moved in it, is brought back into view.
  const mine = cause?.startsWith('stop:') && cause,
    sec = mine && m.sections.find(x => x.steps.some(s => s.before.some(b => `stop:${b.id}` === mine)));
  if (sec) open.add(`sec:${sec.id}`);
  if (mine) setTimeout(() => el.querySelector(`[data-key="${mine}"]`)?.scrollIntoView({ block: 'center' }), 0);

  // "Recalculating", then what moved. It shows in the box the change came from, or over the map.
  const note = () => {
    const el = h('div', { class: 'mapnote', role: 'status' }, h('strong', {}, 'Recalculating')),
      more = diff.length > 4 ? `And ${diff.length - 4} more, in the list over the map.` : null,
      said = [h('strong', {}, 'What moved'), ul(diff.slice(0, 4).map(d => d.say))];
    setTimeout(() => el.replaceChildren(...said, ...(more ? [h('small', { class: 'muted' }, more)] : [])), 700);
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
      head(
        s.lit === 'done' ? '\u2713' : String(s.no),
        s.act,
        [stepName(s), s.sub ? ` \u00b7 ${s.sub}` : '', s.needs ? ` \u00b7 ${s.needs}` : ''],
        s.whenText,
        s.lit === 'here' ? herePill('You are here') : null
      ),
      () => [
        h(
          'div',
          { class: 'body' },
          noteIn(`step:${s.id}`),
          soft(s.get),
          s.share == null ? null : bar(s.share),
          stmt(s.numbers.map(n => [n.label, n.value])),
          s.whenWhy ? fine(s.whenWhy) : null,
          s.lit === 'here' ? parts.move?.() : null,
          box(`det:${s.id}`, 'fold mdet', 'Details', () => [math(s.how), parts.inside?.(s) ?? [], questions(s)])
        ),
      ]
    );

  // One section: its steps in order. Before a step: its stops and life changes, and the plus that adds one.
  const section = (sec, i) =>
    h(
      'li',
      { class: `msec ${sec.state}` },
      box(
        `sec:${sec.id}`,
        'msecbox',
        head(
          sec.state === 'done' ? '\u2713' : String(i + 1),
          sec.name,
          [sec.sub, sec.stops ? ` \u00b7 ${sec.stops} ${sec.stops === 1 ? 'stop' : 'stops'} on the way` : ''],
          sec.state === 'here' ? herePill(sec.word) : sec.word
        ),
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
              ul(e.lines)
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
