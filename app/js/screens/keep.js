// SPDX-License-Identifier: AGPL-3.0-only
// Between sessions. On Statements: the money log (log a move with four taps; the balances follow) and the
// investments statement. On Today: "Here's where you're up to", with what changed since the last check-in. The
// numbers and words come from math/keep.js.
import { h, btn, chip, math } from '../ui.js?v=2290ca62';
import * as store from '../store.js?v=2290ca62';
import {
  places,
  spendFrom,
  logMove,
  unlog,
  moneyLog,
  investments,
  upTo,
  calendar,
  passes,
  premises,
} from '../math/keep.js?v=2290ca62';
import { tasksBy } from '../math/todo.js?v=2290ca62';
import { safeToSpend, coverFrom } from '../math/safe.js?v=2290ca62';
import { GROUPS } from '../math/actual.js?v=2290ca62';
import { terms } from '../terms.js?v=2290ca62';
import { eventsFold } from './events.js?v=2290ca62';
import { money, pct, dayMonth, localDay } from '../math/fmt.js?v=2290ca62';

const WHAT = [
  ['in', 'Money came in'],
  ['out', 'Money went out'],
  ['moved', 'I moved money'],
];
let draft = null;

// "Log a spend" (the Safe to spend tile, the Left this month card): open the money log on Statements, already on
// "What was it for?". Money usually leaves the hub, so it is picked; one tap changes it.
export function logSpend(p, go) {
  draft = { what: 'out', from: spendFrom(p), to: null, g: null, jump: true };
  go('statements');
}

// The money log: every move in one list, newest first. Logging one changes the balances of the places it names.
export function logCard(p, again, now = new Date()) {
  const log = moneyLog(p, now),
    all = places(p),
    d = (draft ??= { what: null, from: null, to: null, g: null });
  const pick = (key, list) =>
    h(
      'div',
      { class: 'chips wrap' },
      list.map(x =>
        chip(x.name, null, d[key] === x.id, () => {
          d[key] = x.id;
          again();
        })
      )
    );
  const amt = h('input', { type: 'text', inputmode: 'decimal', class: 'num', 'aria-label': 'How much' });
  const save = () => {
    const move = {
      amt: +amt.value.replace(/[$,\s]/g, ''),
      from: d.what === 'in' ? 'in' : d.from,
      to: d.what === 'out' ? 'out' : d.to,
      g: d.what === 'out' ? d.g : null,
    };
    if (!(move.amt > 0) || !move.from || !move.to) return;
    store.change(pp => logMove(pp, { ...move, at: localDay(now) }), 'Logged.');
    draft = null;
    again();
  };
  const card = h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Money log'),
    h(
      'p',
      { class: 'muted small' },
      `This month: ${money(log.in)} in, ${money(log.out)} out, ${money(log.moved)} moved.`
    ),
    h(
      'details',
      { class: 'math', open: d.what ? true : null },
      h('summary', {}, 'Log a move'),
      h(
        'div',
        { class: 'chips wrap' },
        WHAT.map(([k, l]) =>
          chip(l, null, d.what === k, () => {
            draft = { what: k, from: null, to: null, g: null };
            again();
          })
        )
      ),
      d.what && d.what !== 'in' ? [h('div', { class: 'label' }, 'From'), pick('from', all)] : null,
      d.what && d.what !== 'out' ? [h('div', { class: 'label' }, 'To'), pick('to', all)] : null,
      // Money that went out: one tap for what it was for, so it comes off that category's amount this month.
      d.what === 'out'
        ? [
            h('div', { class: 'label' }, 'What was it for?'),
            pick(
              'g',
              GROUPS.map(([id, name]) => ({ id, name }))
            ),
          ]
        : null,
      d.what
        ? h('div', { class: 'row' }, h('span', {}, 'How much? $'), amt, btn('Log it', save, 'primary small'))
        : null
    ),
    log.rows.length
      ? h(
          'ul',
          { class: 'list' },
          log.rows.slice(0, 20).map(r =>
            h(
              'li',
              {},
              h(
                'div',
                {},
                h('span', {}, r.text),
                h('small', { class: 'muted' }, [r.day, r.ev, r.note].filter(Boolean).join(' \u00b7 '))
              ),
              btn(
                'Undo',
                () => {
                  store.change(pp => unlog(pp, r.id), 'Taken back. Your balances are as they were.');
                  again();
                },
                'ghost small'
              )
            )
          )
        )
      : h(
          'p',
          { class: 'muted' },
          'Nothing logged yet. Log a move and the balances of both places follow, once they have an amount.'
        ),
    eventsFold(p, again, now)
  );
  // Arriving from "Log a spend": bring the log into view once, when the page is drawn.
  if (d.jump) {
    d.jump = false;
    requestAnimationFrame(() => card.scrollIntoView({ block: 'start' }));
  }
  return card;
}

// The investments statement: what is invested and where, what goes in, and the growth the plan assumes.
export function investCard(p) {
  const s = investments(p);
  if (!s) return null;
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Investments'),
    h(
      'ul',
      { class: 'list stmt' },
      s.rows.map(r => h('li', {}, h('span', {}, `${r.name} · ${pct(r.share)}`), h('strong', {}, money(r.bal)))),
      h('li', { class: 'total' }, h('span', {}, 'Invested'), h('strong', {}, money(s.total))),
      h('li', {}, h('span', {}, 'Going in each month'), h('strong', {}, money(s.going))),
      h('li', {}, h('span', {}, 'Expected to add this year, growth included'), h('strong', {}, money(s.year)))
    ),
    math(s.how)
  );
}

// On Today, for someone coming back: what is done, when the last check-in was, what changed since, and the two taps
// that keep the plan current.
export function upToCard(p, go, now = new Date()) {
  const u = upTo(p, now);
  return h(
    'details',
    { class: 'card fold' },
    h('summary', {}, 'Here\u2019s where you\u2019re up to'),
    h('p', {}, `${u.done} ${u.last}`),
    u.since ? h('p', {}, u.since) : null,
    h(
      'div',
      { class: 'row' },
      btn('Update balances', () => go('checkin'), u.due ? 'primary small' : 'ghost small'),
      btn('Log a move', () => go('statements'), 'ghost small')
    )
  );
}

// A thing to do that waits its turn: a tap opens what it means and its limits.
export const explain = t =>
  h('details', { class: 'math' }, h('summary', {}, t.title), h('p', { class: 'small' }, terms(t.why)));

// Everything open, by when: today, this week, this month, later. An empty group is left out.
export const tasksCard = (p, su, now = new Date()) =>
  h(
    'section',
    { class: 'card' },
    h('h2', {}, 'What to do, by when'),
    tasksBy(p, su, now)
      .filter(g => g.items.length)
      .map(g => [
        h('div', { class: 'label' }, g.name),
        h(
          'ul',
          { class: 'list' },
          g.items.map(t => h('li', {}, t.why ? explain(t) : t.title))
        ),
      ])
  );

// The cash flow calendar: the next five weeks of the account pay lands in. The next payday is one tap; the days
// home and debts are paid are assumed (and say so) until told.
export function calendarCard(p, go, again, now = new Date()) {
  const c = calendar(p, now);
  if (!c) return null;
  const date = iso => new Date(`${iso}T12:00:00Z`),
    wd = iso =>
      date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const next14 = [...Array(14)].map((_, i) => localDay(new Date(now.getTime() + i * 864e5)));
  const setDay = (key, iso) => {
    store.change(pp => (pp.a[key] = iso), `Next payday: ${dayMonth(date(iso))}`);
    again();
  };
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Cash flow calendar'),
    h('p', { class: 'muted small' }, `${c.hub}, the next five weeks. It has ${money(c.start)} today.`),
    c.asks.map(x => [
      h('div', { class: 'label' }, x.ask),
      h(
        'div',
        { class: 'chips wrap' },
        next14.map(d => chip(wd(d), null, false, () => setDay(x.key, d)))
      ),
    ]),
    h(
      'ul',
      { class: 'list stmt' },
      c.rows.map(r =>
        h(
          'li',
          {},
          h(
            'div',
            {},
            // An item on an assumed day is grey, and says so, until the person gives the day.
            h(
              'span',
              {},
              `${wd(r.date)}: `,
              r.items.map((i, n) => [
                n ? ', ' : '',
                h(
                  'span',
                  { class: i.assumed ? 'muted' : '' },
                  `${i.label} ${money(i.amt)}${i.assumed ? ' (assumed day)' : ''}`
                ),
              ])
            ),
            r.items.some(i => i.assumed)
              ? h('small', { class: 'muted' }, 'Grey: the day is assumed. Set it below.')
              : null
          ),
          h('strong', {}, money(r.bal))
        )
      )
    ),
    h('p', {}, c.line),
    h(
      'div',
      { class: 'row' },
      c.given.map(x =>
        btn(x.change, () => (store.change(pp => delete pp.a[x.key], null, true), again()), 'ghost small')
      ),
      btn('Day home is paid', () => go('q/rent_day?from=tasks'), 'ghost small'),
      btn('Day debts are paid', () => go('q/min_day?from=tasks'), 'ghost small')
    ),
    math(c.how)
  );
}

// On Money out: what is left in each category this month, and what happens when one goes over (math/safe.js).
// A category that went over shows the route and a button for each category it can be covered from.
export function leftCard(p, go, again, now = new Date()) {
  const s = safeToSpend(p, now);
  if (!s) return null;
  const cover = c => () => {
    store.change(pp => coverFrom(pp, c, now), 'Covered. Nothing on your plan moves.');
    again();
  };
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Left this month'),
    h('p', { class: 'muted small' }, `Safe to spend: ${s.value}. ${s.why ? `${s.why}. ` : ''}${s.sub}.`),
    h(
      'ul',
      { class: 'list' },
      s.rows.map(r =>
        h(
          'li',
          { class: r.over ? 'vs' : null },
          h('span', {}, r.line),
          r.over
            ? [
                h('small', { class: 'muted' }, r.route),
                h(
                  'div',
                  { class: 'chips wrap' },
                  r.covers.map(c => btn(c.label, cover(c), 'ghost small'))
                ),
              ]
            : null
        )
      )
    ),
    h('p', { class: 'small' }, s.holdLine),
    h(
      'div',
      { class: 'row wrap' },
      btn('Log a spend', () => logSpend(p, go), 'primary small'),
      btn('Bring in a bank file', () => go('actual'), 'ghost small')
    ),
    math(s.how)
  );
}

// On Money out: the budget pass by pass, Gut to Actual. The next pass has the button.
export function passCard(p, go) {
  const b = passes(p);
  return h(
    'section',
    { class: 'card' },
    h('h2', {}, 'Your budget, pass by pass'),
    h(
      'ol',
      { class: 'list' },
      b.rows.map((r, i) =>
        h(
          'li',
          {},
          h(
            'div',
            {},
            h('strong', {}, `${i + 1}. ${r.name}${r.value == null ? '' : `: ${money(r.value)}`}`),
            h('small', { class: 'muted' }, r.sub)
          ),
          i === b.at
            ? btn('Do this pass', () => go(r.to), 'primary small')
            : btn(r.done ? 'Redo' : 'Open', () => go(r.to), 'ghost small')
        )
      )
    ),
    b.line ? h('p', { class: 'muted small' }, b.line) : null,
    btn('Ways to budget: six looks at this month', () => go('deck/budget'), 'ghost small')
  );
}

// At the check-in: "Still true?" for the premises the plan stands on. One tap keeps an answer, one changes it.
// Once a year the list is the long one, with the new year's limits, and a button that closes the review.
let stillOpen = false;
export function stillCard(p, data, go, again, now = new Date()) {
  const s = premises(p, data, now),
    today = localDay(now),
    n = s.rows.length;
  if (!n && !s.yearly) return null;
  const keep = (fn, label) => {
    store.change(fn, label, true, false);
    again();
  };
  const count = n ? `${n} to confirm` : 'all confirmed';
  return h(
    'details',
    { class: 'card fold', open: stillOpen, ontoggle: e => (stillOpen = e.target.open) },
    h('summary', {}, s.yearly ? `Your yearly review for ${s.year}: ${count}` : `Still true? ${count}`),
    s.limits ? h('p', { class: 'muted small' }, s.limits) : null,
    h(
      'ul',
      { class: 'list' },
      s.rows.map(r =>
        h(
          'li',
          {},
          h('div', {}, h('strong', {}, r.label), h('small', {}, r.said)),
          h(
            'span',
            { class: 'row pair' },
            btn('Still true', () => keep(pp => ((pp.when ??= {})[r.key] = today)), 'primary small'),
            btn('Changed', () => go(`q/${r.key}?from=plan`), 'ghost small')
          )
        )
      )
    ),
    s.yearly && !n
      ? btn(`Done for ${s.year}`, () => keep(pp => (pp.yearly = s.year), 'Yearly review done'), 'primary')
      : null
  );
}
