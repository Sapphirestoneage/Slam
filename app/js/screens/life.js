// SPDX-License-Identifier: AGPL-3.0-only
// The life view (ticket 24): the same milestones three ways. Timeline: one line from today forward, by year and
// age. List: each with Can, Want and the gap, and where the goals are ranked. Steps: the nine steps with "you are
// here". It opens on the view last picked. The math is js/math/life.js.
import { h, chip, btn, math, status, loadBeats } from '../ui.js?v=2290ca62';
import * as store from '../store.js?v=2290ca62';
import {
  milestones,
  lifeMarks,
  rankedGoals,
  rankCost,
  noDates,
  wantTaps,
  VIEWS,
  CAN_NOTE,
} from '../math/life.js?v=2290ca62';
import { realLife, BUMPS } from '../math/heartbeat.js?v=2290ca62';
import { pathView } from '../math/today.js?v=2290ca62';
import { road } from './road.js?v=2290ca62';
import { reorder } from './jobs.js?v=2290ca62';
import { askAge } from './later-top.js?v=2290ca62';

const setLife = (change, label) =>
  store.change(pp => {
    change((pp.life ??= {}));
  }, label);

// The typical bumps by age (data/heartbeat.json), once loaded.
let bumps = null;
const seg = (label, names, on, pick) =>
  h(
    'div',
    { class: 'seg', role: 'tablist', 'aria-label': label },
    names.map(v =>
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          class: v === on ? 'on' : '',
          'aria-selected': String(v === on),
          onclick: pick(v),
        },
        v
      )
    )
  );

export function lifeView(p, go, again) {
  const now = new Date(),
    list = milestones(p, now),
    // The life changes in the plan stand between the milestones, in the month they start.
    dated = [...list, ...lifeMarks(p, now)].sort((a, b) => (a.can ?? Infinity) - (b.can ?? Infinity)),
    // Plans saved before Dec 27 2026 call the third view Road.
    was = p.life?.view === 'Road' ? 'Steps' : p.life?.view,
    view = VIEWS.includes(was) ? was : VIEWS[0];
  const pickView = v => () => {
    setLife(l => (l.view = v), null);
    again();
  };
  // One milestone: its two dates side by side, then the gap and the one change that closes it most.
  const dates = m =>
    h(
      'div',
      { class: 'canwant' },
      h('span', {}, h('small', { class: 'muted' }, 'Can'), h('strong', {}, m.canText)),
      m.wantText ? h('span', {}, h('small', { class: 'muted' }, 'Want'), h('strong', {}, m.wantText)) : null
    );
  const gap = m => (m.gapLine ? h('p', { class: 'gap' }, m.gapLine, ' ', h('span', { class: 'muted' }, m.fix)) : null);
  // Picking a Want date: all taps, or a month. When work is optional is a question of its own: it opens here.
  const want = m => {
    if (m.id === 'fi') {
      const box = h('div', {}),
        fill = e => e.target.open && askAge(box, again);
      return h(
        'details',
        { class: 'math', ontoggle: fill },
        h('summary', {}, m.wantText ? 'Change when you want it' : 'When do you want it?'),
        box
      );
    }
    const set = v => () => {
      setLife(l => ((l.wants ??= {})[m.id] = v), `When you want it: ${m.label}`);
      again();
    };
    const month = h('input', { type: 'month', class: 'num', 'aria-label': `Pick a month for: ${m.label}` });
    month.onchange = () => month.value && set(month.value)();
    if (/^\d{4}-\d\d$/.test(m.pick ?? '')) month.value = m.pick;
    return h(
      'details',
      { class: 'math' },
      h('summary', {}, m.wantText ? 'Change when you want it' : 'When do you want it?'),
      h(
        'div',
        { class: 'chips wrap' },
        wantTaps(p).map(([v, label]) => chip(label, null, m.pick === v, set(v))),
        h('label', { class: 'field' }, h('span', {}, 'Or pick a month'), month)
      )
    );
  };
  const item = m =>
    m.kind === 'life'
      ? h('li', { class: 'ms' }, h('strong', {}, `${m.canText}: ${m.label}`), h('small', { class: 'muted' }, m.note))
      : h(
          'li',
          { class: `ms ${m.kind}` },
          h('strong', {}, m.label),
          m.note ? h('small', { class: 'muted' }, m.note) : null,
          ...[dates, leaves, gap, want].map(part => part(m))
        );

  // Smooth: the milestones alone. Real life: also what the smooth line leaves out (math/heartbeat.js). A picture
  // only, until the person asks for the bumps to count: then they are one life change, like any other.
  const real = !!p.life?.real,
    rl = real && bumps ? realLife(p, bumps, now) : null,
    // A saved life change stands on the line in both views (lifeMarks), so its beat is not drawn a second time.
    // What a goal takes from savings stands on that goal's own line.
    beats = (rl?.beats ?? []).filter(b => !['change', 'spend'].includes(b.kind)),
    leaves = m => {
      const b = rl?.beats.find(x => x.kind === 'spend' && x.id === m.id);
      return b ? h('p', { class: 'muted small' }, `${b.text}, in ${b.when}`) : null;
    };
  if (real && !bumps) loadBeats().then(d => ((bumps = d.bumps), again()));
  const count = () => {
    store.change(pp => void (pp.stretches ??= []).push(rl.change), 'Typical bumps count in your plan');
    again();
  };
  const uncount = () => {
    store.change(
      pp => void (pp.stretches = (pp.stretches ?? []).filter(s => s.id !== BUMPS)),
      'Typical bumps no longer count in your plan'
    );
    again();
  };
  const beat = b =>
    h('li', { class: `ms beat ${b.kind}` }, h('strong', {}, b.label), ' ', b.text, b.guess ? status('guess') : null);
  const readout = () =>
    rl
      ? h(
          'div',
          { class: 'gap', role: 'status' },
          h('p', {}, rl.say),
          math(rl.how),
          rl.counted
            ? [
                h('p', { class: 'muted small' }, 'These bumps count in your plan.'),
                btn('Take them off', uncount, 'ghost small'),
              ]
            : rl.month > 0
              ? btn(rl.ask, count, 'ghost small')
              : null
        )
      : null;
  const timeline = () => {
    const all = dated.filter(m => !rl || m.id !== BUMPS),
      years = [...new Set([...all, ...beats].map(m => m.year))].sort((a, b) => (a ?? 9999) - (b ?? 9999));
    const line = h(
      'ol',
      { class: 'tline' },
      years.map(y => {
        const here = all.filter(m => m.year === y),
          mine = beats.filter(b => b.year === y),
          age = (here[0] ?? mine[0]).age;
        return h(
          'li',
          {},
          h('div', { class: 'label' }, y == null ? 'Not in view yet' : `${y}${age == null ? '' : ` · age ${age}`}`),
          h('ul', { class: 'list' }, here.map(item), mine.map(beat))
        );
      })
    );
    return [line, btn('Place time off on this line', () => go('sims/break'), 'ghost small')];
  };
  // Ranking the goals: drag, or the arrows. Each move says at once what it costs the others.
  const ranking = () => {
    const goals = rankedGoals(p, now);
    if (goals.length < 2) return null;
    const cost = h('p', { class: 'muted small', role: 'status' }, 'The goal at the top gets spare money first.');
    let order = goals.map(g => g.id);
    const box = h('details', { class: 'card fold' }, h('summary', {}, 'Rank your goals'));
    box.append(
      cost,
      reorder(
        goals,
        g => `${g.name[0].toUpperCase()}${g.name.slice(1)}`,
        ids => {
          order = ids;
          cost.textContent = rankCost(p, ids, now) || 'No date moves with this order.';
        },
        () => {
          setLife(l => (l.rank = order), 'Your goals are ranked');
          again();
        },
        'Number 1 gets spare money first.'
      )
    );
    return box;
  };
  const body = {
    Timeline: timeline,
    List: () => [ranking(), h('ul', { class: 'list' }, dated.map(item))],
    Steps: () => [
      road(pathView(p, now), () => go('path')),
      h('ul', { class: 'list' }, list.filter(m => m.kind === 'road').map(item)),
    ],
  }[view]();
  return h(
    'section',
    { class: 'card lifeview' },
    seg('Three views of the same milestones', VIEWS, view, pickView),
    view === 'Timeline'
      ? seg(
          'The life line, smooth or as real life',
          ['Smooth', 'Real life'],
          real ? 'Real life' : 'Smooth',
          v => () => {
            setLife(l => (l.real = v === 'Real life'), null);
            again();
          }
        )
      : null,
    view === 'Timeline' ? readout() : null,
    list.length || (view === 'Timeline' && beats.length) ? body : h('p', { class: 'muted' }, noDates(p)),
    list.length ? h('p', { class: 'muted small cannote' }, CAN_NOTE) : null
  );
}
