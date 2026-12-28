// SPDX-License-Identifier: AGPL-3.0-only
// A plan with other people in it (js/math/people/together.js, and the store's guest changes): a file the coach started fills
// only the blanks, the coach's progress line holds no number, a share link shows only what was switched on, and the
// admin's changes are laid over the questions the app ships with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  fillBlanks,
  toConfirm,
  filledLine,
  progressLine,
  shareView,
  shareCards,
  applyEdits,
  notUsedYet,
  editLine,
} from '../js/math/people/together.js';
import { peopleOn, whoseTaps, sourceIncome } from '../js/math/core/income.js';
import * as store from '../js/store.js';
import { steps } from '../js/flow.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
const NOW = new Date('2026-12-12T12:00:00');
const plan = () => ({
  v: 1,
  a: {
    age: 30,
    work: 'job',
    works: ['job'],
    pay_every: 'two_weeks',
    pay_amt: 1500,
    sources_done: true,
    accounts_done: true,
    debts_done: true,
    spend_home: 1200,
    spend_food: 400,
    spend_move: 150,
    spend_bills: 100,
    spend_fun: 300,
  },
  st: {},
  sources: [],
  debts: [{ id: 'c', kind: 'card', name: 'Zephyr Rewards', bal: 2000, rate: 0.24, min: 60 }],
  accounts: [
    { id: 'a', kind: 'checking', inst: 'Harbor Bank', bal: 1500 },
    { id: 'r', kind: 'roth', bal: 9000 },
  ],
  done: {},
  log: [],
  started: '2026-12-01T00:00:00.000Z',
});

test('a file started for someone fills only the blanks, and each filled answer waits for a Yes', () => {
  const mine = plan();
  const start = {
    a: { age: 44, rent_or_own: 'rent' },
    debts: [
      { id: 'c', kind: 'card', bal: 1 },
      { id: 'z', kind: 'student', bal: 9000 },
    ],
  };
  const p = fillBlanks(mine, start, NOW);
  assert.equal(p.a.age, 30, 'their own answer wins');
  assert.equal(p.a.rent_or_own, 'rent');
  assert.equal(p.st.rent_or_own, 'guess', 'a guess until they say it is right');
  assert.equal(p.debts.find(d => d.id === 'c').bal, 2000, 'their own line wins');
  assert.equal(p.debts.length, 2);
  assert.deepEqual(toConfirm(p).sort(), ['debts:z', 'rent_or_own']);
  assert.equal(filledLine(p), '0 of 2 answers filled in for them are confirmed.');
  p.filled.rent_or_own = 'yes';
  assert.equal(filledLine(p), '1 of 2 answers filled in for them are confirmed.');
  assert.equal(mine.filled, undefined, 'the plan handed in is not changed');
  // A person with nothing yet: the file starts their plan.
  const fresh = fillBlanks(
    { v: 1, a: {}, st: {}, debts: [], accounts: [], sources: [], done: {}, log: [], started: null },
    start,
    NOW
  );
  assert.equal(fresh.a.age, 44);
  assert.equal(fresh.started, NOW.toISOString());
  assert.equal(filledLine(plan()), null);
});

test('what the coach sees before coach is on: signed up, how far, where they stopped, and no number', () => {
  const row = {
    email: 'x@example.com',
    signed_up: '2026-12-03T10:00:00Z',
    shared: false,
    answered: 14,
    stopped_at: 'spend_home',
    revealed: false,
  };
  const line = progressLine(row, { spend_home: 'Rent and utilities' }, 31);
  assert.equal(line, 'Signed up Dec 3 · 14 of 31 answered · Stopped at: Rent and utilities · Coach is off: no numbers');
  assert.equal(progressLine({ ...row, shared: true, revealed: true }), 'Signed up Dec 3 · Saw the plan');
});

test('the copy a share link shows holds the road, dates and things to do, and only what was switched on', () => {
  const p = plan();
  p.goals = [{ id: 'g1', kind: 'travel', cost: 3000, when: 'y1' }];
  const off = shareView(p, {}, NOW),
    text = JSON.stringify(off);
  assert.equal(off.road.length, 9);
  assert.ok(off.dates.length > 0 && off.todo.length > 0);
  assert.equal(off.numbers, null);
  assert.equal(off.have, null);
  assert.equal(off.owe, null);
  assert.doesNotMatch(text, /\$\d/, 'no dollar amount when amounts are off');
  assert.doesNotMatch(text, /Zephyr|Harbor/, 'no account or lender name when those are off');
  // Each switch adds only its own part.
  const on = shareView(p, { amounts: true, accounts: true, owed: true }, NOW);
  assert.match(JSON.stringify(on.numbers), /\$/);
  assert.deepEqual(on.have[0], { name: 'Harbor Bank', bal: '$1,500' });
  assert.deepEqual(on.owe[0], { name: 'Zephyr Rewards', bal: '$2,000' });
  const names = shareView(p, { accounts: true }, NOW);
  assert.deepEqual(names.have[0], { name: 'Harbor Bank', bal: null }, 'a name without its amount');
  assert.equal(names.owe, null);
});

test('the admin’s changes are laid over the shipped questions, in order, and an undone one is left out', () => {
  const edits = [
    { id: 1, question: 'age', change: { ask: 'How old are you today?' } },
    { id: 2, question: 'age', change: { ask: 'Undone wording' }, undone_at: '2026-12-12' },
    {
      id: 3,
      question: 'x_side_hustle',
      change: { kind: 'amount', round: 'income', ask: 'What does your side work bring in?', short: 'Side work' },
    },
    { id: 4, question: 'x_side_hustle', change: { i: 'A month, after costs.', typical: 300 } },
    { id: 5, question: 'x_bad', change: { kind: 'nope', round: 'income', ask: 'x' } },
    { id: 6, question: 'age', change: { i: null, if: ['work', 'in', ['job']] } },
  ];
  const out = applyEdits(data, edits);
  const q = id => out.questions.find(x => x.id === id);
  assert.equal(q('age').ask, 'How old are you today?');
  assert.equal(q('age').i, undefined, 'a field set to nothing is removed');
  assert.deepEqual(q('age').if, ['work', 'in', ['job']]);
  assert.deepEqual(
    {
      type: q('x_side_hustle').type,
      round: q('x_side_hustle').round,
      added: q('x_side_hustle').added,
      typical: q('x_side_hustle').typical,
    },
    { type: 'amount', round: 'income', added: true, typical: 300 }
  );
  assert.equal(q('x_bad'), undefined, 'a new question needs a kind the app knows');
  assert.deepEqual(notUsedYet(out), ['x_side_hustle']);
  assert.equal(
    data.questions.find(x => x.id === 'age').ask === q('age').ask,
    false,
    'the shipped questions are not changed'
  );
  assert.equal(out.questions.length, data.questions.length + 1);
  assert.equal(editLine(edits[0], out), `${q('age').short}: wording changed`);
  assert.equal(editLine(edits[1], out), `${q('age').short}: wording changed (undone)`);
  assert.equal(editLine(edits[2], out), 'Side work: added');
  // Moving: a question goes right after another one, or to the start of its set.
  const ids = out.questions.filter(x => x.round === 'you').map(x => x.id),
    [first, second, third] = ids;
  const moved = applyEdits(data, [{ id: 1, question: first, change: { after: third } }]).questions.filter(
    x => x.round === 'you'
  );
  assert.deepEqual(
    moved.slice(0, 3).map(x => x.id),
    [second, third, first]
  );
  const back = applyEdits(data, [{ id: 1, question: third, change: { after: '' } }]).questions.filter(
    x => x.round === 'you'
  );
  assert.equal(back[0].id, third);
  assert.equal(
    editLine({ question: first, change: { after: third } }, data),
    `${data.questions.find(x => x.id === first).short}: moved`
  );
  // The flow still reads the changed questions.
  assert.ok(steps(plan(), out).length > 0);
});

test('three or more people: each added person is a tap on "Whose is it?", and their income counts with the household', () => {
  const p = plan();
  assert.deepEqual(whoseTaps(p), [], 'one person: nothing to ask');
  p.people = [
    { id: 'p1', name: 'Sam' },
    { id: 'p2', name: 'Rio' },
  ];
  assert.deepEqual(
    peopleOn(p).map(x => x.id),
    ['me', 'p1', 'p2']
  );
  assert.deepEqual(
    whoseTaps(p).map(t => t[1]),
    ['Mine', 'Sam’s', 'Rio’s', 'Shared by all']
  );
  assert.deepEqual(
    whoseTaps(p, false).map(t => t[0]),
    ['me', 'p1', 'p2']
  );
  p.a.couple = 'yes';
  assert.equal(peopleOn(p).length, 4);
  p.sources = [
    { id: 's1', kind: 'gig', amt: 400, per: 'month', who: 'p1' },
    { id: 's2', kind: 'gig', amt: 250, per: 'month', who: 'partner' },
  ];
  assert.equal(sourceIncome(p, 'me').v, 400, 'Sam is on the plan: counted with the household');
  assert.equal(sourceIncome(p, 'partner').v, 250);
});

test('a coach changing a client’s plan: saved to that plan, marked as filled in, and their own plan is untouched', async () => {
  store.replace(plan());
  const mine = JSON.stringify(store.get());
  let saved = null;
  // Read only without a way to save.
  store.peek({ a: { age: 50 }, st: {} });
  store.answer('age', 51, 'close', 'Age');
  assert.equal(store.get().a.age, 50);
  store.unpeek();
  // With a way to save: the change lands, is marked, and carries who made it.
  store.peek({ a: { age: 50 }, st: {} }, pl => (saved = structuredClone(pl)), 'Your coach');
  store.answer('spend_home', 900, 'close', 'Rent and utilities');
  const theirs = store.get();
  assert.equal(theirs.a.spend_home, 900);
  assert.equal(theirs.filled.spend_home, 'ask');
  assert.equal(theirs.filled.age, undefined, 'what the person entered themselves is not marked');
  assert.deepEqual([theirs.last.by, theirs.last.what], ['Your coach', 'Rent and utilities']);
  await new Promise(r => setTimeout(r, 900));
  assert.equal(saved.a.spend_home, 900);
  store.unpeek();
  assert.equal(JSON.stringify(store.get()), mine);
  // The person's own answer over a filled one makes it theirs. A change of theirs carries their name once signed in.
  store.replace({ ...plan(), filled: { spend_home: 'ask' } });
  store.setWho('ana');
  store.answer('spend_home', 950, 'close', 'Rent and utilities');
  assert.equal(store.get().filled.spend_home, 'yes');
  assert.equal(store.get().last.by, 'ana');
  assert.equal(store.get().stop, 'spend_home', 'how far they got: the question, never its value');
  // A change from the other side replaces the plan here.
  store.takeRemote({ ...plan(), a: { ...plan().a, age: 31 }, at: '2027-01-01T00:00:00.000Z' });
  assert.equal(store.get().a.age, 31);
  store.setWho(null);
});

test('sign out and clear this device: the plan leaves the browser, and nothing is sent to the account', async () => {
  const kept = new Map([['slam_plan_v1', '{"a":{"age":40}}']]),
    box = { getItem: k => kept.get(k) ?? null, removeItem: k => kept.delete(k) };
  let sent = 0;
  store.useCloud(() => (sent += 1));
  store.replace(plan());
  store.answer('age', 44, 'close', 'Age');
  assert.ok(store.canUndo());
  store.clearDevice(box);
  assert.deepEqual(store.get().a, {});
  assert.equal(kept.size, 0);
  assert.ok(!store.canUndo(), 'the history of changes goes too');
  // The save to the account that was waiting does not go out with the cleared plan.
  await new Promise(r => setTimeout(r, 900));
  assert.equal(sent, 0);
  store.useCloud(null);
});

test('a coach can undo their own edits in a client’s plan; their own history waits until they leave', async () => {
  store.replace(plan());
  store.answer('age', 40, 'close', 'Age');
  let saved = null;
  store.peek({ a: { spend_home: 800 }, st: {} }, pl => (saved = structuredClone(pl)), 'Your coach');
  assert.equal(store.canUndo(), false, 'nothing of theirs to undo yet; my own change is not offered here');
  store.answer('spend_home', 900, 'close', 'Rent and utilities');
  assert.equal(store.undoLabel(), 'Rent and utilities');
  store.undo();
  assert.equal(store.get().a.spend_home, 800);
  await new Promise(r => setTimeout(r, 900));
  assert.equal(saved.a.spend_home, 800, 'the undone value goes back to their plan');
  store.redo();
  assert.equal(store.get().a.spend_home, 900);
  store.unpeek();
  assert.equal(store.undoLabel(), 'Age', 'my own history is back');
  store.undo();
  assert.notEqual(store.get().a.age, 40);
});

test('a milestone card: the steps reached and the one you are on, with no amount, name or date on any', async () => {
  const { CLIENTS } = await import('./clients.js');
  for (const c of CLIENTS) {
    const names = [...(c.plan.debts ?? []), ...(c.plan.accounts ?? [])].flatMap(x => [x.name, x.inst]).filter(Boolean);
    for (const k of shareCards(c.plan, NOW)) {
      assert.ok(k.words && !/[$\d]/.test(k.top + k.words), `${c.id}: ${k.words}`);
      assert.ok(!names.some(n => k.words.includes(n)), c.id);
    }
  }
  // Money in covers money out for this plan, so that card is there.
  assert.ok(shareCards(plan(), NOW).some(k => k.id === 'cover' && k.top === 'Reached'));
});
