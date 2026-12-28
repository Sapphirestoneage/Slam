// SPDX-License-Identifier: AGPL-3.0-only
// Levels and skills from the game's tree, on the app's plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { level, skillsFor, SKILLS_FOR, brief, toolsFor } from '../js/math/today/levels.js';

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
  assert.match(brief(p).level, /^Level 2 of \d+: Starter emergency fund/);
  assert.equal(brief(p).skills, 1);
});

test('card debt at the match step: the match comes first, and investing and card offers wait', () => {
  const S = SKILLS,
    p = structuredClone(CLIENTS.find(c => c.id === 'cards').plan),
    next = skillsFor(p, S),
    all = skillsFor(p, S, 60).map(s => s.name);
  assert.equal(level(p).step, 'match');
  assert.equal(next[0].name, "Get all of your job's free retirement money");
  assert.ok(next.some(s => s.group === 'Paying off debt'));
  for (const no of ['Buy your first investment', 'Switch to a fund that owns the whole market', 'Earn a signup bonus'])
    assert.ok(!all.includes(no), no);
});

test('the calculators picked for a person all exist, and follow what they owe', () => {
  const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))),
    sims = [read('sims')].flatMap(x => x.sims ?? x).map(s => `sims/${s.id}`),
    decks = read('decks'),
    real = new Set([...sims, ...decks.decks.map(d => `deck/${d.id}`), ...decks.links.map(l => l[1])]);
  for (const c of CLIENTS) {
    const t = toolsFor(c.plan);
    assert.ok(t.length >= 3 && t.length <= 4, c.id);
    for (const to of t) assert.ok(real.has(to), `${c.id}: ${to}`);
  }
  assert.equal(toolsFor(CLIENTS.find(c => c.id === 'cards').plan)[0], 'sims/order');
});
