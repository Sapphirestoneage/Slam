// SPDX-License-Identifier: AGPL-3.0-only
// The fulfillment curve, the Enough meter and the Enough number: the same answers as the older engine
// (js/math/enough.js), on the app's own lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { enough, curveLines, STEPS } from '../js/math/joy.js';
import { forecast } from '../js/math/forecast.js';
import { enCurve, enEnough, EN_CURVE } from '../../js/math/enough.js';

const NOW = new Date(2026, 11, 1);
const plan = () => ({
  a: {
    age: 31,
    couple: 'no',
    work: 'job',
    pay_every: 'month',
    pay_amt: 5200,
    retire_monthly: 300,
    match_amt: 100,
    spend_home: 1600,
    spend_food: 500,
    spend_move: 150,
    spend_bills: 250,
    spend_fun: 400,
    retire_age: 60,
    debts_done: true,
    accounts_done: true,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 9000 },
    { id: 'k', kind: 'k401', bal: 22000 },
  ],
  debts: [],
});
// Three months of files, with two bills that repeat.
const month = (ym, days = 30) => ({
  g: { spend_home: 1600, spend_food: 500, spend_move: 150, spend_bills: 250, spend_fun: 400 },
  pay: 5200,
  debt: 0,
  left: 0,
  rows: 40,
  days,
});
const withFiles = () => ({
  ...plan(),
  months: { '2026-09': month(), '2026-10': month(), '2026-11': month() },
  seen: {
    'netflix.com': { g: 'spend_bills', m: { '2026-09': 18, '2026-10': 18, '2026-11': 18 } },
    'equinox gym': { g: 'spend_fun', m: { '2026-09': 220, '2026-10': 220, '2026-11': 220 } },
  },
});

test('the steps are the same four as the older engine', () => {
  assert.deepEqual(STEPS, EN_CURVE);
});

test('the curve opens with three months of files, and no dollar sits on it twice', () => {
  assert.deepEqual(enough(plan(), NOW), { open: false, ready: false, months: 0 });
  const one = { ...withFiles(), months: { '2026-11': month() } };
  assert.equal(enough(one, NOW).open, false);
  assert.equal(enough(one, NOW).months, 1);
  const p = withFiles(),
    lines = curveLines(p);
  assert.deepEqual(
    lines.map(l => [l.id, l.name, l.amt]),
    [
      ['spend_home', 'Home', 1600],
      ['spend_food', 'Food', 500],
      ['spend_move', 'Getting around', 150],
      ['spend_bills', 'The rest of Bills and subscriptions', 232],
      ['spend_fun', 'The rest of Fun and everything else', 180],
      ['place:equinox gym', 'equinox gym', 220],
      ['place:netflix.com', 'netflix.com', 18],
    ]
  );
  assert.equal(
    lines.reduce((n, l) => n + l.amt, 0),
    2900,
    'all of the spending, once'
  );
  const e = enough(p, NOW);
  assert.equal(e.open, true);
  assert.equal(e.ready, false, 'nothing is placed for you');
});

test('the meter and the Enough number match the older engine', () => {
  const p = withFiles();
  p.curve = {
    spend_home: 'survival',
    spend_food: 'survival',
    spend_fun: 'luxuries',
    'place:equinox gym': 'past',
    x: 'nope',
  };
  const e = enough(p, NOW),
    cats = curveLines(p).map(l => ({ cat: l.id, amt: l.amt })),
    old = enCurve(cats, p.curve);
  assert.equal(e.placed, 4);
  assert.equal(e.placed, old.placed);
  assert.equal(e.past, 220);
  assert.equal(e.meter, old.meter);
  assert.equal(e.share, old.share);
  assert.deepEqual(
    e.levels.map(l => l.amt),
    old.levels.map(l => l.amt)
  );
  const fc = forecast(p, NOW),
    was = enEnough({ fi: fc.fi, share: old.share, have: e.have });
  assert.equal(e.number, was.value);
  assert.ok(e.number < e.fi, 'a life without what is past enough needs less');
  assert.ok(e.age <= Math.ceil(fc.fiAge), 'and the plan reaches it no later than FI');
  assert.match(e.how, /times 92%/);
});
