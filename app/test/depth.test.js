// SPDX-License-Identifier: AGPL-3.0-only
// Experiments and depth: splitting shared costs, Main and three sims, gates, levers, life events, the decks of
// cards, and the deeper checks. Every test plan here is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runSim } from '../js/math/sims.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const { sims } = read('../data/sims.json');
const NOW = new Date(2026, 11, 1);
const sim = id => sims.find(s => s.id === id);
const plan = (more = {}, debts = []) => ({
  started: '2026-11-01',
  revealed: true,
  a: {
    age: 31,
    couple: 'no',
    work: 'job',
    health: 'job',
    dependents: ['none'],
    pay_every: 'month',
    pay_amt: 5200,
    filing: 'single',
    state: 'NYC',
    spend_home: 1500,
    spend_food: 500,
    spend_move: 300,
    spend_bills: 300,
    spend_fun: 300,
    retire_monthly: 200,
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
    ...more,
  },
  st: {},
  accounts: [
    { id: 'c', kind: 'checking', bal: 3000, role: 'hub' },
    { id: 's', kind: 'savings', bal: 4000 },
    { id: 'k', kind: 'k401', bal: 30000 },
  ],
  debts,
});
const CARD = { id: 'v', kind: 'card', bal: 6000, rate: 0.22, min: 150 };
const LOAN = { id: 'l', kind: 'student', bal: 12000, rate: 0.05, min: 130 };

test('shared costs split three ways: equal, by income, and with work at home counted', () => {
  const r = runSim(plan(), sim('split'), { shared: 3000, mine: 2000, theirs: 6000, hours: 10, rate: 20 }, NOW);
  // By income: 2,000 of 8,000 is a quarter. Work at home: 10 x 52 / 12 x 20 = 866.67 a month.
  assert.deepEqual(
    r.rows.map(x => x[1]),
    ['You $1,500, them $1,500', 'You $750, them $2,250', 'You $100, them $2,900']
  );
  // With no number picked, what you bring home comes from the plan (5,200 a month).
  assert.match(runSim(plan(), sim('split'), { theirs: 5200 }, NOW).how, /your take-home \$5,200 out of \$10,400/);
});
