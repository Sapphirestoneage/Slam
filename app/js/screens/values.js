// SPDX-License-Identifier: AGPL-3.0-only
// What matters to you (`#/values`): about two minutes of taps, offered after the first plan and never forced. Which
// of two life areas matters more, what each spending group could give, how firm each goal is, and the ideal life
// right now. Every tap is kept at once (p.values), so stopping anywhere loses nothing. The math is math/values.js.
import { h, btn, chip, rail, mount, math, status, back } from '../ui.js?v=ce0b67e1';
import * as store from '../store.js?v=ce0b67e1';
import { weights, nextPair, pairKey, realFloor, match, trimRate } from '../math/values.js?v=ce0b67e1';
import { AREAS, tagsFor, FIRM, TRIMS, IDEAL } from '../math/valuelist.js?v=ce0b67e1';
import { everyGoal } from '../math/goalplans.js?v=ce0b67e1';
import { money, pct } from '../math/fmt.js?v=ce0b67e1';

const cap = s => s[0].toUpperCase() + s.slice(1);
const area = id => AREAS.find(a => a[0] === id);
// Two bars for one area: its share of the month, and its weight. Same colors for every area: nothing is marked.
const bars = r =>
  h(
    'li',
    { class: 'vs' },
    h('strong', {}, r.name),
    [
      ['Your month', r.share, 'spent'],
      ['Matters to you', r.w, 'want'],
    ].map(([label, v, kind]) =>
      h(
        'div',
        { class: 'matchbar' },
        h('small', { class: 'muted' }, label),
        h('span', { class: `fbar ${kind}` }, h('i', { style: `width:${Math.round(v * 100)}%` })),
        h('small', {}, pct(v))
      )
    )
  );

// Where your month goes beside what matters. Shown here and on Joy per dollar. null until a pair has an answer.
export function matchCard(p) {
  const m = match(p);
  return m.ready
    ? h(
        'section',
        { class: 'card' },
        h('h2', {}, 'Your month beside what matters'),
        h(
          'p',
          { class: 'muted small' },
          'Two shares for each area, side by side. What to make of them is yours. ',
          status('guess')
        ),
        h('ul', { class: 'list' }, m.rows.map(bars)),
        math(m.how)
      )
    : null;
}

// The real floor in one card: shown here and on Money out. null until a spending group has a mark.
export function floorCard(p, set = null) {
  const f = realFloor(p);
  if (!f.said || f.v == null) return null;
  return h(
    'section',
    { class: 'card total' },
    h('div', { class: 'label' }, 'If you trimmed what you said you could'),
    h('div', { class: 'big' }, `${money(f.v)} a month`),
    h('p', { class: 'muted small' }, f.cut ? `${money(f.cut)} less than the ${money(f.now)} now.` : 'The same as now.'),
    set
      ? h(
          'div',
          { class: 'chips wrap', role: 'group', 'aria-label': 'How much Could trim trims' },
          TRIMS.map(t => chip(`Trim ${pct(t)}`, null, trimRate(p) === t, () => set(v => (v.trim = t)))),
          p.values?.trim == null ? status('guess') : null
        )
      : null,
    math(f.how)
  );
}

let at = null; // the part that is open: 0 pairs, 1 spending, 2 goals, 3 ideal life
export function values(root, go) {
  const p = store.get(),
    v = p.values ?? {},
    w = weights(p),
    pair = nextPair(p),
    goals = everyGoal(p),
    floor = realFloor(p);
  const set = fn => {
    store.change(pp => void fn((pp.values ??= {})), null, true, false);
    values(root, go);
  };
  at ??= pair ? 0 : 1;
  const part = (i, title, sub, ...kids) =>
    h(
      'details',
      { class: 'card', open: at === i || null, ontoggle: e => e.target.open && (at = i) },
      h('summary', {}, h('span', {}, title), h('small', { class: 'muted' }, ` ${sub}`)),
      kids,
      i < 3 ? btn('Next part', () => ((at = i + 1), values(root, go)), 'ghost small') : null
    );
  const picks = (label, options, now, on) =>
    h(
      'div',
      { class: 'chips wrap', role: 'group', 'aria-label': label },
      options.map(([id, name]) => chip(name, null, now === id, () => on(id)))
    );
  const pairs = pair
    ? [
        h('p', {}, 'Which matters more to you right now?'),
        h(
          'div',
          { class: 'chips two' },
          pair.map(id => chip(area(id)[1], area(id)[2], false, () => set(x => ((x.pairs ??= {})[pairKey(pair)] = id))))
        ),
        btn('Skip this pair', () => set(x => ((x.pairs ??= {})[pairKey(pair)] = 'skip')), 'ghost small'),
      ]
    : [
        h(
          'ul',
          { class: 'list stmt' },
          [...w.rows].sort((a, b) => b.w - a.w).map(r => h('li', {}, h('span', {}, r.name), h('strong', {}, pct(r.w))))
        ),
        math(w.how),
        btn('Ask me again', () => set(x => delete x.pairs), 'ghost small'),
      ];
  const group = g =>
    h(
      'li',
      { class: 'vs' },
      h('strong', {}, g.name),
      h('small', { class: 'muted' }, ` ${money(g.was)} a month`),
      picks(`${g.name} is`, tagsFor(g.id), g.tag, id => set(x => ((x.groups ??= {})[g.id] = id)))
    );
  const goal = g => {
    const mine = v.goals?.[g.id] ?? {},
      firm = k =>
        picks(`${cap(g.name)}: the ${k}`, FIRM, mine[k], id => set(x => (((x.goals ??= {})[g.id] ??= {})[k] = id)));
    return h(
      'li',
      { class: 'vs' },
      h('strong', {}, `${cap(g.name)}: ${money(g.cost)} by ${g.by}`),
      h('div', { class: 'label' }, 'The price'),
      firm('price'),
      h('div', { class: 'label' }, 'The date'),
      firm('date')
    );
  };
  const ideal = v.ideal ?? [],
    flip = id => set(x => (x.ideal = ideal.includes(id) ? ideal.filter(i => i !== id) : [...ideal, id]));
  mount(
    root,
    rail(go),
    h(
      'main',
      { class: 'plan values' },
      btn('\u2190 Back', back, 'ghost small'),
      h('h1', {}, 'What matters to you'),
      h(
        'p',
        { class: 'muted' },
        'About two minutes of taps. Skip anything: what you tap is kept. Your plan uses it to order your goals and to show your real floor.'
      ),
      part(0, 'What matters more', `${w.answered} of ${w.of}`, pairs),
      part(
        1,
        'What your spending could give',
        `${floor.parts.filter(x => x.tag).length} of ${floor.parts.filter(x => x.was > 0).length}`,
        h('ul', { class: 'list' }, floor.parts.filter(x => x.was > 0).map(group)),
        floorCard(p, set)
      ),
      part(
        2,
        'How firm each goal is',
        `${goals.filter(g => v.goals?.[g.id]).length} of ${goals.length}`,
        goals.length
          ? h('ul', { class: 'list' }, goals.map(goal))
          : [
              h('p', { class: 'muted' }, 'No goal with a cost and a date yet.'),
              btn('Add a goal', () => go('life'), 'ghost small'),
            ]
      ),
      part(
        3,
        'Your ideal life right now',
        `${ideal.length} picked`,
        h(
          'div',
          { class: 'chips wrap', role: 'group', 'aria-label': 'Your ideal life right now' },
          IDEAL.map(([id, name]) => chip(name, null, ideal.includes(id), () => flip(id)))
        )
      ),
      matchCard(p),
      btn('Done', () => (set(x => (x.done = true)), go('plan')), 'primary wide')
    )
  );
}
