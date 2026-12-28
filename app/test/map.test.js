// SPDX-License-Identifier: AGPL-3.0-only
// The map (SLAM-VISION-1, part 6): sections and steps as data, the questions behind a step, life changes as steps
// back with the month you recover, three ways to a stop, and what moved between two maps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { WAYS } from '../js/math/core/rules.js';
import { map, topLayer, lifeEvents, stopWays, eventCost, moved, SECTIONS } from '../js/math/plan/map.js';
import { goalPlans, wayOf } from '../js/math/plan/goalplans.js';
import { goalMoves } from '../js/math/plan/goalmoves.js';
import { forecast, timeline } from '../js/math/plan/forecast.js';
import { pathView } from '../js/math/today/today.js';
import { milestones } from '../js/math/plan/life.js';

const NOW = new Date(2026, 11, 15);
const DATA = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
// 30, single, $5,000 a month in, $3,000 out, $500 a month to a 401(k), $5,000 cash and $40,000 invested, no debt.
const base = (more = {}) => ({
  v: 1,
  a: {
    age: 30,
    couple: 'no',
    works: ['job'],
    work: 'job',
    pay_every: 'month',
    pay_amt: 5000,
    spend_home: 1500,
    spend_food: 600,
    spend_move: 300,
    spend_bills: 300,
    spend_fun: 300,
    retire_monthly: 500,
    match: 'none',
    retire_age: 65,
    home: 'rent',
    health: 'job',
    dependents: ['none'],
    debts_done: true,
    accounts_done: true,
    sources_done: true,
  },
  st: {},
  debts: [],
  accounts: [
    { id: 'c', kind: 'checking', bal: 5000 },
    { id: 'k', kind: 'k401', bal: 40000 },
  ],
  sources: [],
  done: {},
  log: [],
  started: '2026-12-01T12:00:00.000Z',
  ...more,
});
const trip = { id: 'g1', kind: 'travel', cost: 8000, when: 'y2' };
const move = { id: 's1', sim: 'event', title: 'A move', x: { once: 12000 }, start: '2027-02' };

test('the three ways are in the rules, each a share of the usual price and marked as a guess', () => {
  assert.deepEqual(
    WAYS.map(w => [w.id, w.share]),
    [
      ['lean', 0.75],
      ['usual', 1],
      ['comfortable', 1.25],
    ]
  );
  for (const w of WAYS) assert.ok(w.guess && /own guess/.test(w.source) && w.date, w.id);
  assert.equal(wayOf(base(), 'g1').id, 'usual', 'usual until the person picks');
});

test('the top layer: four sections over the nine steps, done, here or ahead', () => {
  const p = base(),
    top = topLayer(pathView(p, NOW)),
    m = map(p, NOW, DATA);
  assert.deepEqual(
    top.map(s => s.span),
    [3, 2, 3, 1]
  );
  // Money left each month, $1,000 of cash, no match at this job, no debt: the first four steps are behind.
  // The full emergency fund (age 30 / 5 = 6 months x $3,000 = $18,000) is not: $5,000 is in cash.
  assert.equal(top[0].state, 'done');
  assert.equal(top[1].state, 'here');
  assert.equal(top[1].word, 'You are here');
  assert.equal(top[2].state, 'ahead');
  assert.equal(m.here, 'bige');
  assert.match(m.line, /^You are on step 5 of 9: Build your full emergency fund to \$18,000\.$/);
  assert.equal(m.sections.flatMap(s => s.steps).length, 9);
  assert.deepEqual(
    m.sections.map(s => s.steps.map(x => x.id)),
    SECTIONS.map(s => s.steps)
  );
});

test('a step holds its numbers, its math and the questions that feed it', () => {
  const m = map(base(), NOW, DATA),
    big = m.sections[1].steps[1];
  assert.equal(big.lit, 'here');
  assert.deepEqual(big.numbers.slice(0, 2), [
    { label: 'So far', value: '$5,000' },
    { label: 'Target', value: '$18,000' },
  ]);
  assert.match(big.how, /Age 30 \/ 5 = 6 months x \$3,000 a month = \$18,000/);
  assert.deepEqual(
    big.asks.map(a => a.key),
    ['accounts', 'age']
  );
  assert.ok(big.asks.every(a => a.answered));
  // Without the questions file nothing is listed, and nothing breaks.
  assert.deepEqual(map(base(), NOW).sections[1].steps[1].asks, []);
});

test('a step that waits for a blank balance lists each blank line as its own question', () => {
  const p = base();
  p.accounts.push({ id: 'sv', kind: 'savings' });
  const s = map(p, NOW, DATA)
    .sections.flatMap(x => x.steps)
    .find(x => x.lit === 'here');
  // With a blank balance the step you are on has no number yet (SLAM-NIGHT-1: a blank waits at the source).
  assert.equal(s.whenText, 'Needs a number');
  assert.deepEqual(s.asks[0], { key: 'accounts', ask: 'The amount for Savings', answered: false, at: 'sv' });
});

// $5,000 comes in and $3,000 goes out: $2,000 is left. The full emergency fund is 30 / 5 = 6 months x $3,000 = $18,000,
// and $5,000 of it is there: 13,000 / 2,000 = 6.5, so it is in after seven months, Jul 2027. From then on the $2,000 goes
// to investing, far more than step 6 asks for, so that month is step 6's date too.
test('step 6 has the date the plan starts to put enough in, here and in the Goals list, or says why it has none', () => {
  const step = p =>
      map(p, NOW)
        .sections.flatMap(s => s.steps)
        .find(s => s.id === 'invest'),
    says = p => [step(p).numbers.find(n => n.label === 'When').value, step(p).whenWhy],
    p = base();
  p.a.retire_monthly = 0;
  assert.equal(pathView(p, NOW).find(s => s.id === 'bige').whenText, 'by Jul 2027');
  assert.ok(step(p).need > 0 && step(p).need < 2000);
  assert.deepEqual(says(p), [
    'by Jul 2027',
    'From then on your full emergency fund is in, and what is left over each month goes here.',
  ]);
  assert.equal(milestones(p, NOW).find(m => m.id === 'invest').canText, 'Jul 2027');
  // At 55 with $100 left a month ($4,900 goes out) and nothing invested, 65 is out of reach: no date, and why.
  const late = base();
  Object.assign(late.a, { age: 55, retire_monthly: 0, spend_fun: 2200 });
  late.accounts = late.accounts.filter(a => a.kind !== 'k401');
  assert.deepEqual(says(late), ['No date yet', 'What is left over each month does not get you there by 65.']);
  // Short each month: every step past the next two waits for the gap, and says so.
  const short = structuredClone(CLIENTS.find(c => c.id === 'negative').plan);
  assert.deepEqual(says(short), ['No date yet', 'It gets one once your monthly gap closes.']);
  // Between jobs the cash is what they live on, so what comes first is said.
  const between = structuredClone(CLIENTS.find(c => c.id === 'between').plan);
  assert.deepEqual(says(between), ['No date yet', 'The steps before it come first.']);
});

test('a list with a line on it is an answered question, also when nobody tapped Done there', () => {
  const p = structuredClone(CLIENTS.find(c => c.id === 'cards').plan),
    owe = q =>
      map(q, NOW, DATA)
        .sections.flatMap(s => s.steps)
        .find(s => s.id === 'heavy')
        .asks.find(a => a.key === 'debts').answered;
  p.a.debts_done = false;
  assert.ok(p.debts.length && owe(p));
  p.debts = [];
  assert.equal(owe(p), false);
});

test('three ways to a goal: price and date at the usual monthly amount, and the amount that keeps the date', () => {
  const p = base({ goals: [trip] }),
    w = stopWays(p, 'g1', NOW).rows;
  // At its date in two years a trip's price is x 0.98927^2 = 0.97866 (math/plan/rises.js): 8,000 is $7,830, 6,000 is $5,870,
  // 10,000 is $9,790.
  // Usual: $7,830 over 24 months = $326.25, to the next $10: $330 a month, by Dec 2028.
  // Lean: $5,870 / $330 = 17.8, so 18 months: Jun 2028. To keep Dec 2028: $5,870 / 24 = $244.58, so $250.
  // Comfortable: $9,790 / $330 = 29.7, so 30 months: Jun 2029. To keep Dec 2028: $407.92, so $410.
  assert.deepEqual(
    w.map(r => [r.name, r.price, r.by, r.monthly, r.picked]),
    [
      ['Lean', 5870, 'Jun 2028', 250, false],
      ['Usual', 7830, 'Dec 2028', 330, true],
      ['Comfortable', 9790, 'Jun 2029', 410, false],
    ]
  );
  // KRUG 7: the plan keeps the goal's own date, so each way leads with it and the heading and the chip agree.
  assert.equal(w[0].say, '$5,870 by Dec 2028 at $250 a month. At $330 a month, the usual pace, it is there Jun 2028.');
  assert.equal(w[1].say, '$7,830 by Dec 2028 at $330 a month.');
  // Picking Lean changes the goal's own price and monthly amount; the three ways still start from the usual price.
  p.life = { ways: { g1: 'lean' } };
  const g = goalPlans(p, NOW)[0];
  assert.deepEqual([g.price, g.usual, g.monthly, g.way], [5870, 8000, 250, 'lean']);
  assert.deepEqual(
    stopWays(p, 'g1', NOW).rows.map(r => [r.price, r.picked]),
    [
      [5870, true],
      [7830, false],
      [9790, false],
    ]
  );
});

test('three ways to a goal after work stops keep its age', () => {
  const p = base({ goals: [{ id: 'g2', kind: 'travel', cost: 20000, when: 'age:70' }] }),
    w = stopWays(p, 'g2', NOW).rows;
  // 40 years on, of which 20 are counted: x 0.98927^20 = 0.80594. 15,000 is 12,089.03, 20,000 is 16,118.71, 25,000 is
  // 20,148.38, each to the nearest $10.
  assert.deepEqual(
    w.map(r => [r.price, r.by]),
    [
      [12090, 'age 70'],
      [16120, 'age 70'],
      [20150, 'age 70'],
    ]
  );
  const m = map(p, NOW, DATA);
  assert.deepEqual(
    m.after.map(x => [x.id, x.side]),
    [['g2', 'after']]
  );
});

test('short each month: a stop is wanted by its date, not there by it, and a goal after work waits for the gap', () => {
  // $3,120 in - $3,060 spending - $1,578 minimums = $1,518 short, so nothing is free for a trip wanted in two years.
  const p = structuredClone(CLIENTS.find(c => c.id === 'negative').plan);
  p.goals = [
    { id: 'g1', kind: 'travel', cost: 3000, when: 'y2' },
    { id: 'g2', kind: 'travel', cost: 20000, when: 'age:68', name: 'the long trip' },
  ];
  // Each at its date (math/plan/rises.js): 3,000 x 0.98927^2 = 2,936, so $2,940. 20,000 at 68 is 37 years away, and 20 are
  // counted: x 0.98927^20 = 16,119, so $16,120.
  const m = map(p, NOW),
    trip = m.sections.flatMap(s => s.steps.flatMap(x => x.before)).find(x => x.id === 'g1');
  assert.deepEqual([trip.by, trip.say], ['wanted by Dec 2028', '$2,940: once your monthly gap closes']);
  assert.deepEqual(
    m.after.map(x => [x.by, x.say]),
    [['at age 68', '$16,120 at age 68, from your retirement money, once your monthly gap closes']]
  );
  assert.match(goalMoves(p, 'g2', NOW).say, /^Work optional: shows once your monthly gap closes\. Retirement number: /);
  // With $2,000 a month more the month balances, and both say when.
  p.a.adj_in = 2000;
  const ok = map(p, NOW),
    then = ok.sections.flatMap(s => s.steps.flatMap(x => x.before)).find(x => x.id === 'g1');
  assert.match(then.by, /^by [A-Z][a-z]{2} 20\d\d$/);
  assert.equal(ok.after[0].say, '$16,120 at age 68, from your retirement money');
});

test('a life change that takes money is a step back, with the month you recover', () => {
  const p = base({ stretches: [move] }),
    [e] = lifeEvents(p, NOW),
    fc = forecast(p, NOW);
  // $12,000 leaves in Feb 2027 (2 months from now). Each month after brings $2,000 left over, $500 to the 401(k)
  // and about $200 of growth: about $2,700. Four months is about $10,800, five about $13,500: back in 5 months.
  assert.equal(e.m, 2);
  assert.equal(e.back, true);
  assert.equal(e.recover, 7);
  assert.equal(e.recoverBy, 'Jul 2027');
  assert.ok(fc.liquid[6] < fc.liquid[2] && fc.liquid[7] >= fc.liquid[2]);
  // The lowest point is the month after it leaves: $12,000 less one month of about $2,700.
  assert.ok(e.dip > 9000 && e.dip < 9600, String(e.dip));
  assert.match(
    e.say,
    /^A step back of \$9,\d{3}\. You are back to where you were by Jul 2027, 5 months after it starts\./
  );
  assert.match(e.how, /with this change and without it/);
  // It sits on the map before the step still ahead.
  const at = map(p, NOW, DATA)
    .sections.flatMap(s => s.steps)
    .find(s => s.before.length);
  assert.equal(at.before[0].id, 's1');
  assert.notEqual(at.lit, 'done');
});

test('a change that only brings money in is no step back and has no price to pick', () => {
  const raise = { id: 's2', sim: 'job', title: 'A raise', x: { pay: 400, match: 0 }, start: '2027-02' },
    p = base({ stretches: [raise] }),
    [e] = lifeEvents(p, NOW);
  assert.equal(e.back, false);
  assert.match(e.say, /^No step back/);
  assert.equal(eventCost(p, raise), 0);
  assert.deepEqual(stopWays(p, 's2', NOW).rows, []);
});

test('the way picked for a life change is a share of what it costs, in the forecast too', () => {
  const p = base({ stretches: [move] });
  assert.equal(eventCost(p, move), 12000);
  assert.deepEqual(
    stopWays(p, 's1', NOW).rows.map(r => r.price),
    [9000, 12000, 15000]
  );
  const once = q => timeline(q, NOW).find(e => e.once).once;
  assert.equal(once(p), 12000);
  assert.equal(once({ ...p, life: { ways: { s1: 'lean' } } }), 9000);
  assert.equal(once({ ...p, life: { ways: { s1: 'comfortable' } } }), 15000);
  // Lean recovers no later than Usual, Comfortable no sooner.
  const [lean, usual, comfy] = stopWays(p, 's1', NOW).rows;
  assert.ok(lean.m <= usual.m && usual.m <= comfy.m);
  assert.equal(usual.by, 'back by Jul 2027');
  // A monthly cost counts for the months of its first year.
  assert.equal(eventCost(p, { sim: 'event', x: { once: 1000, monthly: 200, months: 6 } }), 1000 + 6 * 200);
  assert.equal(eventCost(p, { sim: 'event', x: { once: 0, monthly: 200 } }), 12 * 200);
});

test('with a blank balance the date you recover waits', () => {
  const p = base({ stretches: [move] });
  p.accounts.push({ id: 'sv', kind: 'savings' });
  const [e] = lifeEvents(p, NOW);
  assert.equal(e.wait, true);
  assert.equal(e.say, 'The date you recover needs 1 amount first.');
});

test('what moved: nothing for the same map; a step, its date and how far for a change', () => {
  const p = base(),
    a = map(p, NOW, DATA);
  assert.deepEqual(moved(a, map(p, NOW, DATA)), []);
  // $500 more a month left over: the full emergency fund ($13,000 to go) comes sooner.
  // Before: $13,000 / $2,000 = 6.5, so 7 months (Jul 2027). After: $13,000 / $2,500 = 5.2, so 6 months (Jun 2027).
  const q = structuredClone(p);
  q.a.pay_amt = 5500;
  const big = moved(a, map(q, NOW, DATA)).find(d => d.id === 'bige');
  assert.equal(big.m, -1);
  assert.equal(big.say, 'Step 5, Full emergency fund (Rule of 5): by Jun 2027, 1 month sooner (it was by Jul 2027).');
  // A goal added, then taken off.
  const g = map({ ...p, goals: [trip] }, NOW, DATA),
    added = moved(a, g).find(d => d.id === 'g1');
  assert.equal(added.say, 'Added to your map: The trip. $7,830 by Dec 2028: $330 a month');
  assert.ok(moved(g, a).some(d => d.say === 'Off your map: The trip.'));
  // The step you are on changes when the cushion fills.
  const full = structuredClone(p);
  full.accounts[0].bal = 30000;
  const here = moved(a, map(full, NOW, DATA));
  assert.ok(here.some(d => d.id === 'here' && /^You are here moved\. You are on step [6-9] of 9/.test(d.say)));
  assert.ok(here.some(d => d.say === 'Step 5, Full emergency fund (Rule of 5): done.'));
});

test('every made-up client gets a map: nine steps in four sections, stops, life changes and three ways', () => {
  for (const c of CLIENTS) {
    const p = structuredClone(c.plan);
    p.stretches = [
      move,
      { id: 's3', sim: 'event', title: 'A baby', x: { once: 3000, monthly: 900, months: 36 }, start: '2028-01' },
    ];
    p.goals = [trip, { id: 'g2', kind: 'travel', cost: 20000, when: 'age:80', repeat: 5 }];
    const m = map(p, NOW, DATA),
      steps = m.sections.flatMap(s => s.steps),
      stops = [...steps.flatMap(s => s.before), ...m.after];
    assert.equal(m.sections.length, 4, c.id);
    assert.equal(steps.length, 9, c.id);
    assert.ok(steps.filter(s => s.lit === 'here').length <= 1, c.id);
    assert.ok(m.sections.filter(s => s.state === 'here').length <= 1, c.id);
    for (const s of steps) assert.ok(s.numbers.length >= 1 && s.numbers.every(n => n.value), `${c.id} ${s.id}`);
    // Both life changes and both goals are on the map, once each.
    const ids = stops.map(x => x.id);
    assert.equal(new Set(ids).size, ids.length, c.id);
    for (const id of ['g1', 'g2', 's1', 's3']) assert.ok(ids.includes(id), `${c.id} ${id}`);
    for (const x of stops) {
      const w = stopWays(p, x.id, NOW);
      assert.equal(w.rows.length, 3, `${c.id} ${x.id}`);
      assert.equal(w.rows.filter(r => r.picked).length, 1, `${c.id} ${x.id}`);
      assert.ok(w.rows[0].price <= w.rows[1].price && w.rows[1].price <= w.rows[2].price, `${c.id} ${x.id}`);
    }
    const text = JSON.stringify([m, stops.map(x => stopWays(p, x.id, NOW))]);
    assert.ok(
      !/NaN|undefined|Infinity|\$\?|\[object/.test(text),
      `${c.id}: ${text.match(/.{40}(NaN|undefined|Infinity|\$\?|\[object).{20}/)?.[0]}`
    );
    assert.deepEqual(moved(m, map(p, NOW, DATA)), [], c.id);
  }
});
