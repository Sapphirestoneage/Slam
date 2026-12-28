// SPDX-License-Identifier: AGPL-3.0-only
// One glossary: every term has a plain meaning, and a typical value is a suggestion until it is accepted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { typicalOf } from '../js/math/core/rough.js';

const g = JSON.parse(readFileSync(new URL('../data/glossary.json', import.meta.url), 'utf8'));

test('the glossary: each term once, with a short plain meaning', () => {
  const ids = g.terms.map(t => t.id);
  assert.equal(new Set(ids).size, ids.length);
  const spellings = g.terms.flatMap(t => [t.term, ...(t.also ?? [])].map(w => w.toLowerCase()));
  assert.equal(new Set(spellings).size, spellings.length, 'no spelling opens two entries');
  for (const t of g.terms) {
    assert.ok(t.say.length >= 30 && t.say.length <= 220, `${t.term}: one or two plain sentences`);
  }
  for (const must of [
    'Starter emergency fund',
    'Full emergency fund',
    'Coast FI',
    'Quiet Quitting FI',
    'Emergency fund',
    'High-interest debt',
    'Left over',
    'Minimum payment',
    'Typical value',
  ])
    assert.ok(
      g.terms.some(t => t.term === must),
      must
    );
});

test('a typical value is offered only until the person gives their own', () => {
  const p = { a: { age: 30, work: 'job', pay_every: 'month', pay_amt: 4000 }, st: {}, debts: [], accounts: [] };
  assert.equal(typicalOf(p, 'spend_home'), 1275, '32% of take-home, to the nearest 25');
  assert.equal(typicalOf(p, 'pay_amt'), null, 'only for the spending groups');
  p.a.spend_home = 900;
  assert.equal(typicalOf(p, 'spend_home'), null);
  assert.equal(typicalOf({ a: { age: 30, work: 'between' }, st: {} }, 'spend_food'), null, 'no pay to lean on');
});

// A word in a line of text finds its entry by any of its spellings. An entry with no coach word must not break that
// (it did once: every question page failed to draw).
test('every spelling finds its entry, a coach word too', async () => {
  const { setGlossary, termOf } = await import('../js/terms.js');
  setGlossary(g);
  for (const t of g.terms)
    for (const w of [t.term, ...(t.also ?? []), ...(t.coach ? [t.coach] : [])])
      assert.equal(termOf(w.toUpperCase())?.id, t.id, w);
  assert.equal(termOf('Little e').term, 'Starter emergency fund');
  assert.equal(termOf('no such word'), undefined);
});
