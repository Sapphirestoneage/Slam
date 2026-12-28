// SPDX-License-Identifier: AGPL-3.0-only
// Three-pass onboarding: the same questions sorted into passes while p.way is 'three'. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { steps, wayIn, nextOpen, roundMap, progress, stillOpen, holds, answered } from '../js/flow.js';
import { passMap, guessOf, homework, passState } from '../js/math/today/passes.js';
import { profile } from '../js/math/today/audit.js';
import { CLIENTS } from './clients.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const NOW = new Date(2026, 11, 27);
const three = p => ({ ...structuredClone(p), way: 'three' });
const plans = CLIENTS.map(c => c.plan ?? c.p ?? c);
const sarah = () => ({
  a: {
    why: ['debt'],
    age: 30,
    work: ['job'],
    works: ['job'],
    couple: 'no',
    health: 'job',
    behind: 'no',
    cover: 'm1',
    pay_every: 'month',
    pay_amt: 4000,
    spend_total: 3400,
    accounts_done: true,
    debts_done: true,
  },
  st: {},
  started: 'x',
  done: {},
  sources: [],
  debts: [
    { id: 'd1', kind: 'card', inst: 'Chase' },
    { id: 'd2', kind: 'card' },
    { id: 'd3', kind: 'medical' },
  ],
  accounts: [{ id: 'k', kind: 'checking' }],
});

test('every question of the usual way in is in one pass, once, and every name in a pass is a question', () => {
  const all = data.passes.flatMap(x => x.ask),
    road1 = data.rounds.filter(r => !r.level && (r.road ?? 1) === 1).map(r => r.id);
  assert.equal(new Set(all).size, all.length);
  for (const id of all)
    assert.ok(
      data.questions.some(q => q.id === id),
      id
    );
  for (const q of data.questions.filter(q => (q.level ?? 1) === 1 && !q.in && road1.includes(q.round)))
    assert.ok(all.includes(q.id), `${q.id} is in no pass`);
});

test('for every made-up client: passes come in order, homework after, and nothing is lost or asked twice', () => {
  assert.ok(plans.length > 10);
  for (const p of plans) {
    const was = steps(p, data).map(s => s.key),
      now = steps(three(p), data),
      ids = now.map(s => s.key),
      at = now.map(s => data.passes.findIndex(x => x.id === s.round)).map(i => (i < 0 ? 9 : i));
    assert.deepEqual(
      [...at].sort((a, b) => a - b),
      at
    );
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(ids.filter(k => k !== 'rates').sort(), was.sort());
    assert.ok(!was.includes('rates'), 'the usual way is as it was');
    const total = g => g.flatMap(x => x.rows).length;
    assert.ok(total(profile(three(p), data, NOW).groups) >= total(profile(p, data, NOW).groups));
  }
});

test('the profile keeps each answer in its own group while the passes are on', () => {
  const by = p => profile(p, data, NOW).groups.map(g => [g.id, g.rows.map(r => r.key).filter(k => k !== 'rates')]);
  for (const p of plans)
    assert.deepEqual(
      by(three(p)).map(([i, r]) => [i, [...r].sort()]),
      by(p).map(([i, r]) => [i, [...r].sort()])
    );
});

test('pass 1 asks for no amount but age, and the bar shows three passes', () => {
  const p = three({ a: {}, st: {}, debts: [], accounts: [], sources: [], done: {}, started: 'x' });
  assert.equal(nextOpen(p, data).key, 'why');
  const one = steps(p, data).filter(s => s.round === 'p1');
  assert.deepEqual(
    one.filter(s => ['amount', 'pad'].includes(s.q.type)).map(s => s.key),
    ['age']
  );
  assert.deepEqual(
    roundMap(p, data, 'why').map(r => r.short),
    ['Tap it', 'Guess it', 'Sharpen it']
  );
  assert.match(progress(p, data, 'why').round.title, /^Pass 1/);
  assert.equal(stillOpen(p, data).areas[0].id, 'p1');
});

test('the rates: only debts that charge interest, only in the passes, and not sure is an answer', () => {
  const p = three(sarah()),
    step = steps(p, data).find(s => s.key === 'rates');
  assert.equal(step.round, 'p3');
  assert.ok(!holds(step.q.if, sarah()));
  assert.ok(!answered(step, p));
  p.debts[0].rate = 0.25;
  Object.assign(p.debts[1], { promo: true, rate: 0 });
  assert.ok(answered(step, p));
  assert.ok(answered(step, { ...three(sarah()), a: { ...sarah().a, rates_done: true } }));
  assert.ok(!steps({ ...p, debts: [p.debts[2]] }, data).some(s => s.key === 'rates'));
});

test('pass 1 on one page: what there is, and what cannot wait', () => {
  const m = passMap(three(sarah()), data, NOW),
    row = l => m.rows.find(r => r.label === l).value;
  assert.match(row('Owes'), /^2 x Credit card/);
  assert.deepEqual(m.first, []);
  const p = three(sarah());
  Object.assign(p.a, { behind: 'yes', health: 'none' });
  p.debts.push({ id: 'd4', kind: 'payday' });
  assert.deepEqual(
    passMap(p, data, NOW).first.map(x => x.id),
    ['behind', 'health', 'payday']
  );
});

test('the guess: 4,000 in and 3,400 out leaves 600', () => {
  const p = three(sarah());
  assert.equal(guessOf(p).amount, '$600 left');
  assert.equal(guessOf(p).line, null);
  assert.equal(guessOf({ ...p, guessed: 'some' }).line, 'You called it.');
  assert.match(guessOf({ ...p, guessed: 'lots' }).line, /^Your guess: over \$1,000/);
  assert.equal(guessOf({ ...p, a: { ...p.a, spend_total: 4300 } }).amount, '$300 short');
  assert.equal(guessOf({ ...p, a: { age: 30, work: 'job' } }), null, 'a typical number is not theirs');
});

test('parked questions are the homework, and the switch keeps every answer', () => {
  const p = three(sarah());
  p.st.retire_age = 'skip';
  assert.ok(homework(p, data).parked.includes('Work optional at'));
  assert.ok(homework(p, data).papers >= 3);
  assert.equal(passState(p, data).passes[0].next, null);
  assert.equal(passState(p, data).next.id, 'p2');
  const off = { ...p };
  delete off.way;
  assert.deepEqual(off.a, p.a);
  assert.ok(wayIn(off, data).every(s => !/^p\d$/.test(s.round)));
});
