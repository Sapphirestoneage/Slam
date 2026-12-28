// SPDX-License-Identifier: AGPL-3.0-only
// How fast a price goes up next to other prices (js/math/plan/rises.js), and what that does to a goal, worked by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RISES, PACES, rise, goalPrice, groupPrice } from '../js/math/plan/rises.js';
import { GOALS, goalPlans, everyGoal } from '../js/math/plan/goalplans.js';
import { GROUPS } from '../js/math/money/actual.js';
import { forecast } from '../js/math/plan/forecast.js';
import { map } from '../js/math/plan/map.js';
import { onePage } from '../js/math/plan/onepage.js';
import { goalMove } from '../js/math/today/gaps.js';
import { CLIENTS } from './clients.js';

const NOW = new Date(2026, 11, 15),
  near = (a, b, by = 0.00001) => assert.ok(Math.abs(a - b) <= by, `${a} vs ${b}`);
// 30, single, $5,000 a month in, $3,000 out, cash at exactly 6 months of spending: a goal is saved from month 1.
const plan = (goals = [], life = {}) => ({
  a: {
    ...{ age: 30, couple: 'no', works: ['job'], work: 'job', health: 'job', dependents: ['none'], pay_every: 'month' },
    ...{ pay_amt: 5000, spend_home: 1500, spend_food: 600, spend_move: 300, spend_bills: 300, spend_fun: 300 },
    ...{ retire_monthly: 0, match_amt: 0, retire_age: 65, home: 'rent', debts_done: true, accounts_done: true },
  },
  st: {},
  accounts: [{ id: 'c', kind: 'checking', bal: 18000 }],
  debts: [],
  goals,
  life,
});
const car = { id: 'g1', kind: 'car', cost: 15000, when: 'y3' };

test('every kind of goal and every spending group has a row: its source, its years, its date and how it was read', () => {
  for (const id of [...Object.keys(GOALS), ...GROUPS.map(g => g[0])]) {
    const r = RISES[id];
    assert.ok(r, `${id} has a row`);
    assert.match(r.date, /^\d{4}-\d\d-\d\d$/, id);
    if (r.guess) {
      // No source: other prices, and it says whose guess that is.
      assert.deepEqual([r.rate, r.all, r.source], [0, 0, 'SLAM\u2019s own guess'], id);
      continue;
    }
    assert.match(r.url, /^https:\/\/www\.(in2013dollars\.com|fhfa\.gov)\//, id);
    assert.match(r.source, /Bureau of Labor Statistics|Federal Housing Finance Agency/, id);
    assert.match(r.seen, /search result only, the page was not opened/, id);
    assert.ok(r.to === 2026 && r.from >= 1991 && r.to - r.from >= 19, id);
    assert.ok(r.rate > 0 && r.rate < 0.06 && r.all > 0.02 && r.all < 0.03, id);
  }
});

test('the rise over other prices, by hand', () => {
  const p = plan();
  // College: up 3.29% a year since 2006, all prices 2.52%. 1.0329 / 1.0252 = 1.00751.
  near(rise(p, 'x', 'tuition').over, 0.00751);
  // Home prices, the same homes sold again: up 338.31% from the start of 1991 to the third quarter of 2026, 35.5 years.
  // 4.3831 ^ (1 / 35.5) = 1.0425. All prices 2.57%: 1.0425 / 1.0257 = 1.01638.
  near(4.3831 ** (1 / 35.5) - 1, RISES.home.rate, 0.0001);
  near(rise(p, 'x', 'home').over, 0.01638);
  // Cars: 1.25% against 2.51%. 1.0125 / 1.0251 = 0.98771. A trip: half of fares at 1.02% and half of hotels at 1.82% is
  // 1.42%, against 2.52%. 1.0142 / 1.0252 = 0.98927.
  near(rise(p, 'x', 'car').over, -0.01229);
  near(RISES.travel.rate, (0.0102 + 0.0182) / 2);
  near(rise(p, 'x', 'travel').over, -0.01073);
  // No source: as fast as other prices. A kind nobody listed reads the same way.
  assert.equal(rise(p, 'x', 'wedding').over, 0);
  assert.equal(rise(p, 'x', 'nope').over, 0);
  assert.equal(rise(p, 'x', 'tuition').why, 'College costs have gone up faster than other prices since 2006.');
  assert.equal(rise(p, 'spend_home').why, 'Housing has gone up a little faster than other prices since 2006.');
  assert.equal(rise(p, 'spend_move').why, 'Getting around has gone up about as fast as other prices since 2006.');
});

test('a goal at its date: the price, the line on its card and the monthly amount', () => {
  // 15,000 x 0.98771^3 = 15,000 x 0.96358 = 14,453.65, so $14,450. / 36 months = 401.39, to the next $10: $410.
  const g = goalPlans(plan([car]), NOW)[0];
  assert.deepEqual([g.cost, g.price, g.monthly], [15000, 14450, 410]);
  assert.equal(
    g.rise.say,
    'By Dec 2029 it costs about $14,450 in today\u2019s dollars. Car prices have gone up more slowly than other prices since 2006.'
  );
  assert.match(g.rise.how, /1\.0125 \/ 1\.0251 = 0\.9877: 1\.23% a year less than other prices/);
  assert.match(g.rise.how, /\$15,000 x 0\.9877 for each of 3 years = \$14,454, \$14,450 to the nearest \$10/);
  assert.match(g.rise.how, /read Dec 27, 2026 in a search result only, the page was not opened/);
  // College in 5 years: 40,000 x 1.00751^5 = 40,000 x 1.03812 = 41,525, so $41,520. / 60 = 692, so $700 a month.
  const t = goalPlans(plan([{ id: 'g1', kind: 'tuition', cost: 40000, when: 'y5' }]), NOW)[0];
  assert.deepEqual([t.price, t.monthly], [41520, 700]);
  // A wedding has no price record: the price stays, and the line says why.
  const w = goalPlans(plan([{ id: 'g1', kind: 'wedding', cost: 20000, when: 'y2' }]), NOW)[0];
  assert.equal(w.price, 20000);
  assert.match(w.rise.say, /costs about the same, \$20,000 .* No public price record covers weddings/);
  assert.match(w.rise.how, /SLAM\u2019s own guess/);
});

test('the pace is one tap, kept by goal: a point a year less or more', () => {
  const at = pace => goalPlans(plan([car], { pace: { g1: pace } }), NOW)[0];
  // Faster: 0.98771 + 0.01 = 0.99771. 15,000 x 0.99771^3 = 15,000 x 0.99314 = 14,897.17, so $14,900 / 36 = 413.89: $420.
  assert.deepEqual([at('fast').price, at('fast').monthly], [14900, 420]);
  assert.match(at('fast').rise.say, /You picked Faster: 1 point more a year than its record since 2006\.$/);
  // Slower: 0.97771^3 = 0.93460. x 15,000 = 14,018.95, so $14,020 / 36 = 389.44: $390.
  assert.deepEqual([at('slow').price, at('slow').monthly], [14020, 390]);
  // Usual, or a pace that does not exist: the record. Another goal's pace moves nothing here.
  assert.equal(at('usual').price, 14450);
  assert.equal(at('huge').price, 14450);
  assert.equal(goalPlans(plan([car], { pace: { g2: 'fast' } }), NOW)[0].price, 14450);
  assert.deepEqual(
    PACES.map(x => [x.name, x.step]),
    [
      ['Slower', -0.01],
      ['Usual', 0],
      ['Faster', 0.01],
    ]
  );
});

test('the date is the one the person asked for: a Want on the life view, as soon as I can, or an age', () => {
  // A Want of 5 years: 15,000 x 0.98771^5 = 15,000 x 0.94004 = 14,100.59, so $14,100.
  const want = v => goalPrice(plan([car], { wants: { g1: v } }), car, 15000, NOW);
  assert.equal(want('y5').v, 14100);
  assert.match(want('y5').say, /^By Dec 2031 /);
  assert.equal(want('asap').v, 15000);
  assert.match(
    want('asap').say,
    /^It counts at today\u2019s price, \$15,000, because you want it as soon as you can\.$/
  );
  // After work stops, 40 years on: 20 of them are counted. 20,000 x 0.98927^20 = 20,000 x 0.80594 = 16,118.71, so $16,120.
  const trip = { id: 'g2', kind: 'travel', cost: 20000, when: 'age:70' },
    late = everyGoal(plan([trip]), NOW)[0];
  assert.deepEqual([late.side, late.price, late.net], ['after', 16120, 16120]);
  assert.match(late.rise.say, /^At age 70 it costs about \$16,120/);
  assert.match(late.rise.how, /Only 20 years are counted/);
});

test('a spending group in ten years is to read: it moves no date', () => {
  // Housing: 1.0283 / 1.0251 = 1.00312. 1,500 x 1.00312^10 = 1,500 x 1.03166 = 1,547.49, so $1,550.
  const p = plan();
  assert.equal(groupPrice(p, 'spend_home', 1500).v, 1550);
  assert.match(groupPrice(p, 'spend_home', 1500).say, /In 10 years this \$1,500 a month is about \$1,550/);
  // Bills have no one record: the same.
  assert.match(groupPrice(p, 'spend_bills', 300).say, /is about the same in today\u2019s dollars/);
  // Someone who owns is told that a fixed payment stays put.
  p.a.home = 'own';
  assert.match(groupPrice(p, 'spend_home', 1500).say, /A mortgage payment with a fixed rate does not go up/);
  assert.deepEqual(forecast(plan([], { pace: { spend_home: 'fast' } }), NOW), forecast(plan(), NOW));
});

test('the map and the one-page plan say why a price is not the one that was typed', () => {
  const stop = map(plan([car]), NOW)
    .sections.flatMap(s => s.steps.flatMap(x => x.before))
    .find(x => x.id === 'g1');
  assert.match(stop.rise, /^\$15,000 at today\u2019s price\. Car prices have gone up more slowly/);
  assert.match(onePage(plan([car]), NOW).fine, /A goal is priced at its date/);
  // The to-do says today's price beside the later one. The sheet leaves it out: its small print says it once.
  const p = plan([car]),
    todo = goalMove(goalPlans(p, NOW)[0], NOW);
  assert.match(todo.why, /^\$14,450 by Dec 2029 \(\$15,000 today\): that's 36 months\./);
  const step = onePage(p, NOW).steps.find(s => /for a car/.test(s.title));
  assert.match(step.why, /^\$14,450 by Dec 2029: that's 36 months\./);
  const flat = plan([{ ...car, kind: 'wedding' }]);
  assert.doesNotMatch(onePage(flat, NOW).fine, /priced at its date/);
});

test('every client and every kind of goal: a price in today\u2019s dollars, in plain words', () => {
  for (const c of CLIENTS)
    for (const kind of Object.keys(GOALS))
      for (const when of ['y1', 'y5', 'age:80', 'before', 'after']) {
        const p = structuredClone(c.plan);
        p.goals = [{ id: 'g1', kind, cost: 30000, when }];
        const g = everyGoal(p, NOW).find(x => x.id === 'g1');
        if (!g) continue;
        const at = `${c.id} ${kind} ${when}`;
        assert.ok(g.price > 20000 && g.price < 45000, `${at}: ${g.price}`);
        assert.match(g.rise.say, /today\u2019s dollars/, at);
        assert.doesNotMatch(g.rise.say + g.rise.how, /\u2014|NaN|undefined|Infinity/, at);
      }
});
