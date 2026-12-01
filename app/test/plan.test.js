// SPDX-License-Identifier: AGPL-3.0-only
// Made-up people (no real client data) walked through the math: the numbers, the path step, and the 3 moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { takeHome, leftOver, netWorth, cushion, minimums } from '../js/math/picture.js';
import { retirement } from '../js/math/retire.js';
import { path, currentStep } from '../js/math/path.js';
import { nextMoves } from '../js/math/moves.js';
import { steps, answered, nextOpen, syncDebts, holds } from '../js/flow.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const NOW = new Date(2026, 11, 1);
const spend = (home, food, move, bills, fun) => ({ spend_home: home, spend_food: food, spend_move: move, spend_bills: bills, spend_fun: fun });

// Card debt, no cushion, renting alone.
const sam = { a: { age: 26, work: 'job', dependents: ['none'], home: 'rent', pay_every: 'two_weeks', pay_amt: 1800, retire_monthly: 0, match: 'unsure', ...spend(1400, 500, 130, 200, 400), autopay: 'no', cash: 400, retire: 0, invest: 0, filing: 'single', health: 'job' },
  debts: [{ id: 'c1', kind: 'card', bal: 6000, rate: 0.27 }], done: {} };
// No debt, saving well, on track.
const kim = { a: { age: 31, work: 'job', dependents: ['none'], home: 'rent', pay_every: 'twice', pay_amt: 4000, retire_monthly: 1500, match: 'getting', ...spend(2000, 700, 200, 250, 600), cash: 30000, retire: 120000, invest: 40000, filing: 'single', health: 'job', benef: 'yes' },
  debts: [], done: {} };
// Spending more than comes in, a kid, no life insurance.
const lee = { a: { age: 38, work: 'gigs', dependents: ['kids'], home: 'rent', pay_every: 'month', pay_amt: 3200, retire_monthly: 0, match: 'none', ...spend(1600, 900, 400, 300, 300), autopay: 'yes', cash: 1500, retire: 3000, invest: 0, filing: 'hoh', health: 'gov', life: 'no', benef: 'no' },
  debts: [{ id: 's1', kind: 'student', bal: 18000, rate: 0.055 }], done: {} };

test('Sam: the numbers', () => {
  assert.equal(Math.round(takeHome(sam).v), 3900);
  assert.equal(Math.round(minimums(sam).v), 195); // $60 (1%) + $135 interest
  assert.equal(Math.round(leftOver(sam).v), 3900 - 2630 - 195);
  assert.equal(netWorth(sam).v, 400 - 6000);
  assert.ok(cushion(sam).v < 1);
});

test('Sam: little e is the step, autopay and little e come first', () => {
  assert.equal(currentStep(path(sam)).id, 'littlee');
  assert.deepEqual(nextMoves(sam, NOW).map(m => m.id), ['autopay', 'littlee', 'match']);
  assert.ok(nextMoves(sam, NOW).every(m => m.date instanceof Date));
});

test('Sam: a move marked done drops off and the next one moves up', () => {
  const p = { ...sam, done: { autopay: 'done' } };
  assert.deepEqual(nextMoves(p, NOW).map(m => m.id), ['littlee', 'match', 'heavy']);
});

test('Kim: on track, no debt moves', () => {
  const r = retirement(kim);
  assert.ok(r.onTrack, r.how);
  assert.ok(!nextMoves(kim, NOW).some(m => ['heavy', 'autopay', 'littlee'].includes(m.id)));
  assert.equal(path(kim).find(s => s.id === 'heavy').state, 'done');
  assert.equal(path(kim).find(s => s.id === 'match').state, 'done');
});

test('Lee: spending more than comes in gets the first move, protection gaps show', () => {
  assert.ok(leftOver(lee).v < 0);
  assert.equal(currentStep(path(lee)).id, 'cover');
  const ids = nextMoves(lee, NOW, 9).map(m => m.id);
  assert.equal(ids[0], 'freeup');
  assert.ok(ids.includes('life') && ids.includes('benef'));
  assert.equal(path(lee).find(s => s.id === 'match').state, 'skip');
});

test('Every move has a title and a reason, never an empty one', () => {
  for (const p of [sam, kim, lee]) for (const m of nextMoves(p, NOW, 9)) { assert.ok(m.title.length > 5); assert.ok(m.why.length > 10); }
});

test('flow: conditions hide what does not apply', () => {
  const p = { a: { work: 'none' }, debts: [] };
  const keys = steps(p, data).map(s => s.key);
  assert.ok(!keys.includes('pay_amt') && !keys.includes('match') && !keys.includes('autopay'));
  assert.ok(holds(['dependents', 'someone'], { a: { dependents: ['kids'] } }));
  assert.ok(!holds(['dependents', 'someone'], { a: { dependents: ['none'] } }));
});

test('flow: two cards become two sets of questions, kept together', () => {
  const p = { a: {}, debts: [] };
  syncDebts(p, ['card', 'student'], { card: 2 });
  assert.equal(p.debts.length, 3);
  const debtKeys = steps(p, data).filter(s => s.debt).map(s => s.key);
  assert.equal(debtKeys.length, 9);
  assert.match(debtKeys[0], /:bal$/); assert.match(debtKeys[1], /:rate$/); assert.match(debtKeys[2], /:min$/);
  syncDebts(p, ['student']);
  assert.equal(p.debts.length, 1);
});

test('flow: a full person has nothing left to ask', () => {
  const p = structuredClone(sam);
  p.a.debt_kinds = ['card'];
  p.debts[0].min = null; p.debts[0].st = { min: 'skip' };
  assert.equal(nextOpen(p, data), null, steps(p, data).filter(s => !answered(s, p)).map(s => s.key).join(','));
});
