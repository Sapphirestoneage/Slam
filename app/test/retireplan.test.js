// SPDX-License-Identifier: AGPL-3.0-only
// The adapter to the retirement engine: a SLAM plan goes in, SLAM numbers in today's dollars come out. On a fixed
// return the engine and SLAM's own year-by-year replay agree within 1%. Only the adapter calls the engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import {
  factsOf,
  scenarioOf,
  summaryOf,
  runPlan,
  tryWay,
  tryConversions,
  requiredOut,
  oneChange,
  WAYS,
  SEED,
  RUNS,
} from '../js/math/retire/retireplan.js';
import { stress, afterWork } from '../js/math/retire/later.js';
import { afterGoals, goalYears } from '../js/math/plan/goalplans.js';
import { RULES } from '../js/math/core/rules.js';

const text = f => readFileSync(new URL(f, import.meta.url), 'utf8');
// The bundle sets one global. A function scope keeps it out of the test's own globals.
const E = new Function(`${text('../../game/vendor/retire-engine.js')};return RetireEngine`)();
// Every way on one plan and the same markets, as the page works them out one by one.
const tryWays = (E, f, o) => WAYS.map(w => tryWay(E, f, w[0], runPlan(E, f, o), o));
const NOW = new Date();
const plan = (id, more = {}) => {
  const p = structuredClone(CLIENTS.find(c => c.id === id).plan);
  p.a = { ...p.a, ...more };
  return p;
};
const TAX = { filing: 'single', state: 'NY' };
// A retired person with tax-free money only, so nothing but spending and growth moves the pile.
const plain = (more = {}) => ({
  name: 'Test',
  age: 65,
  stop: 65,
  end: 95,
  filing: 'single',
  state: '',
  gross: 0,
  have: { pre: 0, free: 1000000, taxable: 0 },
  add: { pre: 0, free: 0, taxable: 0 },
  match: 0,
  spend: 40000,
  cover: 0,
  medicare: 0,
  benefit: 0,
  claim: 67,
  stocks: 0.75,
  inflation: 0.02,
  fixed: null,
  ...more,
});

test('on a fixed return the engine and the replay agree within 1% at every age', () => {
  for (const [fixed, spend] of [
    [0.04, 40000],
    [0.07, 55000],
    [0.02, 30000],
  ]) {
    const f = plain({ fixed, spend }),
      scn = scenarioOf(E, f, { runs: 5 }),
      s = summaryOf(E.runSimulation(scn), scn),
      years = f.end - f.stop,
      flat = { first: 1900, stocks: Array(years).fill(fixed), bonds: Array(years).fill(fixed) },
      // The replay eases everyday spending with age the same way: the change from the first stretch, by age.
      extra = RULES.phases.slice(1).map(ph => [ph.from, ph.to, spend * (ph.part - 1)]),
      own = stress({ start: 1000000, spend, age: 65, extra }, flat);
    assert.equal(s.bands.length, own.median.length);
    s.bands.forEach((row, i) => {
      assert.equal(row.age, own.ages[i]);
      const off = Math.abs(row.p50 - own.median[i]) / Math.max(1, own.median[i]);
      assert.ok(off <= 0.01, `return ${fixed}, age ${row.age}: engine ${row.p50}, replay ${own.median[i]}`);
      // A fixed return has no spread: the low and the high bands are the middle.
      assert.equal(row.p10, row.p90);
    });
  }
});

// MATH-CHECK M9. The two clients about to move out of a home that costs nothing: the rent of the place of their own
// is in the retirement number, so it is in the year of spending the engine and the replay are each handed
// (home-buyer: (3,100 + 3,200) x 12 = $75,600, where the replay used to get $37,200). On a fixed return, starting
// both from the retirement number as tax-free money, they agree within 1% at every age.
test('home-buyer and family-home: one year of spending for the engine and the replay, and they agree within 1%', () => {
  const hist = JSON.parse(text('../data/history.json'));
  for (const [id, year] of [
    ['home-buyer', 75600],
    ['family-home', 31800],
  ]) {
    const p = plan(id),
      facts = factsOf(p, {}, NOW),
      r = afterWork(p, hist, {}, NOW);
    assert.deepEqual([facts.spend, r.spend], [year, year], id);
    const start = Math.round(r.start),
      f = plain({ fixed: 0.04, spend: facts.spend, have: { pre: 0, free: start, taxable: 0 } }),
      scn = scenarioOf(E, f, { runs: 5 }),
      s = summaryOf(E.runSimulation(scn), scn),
      flat = { first: 1900, stocks: Array(30).fill(0.04), bonds: Array(30).fill(0.04) },
      extra = RULES.phases.slice(1).map(ph => [ph.from, ph.to, r.spend * (ph.part - 1)]),
      own = stress({ start, spend: r.spend, age: 65, extra }, flat);
    s.bands.forEach((row, i) => {
      const off = Math.abs(row.p50 - own.median[i]) / Math.max(1, own.median[i]);
      assert.ok(off <= 0.01, `${id}, age ${row.age}: engine ${row.p50}, replay ${own.median[i]}`);
    });
    // By hand, the first year of home-buyer: (2,085,152 - 75,600) x 1.04 = 2,089,934.
    if (id === 'home-buyer') assert.ok(Math.abs(own.median[1] - (start - 75600) * 1.04) < 1, String(own.median[1]));
  }
});

test('a goal after work stops: the engine is handed the same years as the replay, and they agree within 1%', () => {
  // The client near stopping (61, stopping at 66) with two goals after work stops: a trip at 70, and help for
  // family each year for 5 years from the year work stops. The trip, 9 years on: 20,000 x 0.98927^9 = 20,000 x 0.90748 =
  // 18,149.52 (math/plan/rises.js), so $18,150. The help goes up with other prices, so it stays $8,000.
  const p = plan('near-retired');
  p.goals = [
    { id: 'g1', kind: 'travel', cost: 20000, when: 'age:70' },
    { id: 'g2', kind: 'other', cost: 8000, when: 'after', repeat: 5 },
  ];
  const facts = factsOf(p, { stop: 66 }, NOW),
    years = [
      [70, 71, 18150, 'the trip'],
      [66, 71, 8000, 'your goal'],
    ];
  // One list, three readers: the facts for the engine, the scenario it is handed, and the test against history.
  assert.deepEqual(facts.goals, years);
  assert.deepEqual(goalYears(afterGoals(p), 66), years);
  const costs = scenarioOf(E, facts).expenses.filter(c => c.id.startsWith('goal-'));
  assert.deepEqual(
    costs.map(c => [c.startAge, c.endAge, c.annualAmount, c.label]),
    [
      [70, 70, 18150, 'the trip'],
      [66, 70, 8000, 'your goal'],
    ]
  );
  const hist = JSON.parse(text('../data/history.json'));
  assert.deepEqual(afterWork(p, hist, { stop: 66 }, NOW).goals, years);
  // On a fixed return, with tax-free money only (so nothing but spending, the goals and growth moves the pile),
  // the engine's middle line and the replay agree at every age.
  for (const fixed of [0.04, 0.07]) {
    const f = plain({ fixed, goals: facts.goals }),
      scn = scenarioOf(E, f, { runs: 5 }),
      s = summaryOf(E.runSimulation(scn), scn),
      flat = { first: 1900, stocks: Array(30).fill(fixed), bonds: Array(30).fill(fixed) },
      extra = [...RULES.phases.slice(1).map(ph => [ph.from, ph.to, 40000 * (ph.part - 1)]), ...facts.goals],
      own = stress({ start: 1000000, spend: 40000, age: 65, extra }, flat),
      bare = stress({ start: 1000000, spend: 40000, age: 65, extra: extra.slice(0, -2) }, flat);
    s.bands.forEach((row, i) => {
      const off = Math.abs(row.p50 - own.median[i]) / Math.max(1, own.median[i]);
      assert.ok(off <= 0.01, `return ${fixed}, age ${row.age}: engine ${row.p50}, replay ${own.median[i]}`);
    });
    // By hand at 4%. 65, no goal yet: (1,000,000 - 40,000) x 1.04 = 998,400. 66, the first $8,000:
    // (998,400 - 48,000) x 1.04 = 988,416.
    if (fixed === 0.04) assert.ok(Math.abs(own.median[2] - 988416) < 0.01, String(own.median[2]));
    // The goals are really in it: by 71 the pile is lower than with no goals by more than they cost.
    assert.ok(bare.median[6] - own.median[6] > 60000, `${bare.median[6]} vs ${own.median[6]}`);
  }
});

test('the same plan gives the same answer each time: 1,000 runs and a fixed seed', () => {
  const scn = scenarioOf(E, plain());
  assert.equal(scn.simulationConfig.iterations, 1000);
  assert.equal(RUNS, 1000);
  assert.equal(scn.simulationConfig.seed, SEED);
  assert.equal(scn.simulationConfig.inflationMode, 'fixed');
  const a = runPlan(E, plain(), { runs: 200 }),
    b = runPlan(E, plain(), { runs: 200 });
  assert.deepEqual(a.bands, b.bands);
  assert.equal(a.of100, b.of100);
});

test('random markets come back as bands by age, in order, and as "X of 100 work"', () => {
  const r = runPlan(E, plain(), { runs: 300 });
  assert.match(r.say, /^\d+ of 100 work$/);
  assert.ok(r.of100 >= 0 && r.of100 <= 100);
  assert.equal(r.bands[0].age, 65);
  assert.equal(r.bands.at(-1).age, 95);
  for (const row of r.bands) {
    assert.ok(row.p10 <= row.p25 && row.p25 <= row.p50 && row.p50 <= row.p75 && row.p75 <= row.p90);
  }
  // Markets spread out: ten years in, a good market and a poor one are far apart.
  assert.ok(r.bands[10].p90 > r.bands[10].p10 * 1.3);
  assert.match(r.how, /Zack Williams \(MIT license\)/);
});

test('no words of chance: results say "of 100", never "probability" or "odds"', () => {
  const f = plain({ have: { pre: 700000, free: 300000, taxable: 0 }, benefit: 2200 }),
    says = [
      runPlan(E, f, { runs: 100 }).how,
      ...tryWays(E, f, { runs: 100 }).map(w => `${w.name} ${w.line} ${w.how} ${w.say}`),
      tryConversions(E, f, { runs: 100 }).how,
      requiredOut(E, f, { runs: 100 }).how,
    ].join(' ');
  assert.doesNotMatch(says, /probab|odds|chance|likel|\u2014|%\s*success/i);
  assert.match(says, /of 100/);
});

test('more spending never helps, and more money never hurts', () => {
  const at = more => runPlan(E, plain(more), { runs: 300 }).of100;
  assert.ok(at({ spend: 30000 }) >= at({ spend: 45000 }));
  assert.ok(at({ spend: 45000 }) >= at({ spend: 70000 }));
  assert.ok(at({ have: { pre: 0, free: 1500000, taxable: 0 } }) >= at({}));
  assert.ok(at({ benefit: 2500 }) >= at({}));
});

test('every one of his eight ways to take money out runs on the same plan', () => {
  const rows = tryWays(E, plain({ spend: 45000 }), { runs: 200 });
  assert.equal(rows.length, 8);
  assert.deepEqual(
    rows.map(r => r.id),
    WAYS.map(w => w[0])
  );
  for (const r of rows) {
    assert.ok(r.first > 0, r.id);
    assert.ok(r.lean >= 0 && r.lean <= r.first * 1.5, r.id);
    assert.match(r.say, /of 100 work/);
  }
  // The same amount each year starts at the plan's need. A share of what is left does not run dry.
  assert.ok(Math.abs(rows[0].first - 45000) <= 450);
  assert.equal(rows.find(r => r.id === 'vpw').of100, 100);
});

test('Roth conversions move pre-tax money in the years before required withdrawals', () => {
  const f = plain({ have: { pre: 900000, free: 50000, taxable: 50000 }, benefit: 2000 }),
    c = tryConversions(E, f, { runs: 200 });
  assert.equal(c.off.converted, 0);
  assert.ok(c.moved > 0);
  assert.ok(c.years[0] >= 65 && c.years.at(-1) < 75);
  assert.match(c.how, /from pre-tax to Roth/);
  // Tax-free money only: nothing to move.
  const none = tryConversions(E, plain(), { runs: 100 });
  assert.equal(none.moved, 0);
  assert.match(none.how, /nothing to move/);
});

test('required withdrawals start at the IRS age and only when there is pre-tax money', () => {
  const r = requiredOut(E, plain({ have: { pre: 1000000, free: 0, taxable: 0 }, benefit: 2000 }), { runs: 200 });
  // Born 1960 or later: 75. Born 1951 to 1959: 73.
  assert.equal(r.from, 75);
  assert.ok(r.v > 20000 && r.v < 80000, String(r.v));
  const none = requiredOut(E, plain(), { runs: 100 });
  assert.equal(none.rows.length, 0);
  assert.equal(none.from, null);
});

test('the solver names one change that reaches 90 of 100, and the change works', async () => {
  const f = plain({ age: 50, stop: 60, gross: 120000, add: { pre: 12000, free: 0, taxable: 0 }, spend: 70000 }),
    one = await oneChange(E, { ...f, have: { pre: 500000, free: 100000, taxable: 0 }, benefit: 2600 });
  assert.equal(one.want, 90);
  assert.ok(one.now < 90);
  assert.equal(one.rows.length, 3);
  assert.ok(one.best);
  const less = one.rows.find(r => r.id === 'spend');
  assert.ok(less.ok);
  // Try the change it names: spend that much, and count again.
  const to = Number(less.say.match(/Spend \$([\d,]+) a month/)[1].replace(/,/g, '')) * 12,
    after = runPlan(
      E,
      { ...f, have: { pre: 500000, free: 100000, taxable: 0 }, benefit: 2600, spend: to },
      { runs: 500 }
    );
  assert.ok(after.of100 >= 85, `after the change: ${after.of100}`);
  // A plan already there needs no change.
  const fine = await oneChange(E, plain({ spend: 20000 }));
  assert.equal(fine.done, true);
});

test('a SLAM plan becomes facts: ages, money by tax kind, spending, health and Social Security', () => {
  const f = factsOf(plan('near-retired', TAX), {}, NOW);
  assert.equal(f.age, 61);
  assert.ok(f.stop >= 61 && f.stop <= 70);
  assert.equal(f.have.pre + f.have.free + f.have.taxable, 540000);
  assert.equal(f.spend, 39600);
  assert.ok(f.cover > 0 && f.medicare > 0);
  assert.ok(f.benefit > 1500 && f.benefit < 4500);
  assert.equal(f.filing, 'single');
  assert.equal(f.state, 'NY');
  // What is asked for wins over the plan.
  assert.equal(factsOf(plan('near-retired', TAX), { stop: 67, spend: 50000 }, NOW).stop, 67);
  // No age, spending or investments yet: nothing to run.
  assert.equal(factsOf({ a: {} }, {}, NOW), null);
});

test('every made-up household runs without a broken number', () => {
  for (const c of CLIENTS) {
    const f = factsOf(c.plan, {}, NOW);
    if (!f) continue;
    const r = runPlan(E, f, { runs: 60 });
    assert.ok(Number.isFinite(r.of100), c.id);
    assert.ok(Number.isFinite(r.atStop) && Number.isFinite(r.atEnd) && Number.isFinite(r.first), c.id);
    for (const row of r.bands) assert.ok(Number.isFinite(row.p50) && row.p50 >= 0, `${c.id} at ${row.age}`);
  }
});

test('his scenario carries the plan: accounts by tax kind, costs by age, his license kept', () => {
  const f = plain({
      age: 58,
      stop: 62,
      cover: 9000,
      medicare: 5000,
      have: { pre: 400000, free: 100000, taxable: 50000 },
    }),
    scn = scenarioOf(E, f);
  assert.deepEqual(
    scn.accounts.map(a => a.type),
    ['traditional_401k', 'roth_ira', 'taxable']
  );
  const cost = id => scn.expenses.find(e => e.id === id);
  assert.equal(cost('spend-0').startAge, 62);
  assert.equal(cost('spend-1').annualAmount, 32000);
  // Your own cover stops the year before Medicare starts (his end age is the last year paid).
  assert.equal(cost('cover').endAge, RULES.medicareAge - 1);
  assert.equal(cost('medicare').startAge, RULES.medicareAge);
  assert.equal(scn.profile.planningHorizonAge, 94);
  assert.match(text('../../game/vendor/RETIRE-ENGINE-LICENSE.txt'), /MIT License/);
  assert.match(text('../../game/vendor/RETIRE-ENGINE-LICENSE.txt'), /Zack/);
});

test('nothing but the adapter touches the engine', () => {
  const dirs = ['../js/', '../js/math/', '../js/screens/'];
  for (const d of dirs) {
    for (const name of readdirSync(new URL(d, import.meta.url)).filter(n => n.endsWith('.js'))) {
      const src = text(d + name),
        calls = /RetireEngine\.|\.runSimulation\(|\.runIterations\(|E\.solve\(/.test(src);
      if (name !== 'retireplan.js') assert.ok(!calls, `${name} calls the engine itself`);
    }
  }
});

test('before the tax questions the benefit is counted, and the count barely moves when they are answered', () => {
  const before = factsOf(plan('near-retired'), {}, NOW),
    after = factsOf(plan('near-retired', { filing: 'single', state: 'none' }), {}, NOW);
  assert.equal(before.benefit, 2700);
  assert.equal(before.guessed, true);
  assert.ok(before.gross > 0);
  const a = runPlan(E, before, { runs: 300 }).of100,
    b = runPlan(E, after, { runs: 300 }).of100;
  assert.ok(Math.abs(a - b) <= 3 && a > 80, `${a} before, ${b} after`);
});

test('already retired: the money they have, what comes in now every year, and no benefit added on top', () => {
  const f = factsOf(plan('retired-couple'), { stop: 75 }, NOW),
    scn = scenarioOf(E, f);
  assert.equal(f.retired, true);
  assert.equal(f.stop, 68);
  assert.equal(f.comes, 66600);
  assert.equal(f.benefit, 0);
  assert.equal(f.have.pre + f.have.free, 810000);
  const comes = scn.incomeSources.find(x => x.id === 'comes');
  assert.equal(comes.annualAmount, 66600);
  assert.equal(comes.taxable, false);
  assert.equal(scn.socialSecurity.self.enabled, false);
  const r = runPlan(E, f, { runs: 300 });
  assert.ok(r.of100 >= 95, String(r.of100));
  assert.match(r.how, /less the \$66,600 a year that comes in now/);
  assert.doesNotMatch(r.how, /stop work at/);
  // With nothing coming in, the same money and spending last far less often: the income is what is counted.
  assert.ok(runPlan(E, { ...f, comes: 0 }, { runs: 300 }).of100 < r.of100);
});

test('one change: a change that cannot get there carries no number, and the biggest lever is named', async () => {
  // $150,000 and $60,000 a year of spending: nothing on its own reaches 90 of 100.
  const f = plain({ have: { pre: 0, free: 150000, taxable: 0 }, spend: 60000, retired: true }),
    one = await oneChange(E, f, { runs: 300 });
  assert.equal(one.done, false);
  assert.equal(one.best, null);
  // Already stopped: stopping later and investing more are not offered at all.
  assert.deepEqual(
    one.rows.map(r => r.id),
    ['spend']
  );
  assert.ok(one.rows.every(r => !r.ok && r.say === null && r.name));
  assert.equal(one.lever === null || one.lever.id === 'spend', true);
  // Still working: three rows, each with the count at its most, and the lever is the one with the largest gain.
  const g = plain({ age: 55, stop: 60, gross: 60000, have: { pre: 0, free: 50000, taxable: 0 }, spend: 60000 }),
    two = await oneChange(E, g, { runs: 300 });
  assert.equal(two.rows.length, 3);
  for (const r of two.rows) assert.equal(r.say === null, !r.ok);
  if (!two.best && two.lever) assert.equal(two.lever.gain, Math.max(...two.rows.map(r => r.gain)));
  // A spending row that works never asks for less than half of today's spending, and stopping is never past 75.
  const h = plain({ age: 50, stop: 60, gross: 120000, have: { pre: 500000, free: 100000, taxable: 0 }, benefit: 2600 }),
    three = await oneChange(E, { ...h, add: { pre: 12000, free: 0, taxable: 0 }, spend: 70000 }, { runs: 300 });
  assert.equal(
    three.now,
    runPlan(E, { ...h, add: { pre: 12000, free: 0, taxable: 0 }, spend: 70000 }, { runs: 300 }).of100
  );
  const spend = three.rows.find(r => r.id === 'spend'),
    later = three.rows.find(r => r.id === 'later');
  if (spend.ok) assert.ok(spend.v >= 35000 && spend.v < 70000);
  if (later.ok) assert.ok(later.v > 60 && later.v <= 75);
});

test('conversions have a Roth account to land in even when the plan has none yet', () => {
  const c = tryConversions(E, plain({ have: { pre: 900000, free: 0, taxable: 0 }, benefit: 2000 }), { runs: 200 });
  assert.ok(c.moved > 0);
  assert.match(c.say, /^Conversions move about \$[\d,]+ a year for \d+ years/);
  assert.match(c.say, /Tax over the whole plan/);
});
