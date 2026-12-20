// SPDX-License-Identifier: AGPL-3.0-only
// From the persona dry runs (Dec 2026): a person between jobs whose cards are paid in full each month.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fourNumbers } from '../js/math/today.js';
import { focus } from '../js/math/focus.js';
import { candidates } from '../js/math/moves.js';

const NOW = new Date(2026, 11, 1);
const between = () => ({
  a: {
    age: 25,
    couple: 'no',
    works: ['between'],
    work: 'between',
    dependents: ['none'],
    home: 'rent',
    spend_home: 1200,
    spend_food: 450,
    spend_move: 130,
    spend_bills: 150,
    spend_fun: 300,
    health: 'own',
    retire_age: 50,
    deductible: 1000,
    accounts_done: true,
    debts_done: true,
    sources_done: true,
    why: ['okay'],
  },
  sources: [{ id: 's', kind: 'unemp', amt: 1700, per: 'month', ends: 'm3' }],
  accounts: [
    { id: 'c', kind: 'checking', bal: 3000 },
    { id: 'h', kind: 'hysa', bal: 12000 },
  ],
  debts: [{ id: 'd', kind: 'card', bal: 640, pif: true }],
  done: {},
});

test('a card paid in full each month has no debt-free date', () => {
  const tile = fourNumbers(between(), NOW).find(t => t.label === 'Debt-free date');
  assert.equal(tile.value, 'No debt');
  assert.equal(tile.sub, 'Your cards are paid in full each month');
});

test('more going out than coming in is said in words, never as "You keep -$530"', () => {
  const line = focus(between(), NOW, 'okay').line;
  assert.match(line, /more goes out than comes in/);
  assert.doesNotMatch(line, /You keep -/);
});

test('the big e move names the account once, not "a high-yield savings account" and then another', () => {
  const p = between();
  p.a.works = ['job'];
  p.a.work = 'job';
  p.a.pay_every = 'month';
  p.a.pay_amt = 4000;
  p.sources = [];
  p.accounts = [
    { id: 'c', kind: 'checking', bal: 1500 },
    { id: 's', kind: 'savings', bal: 500 },
  ];
  const m = candidates(p, NOW).find(x => x.id === 'bige');
  assert.ok(m, 'a big e move');
  assert.equal((m.why.match(/Keep it in/g) ?? []).length + (m.why.match(/Move it from/g) ?? []).length, 1);
});
