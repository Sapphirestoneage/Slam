// SPDX-License-Identifier: AGPL-3.0-only
// Today's two and the year in review (math/daily.js), by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { days, run, two, wrapped, DAILY } from '../js/math/daily.js';
import { deck } from '../js/math/decks.js';
import { CLIENTS } from './clients.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const data = { ...read('questions.json'), ...read('decks.json') };
const NOW = new Date(2026, 11, 26, 12);
const base = (over = {}) => ({
  v: 1,
  a: {},
  st: {},
  debts: [],
  accounts: [],
  sources: [],
  done: {},
  log: [],
  started: null,
  ...over,
});

test('days: every dated thing counts once a day, and a plan with nothing has none', () => {
  assert.equal(days(base()).size, 0);
  const p = base({
    when: { age: '2026-12-24', pay: '2026-12-24' },
    skills: { s1: '2026-12-25' },
    log: [{ at: '2026-12-26T09:00:00.000Z', move: 'x', how: 'done' }],
    flows: [{ id: 'f', at: '2026-12-20', amt: 5, from: 'in', to: 'out' }],
  });
  assert.deepEqual([...days(p)].sort(), ['2026-12-20', '2026-12-24', '2026-12-25', '2026-12-26']);
});

test('days in a row: to today, or to yesterday when today has nothing yet; a gap is never named', () => {
  const p = base({ when: { a: '2026-12-24', b: '2026-12-25', c: '2026-12-26', d: '2026-12-20' } });
  assert.deepEqual(
    [run(p, NOW).today, run(p, NOW).n, run(p, NOW).month, run(p, NOW).words],
    [true, 3, 4, '3 days in a row.']
  );
  const y = base({ when: { a: '2026-12-24', b: '2026-12-25' } });
  assert.deepEqual([run(y, NOW).today, run(y, NOW).n, run(y, NOW).words], [false, 2, '2 days in a row so far.']);
  const gap = base({ when: { a: '2026-12-10', b: '2026-12-11' } });
  assert.deepEqual([run(gap, NOW).n, run(gap, NOW).words], [0, '2 days this month.']);
  assert.equal(run(base(), NOW).words, 'Two small things a day keep the plan true.');
  assert.equal(run(base({ when: { a: '2026-12-26' } }), NOW).words, 'You came by today.');
  for (const q of [p, y, gap, base()])
    assert.doesNotMatch(run(q, NOW).words, /lost|broke|missed|fail|only|behind|don't/i);
});

test('the two: two things at most, each opens and comes back to this page', () => {
  const list = two(base(), data, NOW);
  assert.equal(list.length, DAILY);
  for (const x of list) {
    assert.ok(x.label && x.why);
    assert.match(x.to, /^q\/\w+\?from=daily$/);
  }
  assert.equal(list[0].why, 'Not answered yet');
});

test('the year in review: by hand from three check-ins, and nothing made up from one', () => {
  const p = base({
    when: { a: '2026-03-02', b: '2025-11-02' },
    log: [{ at: '2026-05-01T10:00:00Z', move: 'm', how: 'done' }],
    history: [
      { at: '2026-01-15', nw: 10000, owe: 8000, cash: 3000, inv: 15000 },
      { at: '2026-06-15', nw: 16500, owe: 6000, cash: 4000, inv: 18500 },
      { at: '2026-11-15', nw: 15000, owe: 5000, cash: 2000, inv: 18000 },
    ],
  });
  const W = wrapped(p, NOW);
  assert.equal(W.state, 'ok');
  assert.equal(W.months, '3');
  assert.equal(W.nw, 'up $5,000');
  assert.equal(W.owe, 'down $3,000');
  assert.equal(W.saved, 'up $2,000'); // 20,000 less 18,000
  assert.equal(W.best, 'Jun 2026, up $6,500');
  assert.deepEqual([W.answers, W.moves, W.days], ['1', '1', '5']);
  const one = wrapped(base({ history: [{ at: '2026-06-15', nw: 1, owe: 0, cash: 1, inv: 0 }] }), NOW);
  assert.equal(one.state, 'none');
  assert.equal(one.nw, undefined, 'one check-in: no change is made up');
  const d = data.decks.find(x => x.id === 'wrapped'),
    full = deck(p, d, data, NOW),
    thin = deck(base(), d, data, NOW);
  assert.equal(full.cards.find(c => c.id === 'nw').text, 'From Jan 2026 to Nov 2026, over 3 check-ins: up $5,000.');
  assert.equal(thin.cards.find(c => c.id === 'nw').text, 'This card fills in after two monthly check-ins in 2026.');
  for (const c of [...full.cards, ...thin.cards]) assert.doesNotMatch(c.text + c.title, /\{|\}|undefined|NaN/);
});

test('every made-up client: the two, the count and the year fill in with no broken words', () => {
  const d = data.decks.find(x => x.id === 'wrapped');
  for (const c of CLIENTS) {
    const p = c.plan ?? c.p ?? c,
      list = two(p, data, NOW);
    assert.ok(list.length >= 1 && list.length <= DAILY, `${c.name ?? c.id}: ${list.length}`);
    for (const x of list)
      assert.ok(
        x.label && x.to && !/undefined|null/.test(`${x.label}${x.why}${x.to}`),
        `${c.name ?? c.id}: ${JSON.stringify(x)}`
      );
    assert.ok(run(p, NOW).words);
    for (const k of deck(p, d, data, NOW).cards) assert.doesNotMatch(k.text + k.title, /\{|\}|undefined|NaN/);
  }
});
