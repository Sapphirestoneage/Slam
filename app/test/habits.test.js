// SPDX-License-Identifier: AGPL-3.0-only
// Small habits (js/math/whatif/habits.js): the four monthly questions, a careful month, the days money moves.
// One made-up person: $2,000 every two weeks (26 a year, 4,333.33 a month); 2,900 goes out and a card asks for 150, so
// 1,283.33 is left. $4,000 in cash (past the starter fund) and a card at 22%.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { HABITS, nextPlace } from '../js/math/whatif/habits.js';
import { deck, choose } from '../js/math/whatif/decks.js';
import { days } from '../js/math/today/daily.js';

const all = JSON.parse(readFileSync(new URL('../data/decks.json', import.meta.url))),
  NOW = new Date(2026, 11, 15, 12),
  later = n => new Date(2026, 11, 15 + n, 12),
  plan = (a = {}, top = {}) => ({
    started: '2026-11-01',
    revealed: true,
    a: {
      ...{
        age: 31,
        couple: 'no',
        work: 'job',
        health: 'job',
        dependents: ['none'],
        pay_every: 'two_weeks',
        pay_amt: 2000,
      },
      ...{ spend_home: 1500, spend_food: 500, spend_move: 300, spend_bills: 300, spend_fun: 300 },
      ...{ accounts_done: true, debts_done: true, payday: '2026-12-18' },
      ...a,
    },
    st: {},
    accounts: [{ id: 'c', kind: 'checking', name: 'Hub', bal: 4000, role: 'hub' }],
    debts: [{ id: 'v', kind: 'card', name: 'Visa', bal: 6000, rate: 0.22, min: 150 }],
    ...top,
  }),
  first = (p, id, now = NOW) =>
    deck(
      p,
      all.decks.find(d => d.id === id),
      { questions: [] },
      now,
      all
    ).cards[0];

test('the next spare dollar: starter fund, then high-interest debt, then the full fund, then investing', () => {
  const cash = (bal, debts) => plan({}, { accounts: [{ id: 's', kind: 'hysa', bal }], ...(debts && { debts }) });
  assert.match(nextPlace(cash(0)), /starter emergency fund/);
  assert.equal(nextPlace(cash(9000)), 'your high-interest debt, Visa first');
  assert.equal(nextPlace(cash(9000, [])), 'your full emergency fund');
  assert.equal(nextPlace(cash(90000, [])), 'investing');
  assert.equal(nextPlace(cash(undefined)), null, 'cash not known yet: no place is named');
});

test('the four questions: the plan answers two, you tap two, and last month stands beside them', () => {
  const p = plan();
  let c = first(p, 'four');
  assert.deepEqual(c.rows, [
    ['1. Comes in', '$4,333 a month'],
    ['2. Goes out', '$3,050 a month'],
  ]);
  // 1,283.33 left: a quarter 320.8, half 641.7, all 1,283.3, each to the nearest 50.
  assert.deepEqual(
    c.taps[0].opts.map(o => o[0]),
    [0, 300, 650, 1250]
  );
  choose(p, c.key, c.taps[0], 650, NOW);
  choose(p, c.key, c.taps[1], 'food', NOW);
  assert.deepEqual(p.reflect, { '2026-12': { save: 650, better: 'food' } });
  c = first(p, 'four');
  assert.match(
    c.text,
    /keep \$650, and the one thing is: eat at home more\. What you keep goes to your high-interest debt/
  );
  c = first(p, 'four', later(30));
  assert.deepEqual(c.rows[2], ['Said in Dec 2026', 'keep $650, Eat at home more']);
  assert.equal(c.taps[0].on, undefined, 'a new month starts open');
});

test('a careful month: one tick a day, a tick can go back, a missed day is never named, and it ends by itself', () => {
  const p = plan(),
    act = (k, now) => {
      const c = first(p, 'careful', now);
      choose(
        p,
        c.key,
        c.acts.find(a => a.k === k),
        c.acts.find(a => a.k === k).v,
        now
      );
    };
  assert.match(first(p, 'careful').text, /goes to your high-interest debt/);
  assert.match(first(p, 'careful').how, /At most about \$300/);
  act('start', NOW);
  act('day', NOW);
  assert.match(first(p, 'careful').text, /^Day 1 of 30, 1 day ticked, today too/);
  act('day', NOW);
  assert.deepEqual(p.careful.days, []);
  act('day', later(2));
  assert.match(first(p, 'careful', later(3)).text, /^Day 4 of 30, 1 day ticked\. Did you/);
  assert.ok(days(p, later(3)).has('2026-12-17'), 'a tick is a day on Today’s two');
  assert.match(first(p, 'careful', later(30)).text, /30 days are over: 1 day ticked/);
  act('stop', later(30));
  assert.equal(p.careful, undefined);
});

test('the days money moves: pay, the transfer the day after, home and debts on their days, a guess marked', () => {
  // Dec 15 to Jan 14. Paydays Dec 18 and Jan 1. 1,283.33 / (26 / 12) = 592.3 a payday, the day after each.
  const m = HABITS.moveDays(plan({ rent_day: 5 }), NOW);
  assert.equal(m.state, 'ok');
  assert.deepEqual(m.rows, [
    ['Dec 15: Debt payments (day is a guess)', '$150 from Hub'],
    ['Dec 18: Pay lands', '$2,000 in Hub'],
    ['Dec 19: Set up: move on its own', '$592 to your high-interest debt, Visa first'],
    ['Jan 1: Pay lands', '$2,000 in Hub'],
    ['Jan 2: Set up: move on its own', '$592 to your high-interest debt, Visa first'],
    ['Jan 5: Home', '$1,500 from Hub'],
    ['Through the month: bills', '$300 from Hub'],
  ]);
  assert.equal(HABITS.moveDays(plan({ payday: undefined }), NOW).state, 'ask');
  assert.equal(HABITS.moveDays(plan({ spend_home: 4000 }), NOW).state, 'tight');
});

test('every client: the habit cards say something and never a broken number', () => {
  for (const { id, plan: p } of CLIENTS)
    for (const d of ['four', 'careful', 'movedays']) {
      const c = first(p, d);
      assert.doesNotMatch(
        JSON.stringify([c.text, c.how, c.rows, c.taps, c.acts]),
        /NaN|undefined|null|\{\w+\}/,
        `${id} ${d}`
      );
    }
});
