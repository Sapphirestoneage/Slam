// SPDX-License-Identifier: AGPL-3.0-only
// Today and Path: the one-line answer, and each step with how far along it is and when it is expected.
import test from 'node:test';
import assert from 'node:assert/strict';
import { standing, pathView, HAVE } from '../js/math/today.js';
import { retirement, coastNeed, quietNeed } from '../js/math/retire.js';
import { forecast } from '../js/math/forecast.js';

const NOW = new Date(2026, 11, 1);
const base = () => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 300,
    match: 'getting',
    match_amt: 150,
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    autopay: 'yes',
    health: 'job',
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 3000 },
    { id: 'k', kind: 'k401', bal: 40000 },
  ],
  debts: [{ id: 'v', kind: 'card', bal: 24000, rate: 0.24 }],
  done: {},
});

test('the answer is what the last finished step gave you, and names the step you are on', () => {
  const st = standing(base());
  assert.equal(st.cur.id, 'heavy');
  assert.equal(st.at, 4);
  assert.equal(st.of, 9);
  assert.equal(st.line, HAVE.match);
  assert.equal(st.next, 'Pay off high-interest debt');
});

test('when more goes out than comes in, the answer is that fact, with no verdict', () => {
  const p = base();
  p.a.spend_home = 4800;
  const st = standing(p);
  assert.equal(st.at, 1);
  assert.equal(st.line, '$1,820 more goes out than comes in each month.');
});

test('between jobs, the answer is how long the cash lasts', () => {
  const p = base();
  Object.assign(p.a, { work: 'between', between_in: 800, next_when: 'm3', next_pay: 4800 });
  delete p.a.pay_amt;
  const st = standing(p, NOW);
  assert.equal(st.at, 1);
  // One sentence with both numbers: with what still comes in, and if that stops (Dec 11 audit).
  assert.match(
    st.line,
    /^Without the \$800 coming in, your cash covers about [\d.]+ months\. While it keeps coming, about [\d.]+\.$/
  );
});

test('with nothing left to do, work is a choice', () => {
  const p = base();
  p.debts = [];
  p.accounts = [
    { id: 'c', kind: 'checking', bal: 60000 },
    { id: 'k', kind: 'k401', bal: 4000000 },
  ];
  const st = standing(p);
  assert.equal(st.cur, null);
  assert.equal(st.line, HAVE.fi);
});

test('each step of the path says where it stands: a share filled, a date or an age, in order', () => {
  const p = base(),
    v = pathView(p, NOW),
    by = Object.fromEntries(v.map(s => [s.id, s]));
  assert.equal(v.length, 9);
  assert.equal(by.cover.whenText, 'Done');
  assert.match(by.cover.figure, /left each month/);
  assert.equal(by.heavy.state, 'now');
  assert.match(by.heavy.whenText, /^by \w{3} 20\d\d$/);
  assert.equal(by.heavy.figure, '$24,000 to go');
  assert.ok(by.bige.when > by.heavy.when, 'the big cushion fills after the heavy debt is gone');
  assert.ok(by.bige.share > 0 && by.bige.share < 1);
  assert.match(by.bige.figure, /^\$3,000 of \$/);
  assert.equal(by.littlee.figure, null, 'a filled step just says Done');
  assert.equal(by.quiet.whenText, 'Done', 'with $40,000 at 30, a full Roth IRA each year is already enough');
  for (const id of ['coast', 'fi']) assert.match(by[id].whenText, /^about age \d\d$/, id);
  assert.ok(by.coast.age <= by.fi.age, 'coast, then FI');
  assert.equal(Math.round(by.fi.age), Math.round(forecast(p, NOW).fiAge));
});

test('Quiet Quitting and Coast FI use the same formulas as the retirement math', () => {
  const p = base(),
    r = retirement(p);
  // Coast FI: the number for stopping at 65, and the years to 65. Quiet Quitting FI: the number for the age wanted,
  // and the years to it (Eli, answer to 683).
  assert.equal(r.coastAge, 65);
  assert.equal(coastNeed(p, r.coastFi, 65 - p.a.age), r.coast);
  assert.equal(quietNeed(p, r.fiStop, r.stop - p.a.age), r.quiet);
  assert.ok(quietNeed(p, r.fi, 5) > quietNeed(p, r.fi, 25), 'fewer years to go needs more invested');
});

test('a step that does not apply, or waits for a job, says so and carries no date', () => {
  const p = base();
  p.a.match = 'none';
  assert.equal(pathView(p, NOW).find(s => s.id === 'match').whenText, 'Doesn’t apply');
  p.a.work = 'between';
  const m = pathView(p, NOW).find(s => s.id === 'match');
  assert.equal(m.whenText, 'Once you have a job');
  assert.equal(m.when, null);
});

test('a partner who keeps working lets you stop sooner, and the forecast says at what age', () => {
  const two = base();
  Object.assign(two.a, {
    couple: 'yes',
    p_age: 30,
    p_work: 'job',
    p_pay_every: 'month',
    p_pay_amt: 4000,
    p_stop: 'same',
  });
  assert.equal(forecast(two, NOW).solo, undefined, 'stopping together: one age for both');
  two.a.p_stop = 'y10';
  const fc = forecast(two, NOW),
    r = retirement(two);
  assert.equal(fc.solo.years, 10);
  assert.equal(fc.solo.theirs, 48000);
  // Their take-home covers all of the spending here, so the pile only has to grow to the FI number in ten years.
  assert.ok(Math.abs(fc.solo.target - coastNeed(two, fc.fi, 10)) < 1e-6);
  assert.ok(fc.solo.age < fc.fiAge, 'sooner than stopping together');
  assert.ok(r.fi > 0);
  // Take-home that covers only part of it: the pile covers the rest for those years, so the target is higher.
  two.a.p_pay_amt = 1000;
  assert.ok(forecast(two, NOW).solo.target > fc.solo.target);
});
