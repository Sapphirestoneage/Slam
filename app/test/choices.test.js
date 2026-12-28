// SPDX-License-Identifier: AGPL-3.0-only
// What a choice costs elsewhere and the now-and-later slider (js/math/whatif/scen.js), by hand.
// One made-up person: $5,000 a month in, $3,000 out, so $2,000 is left; $20,000 in cash; no debt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { CHOICES, elsewhere } from '../js/math/whatif/scen.js';
import { deck, choose } from '../js/math/whatif/decks.js';
import { lifeMarks } from '../js/math/plan/life.js';
import { runSim } from '../js/math/whatif/sims.js';
import { forecast } from '../js/math/plan/forecast.js';

const all = JSON.parse(readFileSync(new URL('../data/decks.json', import.meta.url))),
  NOW = new Date(2026, 11, 15, 12),
  plan = (a = {}, top = {}) => ({
    started: '2026-11-01',
    a: {
      ...{ age: 35, couple: 'no', work: 'job', health: 'job', dependents: ['none'], pay_every: 'month', pay_amt: 5000 },
      ...{ spend_home: 1500, spend_food: 600, spend_move: 300, spend_bills: 300, spend_fun: 300 },
      ...{ accounts_done: true, debts_done: true, retire_age: 60, work_hours: 40, commute: 5, work_costs: 125 },
      ...a,
    },
    st: {},
    accounts: [
      { id: 'c', kind: 'hysa', bal: 20000 },
      { id: 'k', kind: 'k401', bal: 60000 },
    ],
    debts: [],
    ...top,
  }),
  heavy = { debts: [{ id: 'v', kind: 'card', bal: 6000, rate: 0.24, min: 150 }] },
  first = (p, id) =>
    deck(
      p,
      all.decks.find(d => d.id === id),
      { questions: [] },
      NOW,
      all
    ).cards[0];

test('a choice once: it leaves cash, the hours it takes, and what is more than the cash there is', () => {
  const p = plan({}, { goals: [{ id: 'g', kind: 'car', cost: 8000, when: 'y1' }] }),
    e = elsewhere(p, { amt: 1000, how: 'once' }, NOW);
  // Real wage: (5,000 - 125) / (45 hours x 52 / 12) = 4,875 / 195 = $25 an hour, so $1,000 is 40 hours.
  assert.equal(e.hours, 40);
  assert.equal(e.short, 0);
  assert.equal(p.accounts[0].bal, 20000, 'the real plan is never touched');
  // $25,000 is $5,000 more than the cash, 3 months of the $2,000 left over.
  const big = elsewhere(p, { amt: 25000, how: 'once' }, NOW);
  assert.deepEqual([big.short, big.wait], [5000, 3]);
  assert.ok(
    big.moved.some(m => /emergency fund/i.test(m.label)),
    'a fund it empties is ahead again'
  );
});

test('a choice every month: a goal funded at what is left over comes later, and so does work optional', () => {
  const p = plan({}, { goals: [{ id: 'g', kind: 'car', cost: 8000, when: 'y1' }] }),
    e = elsewhere(p, { amt: 1500, how: 'monthly' }, NOW);
  // The car asks 8,000 / 12 = $670 a month, so it is in place in 12 months. With $500 left it takes 16, so 4 later.
  assert.equal(e.moved.find(m => /a car/.test(m.label)).gap, 4);
  assert.ok(e.fi > 0);
  const c = first(p, 'choice');
  choose(p, c.key, c.taps[1], 'monthly', NOW);
  choose(p, c.key, c.taps[0], 200, NOW);
  assert.deepEqual(p.sims['choice.cost'], { how: 'monthly', amt: 200 });
  assert.match(first(p, 'choice').text, /^\$200 a month is a yes to one thing/);
});

test('now and later: half of what is left over enjoyed now, and both lives follow', () => {
  const p = plan(),
    s = CHOICES.selves(p, NOW, all, { share: 50 }),
    base = forecast(p, NOW).fiAge,
    then = forecast(plan({ spend_home: 2500 }), NOW).fiAge;
  assert.equal(s.amt, '$1,000');
  assert.equal(s.invest, '$1,000');
  assert.ok(then > base);
  assert.deepEqual(s.rows[0], ['You now', '$1,000 more a month to enjoy']);
  assert.equal(s.rows[1][1], `about age ${Math.round(then)}`);
  assert.equal(s.rows[3][1], `$${Math.round(12000 * (then - 35)).toLocaleString('en-US')}`);
  // High-interest debt and the starter fund come before wants, so the slider waits.
  assert.equal(CHOICES.selves(plan({}, heavy), NOW).state, 'wait');
  assert.equal(CHOICES.selves(plan({ spend_fun: 9000 }), NOW).state, 'short');
  assert.equal(CHOICES.selves(plan({}, { debts: [{ id: 'v', kind: 'card' }] }), NOW).state, 'none');
});

test('time off on the timeline: the month it starts, what it costs, and back at work', () => {
  // $3,000 out a month and no debt payments: six months off cost $18,000. June 2027 is 6 months from December 2026.
  const x = { months: 6, back: 0 },
    p = plan({}, { stretches: [{ id: 's', sim: 'break', title: 'Take a break', x, start: '2027-06' }] }),
    [off, back] = lifeMarks(p, NOW);
  assert.deepEqual([off.can, off.year, off.age, off.canText], [6, 2027, 36, 'Jun 2027']);
  assert.match(off.note, /^6 months off\. It costs about \$18,000/);
  assert.deepEqual([back.can, back.canText, back.label], [12, 'Dec 2027', 'Back at work']);
  const sim = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url))).sims.find(s => s.id === 'break');
  assert.equal(runSim(p, sim, x, NOW).rows[0][1], '$18,000', 'the simulator says the same cost');
  // Spending not known yet: the cost waits. A break that is over is not on the line ahead.
  assert.match(lifeMarks({ ...p, a: { age: 35 } }, NOW)[0].note, /needs your spending/);
  assert.deepEqual(lifeMarks(p, new Date(2028, 5, 1)), []);
});

test('every client: both cards say something and never a broken number', () => {
  for (const { id, plan: p } of CLIENTS)
    for (const d of ['choice', 'selves']) {
      const c = first(p, d);
      assert.doesNotMatch(JSON.stringify([c.text, c.how, c.rows, c.taps]), /NaN|undefined|null|\{\w+\}/, `${id} ${d}`);
    }
});
