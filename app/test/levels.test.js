// SPDX-License-Identifier: AGPL-3.0-only
// Levels and skills from the game's tree, on the app's plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { level, skillsFor, SKILLS_FOR, brief } from '../js/math/levels.js';

globalThis.window = {};
createRequire(import.meta.url)('../../game/data/skills.js');
const SKILLS = window.SKILLS;
const base = () => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 4000,
    retire_monthly: 0,
    match: 'none',
    spend_home: 1500,
    spend_food: 500,
    spend_move: 100,
    spend_bills: 200,
    spend_fun: 300,
    health: 'job',
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
  },
  accounts: [{ id: 'k', kind: 'checking', bal: 300 }],
  debts: [{ id: 'c', kind: 'card', bal: 3000, rate: 0.24 }],
  done: {},
});

test('every skill group named for a step exists in the game tree', () => {
  for (const g of Object.values(SKILLS_FOR).flat()) assert.ok(SKILLS[g], g);
});

test('your level is your place on the path, and it rises as steps get done', () => {
  const p = base(),
    a = level(p);
  assert.equal(a.step, 'littlee');
  assert.equal(a.no, 2);
  p.accounts[0].bal = 1500;
  assert.equal(level(p).step, 'heavy');
  assert.ok(level(p).no > a.no);
});

test('skills fit the step, mix groups, and drop off once done', () => {
  const p = base(),
    s = skillsFor(p, SKILLS);
  assert.equal(s.length, 3);
  assert.ok(new Set(s.map(x => x.group)).size > 1);
  p.skills = { [s[0].id]: '2026-12-04' };
  assert.ok(!skillsFor(p, SKILLS).some(x => x.id === s[0].id));
  assert.match(brief(p).level, /^Level 2 of \d+: Little e/);
  assert.equal(brief(p).skills, 1);
});
