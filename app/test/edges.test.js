// SPDX-License-Identifier: AGPL-3.0-only
// The edge paths of ticket 18: a student, living with family, supporting a parent or relative, income that varies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterMove, moveOut, slowCheck, varies, edgeLines } from '../js/math/core/edges.js';
import { debtPlan } from '../js/math/core/debt.js';
import { walk, lifeChanges, freed, forecast, monthOf } from '../js/math/plan/forecast.js';
import { CLIENTS } from './clients.js';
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
  assert.equal(line.to, 'q/own_place?from=life');
  assert.ok(!keys(plan({ home: 'rent' })).includes('move_out'));
});

test('after a move: a debt payment counts as over only when it ends before the move', () => {
  const NOW = new Date(2026, 11, 15),
    owe = bal =>
      plan(
        { home: 'free', move_out: 'y1', own_place: 1500 },
        { debts: [{ id: 'f', kind: 'family', bal, rate: 0, min: 200 }] }
      ),
    soon = afterMove(owe(1000), NOW),
    late = afterMove(owe(10000), NOW);
  assert.equal(soon.v, 600, '1,600 now + 200 that ends in 5 months - 1,200 more for the place');
  assert.match(soon.how, /\+ \$200 of debt payments that end before the move/);
  assert.equal(late.v, 400, '50 payments: still going when they move');
  // Between jobs: the next pay starts before the move, so the month of the move has it.
  // By hand: $5,200 of next pay - $1,550 going out - $1,600 more for the place = $2,050.
  const next = structuredClone(CLIENTS.find(c => c.id === 'between').plan);
  Object.assign(next.a, { home: 'free', move_out: 'y1', own_place: 1800, spend_home: 200 });
  assert.equal(Math.round(afterMove(next, NOW).v), 2050);
});

test('every client about to move: what is left after the move is what the forecast has free that month', () => {
  const NOW = new Date(2026, 11, 15);
  for (const { id, plan: p } of CLIENTS.filter(c => moveOut(c.plan))) {
    const { open } = walk(p, { changes: lifeChanges(p, NOW), debts: freed(p, debtPlan(p, NOW)), months: 40 }),
      at = moveOut(p).months;
    assert.equal(open[at], Math.max(0, afterMove(p, NOW).v), id);
  }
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
  assert.equal(edgeLines(p).find(x => x.id === 'slow').to, 'q/slow_month?from=life');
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

test('a move added on What if takes the place of the move from the answers: the rent is in the forecast one time', () => {
  const NOW = new Date(2026, 11, 15),
    p = plan({ home: 'free', move_out: 'y1', own_place: 1500 }),
    more = moveOut(p).more, // $1,500 for the place, less the $300 they chip in now
    rents = q => lifeChanges(q, NOW).filter(e => e.to === Infinity && e.spend === more);
  assert.equal(more, 1200);
  assert.deepEqual(
    rents(p).map(e => e.from),
    [12],
    'from the answers alone: the rent starts in a year'
  );
  // "Add this to my plan" on Life events: a move, Moving out on your own, three months from now.
  const added = structuredClone(p),
    change = {
      id: 's1',
      sim: 'event',
      takes: 'move_out',
      title: 'Moving out on your own',
      x: { once: 5000, monthly: more },
    };
  added.stretches = [{ ...change, start: monthOf(NOW, 3) }];
  assert.deepEqual(
    rents(added).map(e => [e.from, e.counted]),
    [[3, true]],
    'once, in the month of the added change'
  );
  assert.ok(
    lifeChanges(added, NOW).some(e => e.once === 5000),
    'the one-time cost of the move still counts'
  );
  // The FI number already has the rent (fi.js), so the added change does not move it a second time.
  // (The health part of the number follows the age work stops, which the one-time cost moves: compare the rest.)
  const everyday = fc => Math.round(fc.fi - fc.hp.v);
  assert.equal(everyday(forecast(added, NOW)), everyday(forecast(p, NOW)));
  // A plan saved before the change carried `takes`: the title tells it.
  const { takes: _, ...old } = change;
  added.stretches = [{ ...old, start: monthOf(NOW, 3) }];
  assert.deepEqual(
    rents(added).map(e => e.from),
    [3]
  );
  // Another life change with the same monthly cost is its own thing: both count.
  added.stretches = [{ ...old, title: 'A second place for work', start: monthOf(NOW, 3) }];
  assert.deepEqual(
    rents(added)
      .map(e => e.from)
      .sort((a, b) => a - b),
    [3, 12]
  );
  // Someone with no move in their answers who adds the event: it counts as any life change does.
  const renter = plan({ home: 'rent' });
  renter.stretches = [{ ...change, start: monthOf(NOW, 3) }];
  assert.deepEqual(
    lifeChanges(renter, NOW)
      .filter(e => e.spend === more)
      .map(e => !!e.counted),
    [false]
  );
});
