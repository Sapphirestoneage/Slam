// SPDX-License-Identifier: AGPL-3.0-only
// The wrap-up: what a person and a coach read together at the end of the work, or at a year. Then and now from the
// first check-in to today, how money feels then and now, the money found next to what the coaching cost, what is
// going right, and the next three things to do. Also what is still missing for a full wrap-up, and the two messages
// a coach sends after: a few words about the work, and an introduction.
import { snapshot, feelCheck } from '../plan/outlook.js?v=7736e8d6';
import { thingsToDo, keepDoing } from '../today/todo.js?v=7736e8d6';
import { found } from '../money/found.js?v=7736e8d6';
import { worthOf } from '../today/worth.js?v=7736e8d6';
import { money, monthYear, dayYear } from '../core/fmt.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

const signed = v => (Math.round(v) === 0 ? 'no change' : `${v > 0 ? '+' : '-'}${money(Math.abs(v))}`);

/** @param {Plan} p */
export function finish(p, now = new Date()) {
  const first = /** @type {any} */ ((p.history ?? [])[0] ?? null),
    last = snapshot(p, now),
    f = found(p),
    feel = feelCheck(p, now);
  const row = (label, then, to) =>
    then == null || to == null ? null : { label, then: money(then), now: money(to), moved: signed(to - then) };
  const rows = first
    ? [
        row('Net worth', first.nw, last.nw),
        row('What you owe', first.owe, last.owe),
        row('Cash', first.cash, last.cash),
        row('Invested', first.inv, last.inv),
      ].filter(Boolean)
    : [];
  const since = first ? monthYear(new Date(`${first.at}T12:00:00`)) : null,
    months = first ? Math.max(0, Math.round((now.getTime() - new Date(first.at).getTime()) / 864e5 / 30.44)) : 0;
  const missing = [
    first ? null : { what: 'A starting line', why: 'The first monthly check-in sets it.', to: 'checkin' },
    feel.to
      ? null
      : { what: 'How money feels', why: 'One tap, asked again later to see the change.', to: 'q/feel?from=plan' },
    f.rows.length ? null : { what: 'Money found', why: 'Mark a thing to do Done, or add a line below.', to: null },
  ].filter(Boolean);
  return {
    since,
    months,
    lead: !first
      ? 'The wrap-up fills in as the work goes on. Here is what it has so far.'
      : `${since} to ${monthYear(now)}: ` + // a line with no amount yet: the bar at the top of the page names it
        (last.nw == null
          ? 'net worth waits for an amount.'
          : first.nw == null
            ? `net worth is ${money(last.nw)} now. It was not known at the start.`
            : `net worth ${signed(last.nw - first.nw)}.`),
    rows,
    feel: feel.to ? { from: feel.from, to: feel.to, moved: !!feel.moved } : null,
    found: f,
    keep: keepDoing(p, now),
    next: thingsToDo(p, now)
      .slice(0, 3)
      .map(m => ({ title: m.title, when: m.when, worth: worthOf(p, m, now)?.line ?? null })),
    missing,
    finished: p.finished ? dayYear(p.finished) : null,
  };
}

// The two messages a coach sends after the wrap-up. No numbers go in them: the person adds their own.
export const askWords = () => ({
  story:
    'We just wrapped up, and I would love a few words from you about it. Three quick questions:\n' +
    '1. What was money like for you before we started?\n' +
    '2. What changed?\n' +
    '3. Who would you tell to do this?\n' +
    'Two or three sentences is plenty. Thank you!',
  refer:
    'One more thing. Is there one person you know who is stressed about money? ' +
    'A first call with me is free. If someone comes to mind, I would love an introduction.',
});
