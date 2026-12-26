// SPDX-License-Identifier: AGPL-3.0-only
// The advice translator in the app (math/advice.js): every famous rule of the game's list gets exactly one reading
// for every client, and three clients are read by hand. The rules are the game's own file, loaded as the game does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { readings } from '../js/math/advice.js';
import { CLIENTS } from './clients.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8'),
  game = vm.createContext({});
vm.runInContext(read('../../game/core/frameworks.js'), game);
const [RULES, order, heads] = JSON.parse(vm.runInContext('JSON.stringify([FW_UNLEARN, FW_ORDER, FW_STEP_HEAD])', game)),
  fw = { order, heads, translate: vm.runInContext('fwTranslate', game) },
  WHO = JSON.parse(read('../data/advice.json')),
  HIST = JSON.parse(read('../data/history.json')),
  READINGS = WHO.readings,
  now = new Date('2026-12-01T12:00:00');
const of = id => readings(CLIENTS.find(c => c.id === id).plan, RULES, WHO.rules, fw, now, HIST),
  kinds = t => Object.fromEntries(t.rows.map(r => [r.id, r.kind]));

test('who each rule was written for: a row for every rule of the game, and for nothing else', () => {
  assert.deepEqual(Object.keys(WHO.rules).sort(), RULES.map(r => r.id).sort());
  assert.match(WHO.source, /SLAM's own reading/);
  for (const [id, w] of Object.entries(WHO.rules)) {
    assert.ok(w.who.startsWith('Written for ') && w.at.length > 10, id);
    assert.equal(Object.keys(w.if).length > 0, !!w.else, `${id}: a line for the plan it was not written for`);
  }
});

test('all 25 clients: every rule gets exactly one of the five readings, with one line of why', () => {
  for (const c of CLIENTS) {
    const t = readings(c.plan, RULES, WHO.rules, fw, now, HIST);
    // A blank balance hides the step of the path (SLAM-NIGHT-1): no rule is read until the amounts are in.
    if (t.wait) {
      assert.equal(c.id, 'blanks');
      assert.match(t.wait, /needs \d+ amounts? first/);
      assert.deepEqual(t.rows, []);
      continue;
    }
    assert.equal(t.rows.length, RULES.length, c.id);
    assert.ok(order.includes(t.step) && t.head && t.how, c.id);
    for (const r of t.rows) {
      assert.ok(READINGS[r.kind], `${c.id}: ${r.id} reads as ${r.kind}`);
      assert.ok(typeof r.why === 'string' && r.why.length > 10 && !/undefined|null/.test(r.why), `${c.id}: ${r.id}`);
    }
  }
});

test('three clients, by hand', () => {
  // Late 20s, a job, renting, card balances: on step 3 of the path, the match ("Get the full match", step 2 there).
  const cards = of('cards');
  assert.deepEqual([cards.step, cards.head], ['2', 'Get the full match']);
  assert.deepEqual(kinds(cards), {
    'cut-every-treat': 'passed', // fits step 1 only
    'invest-every-spare-dollar': 'later', // steps 5 and 6
    'six-months-first': 'unlearn', // shown at steps 1 and 2
    'no-investing-until-debt-free': 'unlearn', // shown at step 2, and this plan has debts
    'die-with-zero': 'later',
    'one-thousand-is-enough': 'passed',
    'max-the-401k-first': 'later',
    'give-when-rich': 'now', // steps 1, 2, 3
    'pay-off-the-mortgage-first': 'other', // a renter
    'stay-until-the-number': 'now', // steps 1 to 4, in a job
    'every-dollar-to-retirement': 'later',
    'frugal-is-freedom': 'later', // fits steps 1, 3, 4, 6: not 2, and not all of them behind
    'save-a-thousand-first': 'passed',
    'renting-is-throwing-money-away': 'later', // step 8, a renter
  });
  assert.equal(cards.rows.find(r => r.id === 'pay-off-the-mortgage-first').why, 'This plan does not own a home.');
  assert.match(cards.rows.find(r => r.id === 'six-months-first').why, /^The big fund is step 4/);
  // A couple of 38 with kids, a home and a mortgage, building the full emergency fund: step 5, step 4 there.
  const family = of('couple-kids');
  assert.deepEqual([family.step, family.head], ['4', 'Build your job-loss fund']);
  assert.deepEqual(kinds(family), {
    'cut-every-treat': 'passed',
    'invest-every-spare-dollar': 'later',
    'six-months-first': 'now',
    'no-investing-until-debt-free': 'passed', // step 3
    'die-with-zero': 'later',
    'one-thousand-is-enough': 'unlearn', // shown at step 4
    'max-the-401k-first': 'later',
    'give-when-rich': 'passed',
    'pay-off-the-mortgage-first': 'later', // an owner: it fits at step 9
    'stay-until-the-number': 'now',
    'every-dollar-to-retirement': 'later',
    'frugal-is-freedom': 'now',
    'save-a-thousand-first': 'passed',
    'renting-is-throwing-money-away': 'other', // an owner
  });
  // 78, retired, a home, no debt: work has stopped, and the money lasts in all 136 stretches of history on After
  // work stops, so "Make work optional" (step 9).
  const retired = of('retired');
  assert.deepEqual([retired.step, retired.head], ['9', 'Make work optional']);
  assert.deepEqual(kinds(retired), {
    'cut-every-treat': 'passed',
    'invest-every-spare-dollar': 'other', // for working years ahead
    'six-months-first': 'other', // does not live on pay
    'no-investing-until-debt-free': 'other', // owes nothing
    'die-with-zero': 'now',
    'one-thousand-is-enough': 'passed',
    'max-the-401k-first': 'other', // no paycheck
    'give-when-rich': 'passed',
    'pay-off-the-mortgage-first': 'now',
    'stay-until-the-number': 'other',
    'every-dollar-to-retirement': 'other',
    'frugal-is-freedom': 'unlearn',
    'save-a-thousand-first': 'passed',
    'renting-is-throwing-money-away': 'other',
  });
  assert.equal(READINGS.unlearn, 'No longer fits this plan: unlearn now');
});
