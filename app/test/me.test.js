// SPDX-License-Identifier: AGPL-3.0-only
// The place Me: what Profile lists (other people on the plan, a homeowner's home line, the list of other money in),
// the CSV in words with every source, and the skills offered next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { profile } from '../js/math/today/audit.js';
import { sheet } from '../js/math/people/coach.js';
import { skillsFor } from '../js/math/today/levels.js';
import { takeHome } from '../js/math/core/picture.js';
import { CLIENTS } from './clients.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
const NOW = new Date('2026-12-26T12:00:00');
const plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
const group = (p, id) => profile(p, data, NOW).groups.find(g => g.id === id);

test('Profile names each other person on the plan, with the way to where they are changed', () => {
  const row = group(plan('three-adults'), 'you').rows.find(r => r.label === 'Brother');
  assert.equal(row.value, 'On this plan');
  assert.equal(row.to, 'share');
  assert.ok(!group(plan('two-states'), 'you').rows.some(r => r.to === 'share'));
});

test('a homeowner\u2019s home line on Profile does not say Rent', () => {
  const label = id => group(plan(id), 'spend').rows.find(r => r.key === 'spend_home').label;
  assert.equal(label('three-adults'), 'Home and utilities');
  assert.equal(label('two-states'), 'Rent and utilities');
});

test('Other money in with a source listed is answered: it says Change, and is not counted as open', () => {
  const g = group(plan('three-adults'), 'in'),
    row = g.rows.find(r => r.label === 'Other money in');
  assert.equal(row.value, '1 listed');
  assert.equal(row.open, false);
  assert.ok(g.rows.some(r => r.label === 'Family help' && r.value === '$700 a month'));
  // Nobody said yet: it is still a question to answer.
  const q = plan('three-adults');
  q.sources = [];
  delete q.a.sources_done;
  assert.equal(group(q, 'in').rows.find(r => r.label === 'Other money in').open, true);
});

test('the open questions are one line on Profile, worded as one thing', () => {
  const todo = profile(plan('three-adults'), data, NOW).check.todo.filter(t => /questions/i.test(t.label));
  assert.equal(todo.length, 1);
  assert.equal(todo[0].label, 'More questions you can answer');
  assert.match(todo[0].note, /^\d+ are open\./);
});

test('the CSV says each choice in words and lists every source, so the money in adds up', () => {
  const p = plan('three-adults'),
    rows = sheet(p, data, NOW).split('\n');
  assert.ok(rows.some(r => r.startsWith('Who is this plan for?,The two of us')));
  assert.ok(!rows.some(r => /,(two_weeks|yes|getting),?$/.test(r)));
  assert.ok(rows.includes('Family help,700,'));
  assert.ok(rows.includes(`Take-home a month,${Math.round(takeHome(p).v * 100) / 100}`));
});

test('"After a tap on Another state the rate is asked next" is in the questions', () => {
  const q = id => data.questions.find(x => x.id === id);
  assert.equal(q('state').then, 'state_rate');
  assert.match(q('state').sub, /one state for now/);
  assert.match(q('state_rate').sub, /New York only/);
});

test('a skill the plan shows is already done is not offered as one of the next three', () => {
  globalThis.window = {};
  createRequire(import.meta.url)('../../game/data/skills.js');
  const S = globalThis.window.SKILLS,
    names = p => skillsFor(p, S, 60).map(s => s.name);
  const home = plan('family-home'); // on the big e step, $1,400 in cash, lives with family for free
  assert.ok(!names(home).includes('Save your first $1,000'));
  assert.ok(!names(home).includes('Get renters or home insurance'));
  assert.ok(names(home).includes('Move savings to a high-yield account'));
  // With no cash yet, the first $1,000 is offered.
  const none = plan('family-home');
  for (const x of none.accounts) x.bal = 0;
  assert.ok(names(none).includes('Save your first $1,000'));
});
