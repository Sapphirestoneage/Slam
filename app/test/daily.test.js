// SPDX-License-Identifier: AGPL-3.0-only
// Today's two and the year in review (math/today/daily.js), by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { days, run, two, timed, wrapped, DAILY } from '../js/math/today/daily.js';
import { deck } from '../js/math/whatif/decks.js';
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
  assert.equal(run(base(), NOW).words, 'Two small things, a minute each.');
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
  assert.deepEqual([W.answers, W.moves, W.days], ['1 answer', '1 move', '5 days']);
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

// Fix round 2 (docs/krug-app-all-1/SITTING-2.md): N5 to N8, N10 and its minors.
test('N5: a day is the device\u2019s own day: the same moment is Dec 26 in New York and Dec 27 in Auckland', async () => {
  const { localDay } = await import('../js/math/core/fmt.js');
  const was = process.env.TZ,
    at = '2026-12-27T01:30:00.000Z', // 8:30pm on Dec 26 in New York, 2:30pm on Dec 27 in Auckland
    p = base({ log: [{ at, move: 'm', how: 'done' }] });
  try {
    process.env.TZ = 'America/New_York';
    assert.equal(localDay(new Date(at)), '2026-12-26');
    assert.deepEqual([...days(p, new Date(at))], ['2026-12-26']);
    assert.equal(run(p, new Date(at)).today, true, 'the evening answer counts for that evening');
    assert.equal(run(p, new Date('2026-12-27T15:00:00Z')).n, 1, 'and next morning it was yesterday');
    process.env.TZ = 'Pacific/Auckland';
    assert.equal(localDay(new Date(at)), '2026-12-27');
    assert.deepEqual([...days(p, new Date(at))], ['2026-12-27']);
  } finally {
    if (was == null) delete process.env.TZ;
    else process.env.TZ = was;
  }
});

test('N6: changing an answer on a later day adds a day and never takes one away', async () => {
  // The store keeps every day in plan.days; plan.when keeps only the last. Answered Dec 24, changed Dec 26.
  const p = base({ when: { age: '2026-12-26' }, days: ['2026-12-24', '2026-12-26'] });
  assert.deepEqual([...days(p, NOW)].sort(), ['2026-12-24', '2026-12-26']);
  assert.equal(run(p, NOW).total, 2);
  // The store itself: two changes on one day keep one day, and the day is in the list.
  const store = await import('../js/store.js'),
    { localDay } = await import('../js/math/core/fmt.js');
  store.change(x => (x.a.age = 41));
  store.change(x => (x.a.age = 42));
  assert.deepEqual(store.get().days, [localDay()]);
  assert.equal(store.get().when.age, localDay());
});

test('N7: the two are always two different things, for every made-up client', () => {
  for (const c of CLIENTS) {
    const list = two(c.plan, data, NOW);
    assert.equal(new Set(list.map(x => x.label)).size, list.length, `${c.id}: ${list.map(x => x.label)}`);
    assert.equal(new Set(list.map(x => x.to.split('?')[0])).size, list.length, c.id);
  }
});

test('minors 9, 15: done is two things today, and a day after today is not a day', () => {
  const one = base({ when: { age: '2026-12-26' }, skills: { s: '2027-03-01' } });
  assert.deepEqual([run(one, NOW).did, run(one, NOW).done, run(one, NOW).total], [1, false, 1]);
  assert.equal(run(one, NOW).note, 'One done today. One more if you like.');
  const both = base({ when: { age: '2026-12-26', pay: '2026-12-26' } });
  assert.equal(run(both, NOW).note, 'Today is done. These are here if you want more.');
  // Sitting 3, minor 5: one question with several lines is one thing done, not one for each line.
  const lines = base({ when: { benef: '2026-12-26', will: '2026-12-26', proxy: '2026-12-26' } });
  assert.deepEqual([run(lines, NOW, data).did, run(lines, NOW, data).done], [1, false]);
  const two = base({ when: { ...lines.when, age: '2026-12-26' } });
  assert.deepEqual([run(two, NOW, data).did, run(two, NOW, data).done], [2, true]);
});

test('N10: on January 3 the year has nothing yet, so the last twelve months are shown and named', () => {
  const p = base({
    when: { a: '2026-03-02' },
    history: [
      { at: '2026-06-15', nw: -26900, owe: 30000, cash: 1000, inv: 2100 },
      { at: '2026-11-15', nw: -24200, owe: 28000, cash: 1500, inv: 2300 },
    ],
  });
  const W = wrapped(p, new Date(2027, 0, 3, 12));
  assert.equal(W.state, 'ok');
  assert.equal(W.span, 'in the last twelve months, Jan 2026 to Jan 2027');
  assert.equal(W.nw, 'up $2,700'); // -24,200 less -26,900
  assert.equal(W.answers, '1 answer');
  // Two check-ins in the new year: back to the year's own cards.
  p.history.push({ at: '2027-01-15', nw: -24000 }, { at: '2027-02-15', nw: -25000 });
  const Y = wrapped(p, new Date(2027, 1, 20, 12));
  assert.equal(Y.span, 'in 2027');
  assert.equal(Y.best, 'Feb 2027, down $1,000', 'minor 17: the month that moved most, up or down');
});

test('a timed session: as many two-minute things as fit, and when it ends', () => {
  // 10 minutes at 2 each is 5, 25 is 12. A new plan has questions to fill both.
  const p = base(),
    t = timed(p, data, NOW, 10);
  assert.equal(t.list.length, 5);
  assert.equal(t.ends.getTime() - NOW.getTime(), 600000);
  assert.equal(timed(p, data, NOW, 25).list.length, 12);
  assert.ok(t.list.filter(x => x.to.startsWith('q/')).every(x => x.to.endsWith('from=daily')));
  for (const c of CLIENTS)
    for (const x of timed(c.plan, data, NOW, 15).list)
      assert.ok(x.label && x.to && !/undefined|NaN/.test(x.label), c.id);
});
