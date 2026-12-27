// SPDX-License-Identifier: AGPL-3.0-only
// The life view (ticket 24): the same milestones three ways. Timeline: one line from today forward, by year and
// age. List: each with Can, Want and the gap, and where the goals are ranked. Road: the nine steps with "you are
// here". It opens on the view last picked. The math is js/math/life.js.
import { h, btn, chip } from '../ui.js?v=65040bb3';
import * as store from '../store.js?v=65040bb3';
import { milestones, lifeMarks, rankedGoals, rankCost, wantTaps, VIEWS, CAN_NOTE } from '../math/life.js?v=65040bb3';
import { pathView } from '../math/today.js?v=65040bb3';
import { road } from './road.js?v=65040bb3';
import { reorder } from './jobs.js?v=65040bb3';

const setLife = (change, label) =>
  store.change(pp => {
    change((pp.life ??= {}));
  }, label);

export function lifeView(p, go, again) {
  const now = new Date(),
    list = milestones(p, now),
    view = VIEWS.includes(p.life?.view) ? p.life.view : VIEWS[0];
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
  // Picking a Want date: all taps, or a month.
  const want = m => {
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
      : h('li', { class: `ms ${m.kind}` }, h('strong', {}, m.label), dates(m), gap(m), want(m));

  const timeline = () => {
    // The life changes in the plan stand between the milestones, in the month they start.
    const all = [...list, ...lifeMarks(p, now)].sort((a, b) => (a.can ?? Infinity) - (b.can ?? Infinity)),
      years = [...new Set(all.map(m => m.year))];
    const line = h(
      'ol',
      { class: 'tline' },
      years.map(y => {
        const here = all.filter(m => m.year === y),
          age = here[0].age;
        return h(
          'li',
          {},
          h('div', { class: 'label' }, y == null ? 'Not in view yet' : `${y}${age == null ? '' : ` · age ${age}`}`),
          h('ul', { class: 'list' }, here.map(item))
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
          cost.textContent = rankCost(p, ids, now) || 'Same order as before.';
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
    List: () => [ranking(), h('ul', { class: 'list' }, list.map(item))],
    Road: () => [
      road(pathView(p, now), () => go('path')),
      h('ul', { class: 'list' }, list.filter(m => m.kind === 'road').map(item)),
    ],
  }[view]();
  return h(
    'section',
    { class: 'card lifeview' },
    h(
      'div',
      { class: 'seg', role: 'tablist', 'aria-label': 'Three views of the same milestones' },
      VIEWS.map(v =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            class: v === view ? 'on' : '',
            'aria-selected': String(v === view),
            onclick: pickView(v),
          },
          v
        )
      )
    ),
    list.length ? body : h('p', { class: 'muted' }, 'Your milestones show here once your numbers are in.'),
    list.length ? h('p', { class: 'muted small cannote' }, CAN_NOTE) : null
  );
}
