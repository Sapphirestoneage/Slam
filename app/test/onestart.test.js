// SPDX-License-Identifier: AGPL-3.0-only
// "Will it last" has two tests: After work stops replays real history, Random markets draws 1,000 made-up markets.
// Both start from the same amount at the same age. What is left between them is said in words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { afterWork, MIXES } from '../js/math/retire/later.js';
import { stopAges, startWords, testNeeds } from '../js/math/retire/fi.js';
import { gapNote } from '../js/math/core/waits.js';
import { isRetired } from '../js/math/core/income.js';
import { forecast } from '../js/math/plan/forecast.js';
import { runPlan, scenarioOf, requiredOut } from '../js/math/retire/retireplan.js';
import { factsOf, fromStop, totalOf, growthOf, beforeSay, harderSay, leftOut } from '../js/math/retire/retireways.js';

const text = f => readFileSync(new URL(f, import.meta.url), 'utf8'),
  E = new Function(`${text('../../game/vendor/retire-engine.js')};return RetireEngine`)(),
  history = JSON.parse(text('../data/history.json')),
  NOW = new Date('2026-12-27T12:00:00'),
  near = (a, b, d = 0.5) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`),
  plan = (id, more = {}) => {
    const p = structuredClone(CLIENTS.find(c => c.id === id).plan);
    p.a = { ...p.a, ...more };
    return p;
  };

// 27, one job, $1,900 every two weeks, $2,700 a month out, a card and a student loan, $1,800 in savings, a $3,094 trip in
// two years, and work optional at 60 (the plan of laststeps.test.js).
const starter = (more = {}) => ({
  v: 1,
  a: {
    ...{ age: 27, works: ['job'], work: 'job', couple: 'no', pay_every: 'two_weeks', pay_amt: 1900, spend_total: 2700 },
    ...{ accounts_done: true, match: 'unsure', retire_age: 60, health: 'job', behind: 'no', cover: 'm1', ...more },
  },
  st: {},
  debts: [
    { id: 'card', kind: 'card', bal: 5000, rate: 0.25, promo: false, st: {} },
    { id: 'loan', kind: 'student', bal: 25000, rate: 0.06, promo: false, st: {} },
  ],
  accounts: [{ id: 'save', kind: 'savings', bal: 1800, st: {} }],
  sources: [],
  goals: [{ id: 'trip', kind: 'travel', cost: 3094, when: 'y2' }],
  done: {},
  log: [],
});
// Both starts for one plan, the way the two pages work them out.
const both = (p, x = {}) => {
  const replay = afterWork(p, history, x, NOW),
    today = factsOf(p, { stop: replay.stop, health: x.health }, NOW),
    words = startWords(p, replay, NOW);
  return { replay, today, words, f: fromStop(p, today, replay.start, words.name) };
};

test('one plan by hand: both tests start with $1,019,910 at 54, and the years before 54 are a question of their own', () => {
  // $2,700 x 12 = $32,400 a year, x 25 = $810,000 for everyday life, and $209,910 for health and insurance from 54.
  const p = starter(),
    { replay, today, words, f } = both(p),
    made = runPlan(E, f);
  near(replay.start, 1019910);
  assert.deepEqual([replay.stop, f.age, f.stop, made.bands[0].age], [54, 54, 54, 54]);
  near(totalOf(f), replay.start);
  near(made.have, replay.start);
  assert.deepEqual([f.add.pre + f.add.free + f.add.taxable, f.match], [0, 0], 'nothing goes in after work stops');
  assert.deepEqual([replay.lasted, replay.runs, made.of100], [112, 112, 96]);
  assert.deepEqual([words.name, words.say], ['your retirement number for stopping then', '']);
  assert.match(
    made.how,
    /^Start at 54 with \$1,019,910 \(your retirement number for stopping then\), as After work stops/
  );

  // From today: $1,105.16 a month (the trip is counted at its price in two years, $3,030: laststeps.test.js) for 27 years at the plan's 7%. 1.07^27 = 6.21387 and 1.07^(1/12) - 1 = 0.00565415, so
  // $1,105.16 x 5.21387 / 0.00565415 = $1,019,109, what the plan has at 54.
  near((today.add.taxable + today.match) / 12, 1105.164, 0.01);
  near(today.plan, 1019109, 2);
  // The middle one of the 1,000 markets has $661,431 at 54, in step with what goes in (661,771 x 1,105.16 / 1,105.73). At 4.26% a year: 1.0425938^27 = 3.08396, 1.0425938^(1/12) - 1
  // = 0.00348202, and $1,105.16 x 2.08396 / 0.00348202 = $661,431.
  const soon = runPlan(E, today);
  assert.deepEqual([soon.of100, soon.atStop], [46, 661431]);
  near(growthOf(0, 1105.1641, 27, 661431), 0.0426, 0.0001);
  assert.equal(
    beforeSay(today, soon),
    'Your plan counts on 7% a year after inflation, every year. In the middle one of these markets the same money grew ' +
      'about 4.3% a year, so it has less at 54.'
  );
  assert.match(soon.how, /^Start today with \$0, add \$1,105 a month \(the pace of your plan\) and stop work at 54\./);
  assert.equal(beforeSay(f, made), '', 'at the stop age there are no years before it');
});

test('the growth that takes one amount to another, by hand', () => {
  // $1,000 a month for 10 years at 5%: 1.05^10 = 1.628895, 1.05^(1/12) - 1 = 0.00407412, 1000 x 0.628895 / 0.00407412 =
  // $154,363. $10,000 with nothing added, at 5% for 10 years: $16,288.95. With no growth, 120 x $1,000 = $120,000.
  near(growthOf(0, 1000, 10, 154363), 0.05, 1e-6);
  near(growthOf(10000, 0, 10, 16288.95), 0.05, 1e-6);
  near(growthOf(0, 1000, 10, 120000), 0, 1e-6);
});

test('every made-up client, at every age on offer: the two tests start from the same amount at the same age', () => {
  let n = 0;
  for (const { id, plan: p } of CLIENTS) {
    if (gapNote(p, NOW) || !afterWork(p, history, {}, NOW)) continue;
    const ages = stopAges(p, NOW)?.list.map(([a]) => a) ?? [undefined];
    for (const stop of ages) {
      const { replay, today, f } = both(p, { stop });
      if (replay.covered) continue;
      const made = runPlan(E, f, { runs: 2 }),
        at = `${id} at ${replay.stop}`;
      near(made.have, replay.start, 1);
      assert.equal(made.bands[0].age, replay.stop, at);
      if (isRetired(p)) assert.equal(f, today, `${at}: someone who has stopped starts today with what they have`);
      n += 1;
    }
  }
  assert.ok(n > 60, `${n} starts looked at`);
});

test('another age than the one the plan gets there: the page says what the plan has by then', () => {
  // The plan at 60: $1,656,000 to the nearest $1,000. At 45: $439,000, less than the $1,003,562 the number takes.
  const fc = forecast(starter(), NOW),
    late = both(starter(), { stop: 60 }).words,
    p = starter({ retire_age: 45 }),
    early = both(p, { stop: 45 });
  near(fc.vals[33], 1655573, 1);
  assert.deepEqual([late.less, late.say], [false, 'Your plan has more by then: about $1,656,000.']);
  near(early.replay.start, 1003562);
  near(forecast(p, NOW).vals[18], 439412, 2);
  assert.deepEqual(
    [early.words.less, early.words.say],
    [true, 'Your plan has about $439,000 by then, so this tests that amount and not yet your plan.']
  );
  // A size picked to try is not called the retirement number: $32,400 / 5.2% = $623,077, and health on top.
  const tried = both(starter(), { draw: 0.052 });
  assert.equal(tried.words.name, '19 times a year of spending, plus health costs');
  assert.equal(tried.words.say, 'Your plan has more by then: about $1,019,000.');
  assert.match(runPlan(E, tried.f, { runs: 2 }).how, /^Start at 54 with \$816,022 \(19 times a year of spending, plus/);
  // Stopping now: the words are about today.
  const now = plan('near-retired', { retire_age: 61 });
  assert.equal(
    both(now, { stop: 61 }).words.say,
    'You have about $540,000 now, so this tests that amount and not yet your plan.'
  );
});

test('why the two can still differ is said with both averages, and a pick that does not count here is named', () => {
  // 75% stocks. Made up: 0.75 x (0.7 x 5.5% + 0.15 x 6.5% + 0.15 x 6.5%) = 4.35%, and bonds 0.25 x (0.85 x 1.75% + 0.15 x
  // 1.8%) = 0.44%: 4.8%. A two-year history of 12% and 4% in stocks, 0% and 4% in bonds: 9% and 4%, so 6.5%.
  const market = scenarioOf(E, factsOf(starter(), {}, NOW)).simulationConfig.capitalMarketAssumptions;
  assert.equal(
    harderSay(market, { stocks: [0.12, 0.04], bonds: [0, 0.04] }, 0.75),
    'An average year adds 4.8% after inflation in these markets. In real history it added 6.5%, so this is the harder ' +
      'test of the two.'
  );
  // After work stops says it without the engine: "made-up markets that grow less in an average year".
  for (const [stocks] of MIXES) assert.match(harderSay(market, history, stocks), /the harder test/);
  assert.match(text('../js/screens/plan/later.js'), /grow less in an average year/);

  assert.equal(leftOut(), '');
  assert.equal(leftOut({ stop: 60, way: 'steady', part: 0, scene: 'full', care: 0, claim: 70, stocks: 0.6 }), '');
  assert.equal(leftOut({ part: 1000 }), 'Picked on After work stops and not counted here: part-time pay.');
  assert.equal(
    leftOut({ way: 'guard', part: 1000, care: 2 }),
    'Picked on After work stops and not counted here: how you take the money, part-time pay and long-term care.'
  );
});

test('a run that starts at a later age keeps the year of birth: required withdrawals and full retirement age', () => {
  // Born in 2003: the IRS age is 75 (born 1960 or later) and Social Security pays in full at 67. From the stop age alone,
  // 67 in 2026 would be born in 1959: 73, and 66 and 10 months.
  const p = plan('family-home', { retire_monthly: 1200 }),
    { f } = both(p, { stop: 67 });
  assert.deepEqual([f.age, f.stop, f.born], [67, 67, 2026 - p.a.age]);
  assert.equal(scenarioOf(E, f).socialSecurity.self.fra, 67);
  assert.equal(requiredOut(E, f, { runs: 50 }).from, 75);
  assert.match(requiredOut(E, f, { runs: 50 }).how, /^From 75 the IRS/);
});

test('short each month: both pages say that the gap comes first, with the amount and one tap to it', () => {
  // $720 a week: $720 x 52 / 12 = $3,120 comes in. $3,060 goes out and the debts take $1,578 at the least: -$1,518.
  // No pay and $2,450 out: -$2,450.
  assert.equal(gapNote(plan('negative'), NOW).title, 'First, close the $1,518 gap.');
  assert.equal(gapNote(plan('no-income'), NOW).title, 'First, close the $2,450 gap.');
  assert.match(gapNote(plan('negative'), NOW).line, /^That much more goes out than comes in each month/);
  for (const id of ['cards', 'near-retired', 'retired', 'between']) assert.equal(gapNote(plan(id), NOW), null, id);
  for (const page of ['later', 'markets'])
    assert.match(
      text(`../js/screens/plan/${page}.js`),
      /if \(gap\) return \w+\.replaceChildren\(gapCard\(gap, go\)\)/,
      page
    );
  assert.match(text('../js/screens/plan/later-top.js'), /btn\('See where the month goes', \(\) => go\('out'\)/);
});

test('with an answer missing both pages ask for that answer, and not for one the plan has', () => {
  // Two debts and three accounts with no amount. The age and the spending are in.
  const p = plan('blanks');
  assert.equal(afterWork(p, history, {}, NOW), null);
  assert.deepEqual(testNeeds(p), { say: 'This page needs the 5 amounts still blank.', asks: [] });
  delete p.a.age;
  assert.deepEqual(testNeeds(p), {
    say: 'This page needs your age and the 5 amounts still blank.',
    asks: [['Add my age', 'age']],
  });
  // Nothing answered: all three, each with its own question.
  const none = { a: {}, st: {}, debts: [], accounts: [] };
  assert.equal(testNeeds(none).say, 'This page needs your age, what goes out each month and what you have invested.');
  assert.deepEqual(
    testNeeds(none).asks.map(a => a[1]),
    ['age', 'spend_total', 'accounts']
  );
  // Stopped work with nothing invested: nothing is missing, and there is no money to test.
  const r = plan('retired', { accounts_done: true });
  r.accounts = [];
  assert.equal(afterWork(r, history, {}, NOW), null);
  assert.equal(testNeeds(r).say, 'Nothing is invested yet, so there is no money to test.');
});

test('hard years are "a bad stretch of years" on both pages', () => {
  for (const page of ['later', 'markets', 'later-top'])
    assert.doesNotMatch(text(`../js/screens/plan/${page}.js`), /\bpoor(er|est)?\b/i, page);
  assert.match(text('../js/screens/plan/markets.js'), /A bad stretch of years/);
});
