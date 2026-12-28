// SPDX-License-Identifier: AGPL-3.0-only
// The advice translator in the app (math/whatif/advice.js): every famous rule of the game's list gets exactly one reading
// for every client, and three clients are read by hand. The rules are the game's own file, loaded as the game does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { readings } from '../js/math/whatif/advice.js';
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

test('all 25 clients: every rule gets exactly one of the readings, with one line of why', () => {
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
    'six-months-first': 'later', // its step is ahead: the line says what to do for now (KRUG 10)
    'no-investing-until-debt-free': 'later', // fits the next step; the line says the match comes first
    'die-with-zero': 'later',
    'one-thousand-is-enough': 'now', // the debt at 8% or more is still there (KRUG 10)
    'max-the-401k-first': 'later',
    'give-when-rich': 'now', // steps 1, 2, 3
    'pay-off-the-mortgage-first': 'other', // a renter
    'stay-until-the-number': 'now', // steps 1 to 4, in a job
    'every-dollar-to-retirement': 'later',
    'frugal-is-freedom': 'now', // written for steps 1 to 6: the plan is inside that range (KRUG 10)
    'save-a-thousand-first': 'passed',
    'renting-is-throwing-money-away': 'later', // step 8, a renter
  });
  assert.equal(
    cards.rows.find(r => r.id === 'pay-off-the-mortgage-first').why,
    'You have no home with a mortgage on it.'
  );
  // The step number is the app's own: the full emergency fund is step 5 of the path (math/plan/map.js), not the game's 4.
  assert.match(
    cards.rows.find(r => r.id === 'six-months-first').why,
    /^The full emergency fund is step 5 of your path/
  );
  // A couple of 38 with kids, a home and a mortgage, building the full emergency fund: step 5, step 4 there.
  const family = of('couple-kids');
  assert.deepEqual([family.step, family.head], ['4', 'Build your full emergency fund']); // the app's name for it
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
    'pay-off-the-mortgage-first': 'other', // owes nothing: no mortgage to pay off early (KRUG 10)
    'stay-until-the-number': 'other',
    'every-dollar-to-retirement': 'other',
    'frugal-is-freedom': 'other', // work has stopped: the skill now is spending on purpose
    'save-a-thousand-first': 'passed',
    'renting-is-throwing-money-away': 'other',
  });
  assert.equal(READINGS.unlearn, 'No longer fits this plan: unlearn now');
});

// A blank answer is no fact about a life. Someone never asked where they live was told "You already own a home."
test('a rule that reads a blank answer needs that one answer first, with the way to it', () => {
  const read = change => {
    const p = structuredClone(CLIENTS.find(c => c.id === 'cards').plan);
    change(p);
    const t = readings(p, RULES, WHO.rules, fw, now, HIST);
    return Object.fromEntries(t.rows.map(r => [r.id, r]));
  };
  const home = read(p => delete p.a.home),
    rent = home['renting-is-throwing-money-away'];
  assert.deepEqual(
    [rent.kind, rent.why, rent.ask, rent.to],
    [
      'ask',
      'Who this rule is for depends on where you live, and that is still blank.',
      'where you live',
      'q/home?from=skills',
    ]
  );
  // The debts are in and none is a mortgage: that settles the other rule about a home, whatever the answer is.
  assert.equal(home['pay-off-the-mortgage-first'].kind, 'other');
  assert.equal(Object.values(home).filter(r => r.kind === 'ask').length, 1);
  // Never asked what they owe: not "You owe nothing". "I don't owe anything", tapped, is an answer.
  const none = (p, done) => Object.assign(p, { debts: [], a: { ...p.a, debts_done: done } });
  assert.equal(read(p => none(p, false))['no-investing-until-debt-free'].to, 'q/debts?from=skills');
  assert.equal(read(p => none(p, true))['no-investing-until-debt-free'].why, 'You owe nothing.');
  // Work blank: neither "in a steady job" nor "work has stopped" is known. Age blank: nor how near work stopping is.
  const work = read(p => (delete p.a.work, delete p.a.works));
  for (const id of ['max-the-401k-first', 'stay-until-the-number', 'invest-every-spare-dollar', 'frugal-is-freedom'])
    assert.deepEqual([work[id].kind, work[id].to], ['ask', 'q/work?from=skills'], id);
  const age = read(p => delete p.a.age);
  for (const id of ['every-dollar-to-retirement', 'frugal-is-freedom'])
    assert.deepEqual([age[id].kind, age[id].to], ['ask', 'q/age?from=skills'], id);
  // With every answer in, no rule asks for one.
  for (const c of CLIENTS)
    assert.ok(
      readings(c.plan, RULES, WHO.rules, fw, now, HIST).rows.every(r => r.kind !== 'ask' && !r.to),
      c.id
    );
  assert.equal(READINGS.ask, 'Needs one answer');
});

// KRUG 10 and 11: a why line never states a fact that is not true of the plan it is shown to. Every rule, all 25.
test('all 25 clients: what a why line states (debt at 8% or more, a mortgage, a step number, an age) is true', async () => {
  const { toPay, isHeavy } = await import('../js/math/core/picture.js'),
    { pathView } = await import('../js/math/today/today.js'),
    { learnsToSpend } = await import('../js/math/retire/spendlearn.js');
  let seen = 0;
  for (const c of CLIENTS) {
    const p = c.plan,
      t = readings(p, RULES, WHO.rules, fw, now, HIST),
      heavy = toPay(p).some(isHeavy),
      mortgage = toPay(p).some(d => d.kind === 'mortgage'),
      at = order.indexOf(t.step),
      ids = pathView(p, now).map(s => s.id);
    for (const r of t.rows) {
      const say = `${c.id}: ${r.id} reads ${r.kind}: ${r.why}`,
        idx = RULES.find(x => x.id === r.id).rightAt.map(x => order.indexOf(x));
      // "Already passed, before the high-interest debt is paid" is never said while that debt is there.
      if (r.kind === 'passed' && /high-interest debt/.test(WHO.rules[r.id].at)) assert.ok(!heavy, say);
      if (r.kind === 'passed') assert.ok(Math.max(...idx) < at, say);
      // "For later" is never said of a rule whose range the plan is inside, or past.
      if (r.kind === 'later') assert.ok(Math.min(...idx) > at, say);
      if (r.kind === 'unlearn') assert.ok(Math.max(...idx) < at, say);
      // A rule about paying off a mortgage is read for a plan only when it owns a home with a mortgage on it.
      if (r.id === 'pay-off-the-mortgage-first') assert.equal(r.kind !== 'other', p.a.home === 'own' && mortgage, say);
      if (r.id === 'no-investing-until-debt-free') assert.equal(r.kind !== 'other', toPay(p).length > 0, say);
      // Squeeze every dollar is never "fits you now" within five years of work stopping, or after it.
      if (r.id === 'frugal-is-freedom') assert.equal(r.kind === 'other', learnsToSpend(p), say);
      if (r.id === 'every-dollar-to-retirement' && r.kind !== 'other') assert.ok(p.a.age >= 18 && p.a.age <= 59, say);
      // A step number in a line is the number of that step on the app's own path.
      for (const [, n] of r.why.matchAll(/full emergency fund is step (\d)/g)) assert.equal(ids[n - 1], 'bige', say);
      assert.ok(!/job-loss fund|This plan (owes|does not own|has)/.test(r.why + (t.head ?? '')), say);
      seen += 1;
    }
  }
  assert.equal(seen, 24 * RULES.length);
});
