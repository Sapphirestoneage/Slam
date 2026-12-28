// SPDX-License-Identifier: AGPL-3.0-only
// Level 2 (sharpening): picked and ordered from Level 1 answers, and each answer changes a real number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { steps, roundMap } from '../js/flow.js';
import { spending, savedNow, slowLeft } from '../js/math/core/picture.js';
import { goalPlan } from '../js/math/plan/goalplans.js';
import { retirement } from '../js/math/retire/retire.js';
import { candidates } from '../js/math/today/moves.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
const NOW = new Date(2026, 11, 1);
const base = () => ({
  a: {
    why: ['okay'],
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 300,
    match: 'none',
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    health: 'job',
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
  },
  accounts: [{ id: 'k', kind: 'k401', bal: 20000 }],
  debts: [],
  done: {},
});
const keys = (p, l) => steps(p, data, l).map(s => s.key);

test('Level 1 never shows Level 2 questions, and the round bubbles stay the seven of the way in', () => {
  const p = base();
  assert.ok(!keys(p, 1).some(k => ['ret_spend', 'yearly', 'goal_kind'].includes(k)));
  assert.equal(roundMap(p, data, 'age').length, 7);
});

test('Level 2 order follows why they came; follow-ups stay with their question', () => {
  const p = base();
  assert.deepEqual(keys(p, 2), ['ret_spend', 'yearly', 'save_now', 'goal_kind']);
  p.a.why = ['goal', 'debt'];
  assert.equal(keys(p, 2)[0], 'goal_kind');
  p.a.goal_kind = 'wedding';
  assert.deepEqual(keys(p, 2).slice(0, 4), ['goal_kind', 'goal_amt', 'goal_help', 'goal_when']);
  p.a.why = ['work'];
  assert.equal(keys(p, 2)[0], 'ret_spend');
  p.a.why = ['goal', 'work'];
  assert.deepEqual(keys(p, 2).slice(0, 5), ['goal_kind', 'goal_amt', 'goal_help', 'goal_when', 'ret_spend']);
  p.a.work = 'gigs';
  // Income that varies asks for a slow month on the way in now (ticket 18), so the plan can check it in session 1.
  assert.ok(keys(p, 1).includes('slow_month') && !keys(p, 2).includes('slow_month'));
});

test('yearly costs are spread over twelve months', () => {
  const p = base(),
    s0 = spending(p).v;
  p.a.yearly = 6000;
  assert.equal(spending(p).v, s0 + 500);
});

test('spending less once work is optional lowers the FI number and brings the date closer', () => {
  const p = base(),
    r0 = retirement(p);
  p.a.ret_spend = 'less30';
  const r1 = retirement(p);
  // The everyday part follows spending. The health part is for the age the plan gets there, so it moves with it.
  assert.equal(Math.round(r1.fiEveryday), Math.round(r0.fiEveryday * 0.7));
  assert.ok(r1.fi < r0.fi);
  assert.ok(r1.fiAge < r0.fiAge);
});

test('what you actually save, and a slow month', () => {
  const p = base();
  p.a.save_now = 200;
  assert.equal(Math.round(savedNow(p).v * 100), Math.round(((300 + 200) / (5000 + 300)) * 100));
  p.a.slow_month = 2000;
  assert.equal(slowLeft(p).v, 2000 - 2800);
});

test('a goal becomes a monthly amount and a move with a date', () => {
  const p = base();
  p.accounts = [{ id: 'c', kind: 'checking', bal: 5000 }]; // the starter emergency fund comes before a goal
  Object.assign(p.a, { goal_kind: 'wedding', goal_amt: 24000, goal_when: 'y2' });
  const g = goalPlan(p, NOW);
  assert.deepEqual([g.monthly, g.months, g.fits], [1000, 24, true]);
  assert.match(candidates(p, NOW).find(m => m.id === 'goal').title, /\$1,000 a month for the wedding/);
  p.a.goal_kind = 'none';
  assert.equal(goalPlan(p, NOW), null);
});
