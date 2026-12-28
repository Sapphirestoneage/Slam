// SPDX-License-Identifier: AGPL-3.0-only
// How far you have come: one row a month from the check-in snapshots and the bank files. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { progress } from '../js/math/today/progress.js';
import { snapshot } from '../js/math/plan/outlook.js';
import { CLIENTS } from './clients.js';

const snap = (at, nw, owe, cash, inv, inn = null, out = null) => ({ at, nw, owe, cash, inv, in: inn, out });
const plan = () => ({
  a: {},
  st: {},
  debts: [],
  accounts: [],
  history: [
    snap('2026-09-03', -4000, 9000, 1000, 4000, 4000, 3600),
    snap('2026-10-02', -2500, 8200, 1300, 4400, 4000, 3500),
    snap('2026-10-28', -2000, 8000, 1500, 4500, 4000, 3500), // a second check-in the same month: the later one counts
    snap('2026-11-05', -2600, 8400, 1200, 4600, 4200, 3900),
    snap('2026-12-04', -900, 7300, 1600, 4800, 4200, 3400),
  ],
});

test('one row a month, oldest first, with how net worth moved against the month before', () => {
  const g = progress(plan());
  assert.deepEqual(
    g.rows.map(r => r.ym),
    ['2026-09', '2026-10', '2026-11', '2026-12']
  );
  assert.deepEqual(
    g.rows.map(r => r.nw),
    [-4000, -2000, -2600, -900]
  );
  assert.deepEqual(
    g.rows.map(r => r.moved),
    [null, 2000, -600, 1700]
  );
  assert.deepEqual(g.rows[0], {
    ym: '2026-09',
    nw: -4000,
    owe: 9000,
    cash: 1000,
    inv: 4000,
    in: 4000,
    out: 3600,
    kept: 400,
    from: 'plan',
    part: false,
    moved: null,
  });
});

test('the change since the first month: net worth, what is owed, cash and invested', () => {
  const g = progress(plan());
  assert.deepEqual(g.grew, { since: '2026-09', to: '2026-12', months: 4, nw: 3100, owe: -1700, saved: 1400 });
  assert.equal(g.streak, 1); // December went up, November did not
  assert.deepEqual(g.best, { ym: '2026-10', moved: 2000 });
});

test('a bank file makes a month real: its money out and pay replace what the plan said', () => {
  const p = plan();
  p.months = {
    '2026-11': {
      g: { spend_home: 1700, spend_food: 640, spend_fun: 410 },
      pay: 4350,
      debt: 300,
      left: 900,
      rows: 80,
      days: 30,
    },
    '2026-12': { g: { spend_home: 1700, spend_food: 90 }, pay: 0, debt: 0, left: 0, rows: 9, days: 4 }, // a card file, 4 days in
    '2026-08': { g: { spend_home: 1700 }, pay: 4350, debt: 0, left: 0, rows: 40, days: 31 }, // before the first check-in
  };
  const by = Object.fromEntries(progress(p).rows.map(r => [r.ym, r]));
  assert.deepEqual(
    [by['2026-11'].in, by['2026-11'].out, by['2026-11'].kept, by['2026-11'].from],
    [4350, 2750, 1600, 'file']
  );
  // No pay in the file: money in stays what the plan said. A few days of a month are marked as part of it.
  assert.deepEqual([by['2026-12'].in, by['2026-12'].out, by['2026-12'].part], [4200, 1790, true]);
  // A month with a file and no check-in has in and out, and no net worth. It never moves the "since" month.
  assert.deepEqual([by['2026-08'].nw, by['2026-08'].out, by['2026-08'].moved], [null, 1700, null]);
  assert.equal(progress(p).grew.since, '2026-09');
  assert.equal(by['2026-10'].from, 'plan');
});

test('the edges: nothing yet, one month, a climb, and snapshots from before in and out were kept', () => {
  assert.deepEqual(progress({}), { rows: [], grew: null, streak: 0, best: null, start: null });
  const one = progress({ history: [snap('2026-12-01', 500, 0, 500, 0)] });
  assert.deepEqual([one.rows.length, one.grew, one.start.ym], [1, null, '2026-12']);
  const up = progress({
    history: ['09', '10', '11', '12'].map((m, i) => snap(`2026-${m}-01`, i * 1000, 0, i * 1000, 0)),
  });
  assert.deepEqual([up.streak, up.grew.nw], [3, 3000]);
  // An older snapshot has no in or out: the row shows net worth and leaves the rest empty.
  const old = progress({ history: [{ at: '2026-07-01', nw: 10, owe: 0, cash: 10, inv: 0 }] }).rows[0];
  assert.deepEqual([old.in, old.out, old.kept, old.from], [null, null, null, null]);
  // No change is not a rise: the streak stops.
  assert.equal(progress({ history: [snap('2026-10-01', 5, 0, 5, 0), snap('2026-11-01', 5, 0, 5, 0)] }).streak, 0);
});

test('a check-in snapshot keeps money in and out, so the next month has something to compare with', () => {
  for (const c of CLIENTS) {
    const s = snapshot(c.plan, new Date(2026, 11, 1));
    assert.ok('in' in s && 'out' in s, c.id);
    assert.ok(s.in == null || s.in >= 0, c.id);
    const g = progress({ ...c.plan, history: [s] });
    assert.equal(g.rows.at(-1).nw, s.nw, c.id);
  }
});
