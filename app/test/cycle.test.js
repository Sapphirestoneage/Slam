// SPDX-License-Identifier: AGPL-3.0-only
// The client cycle (docs/CLIENT-CYCLE.md): a dollar tag on things to do, guesses and papers; money found next to
// what the coaching cost; the stage of a client from the plan itself; one shape for every session; the wrap-up.
// Made-up people only. The dollar figures here are worked out by hand in the comments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { worthOf, topByDollars, rides, keyOf, gatherWorth } from '../js/math/today/worth.js';
import { found, foundFrom, foundBy } from '../js/math/money/found.js';
import { stageOf, byQuiet, STAGES } from '../js/math/people/stage.js';
import { askNext, checklist, startSession, endSession, recap, SHAPES, SESSION1 } from '../js/math/people/coach.js';
import { finish, askWords } from '../js/math/people/finish.js';
import { gather } from '../js/math/docs/gather.js';
import { candidates } from '../js/math/today/moves.js';
import { sized } from '../js/math/today/todo.js';
import { snapshot } from '../js/math/plan/outlook.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')),
  NOW = new Date('2026-12-26T12:00:00Z');
// "cards": 28, paid $2,150 every two weeks ($55,900 a year), gets part of the match, cards at 26% and 29%.
const cards = () => structuredClone(CLIENTS.find(c => c.id === 'cards').plan);
const moves = p => candidates(p, NOW).map(m => sized(m, NOW));
const move = (p, id) => moves(p).find(m => m.id === id);

test('a thing to do says what it is worth: a year, what it protects, or what a year of it grows to', () => {
  const p = cards();
  // Some of the match is there, so only the rest is missing: $55,900 a year x 2.4% = $1,341.60 a year (a whole common
  // match would be 3%, $1,677). One hour of work, so $1,342 for the hour. Marked an estimate.
  const match = worthOf(p, move(p, 'match'), NOW);
  assert.deepEqual([match.v, match.per, match.perHour, match.est], [1342, 'year', 1342, true]);
  assert.equal(match.line, 'About $1,342 a year');
  // The 29% card: $2,300 x 29% = $667 of interest a year. A big thing: no "for the hour".
  const heavy = worthOf(p, move(p, 'heavy'));
  assert.deepEqual([heavy.v, heavy.per, heavy.perHour], [667, 'year', undefined]);
  // The emergency fund protects its own amount, and is never counted as money that comes in.
  const big = worthOf(p, move(p, 'bige'));
  assert.equal(big.per, 'protects');
  assert.match(big.line, /^Protects \$22,870$/);
  // Investing: a year of it ($875 x 12) left at 7%. It starts in December 2029, once the card is paid and the emergency
  // fund is full: 65 - 28 = 37 years, less those 3, is 34.
  const inv = worthOf(p, move(p, 'invest'), NOW);
  assert.equal(inv.per, 'later');
  assert.equal(inv.v, Math.round(875 * 12 * 1.07 ** 34));
  assert.match(inv.line, /by 65$/);
});

test('a thing with no honest figure gets no tag, and a match already partly known gets no made-up one', () => {
  const p = cards();
  assert.equal(worthOf(p, { id: 'health', title: 'Get health coverage' }), null);
  assert.equal(worthOf(p, { id: 'autopay', title: 'Put every minimum on autopay' }), null);
  p.a.match_amt = 100; // what the job adds now is known; the part still missing is not
  assert.equal(worthOf(p, { id: 'match', title: 'Raise your 401(k) to the full match' }), null);
});

test('the top by dollars list holds only money that comes in or is saved, most first', () => {
  const p = cards(),
    top = topByDollars(p, moves(p));
  assert.deepEqual(
    top.map(m => [m.id, m.worth.v]),
    [
      ['match', 1342], // $55,900 x 2.4%
      ['heavy', 667], // $2,300 x 29%
    ]
  );
});

test('the dollars that ride on a guess: 25% lower and 25% higher', () => {
  const p = cards();
  p.st = { spend_food: 'guess', spend_bills: 'guess' };
  p.accounts[1].st = { bal: 'guess' };
  // Food is $650 a month: 25% is $162.50, x 12 = $1,950 a year. Bills $280: $70 x 12 = $840.
  assert.deepEqual(rides(p, 'spend_food'), { v: 1950, per: 'year', line: 'Up to $1,950 a year rides on it' });
  assert.equal(rides(p, 'spend_bills').v, 840);
  // A balance of $900: 25% is $225, once.
  assert.deepEqual(rides(p, `accounts:${p.accounts[1].id}`), { v: 225, per: 'once', line: 'Up to $225 rides on it' });
  assert.equal(rides(p, 'age'), null); // an exact answer: nothing rides on it
  assert.equal(keyOf('q/spend_food?from=call'), 'spend_food');
  assert.equal(keyOf('q/debts?from=gather&open=c1'), 'debts:c1');
  assert.equal(keyOf('plan'), null);
});

test('on a call, guesses to firm up come most dollars first; open questions keep the order of the talk', () => {
  const p = cards();
  p.st = { spend_bills: 'guess', spend_food: 'guess' };
  const asks = askNext(p, data, NOW, 8),
    firm = asks.filter(x => /guess/i.test(x.why));
  assert.equal(asks[0].why, 'Not answered yet');
  assert.deepEqual(
    firm.map(x => x.worth.v),
    [1950, 840]
  );
});

test('what to gather: the paper the most dollars ride on comes first', () => {
  const p = cards();
  p.st = { spend_bills: 'guess', spend_food: 'guess' };
  const list = gatherWorth(p, gather(p).items);
  // The bank statement makes both spending guesses exact: $1,950 + $840 = $2,790 a year. The match: $1,342. A balance
  // nobody confirmed is a guess too, 25% of it: $21,000 is $5,250, $7,400 is $1,850, $2,300 is $575, $1,800 is $450 and
  // $900 is $225, once.
  assert.deepEqual(
    list.filter(i => i.tag).map(i => [i.id, i.tag.v]),
    [
      ['debt:d-student-21000', 5250],
      ['bank', 2790],
      ['debt:d-card-7400', 1850],
      ['match', 1342],
      ['debt:d-card-2300', 575],
      ['acct:a-checking-1800', 450],
      ['acct:a-savings-900', 225],
    ]
  );
  assert.equal(list.length, gather(p).items.length); // nothing is dropped
});

test('money found: a finished thing adds its dollars, and the total sits next to what the coaching cost', () => {
  const p = cards();
  const row = foundFrom(p, move(p, 'match'), NOW);
  assert.deepEqual([row.id, row.v, row.per, row.est, row.at], ['match', 1342, 'year', true, '2026-12-26']);
  assert.equal(foundFrom(p, move(p, 'bige'), NOW), null); // what only protects money is not money found
  assert.equal(found(p).rows.length, 0);
  assert.match(found(p).line, /^Nothing is listed yet/);
  p.found = [row, foundBy('bonus', 300, NOW)];
  p.fee = 500;
  const f = found(p);
  // $300 once + $1,342 a year = $1,642 in the first year: 3.3 times a $500 fee (3.284, to one place).
  assert.deepEqual([f.once, f.year, f.first, f.fee, f.times], [300, 1342, 1642, 500, 3.3]);
  assert.equal(f.rows[0].amount, '$1,342 a year (about)');
  assert.match(
    f.line,
    /^About \$1,642 found in the first year, and about \$1,342 of it comes back every year\. The coaching cost \$500\.$/
  );
});

test('the stage of a client comes from the plan itself', () => {
  assert.equal(STAGES.length, 7);
  const none = stageOf({ a: {} }, data, NOW);
  assert.deepEqual([none.id, none.n, none.shape, none.open.to], ['invited', 1, 'setup', 'call']);
  const p = cards(),
    rough = stageOf(p, data, NOW, { updated: '2026-12-20T12:00:00Z' });
  assert.deepEqual([rough.id, rough.shape, rough.quiet, rough.quietLine], ['rough', 'sharpen', 6, 'Quiet for 6 days']);
  assert.match(rough.open.line, /not answered$/);
  // Something was done: the stage is Acting, whatever is still rough.
  p.done = { match: 'done' };
  assert.equal(stageOf(p, data, NOW).id, 'acting');
  // Acting with two check-ins behind it (three snapshots).
  p.history = ['2026-10-01', '2026-11-01', '2026-12-01'].map(at => ({ ...snapshot(p, NOW), at }));
  assert.equal(stageOf(p, data, NOW).id, 'keeping');
  // A year after the first snapshot, the session that fits is the year review.
  p.history[0].at = '2025-12-01';
  assert.equal(stageOf(p, data, NOW).shape, 'year');
  p.finished = '2026-12-26';
  const done = stageOf(p, data, NOW);
  assert.deepEqual([done.id, done.open], ['finished', null]);
});

test('the list of clients: the one quiet the longest first, the finished last', () => {
  const rows = [
    { id: 'a', stage: { id: 'acting', quiet: 2 } },
    { id: 'b', stage: { id: 'finished', quiet: 90 } },
    { id: 'c', stage: { id: 'rough', quiet: 20 } },
  ];
  assert.deepEqual(
    byQuiet(rows).map(r => r.id),
    ['c', 'a', 'b']
  );
});

test('every session has a shape: its own checklist, numbered, and kept when it ends', () => {
  for (const [, [name, items]] of Object.entries(SHAPES)) {
    assert.ok(name.length > 5 && items.length >= 4 && items.length <= 5);
    assert.ok(items.every(([id, title, to]) => id && title && to));
  }
  assert.equal(SHAPES.setup[1], SESSION1);
  const p = cards();
  // A checklist started before shapes existed has no kind: it is the money setup day.
  p.session = { n: 1, at: '2026-12-01', done: {} };
  assert.deepEqual([checklist(p, data, NOW).kind, checklist(p, data, NOW).items.length], ['setup', 5]);
  p.sessions = [{ n: 1, kind: 'setup', at: '2026-12-01', ended: '2026-12-01', did: 5, of: 5 }];
  p.session = startSession(p, 'month', NOW);
  assert.deepEqual(p.session, { n: 2, kind: 'month', at: '2026-12-26', done: {} });
  const c = checklist(p, data, NOW);
  assert.equal(c.name, 'Monthly money date');
  assert.deepEqual(
    c.items.map(i => [i.id, i.done]),
    [
      ['checkin', false],
      ['moved', false],
      ['next', false],
      ['found', false],
    ]
  );
  // Money found during this session ticks its line by itself; a hand tick counts too.
  p.found = [foundBy('cut', 50, NOW)];
  p.session.done.next = true;
  assert.equal(checklist(p, data, NOW).n, 2);
  const ended = endSession(p, data, NOW);
  assert.deepEqual(ended.at(-1), { n: 2, kind: 'month', at: '2026-12-26', ended: '2026-12-26', did: 2, of: 4 });
  assert.equal(startSession(p, 'nothing', NOW).kind, 'setup'); // a kind that does not exist falls back
});

test('the wrap-up: then and now, the money found, what comes next, and what is still missing', () => {
  const p = cards();
  const empty = finish(p, NOW);
  assert.equal(empty.rows.length, 0);
  assert.deepEqual(
    empty.missing.map(m => m.what),
    ['A starting line', 'How money feels', 'Money found']
  );
  // Six months ago net worth was $2,000 lower and $1,500 more was owed.
  const then = snapshot(p, new Date('2026-06-26T12:00:00Z'));
  p.history = [{ ...then, nw: then.nw - 2000, owe: then.owe + 1500 }];
  p.found = [foundBy('bonus', 300, NOW)];
  p.feels = [
    { at: '2026-06-26', v: 2 },
    { at: '2026-12-20', v: 4 },
  ];
  const f = finish(p, NOW);
  assert.equal(f.months, 6);
  assert.match(f.lead, /^Jun 2026 to Dec 2026: net worth \+\$2,000\.$/);
  assert.deepEqual(
    f.rows.slice(0, 2).map(r => [r.label, r.moved]),
    [
      ['Net worth', '+$2,000'],
      ['What you owe', '-$1,500'],
    ]
  );
  assert.deepEqual(f.feel, { from: 'Worried', to: 'Okay', moved: true });
  assert.equal(f.found.first, 300);
  assert.equal(f.missing.length, 0);
  assert.ok(f.next.length >= 1 && f.next.length <= 3);
  assert.equal(f.next[0].worth, 'About $1,342 a year'); // $55,900 x 2.4%
  const words = askWords();
  assert.match(words.story, /What changed\?/);
  assert.match(words.refer, /introduction/);
});

test('the recap carries the money found and the dollars of each thing to do', () => {
  const p = cards();
  p.found = [foundBy('bonus', 300, NOW)];
  const text = recap(p, { homework: ['Raise your 401(k) to the full match', 'Call the bank'] }, NOW);
  assert.match(text, /Money found so far: \$300 found in the first year\./);
  assert.match(text, /1\. Raise your 401\(k\) to the full match \(about \$1,342 a year\)/);
  assert.match(text, /2\. Call the bank$/m);
});
