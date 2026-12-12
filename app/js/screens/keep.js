// SPDX-License-Identifier: AGPL-3.0-only
// Between sessions. On Statements: the money log (log a move with four taps; the balances follow) and the
// investments statement. On Today: "Here's where you're up to", with what changed since the last check-in. The numbers and words come from math/keep.js.
import { h, btn, chip, math } from '../ui.js?v=532d91e9';
import * as store from '../store.js?v=532d91e9';
import { places, logMove, unlog, moneyLog, investments, upTo } from '../math/keep.js?v=532d91e9';
import { money, pct } from '../math/fmt.js?v=532d91e9';

const WHAT = [
  ['in', 'Money came in'],
  ['out', 'Money went out'],
  ['moved', 'I moved money'],
];
let draft = null;

// The money log: every move in one list, newest first. Logging one changes the balances of the places it names.
export function logCard(p, again, now = new Date()) {
  const log = moneyLog(p, now),
    all = places(p),
    d = (draft ??= { what: null, from: null, to: null });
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
    };
    if (!(move.amt > 0) || !move.from || !move.to) return;
    store.change(
      pp => logMove(pp, { ...move, at: now.toISOString().slice(0, 10) }),
      'Logged. Your balances are updated.'
    );
    draft = null;
    again();
  };
  return h(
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
            draft = { what: k, from: null, to: null };
            again();
          })
        )
      ),
      d.what && d.what !== 'in' ? [h('div', { class: 'label' }, 'From'), pick('from', all)] : null,
      d.what && d.what !== 'out' ? [h('div', { class: 'label' }, 'To'), pick('to', all)] : null,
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
              h('div', {}, h('span', {}, r.text), h('small', { class: 'muted' }, r.at)),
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
      : h('p', { class: 'muted' }, 'Nothing logged yet. Log a move and the balances of both places follow.')
  );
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
    'section',
    { class: 'card slim upto' },
    h(
      'div',
      {},
      h('div', { class: 'label' }, 'Here\u2019s where you\u2019re up to'),
      h('span', {}, `${u.done} ${u.last}`),
      u.since ? h('small', {}, u.since) : null
    ),
    h(
      'div',
      { class: 'row' },
      btn('Update balances', () => go('checkin'), u.due ? 'primary small' : 'ghost small'),
      btn('Log a move', () => go('statements'), 'ghost small')
    )
  );
}
