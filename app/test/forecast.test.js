// SPDX-License-Identifier: AGPL-3.0-only
// The forecast: left-over money follows the path, saved life changes count, and guesses make a range.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { forecast, timeline, monthOf } from '../js/math/plan/forecast.js';
import { EFFECTS } from '../js/math/whatif/sims.js';
import { rangeFor } from '../js/math/today/sharpen.js';
import { retirement } from '../js/math/retire/retire.js';
import { outlook } from '../js/math/plan/outlook.js';

const { sims } = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url)));
const NOW = new Date(2026, 11, 1);
// Take-home 5,000, spending 2,800, so 2,200 is left over. 450 a month already goes to retirement.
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
    match: 'yes',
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
  st: {},
  accounts: [
    { id: 'c', kind: 'checking', bal: 0 },
    { id: 'k', kind: 'k401', bal: 40000 },
  ],
  debts: [],
  done: {},
});

test('following the plan beats today’s pace when money is left over, and matches it when none is', () => {
  const p = base(),
    fc = forecast(p, NOW);
  assert.ok(fc.fiAge < retirement(p).fiAge - 5);
  assert.equal(fc.paceAge, retirement(p).fiAge);
  p.a.spend_fun = 2600; // nothing left over now
  const flat = forecast(p, NOW),
    pace = retirement(p);
  assert.ok(Math.abs(flat.fiAge - pace.fiAge) < 0.2, `${flat.fiAge} vs ${pace.fiAge}`);
});

test('the order of the path: little e, then big e, and only then investing', () => {
  const fc = forecast(base(), NOW);
  assert.equal(fc.littleAt, 1); // 1,000 at 2,200 a month
  assert.equal(fc.bigAt, 8); // big e is 6 months of 2,800 = 16,800: full after the 8th month
  // In the first months only the 450 goes in: 40,000 growing 7% a year plus 450 x 12 is about 48,400 after a year.
  assert.ok(fc.vals[1] > 48000 && fc.vals[1] < 60000, String(fc.vals[1]));
});

test('heavy debt comes before big e and investing', () => {
  const p = base();
  p.accounts[0].bal = 1000;
  const without = forecast(p, NOW);
  p.debts = [{ id: 'v', kind: 'card', bal: 11000, rate: 0.24 }];
  const withDebt = forecast(p, NOW);
  assert.ok(withDebt.bigAt > without.bigAt + 4);
  assert.ok(withDebt.fiAge > without.fiAge);
});

test('a saved life change counts from its month on, and not before', () => {
  const p = base(),
    plain = forecast(p, NOW);
  p.stretches = [{ id: 's1', sim: 'kid', title: 'Have a kid', x: { cost: 1500, care: 1500 }, start: monthOf(NOW, 36) }];
  const kid = forecast(p, NOW);
  assert.deepEqual(kid.vals.slice(0, 4), plain.vals.slice(0, 4)); // the first three years are the same
  assert.ok(kid.fiAge > plain.fiAge + 2);
  // Years of cost, not forever: the everyday part of the FI number stays. The health part follows the later age.
  const everyday = fc => Math.round(fc.fi - fc.hp.v);
  assert.equal(everyday(kid), everyday(plain));
  assert.ok(kid.hp.bridge < plain.hp.bridge && kid.hp.lasting > plain.hp.lasting);
  p.stretches = [{ id: 's2', sim: 'city', x: { rent: -400, other: 0, pay: 0, move: 5000 }, start: monthOf(NOW, 12) }];
  const city = forecast(p, NOW);
  assert.equal(everyday(city), everyday(plain) - (400 * 12) / 0.04); // a lasting change moves the FI number
  assert.ok(city.fiAge < plain.fiAge);
});

test('every life change that can be saved is a simulator, and gives effects from its defaults', () => {
  // "event" is the effect of a life-event card (data/decks.json), not of a simulator: test/depth.test.js tries it.
  for (const id of Object.keys(EFFECTS).filter(k => k !== 'event')) {
    const sim = sims.find(s => s.id === id);
    assert.ok(sim, id);
    const x = Object.fromEntries(sim.inputs.map(i => [i.k, i.d]));
    for (const e of EFFECTS[id](base(), x))
      assert.ok(
        Object.values(e).every(v => v == null || typeof v !== 'number' || Number.isFinite(v)),
        id
      );
  }
});

test('a goal and a next job are part of the months ahead', () => {
  const p = base();
  p.accounts = [{ id: 'c', kind: 'checking', bal: 5000 }]; // the starter emergency fund comes before a goal
  Object.assign(p.a, { goal_kind: 'wedding', goal_amt: 24000, goal_when: 'y2' });
  assert.deepEqual(
    timeline(p, NOW).map(e => [e.from, e.to, e.spend]),
    [[0, 24, 1000]]
  );
  const q = base();
  Object.assign(q.a, { work: 'between', between_in: 500, next_when: 'm3', next_pay: 4500 });
  assert.deepEqual(
    timeline(q, NOW).map(e => [e.from, e.to, e.income]),
    [[3, Infinity, 4000]]
  );
});

test('guesses make a range; exact numbers close it', () => {
  const p = base(),
    fiAt = (q, n) => forecast(q, n)?.fiAt ?? null;
  const exact = rangeFor(p, fiAt, NOW);
  assert.equal(exact.low, exact.high);
  p.st = { spend_fun: 'guess', pay_amt: 'guess' };
  const r = rangeFor(p, fiAt, NOW);
  assert.ok(r.low < r.base && r.high > r.base);
});

// KRUG 23. A break from work for a couple stops one pay, by one tap. $3,300 every two weeks is 3,300 x 26 / 12 =
// $7,150 a month; $2,200 is $4,767; both are $11,917.
test('a break for a couple stops the pay that was tapped, and both with no tap; one person has nothing to tap', async () => {
  const { CLIENTS } = await import('./clients.js'),
    { runSim } = await import('../js/math/whatif/sims.js'),
    { breakWho } = await import('../js/math/whatif/timeoff.js'),
    p = structuredClone(CLIENTS.find(c => c.id === 'couple-kids').plan),
    off = who => Math.round(-EFFECTS.break(p, { months: 6, back: 0, who })[0].income);
  assert.deepEqual([off('me'), off('partner'), off('both'), off(undefined)], [7150, 4767, 11917, 11917]);
  assert.deepEqual(
    breakWho(p).map(c => c[0]),
    ['me', 'partner', 'both']
  );
  // The cost of the time off: spending and minimums (7,400 + 290) less the pay that keeps coming (4,767) = 2,923 a
  // month, times 6 = 17,540 (17,538 before the cents are rounded).
  const sim = sims.find(s => s.id === 'break'),
    r = runSim(p, sim, { months: 6, back: 0, who: 'me' });
  assert.match(r.line, /^6 months off costs \$17,5\d\d,/);
  assert.match(r.how, /\$2,923 a month of spending and minimums, after the \$4,767 a month that still comes in/);
  const one = structuredClone(CLIENTS.find(c => c.id === 'cards').plan);
  assert.deepEqual(breakWho(one), []);
  assert.match(runSim(one, sim, { months: 6, back: 0 }).how, /with no pay/);
});
