// SPDX-License-Identifier: AGPL-3.0-only
// The recurring steps (monthly check-in) and the twelve simulators.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { snapshot, checkin, outlook } from '../js/math/outlook.js';
import { runSim, RUN } from '../js/math/sims.js';
import { retirement } from '../js/math/retire.js';
import { forecast } from '../js/math/forecast.js';
import { leftOver, usableCash } from '../js/math/picture.js';

const { sims } = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url)));
const NOW = new Date(2026, 11, 4),
  sim = id => sims.find(s => s.id === id);
const base = () => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 400,
    match: 'yes',
    match_amt: 150,
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    autopay: 'yes',
    health: 'job',
    retire_age: 62,
    accounts_done: true,
    debts_done: true,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 9000 },
    { id: 'k', kind: 'k401', bal: 60000 },
  ],
  debts: [{ id: 'v', kind: 'card', bal: 6000, rate: 0.24 }],
  done: {},
});

test('check-in: a snapshot each time, due after 30 days, and what moved since the last one', () => {
  const p = base();
  assert.equal(checkin(p, NOW).due, true);
  p.history = [snapshot(p, new Date(2026, 10, 1))];
  // The snapshot also keeps what came in and went out that month, as the plan had it (math/progress.js reads them).
  const { in: cameIn, out: wentOut, ...rest } = p.history[0];
  assert.deepEqual(rest, { at: '2026-11-01', nw: 63000, cash: 9000, inv: 60000, owe: 6000 });
  assert.ok((cameIn == null || cameIn > 0) && (wentOut == null || wentOut > 0));
  assert.equal(checkin(p, NOW).due, true);
  assert.equal(checkin(p, new Date(2026, 10, 20)).due, false);
  p.debts[0].bal = 5200;
  p.accounts[1].bal = 61500;
  p.history.push(snapshot(p, NOW));
  const m = checkin(p, NOW).moved;
  assert.deepEqual([m.nw, m.owe, m.inv, m.cash], [2300, -800, 1500, 0]);
});

test('every simulator in the list has math, runs on its defaults, and leaves the saved plan alone', () => {
  const p = base(),
    before = JSON.stringify(p);
  assert.deepEqual(sims.map(s => s.id).sort(), Object.keys(RUN).sort());
  for (const s of sims) {
    const r = runSim(p, s, {}, NOW);
    assert.ok(r.line.length > 10 && Array.isArray(r.rows), s.id);
    for (const row of r.rows) assert.ok(!/NaN|undefined/.test(row.join(' ')), `${s.id}: ${row}`);
  }
  assert.equal(JSON.stringify(p), before);
});

test('lose my job: the gap is months times what drains, minus cash', () => {
  const r = runSim(base(), sim('joblost'), { months: 6, benefit: 0, trim: 0 }, NOW); // out 2,800 + 180 minimum = 2,980 a month
  assert.equal(r.rows[2][1], '3 months');
  assert.match(r.rows[3][1], /^\$8,880 more$/);
});

test('a one-time spend comes out of cash first, then investments', () => {
  const p = base(),
    r = runSim(p, sim('spend'), { amount: 10000 }, NOW);
  assert.equal(usableCash(r.q), 0);
  assert.equal(retirement(r.q).invested, 59000);
  assert.ok(retirement(r.q).fiAge >= retirement(p).fiAge);
});

test('a car on a loan adds a payment; a cheaper city lowers the FI number', () => {
  const p = base(),
    car = runSim(p, sim('car'), { price: 24000, how: 'l48', rate: 0.07 }, NOW);
  assert.match(car.rows[0][1], /^\$575 a month for 4 years$/);
  assert.equal(leftOver(car.q).v, leftOver(p).v - 575);
  const city = runSim(p, sim('city'), { rent: -400, other: 0, pay: 0, move: 5000 }, NOW);
  // The everyday part of the FI number comes down by a year of the lower rent over the 4% taken each year.
  const everyday = q => Math.round(forecast(q, NOW).fi - forecast(q, NOW).hp.v);
  assert.equal(everyday(city.q), everyday(p) - (400 * 12) / 0.04);
  assert.ok(outlook(city.q, NOW).fi < outlook(p, NOW).fi);
});

test('pre-tax and Roth tie when the rate later equals the rate now; the payoff choice names a winner', () => {
  assert.match(runSim(base(), sim('roth'), { amount: 7500, now: 0.22, later: 0.22 }, NOW).line, /^They tie/);
  assert.match(runSim(base(), sim('roth'), { amount: 7500, now: 0.22, later: 0.12 }, NOW).line, /^Pre-tax comes out/);
  assert.match(
    runSim(base(), sim('payoff'), { extra: 250 }, NOW).line,
    /^Paying the .* first comes out \$[\d,]+ ahead/
  );
});

test('rent or buy: a longer stay favors buying', () => {
  const short = runSim(base(), sim('rentbuy'), { stay: 3, price: 400000 }, NOW),
    long = runSim(base(), sim('rentbuy'), { stay: 10, price: 400000 }, NOW);
  assert.match(short.line, /renting comes out/);
  assert.equal(short.rows[0][1], '$2,275 a month'); // 360,000 at 6.5% for 30 years
  assert.ok(/buying comes out/.test(long.line) || /after year (1\d|2\d)/.test(long.rows[4][1]));
});
