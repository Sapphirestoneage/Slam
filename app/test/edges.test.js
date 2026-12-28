// SPDX-License-Identifier: AGPL-3.0-only
// The edge paths of ticket 18: a student, living with family, supporting a parent or relative, income that varies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterMove, slowCheck, varies, edgeLines } from '../js/math/core/edges.js';
import { spending, minimums, leftOver } from '../js/math/core/picture.js';
import { steps } from '../js/flow.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
const plan = (a = {}, more = {}) => ({
  v: 1,
  a: {
    age: 24,
    work: 'job',
    works: ['job'],
    pay_every: 'month',
    pay_amt: 3000,
    spend_home: 300,
    spend_food: 400,
    spend_move: 200,
    spend_bills: 100,
    spend_fun: 200,
    debts_done: true,
    accounts_done: true,
    ...a,
  },
  st: {},
  debts: [],
  accounts: [],
  sources: [],
  done: {},
  log: [],
  ...more,
});
const keys = p => steps(p, data).map(s => s.key);

test('living with family: asks about moving out, and the plan shows now and after the move', () => {
  const p = plan({ home: 'free' });
  assert.ok(keys(p).includes('move_out') && !keys(p).includes('own_place'));
  p.a.move_out = 'y1';
  assert.ok(keys(p).includes('own_place'));
  assert.equal(afterMove(p).v, null);
  p.a.own_place = 1500;
  assert.equal(leftOver(p).v, 1800);
  assert.equal(afterMove(p).v, 600, '1,800 now, less the 1,200 more a place of your own costs');
  const line = edgeLines(p).find(x => x.id === 'move');
  assert.equal(line.line, 'Now: $1,800 left over a month. After moving out (within a year): $600.');
  assert.equal(line.to, 'sims');
  assert.ok(!keys(plan({ home: 'rent' })).includes('move_out'));
});

test('supporting a parent or relative: it counts as spending', () => {
  const p = plan({ dependents: ['parent'] });
  assert.ok(keys(p).includes('support_amt') && !keys(p).includes('support_how'));
  p.a.support_amt = 400;
  assert.ok(['support_how', 'support_grow'].every(k => keys(p).includes(k)));
  assert.equal(spending(p).v, 1600);
  assert.match(spending(p).how, /\$400 to a parent or relative/);
  Object.assign(p.a, { support_how: 'asneeded', support_grow: 'yes' });
  assert.match(
    edgeLines(p).find(x => x.id === 'support').line,
    /as a typical month since it comes as needed.*expect it to grow/
  );
  assert.equal(spending(plan({ support_amt: 400 })).v, 1200, 'not counted when no parent is picked');
});

test('a student: when school ends, who covers costs, and paused loans leave the month', () => {
  const p = plan(
    { works: ['student', 'job'] },
    { debts: [{ id: 's', kind: 'student', bal: 20000, rate: 0.05, min: 220 }] }
  );
  assert.ok(['school_done', 'school_covers', 'loans_paused'].every(k => keys(p).includes(k)));
  assert.equal(minimums(p).v, 220);
  p.a.loans_paused = 'yes';
  assert.equal(minimums(p).v, 0);
  assert.match(minimums(p).how, /paused while you are in school/);
  p.a.school_done = 'y1';
  assert.match(
    edgeLines(p).find(x => x.id === 'student').line,
    /^You expect to finish next year\. Your student loans are paused/
  );
  assert.ok(!keys(plan()).includes('school_done'));
  assert.ok(!keys(plan({ works: ['student'] })).includes('loans_paused'), 'no student loan line, no question');
});

test('income that varies: the plan runs on the typical month and checks the slow one', () => {
  assert.equal(varies(plan()), false);
  const p = plan({ pay_every: 'varies' });
  assert.equal(varies(p), true);
  assert.ok(keys(p).includes('slow_month'));
  assert.equal(slowCheck(p), null);
  assert.equal(edgeLines(p).find(x => x.id === 'slow').to, 'q/slow_month?from=plan');
  p.a.slow_month = 1500;
  assert.equal(slowCheck(p).line, 'Covered even in a slow month, with $300 to spare.');
  p.a.slow_month = 900;
  assert.equal(
    slowCheck(p).line,
    'Short about $300 in a slow month. That gap is the first thing your emergency fund is for.'
  );
  assert.equal(varies(plan({}, { sources: [{ id: 'g', kind: 'gig', amt: 300, varies: true }] })), true);
  assert.ok(!keys(plan()).includes('slow_month'));
});
