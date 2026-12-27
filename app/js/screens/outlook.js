// SPDX-License-Identifier: AGPL-3.0-only
// Plan cards that look ahead: What if, the life view and the money-feeling check-in. Every number comes from
// math/outlook.js; this file lays them out. The charts are screens/charts.js.
import { h, btn, math } from '../ui.js?v=fdb502f6';
import * as store from '../store.js?v=fdb502f6';
import { terms } from '../terms.js?v=fdb502f6';
import { outlook, agesSay, fiMoved, pickedSay } from '../math/outlook.js?v=fdb502f6';
import { steps, answered, laterLevels } from '../flow.js?v=fdb502f6';
import { money, monthYear, addMonths, UNKNOWN } from '../math/fmt.js?v=fdb502f6';
import { appHome } from '../math/invite.js?v=fdb502f6';
import { isRetired } from '../math/income.js?v=fdb502f6';

const ageOf = fiAge => (fiAge ? `age ${Math.round(fiAge)}` : 'not in view');

// Today's plan next to a changed one: only the rows that matter, each as before \u2192 after.
export function compare(base, after, now = new Date()) {
  const row = (label, a, b, fmt) =>
    h('li', {}, h('span', {}, label), h('strong', {}, a === b ? fmt(a) : `${fmt(a)} \u2192 ${fmt(b)}`));
  const date = m => (m == null ? 'not in view' : monthYear(addMonths(now, m)));
  return h(
    'ul',
    { class: 'list stmt' },
    row(`Left over each month${base.back ? `, once pay is back in ${base.back}` : ''}`, base.left, after.left, money),
    base.heavyFree != null && base.heavyFree !== base.debtFree
      ? row('High-interest debt (8% and up) gone', base.heavyFree, after.heavyFree, date)
      : null,
    base.debtFree != null || after.debtFree != null
      ? row(
          base.heavyFree != null && base.heavyFree !== base.debtFree ? 'All debt gone' : 'Debt free',
          base.debtFree,
          after.debtFree,
          date
        )
      : null,
    // Already retired: no age to compare.
    base.retired
      ? null
      : [
          h(
            'li',
            {},
            h('span', {}, 'Work optional, following your plan'),
            h('strong', {}, agesSay(base.planAge, after.planAge))
          ),
          h(
            'li',
            {},
            h('span', {}, 'Work optional, at today\u2019s pace'),
            h('strong', {}, agesSay(base.fiAge, after.fiAge))
          ),
        ],
    base.stop === after.stop || base.retired
      ? null
      : h('li', {}, h('span', {}, 'To stop at the age you picked'), h('strong', {}, pickedSay(after))),
    row('Retirement number', base.fi, after.fi, v => (v == null ? UNKNOWN : v ? money(v) : 'none, income covers it')),
    fiMoved(base, after) ? h('li', {}, h('small', { class: 'muted' }, fiMoved(base, after))) : null
  );
}

// Each move's date, one tap into Google Calendar (all day, with the why).
export function calLink(m, here = location.href) {
  if (!m.date) return null;
  const d = x => x.toISOString().slice(0, 10).replace(/-/g, ''),
    end = new Date(m.date.getTime() + 864e5);
  const details = `${m.why}\n\n${appHome(here)}`;
  const url =
    'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    `&text=${encodeURIComponent(m.title)}&dates=${d(m.date)}/${d(end)}&details=${encodeURIComponent(details)}`;
  return h('a', { class: 'btn ghost small', href: url, target: '_blank', rel: 'noopener' }, 'Add to calendar');
}

// The levels after onboarding, on the plan: the first one with questions still open, with what each question
// changes. Level 2 sharpens the plan; Level 3 is pay and taxes. When all are done, the answers can be changed.
const BASE = 'slam_l2_base';
// slim: one row with one button (Today).
export function sharpenCard(p, data, go, now = new Date(), slim = false) {
  const levels = laterLevels(data).map(level => {
    const list = steps(p, data, level);
    return {
      level,
      list,
      open: list.filter(s => !answered(s, p)),
      title: data.rounds.find(r => r.level === level)?.title,
    };
  });
  const cur = levels.find(l => l.open.length);
  const begin = key => {
    try {
      sessionStorage.setItem(BASE, JSON.stringify(outlook(p, now)));
    } catch {
      /* fine without the before/after */
    }
    go(`q/${key}?from=l2`);
  };
  if (!cur && slim) return null;
  if (!cur) {
    const all = levels.flatMap(l => l.list).filter(s => !['goal_kind', 'state'].includes(s.q.if?.[0]));
    return h(
      'details',
      { class: 'card l2' },
      h(
        'summary',
        {},
        h('strong', {}, 'Your plan is sharpened \u25b8'),
        h('small', { class: 'muted' }, 'Change an answer')
      ),
      h(
        'div',
        { class: 'chips wrap' },
        all.map(s => btn(s.ask, () => go(`q/${s.key}?from=plan`), 'ghost small'))
      )
    );
  }
  const done = cur.list.length - cur.open.length,
    count = cur.open.length === 1 ? 'One quick question' : `${cur.open.length} quick questions`;
  if (slim)
    return h(
      'section',
      { class: 'card slim' },
      h(
        'div',
        {},
        h('strong', {}, `Level ${cur.level}: ${cur.title}`),
        h('small', { class: 'muted' }, `${count}. Each one makes a date or number more true to you.`)
      ),
      btn(done ? 'Keep going' : 'Start', () => begin(cur.open[0].key), 'ghost small')
    );
  return h(
    'section',
    { class: 'card l2' },
    h('div', { class: 'label' }, `Level ${cur.level} \u00b7 ${done} of ${cur.list.length} done`),
    h('h2', {}, cur.title),
    h('p', { class: 'muted small' }, `${count}. Each one makes a date or number more true to you.`),
    h(
      'ol',
      { class: 'l2list' },
      cur.open
        .slice(0, 3)
        .map(s => h('li', {}, h('span', {}, s.ask), h('small', { class: 'muted' }, `Sharpens: ${s.q.moves}`)))
    ),
    btn(done ? 'Keep going' : 'Start', () => begin(cur.open[0].key), 'primary wide')
  );
}

// After the last Level 2 answer: what changed, in one line.
export function sharpened(p, now = new Date()) {
  let before = null;
  try {
    before = JSON.parse(sessionStorage.getItem(BASE));
    sessionStorage.removeItem(BASE);
  } catch {
    /* no before */
  }
  const after = outlook(p, now),
    bits = [];
  if (before && Math.round(before.planAge ?? 0) !== Math.round(after.planAge ?? 0))
    bits.push(`work optional ${ageOf(before.planAge)} → ${ageOf(after.planAge)}`);
  if (before && before.left !== after.left) bits.push(`left over ${money(before.left)} → ${money(after.left)}`);
  return `Your plan is sharper${bits.length ? `: ${bits.join(', ')}` : ''}.`;
}

// Life ahead: the changes saved into the plan (a kid, a break, a move). Each covers its own stretch of months and
// is counted in the forecast. Added from the What if tab. again: draws the page anew, so Remove leaves you on it.
export function lifeCard(p, go, again) {
  const list = p.stretches ?? [];
  const remove = s => () => {
    store.change(pp => {
      pp.stretches = (pp.stretches ?? []).filter(x => x.id !== s.id);
    }, `Removed from your plan: ${s.title}`);
    again();
  };
  const starts = s => monthYear(new Date(`${s.start}-15T12:00:00`));
  return h(
    'section',
    { class: 'card' },
    h('div', { class: 'label' }, 'Life ahead'),
    list.length
      ? h(
          'ul',
          { class: 'list' },
          list.map(s =>
            h(
              'li',
              { class: 'skill' },
              h(
                'div',
                {},
                h('strong', {}, s.title),
                h('small', { class: 'muted' }, `From ${starts(s)}. Counted in your dates.`)
              ),
              btn('Remove', remove(s), 'ghost small')
            )
          )
        )
      : h(
          'p',
          { class: 'muted small' },
          isRetired(p)
            ? 'A move, a car, a big one-time cost: try one, then add it so your plan counts it.'
            : 'A kid, a move, time off: try one, then add it so your dates count it.'
        ),
    btn(list.length ? 'Add another' : 'Try a life change', () => go('sims'), 'ghost small')
  );
}
