// SPDX-License-Identifier: AGPL-3.0-only
// What matters to you (`#/values`): about two minutes of taps, never forced. Which of two life areas matters more,
// what each spending group could give, how firm each goal is, and the ideal life right now. Every tap is kept at
// once (p.values), so stopping anywhere loses nothing. The math is math/values.js.
import { h, btn, chip, taps, stmt, rail, mount, math, status, back } from '../ui.js?v=2290ca62';
import * as store from '../store.js?v=2290ca62';
import { weights, nextPair, pairKey, realFloor, match, trimRate, valuesSaid } from '../math/values.js?v=2290ca62';
import { noGroups } from '../math/valuesplan.js?v=2290ca62';
import { rankedGoals, goalsInOrder } from '../math/life.js?v=2290ca62';
import { AREAS, tagsFor, FIRM, TRIMS, IDEAL } from '../math/valuelist.js?v=2290ca62';
import { money, pct, cap } from '../math/fmt.js?v=2290ca62';
import { stay } from './rises.js?v=2290ca62';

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
  if (!f.said) return null;
  const sub = f.v == null ? f.how : f.cut ? `${money(f.cut)} less than the ${money(f.now)} now.` : 'The same as now.';
  return h(
    'section',
    { class: 'card total' },
    h('div', { class: 'label' }, 'Your real floor'),
    f.v == null ? null : h('div', { class: 'big' }, `${money(f.v)} a month`),
    h('p', { class: 'muted small' }, `What you need if you trimmed what you said you could. ${sub}`),
    set
      ? taps('How much Could trim trims', [
          TRIMS.map(t => chip(`Trim ${pct(t)}`, null, trimRate(p) === t, () => set(v => (v.trim = t)))),
          p.values?.trim == null ? status('guess') : null,
        ])
      : null,
    f.v == null ? null : math(f.how)
  );
}

let at = null, // the part that is open: 0 pairs, 1 spending, 2 goals, 3 ideal life
  said = false; // Done was tapped: what the taps changed shows in its place
// Which part is open when the screen is drawn next: a link that needs one answer lands on the part that asks it.
export const openPart = i => void (at = i);
export function values(root, go) {
  const p = store.get(),
    v = p.values ?? {},
    w = weights(p),
    pair = nextPair(p),
    goals = goalsInOrder(p),
    floor = realFloor(p);
  const set = fn => {
    store.change(pp => void fn((pp.values ??= {})), null, true, false);
    stay(() => values(root, go));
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
    taps(
      label,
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
        stmt([...w.rows].sort((a, b) => b.w - a.w).map(r => [r.name, pct(r.w)])),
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
      h('strong', {}, `${cap(g.name)}: ${money(g.price)}${g.at === null ? '' : ` by ${g.by}`}`),
      ['price', 'date'].map(k => [h('div', { class: 'label' }, `The ${k}`), firm(k)])
    );
  };
  // After Done: what the taps changed (math/values.js valuesSaid), each line with the way to the screen that shows it.
  const order = rankedGoals(p).map(g => cap(g.name)),
    changed = valuesSaid(p, order).map(([say, to]) =>
      h(
        'p',
        {},
        say,
        ' ',
        btn('See it', () => go(to), 'ghost small')
      )
    ),
    home = btn('Back to Today', () => ((said = false), go('plan')), 'primary wide');
  // A part with nothing to sort yet says why, with one tap to it.
  const spent = floor.parts.filter(x => x.was > 0),
    split = noGroups(p),
    first = (say, label, to) => [h('p', { class: 'muted' }, say), btn(label, () => go(to), 'ghost small')];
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
        spent.length ? `${spent.filter(x => x.tag).length} of ${spent.length}` : 'needs your spending by group',
        spent.length
          ? h('ul', { class: 'list' }, spent.map(group))
          : first(split.say, split.label, `${split.to}?from=values`),
        floorCard(p, set)
      ),
      part(
        2,
        'How firm each goal is',
        goals.length ? `${goals.filter(g => v.goals?.[g.id]).length} of ${goals.length}` : 'no goal yet',
        goals.length
          ? h('ul', { class: 'list' }, goals.map(goal))
          : first('No goal with a cost and a date yet.', 'Add a goal', 'life')
      ),
      part(
        3,
        'Your ideal life right now',
        `${ideal.length} picked`,
        taps(
          'Your ideal life right now',
          IDEAL.map(([id, name]) => chip(name, null, ideal.includes(id), () => flip(id)))
        )
      ),
      matchCard(p),
      said
        ? h('section', { class: 'card', role: 'status' }, h('h2', {}, 'Kept. What your taps changed'), changed, home)
        : btn('Done', () => ((said = true), set(x => (x.done = true))), 'primary wide')
    )
  );
}
