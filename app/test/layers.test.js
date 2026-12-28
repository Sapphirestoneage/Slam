// SPDX-License-Identifier: AGPL-3.0-only
// "Turn it" (SLAM-VISION-1, part 10): the plan as layers. Main is the line the growth chart already draws, a Sim is
// simPlan's line, and Lean, Usual and Comfortable price every goal at 75, 100 and 125 percent. Made-up clients only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { layers, allOneWay } from '../js/math/plan/layers.js';
import { growth } from '../js/math/plan/outlook.js';
import { simPlan } from '../js/math/whatif/scen.js';
import { everyGoal } from '../js/math/plan/goalplans.js';

const NOW = new Date(2026, 11, 15);
const plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
const by = (L, name) => L.layers.find(l => l.name === name);
const names = L => L.layers.map(l => l.name);
// A layer's line is a growth line, with a blank (null) past its own last age.
const sameLine = (layer, L, g) =>
  assert.deepEqual(
    layer.vals,
    L.ages.map((_, i) => g.plan[i] ?? null)
  );
// A car in 3 years and a trip at 70, on a plan with no goal of its own.
const twoGoals = p => {
  p.goals = [
    { id: 'g1', kind: 'car', cost: 30000, when: 'y3' },
    { id: 'g2', kind: 'travel', cost: 20000, when: 'age:70' },
  ];
  return p;
};

test('a new plan with no goal and no Sim has one layer, Main, and it is the growth chart\u2019s own line', () => {
  const p = plan('cards'),
    L = layers(p, NOW),
    g = growth(p, NOW);
  assert.deepEqual(names(L), ['Main']);
  assert.deepEqual(L.ages, g.ages);
  assert.deepEqual(L.layers[0].vals, g.plan);
  assert.equal(L.layers[0].stop, g.stop);
  assert.deepEqual(L.layers[0].goals, []);
  assert.equal(L.lifeTop, 1000); // no goal: the flat line still gets a scale
  assert.match(L.layers[0].lifeSay, /^No goal with a cost and a date yet\.$/);
  assert.match(L.how, /Lean, Usual, Comfortable price every goal .* \(75, 100, 125 percent .* once one has a price/);
});

test('two goals: the life line adds up their prices by hand, at 75, 100 and 125 percent', () => {
  // Prices at their dates (math/plan/rises.js). The car in 3 years, x 0.98771^3 = 0.96358: 30,000 is 28,907.31, so $28,910;
  // Lean 22,500 is $21,680; Comfortable 37,500 is $36,130. The trip at 70, x 0.98927^20 = 0.80594: 20,000 is $16,120,
  // Lean 15,000 is $12,090, Comfortable 25,000 is $20,150. Together: 45,030, 33,770 and 56,280.
  // The client is 28. The car is wanted in 3 years and paid when its money is in place (one date on every screen): the
  // cards are gone in month 13, then $887 a month. $28,910 takes 33 months: month 46, age 32. Lean, $21,680: 25 months,
  // month 38, age 31. Comfortable, $36,130: 41 months, month 54, age 33 (32.5, rounded).
  const p = twoGoals(plan('cards')),
    L = layers(p, NOW),
    at = (name, age) => by(L, name).life[age - L.ages[0]];
  assert.deepEqual(names(L), ['Main', 'Lean', 'Usual', 'Comfortable']);
  assert.equal(L.ages[0], 28);
  for (const [name, car, both, when] of [
    ['Main', 28910, 45030, 32],
    ['Usual', 28910, 45030, 32],
    ['Lean', 21680, 33770, 31],
    ['Comfortable', 36130, 56280, 33],
  ]) {
    assert.equal(at(name, when - 1), 0, name);
    assert.equal(at(name, when), car, name);
    assert.equal(at(name, 69), car, name);
    assert.equal(at(name, 70), both, name);
    assert.equal(by(L, name).life.at(-1), both, name);
    assert.deepEqual(
      by(L, name).goals.map(m => [m.n, m.age, m.cost, m.sum]),
      [
        [1, when, car, car],
        [2, 70, both - car, both],
      ]
    );
  }
  assert.equal(L.lifeTop, 56280);
  // Nobody picked a way, so Usual is Main. Main is still the line the growth chart draws.
  assert.deepEqual(by(L, 'Usual').vals, by(L, 'Main').vals);
  sameLine(by(L, 'Main'), L, growth(p, NOW));
  assert.match(by(L, 'Lean').lifeSay, /^Goals: 1\. A car, age 31: \$21,680\. 2\. The trip, age 70: \$12,090\.$/);
  // The saved plan is not touched, and each way is on every goal.
  assert.equal(p.life, undefined);
  assert.deepEqual(
    everyGoal(allOneWay(p, 'lean', NOW), NOW).map(g => g.way),
    ['lean', 'lean']
  );
});

test('a Sim layer is simPlan\u2019s line, and Main stays the saved plan\u2019s', () => {
  const p = twoGoals(plan('couple-kids'));
  p.scen = [
    { w: { spend: 300 }, stretches: [] },
    { w: {}, stretches: [] },
  ];
  const L = layers(p, NOW);
  // Sim 2 holds nothing, so it is not a layer.
  assert.deepEqual(names(L), ['Main', 'Sim 1', 'Lean', 'Usual', 'Comfortable']);
  sameLine(by(L, 'Main'), L, growth(p, NOW));
  sameLine(by(L, 'Sim 1'), L, growth(simPlan(p, p.scen[0]), NOW));
  assert.notDeepEqual(by(L, 'Sim 1').vals, by(L, 'Main').vals);
  assert.match(by(L, 'Sim 1').say, /^Sim 1: .* at \d+, when work can stop, and .* at 95\. Spend \$300 less a month\.$/);
  // One scale for every layer: the top is no higher than the highest line.
  assert.ok(L.top <= Math.max(...L.layers.flatMap(l => l.vals)));
});

test('Lean ends no lower than Comfortable for three clients: new, near stopping and retired', () => {
  for (const id of ['cards', 'near-retired', 'retired']) {
    const L = layers(twoGoals(plan(id)), NOW),
      [lean, usual, comfy] = ['Lean', 'Usual', 'Comfortable'].map(n => by(L, n).vals.at(-1));
    assert.ok(lean >= usual && usual >= comfy, `${id}: ${lean}, ${usual}, ${comfy}`);
    assert.ok(lean > comfy, `${id}: the cheaper goals leave more`);
  }
});

test('joy is the figure the joy taps already give, the same on each layer, and null with no taps', () => {
  const p = twoGoals(plan('cards'));
  assert.ok(layers(p, NOW).layers.every(l => l.joy === null && !/average dollar/.test(l.lifeSay)));
  // By hand: (2 x 1,750 + 4 x 650 + 2 x 160 + 1 x 280 + 5 x 700) / 3,540 = 10,200 / 3,540 = 2.88.
  p.joy = { spend_home: 2, spend_food: 4, spend_move: 2, spend_bills: 1, spend_fun: 5 };
  const L = layers(p, NOW);
  for (const l of L.layers) assert.ok(Math.abs(l.joy - 10200 / 3540) < 1e-9, l.name);
  assert.match(L.layers[0].lifeSay, /An average dollar brings you 2\.9 of 5\.$/);
});

// $3,120 in, less $3,060 of spending and $1,578 of debt minimums: $1,518 short each month. The age picked (65) is a
// hope, not a date the plan reaches. A Sim with $1,600 a month more leaves 1,600 - 1,518 = $82, so that layer has one.
test('short each month: a layer names no age for work to stop, and a Sim that closes the gap does', () => {
  const p = plan('negative');
  p.scen = [{ w: { earn: 1600 }, stretches: [] }];
  const L = layers(p, NOW);
  assert.equal(by(L, 'Main').say, 'Main: the age work can stop shows once your monthly gap closes. Your saved plan.');
  assert.match(by(L, 'Sim 1').say, /^Sim 1: \$[\d,]+ at \d+, when work can stop, and /);
  assert.match(L.how, /Those three stop work at the age Main does, so they differ only by what things cost/);
});

test('a blank balance: no layers, and the words say how many amounts it needs', () => {
  const L = layers(twoGoals(plan('blanks')), NOW);
  assert.deepEqual(L.layers, []);
  assert.equal(L.say, 'Turn it needs 5 amounts first.');
});

test('all 25 clients: layers come back whole, and while both still work Lean is never under Comfortable', () => {
  assert.equal(CLIENTS.length, 25);
  for (const c of CLIENTS) {
    const p = structuredClone(c.plan);
    if (!everyGoal(p, NOW).length) twoGoals(p);
    p.scen = [{ w: { spend: 200 }, stretches: [] }];
    const L = layers(p, NOW);
    if (c.id === 'blanks') {
      assert.deepEqual(L.layers, []);
      continue;
    }
    assert.deepEqual(names(L), ['Main', 'Sim 1', 'Lean', 'Usual', 'Comfortable'], c.id);
    for (const l of L.layers) {
      assert.equal(l.vals.length, L.ages.length, c.id);
      assert.equal(l.life.length, L.ages.length, c.id);
      assert.ok(Number.isFinite(l.vals[0]) && l.vals.every(v => v === null || Number.isFinite(v)), c.id);
      assert.ok(!/NaN|undefined|null|Infinity/.test(l.say + l.lifeSay), `${c.id}: ${l.say} ${l.lifeSay}`);
    }
    assert.ok(Number.isFinite(L.top) && Number.isFinite(L.lifeTop), c.id);
    // A cheaper plan can stop work sooner and then live on the money longer, so the lines are compared only while
    // both versions are still working.
    const lean = by(L, 'Lean'),
      comfy = by(L, 'Comfortable'),
      upTo = Math.min(lean.stop, comfy.stop) - L.ages[0];
    for (let i = 0; i <= upTo; i += 1) assert.ok(lean.vals[i] >= comfy.vals[i], `${c.id} at ${L.ages[i]}`);
  }
});

// KRUG 3, 7. Like with like: the three ways stop work at Main's age, so Lean never ends under Comfortable, and the
// picture's top is the layers' own top (no line is cut flat under its label).
test('all clients: Lean, Usual and Comfortable stop at Main\u2019s age, Lean ends highest, and nothing is cut', () => {
  for (const c of CLIENTS) {
    if (c.id === 'blanks') continue;
    const L = layers(twoGoals(structuredClone(c.plan)), NOW),
      main = by(L, 'Main'),
      [lean, usual, comfy] = ['Lean', 'Usual', 'Comfortable'].map(n => by(L, n));
    for (const l of [lean, usual, comfy]) assert.equal(l.stop, main.stop, `${c.id}: ${l.name} stops at ${l.stop}`);
    assert.ok(lean.vals.at(-1) >= usual.vals.at(-1) && usual.vals.at(-1) >= comfy.vals.at(-1), c.id);
    assert.equal(L.top, Math.max(...L.layers.flatMap(l => l.vals)), c.id);
    assert.match(L.how, /stop work at the age Main does/);
  }
});
