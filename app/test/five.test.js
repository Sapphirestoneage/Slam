// SPDX-License-Identifier: AGPL-3.0-only
// The five numbers beside the questions, the graph that closes each part, and what waits for a balance. Made-up
// people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { five, gap, partGraph, cushionCurve, soFar } from '../js/math/today/five.js';
import { ratios } from '../js/math/plan/ratios.js';
import { waiting } from '../js/math/core/waits.js';
import { settle } from '../js/math/core/guess.js';
import { leftOver } from '../js/math/core/picture.js';
import { steps } from '../js/flow.js';
import { CLIENTS } from './clients.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const NOW = new Date(2026, 11, 25);
const client = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
const fresh = a => ({ a, st: {}, accounts: [], debts: [], sources: [], done: {} });
const by = p => Object.fromEntries(five(p, NOW).map(x => [x.id, x]));
const card = { id: 'c', kind: 'card', bal: 7400, rate: 0.26 };

test('the five fill in one answer at a time, and each says how sure it is', () => {
  const p = fresh({ why: ['debt'] });
  assert.ok(Object.values(by(p)).every(x => x.state === 'wait'));
  Object.assign(p.a, { age: 28, work: 'job' });
  assert.deepEqual([by(p).gap.state, by(p).gap.value.slice(0, 7)], ['typical', 'About $']);
  Object.assign(p.a, { pay_every: 'two_weeks', pay_amt: 2150, spend_total: 3540 });
  let x = by(p);
  assert.deepEqual([x.gap.value, x.gap.state, x.gap.sub], ['$1,118', 'rough', 'Rough, before debt payments']);
  assert.deepEqual([x.future.state, x.cushion.state, x.debt.state], ['rough', 'wait', 'wait']);
  p.accounts = [{ id: 'k', kind: 'checking', bal: 2700 }];
  p.a.accounts_done = true;
  x = by(p);
  assert.deepEqual([x.cushion.value, x.cushion.state], ['0.8 months', 'rough']);
  assert.equal(x.worth.state, 'wait', 'net worth waits for what is owed');
  p.debts = [card];
  p.a.debts_done = true;
  x = by(p);
  // $7,400 at 26%: 7,400 x 0.26 / 12 = $160 of interest. Its minimum is 1% ($74) plus that interest: $234.
  assert.equal(x.debt.value, '$160/mo');
  assert.match(x.debt.sub, /^In interest\. Gone around \w+ 20\d\d$/);
  assert.equal(x.gap.value, '$884');
  assert.equal(x.worth.value, '-$4,700');
  assert.doesNotMatch(x.future.sub, /age/, 'no age until what goes to retirement is in');
  p.a.retire_monthly = 0;
  assert.match(by(p).future.sub, /^0% there, all of it around age \d\d$/);
});

// 2,150 x 26 / 12 = $4,658 in, $3,540 out: $1,118 before debt payments. A card tapped with no amount takes that number
// back (its payment is not known), so the line on a phone says what the numbers wait for, not only that fewer are in.
test('the line under a question: how many numbers are in, and what the others wait for', () => {
  const p = fresh({
    age: 28,
    work: 'job',
    pay_every: 'two_weeks',
    pay_amt: 2150,
    spend_total: 3540,
    accounts_done: true,
  });
  p.accounts = [{ id: 'k', kind: 'checking', bal: 2700 }];
  assert.equal(soFar(p, NOW), 'Your numbers so far: 3 of 5');
  p.debts = [{ id: 'c', kind: 'card' }];
  p.a.debts_done = true;
  for (const st of [{}, { owe_total: 'skip', debts_amt: 'skip' }]) {
    p.st = st;
    assert.equal(soFar(p, NOW), 'Your numbers so far: 1 of 5. 3 more need 1 amount');
  }
  p.debts = [card];
  assert.equal(soFar(p, NOW), 'Your numbers so far: 5 of 5');
});

test('a balance not given yet is never a zero: the numbers and the ratios wait for it', () => {
  const p = client('cards');
  p.debts.forEach(d => delete d.bal);
  p.accounts.forEach(x => delete x.bal);
  assert.deepEqual(waiting(p), ['debt', 'cash']);
  const x = by(p);
  assert.deepEqual([x.gap.state, x.gap.sub], ['wait', 'needs 3 amounts'], 'left each month waits for each debt');
  assert.deepEqual([x.cushion.state, x.debt.sub, x.worth.state], ['wait', 'Needs each balance', 'wait']);
  const r = Object.fromEntries(ratios(p).map(y => [y.id, y]));
  for (const id of ['save', 'debt', 'cushion', 'nw', 'back'])
    assert.deepEqual([r[id].v, r[id].show, r[id].ok], [null, 'Needs your balances', null], id);
  assert.equal(r.cushion.how, 'Waits for what you owe and your cash. 3 debts and 2 accounts have no amount yet.');
  assert.ok(r.housing.v > 0, 'housing reads no balance, so it stands');
  // A rough total stands in for its blank lines (SLAM-ROADS-1: the way in asks one total, not each balance).
  const q = structuredClone(p);
  Object.assign(q.a, { owe_total: 9000, have_total: 2000 });
  settle(q);
  assert.deepEqual(waiting(q), []);
  const y = by(q);
  assert.ok(![y.cushion.state, y.worth.state].includes('wait') && y.debt.sub !== 'Needs each balance', y.debt.sub);
  // With the balances in, every one of them is back.
  assert.ok(ratios(client('cards')).every(y => y.show !== 'Needs your balances'));
});

test('a month that comes up short leads, and the retirement number rests until it balances', () => {
  const p = client('negative'),
    x = by(p);
  assert.equal(x.gap.value, `$${(-Math.round(leftOver(p).v)).toLocaleString('en-US')} short`);
  assert.equal(x.future.rest, true);
  assert.match(x.debt.sub, /No end date until the month balances$/);
  assert.match(
    partGraph(p, 'debt', NOW).line,
    /^This is the path if every minimum gets paid\. .* \$1,518 short of that\.$/
  );
  assert.equal(partGraph(p, 'future', NOW).rest, true);
  assert.equal(by(client('spark')).future.rest, false);
});

test('retired: the share taken from savings stands in for the retirement number', () => {
  const f = by(client('retired')).future;
  // $400 a month from savings x 12 / $260,000 invested = 1.8%.
  assert.deepEqual([f.label, f.value], ['Taken from savings', '1.8% a year']);
  assert.equal(partGraph(client('retired'), 'future', NOW), null);
  assert.ok(
    !steps(client('retired'), data).some(s => s.key === 'retire_age'),
    'never asked when they would like to stop'
  );
});

test('no pay is invented for someone between jobs, retired or in school', () => {
  for (const work of ['between', 'retired', 'student', 'none'])
    assert.equal(gap(fresh({ age: 40, work })).v, null, work);
});

test('each part closes with a graph when there is something to draw', () => {
  const p = client('cards');
  for (const part of ['spend', 'have', 'debt', 'future']) assert.ok(partGraph(p, part, NOW)?.line, part);
  // What goes out in the picture adds up to what comes in, also when spending is one rough total.
  const q = client('high-spender'),
    f = partGraph(q, 'spend', NOW).flow;
  assert.ok(f.outs.some(o => o.label === 'Everything else' && o.amt === 1900));
  assert.equal(Math.round(f.outs.reduce((s, o) => s + o.amt, 0)), Math.round(f.inflow));
  const c = cushionCurve(p);
  assert.equal(c.vals[0], 2700);
  assert.equal(c.vals.at(-1), 0);
  assert.equal(partGraph(client('spark'), 'debt', NOW), null, 'nothing owed: nothing to draw');
});

test('every made-up client gets all five numbers, with nothing broken in the words', () => {
  // The client with blank lines is the one who waits by design (inputs.test.js holds what each page says for them).
  for (const c of CLIENTS.filter(x => x.id !== 'blanks'))
    for (const x of five(c.plan, NOW)) {
      assert.ok(x.state === 'solid' && x.value, `${c.id}: ${x.id} is ${x.state} (${x.sub})`);
      assert.doesNotMatch(`${x.value} ${x.sub}`, /NaN|undefined|Infinity|null/, c.id);
    }
});

test('no total for spending: the groups are asked right after housing; without a paycheck, what comes in leads', () => {
  const p = fresh({ age: 30, work: 'job', pay_every: 'month', pay_amt: 4000, home: 'rent' }),
    keys = () => steps(p, data).map(s => s.key);
  assert.ok(keys().indexOf('spend_fun') > keys().indexOf('retire_age'));
  p.st.spend_total = 'skip';
  const k = keys();
  assert.deepEqual(k.slice(k.indexOf('spend_home') + 1, k.indexOf('accounts')), [
    'spend_food',
    'spend_move',
    'spend_bills',
    'spend_fun',
  ]);
  assert.ok(k.indexOf('sources') > k.indexOf('retire_age'), 'with a job, other money in can wait');
  p.a.work = 'between';
  assert.ok(keys().indexOf('sources') < keys().indexOf('next_when'));
});
