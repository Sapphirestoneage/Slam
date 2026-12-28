// SPDX-License-Identifier: AGPL-3.0-only
// Goals on both sides of the curve (SLAM-VISION-1, part 3): which side a goal sits on, what a goal after work stops
// adds to the retirement number and to spending by age, what each goal moves, and the growth chart for a whole life.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { GOAL_SKILLS } from '../js/math/core/rules.js';
import {
  goalWhen,
  goalPlans,
  afterGoals,
  everyGoal,
  goalPile,
  goalYears,
  whenChoices,
  stopAge,
  skillPrices,
  GOALS,
} from '../js/math/plan/goalplans.js';
import { goalMoves, withoutGoal } from '../js/math/plan/goalmoves.js';
import { forecast } from '../js/math/plan/forecast.js';
import { retirement } from '../js/math/retire/retire.js';
import { afterWork } from '../js/math/retire/later.js';
import { factsOf } from '../js/math/retire/retireways.js';
import { growth } from '../js/math/plan/outlook.js';
import { five } from '../js/math/today/five.js';
import { threeStates } from '../js/math/plan/states.js';
import { notCounted } from '../js/math/core/waits.js';
import { isRetired } from '../js/math/core/income.js';

const NOW = new Date(2026, 11, 15);
const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) <= by, `${a} vs ${b}`);
// 30, single, $5,000 a month in, $3,000 out, $500 a month to a 401(k), $30,000 cash and $40,000 invested.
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
    match_amt: 0,
    retire_age: 65,
    home: 'rent',
    health: 'job',
    dependents: ['none'],
    debts_done: true,
    accounts_done: true,
    ...more,
  },
  st: {},
  debts: [],
  accounts: [
    { id: 'c', kind: 'checking', bal: 30000 },
    { id: 'k', kind: 'k401', bal: 40000 },
  ],
  done: {},
});
// A trip's price falls 1.073% a year next to other prices, for 20 years at most (math/plan/rises.js): 20,000 x 0.98927^20 =
// 20,000 x 0.80594 = 16,118.71, so $16,120 at 70. A $15,000 car in 3 years: 15,000 x 0.98771^3 = 14,453.65, so $14,450.
const trip = { id: 'g1', kind: 'travel', cost: 20000, when: 'age:70' };

test('the side of a goal follows from its date against the age work stops', () => {
  const p = base();
  assert.equal(stopAge(p), 65);
  assert.deepEqual(goalWhen(p, 'y5'), { years: 5, side: 'before', past: false }); // 35 is before 65
  assert.deepEqual(goalWhen(p, 'age:60'), { years: 30, side: 'before', past: false });
  assert.deepEqual(goalWhen(p, 'age:65'), { years: 35, side: 'after', past: false }); // the year work stops is after
  assert.deepEqual(goalWhen(p, 'age:70'), { years: 40, side: 'after', past: false });
  // No date: the tap says the side. Before: saved up by the time work stops. After: the first year after it.
  assert.deepEqual(goalWhen(p, 'before'), { years: 35, side: 'before', past: false });
  assert.deepEqual(goalWhen(p, 'after'), { years: 35, side: 'after', past: false });
  assert.equal(goalWhen(p, undefined), null);
  assert.equal(goalWhen(p, 'open'), null);
  // 63 and stopping at 65: five years out is 68, after work stops.
  assert.deepEqual(goalWhen(base({ age: 63 }), 'y5'), { years: 5, side: 'after', past: false });
  assert.deepEqual(goalWhen(base({ age: 63 }), 'y1'), { years: 1, side: 'before', past: false });
  // Already retired: every goal is after work stops.
  const r = base({ age: 70, works: ['retired'], work: 'retired' });
  assert.ok(isRetired(r));
  assert.deepEqual(goalWhen(r, 'y2'), { years: 2, side: 'after', past: false });
  // With no age the spans still work, as before; an age has nothing to count from.
  assert.deepEqual(goalWhen(base({ age: null }), 'y2'), { years: 2, side: 'before', past: false });
  assert.equal(goalWhen(base({ age: null }), 'age:70'), null);
  // The dates offered: the four spans, the round ages people plan for (70 is there for anyone under 65: KRUG 21),
  // any other age, then no date.
  const ids = whenChoices(p).map(c => c[0]),
    ages = [55, 60, 65, 70, 75, 80].map(a => `age:${a}`);
  assert.deepEqual(ids, ['y1', 'y2', 'y3', 'y5', ...ages, 'age', 'open']);
  // 61: an age within five years is one of the spans, so the ages start at 70. 78: 85 and 90.
  const agesFor = age =>
    whenChoices(base({ age }))
      .filter(c => /^age:/.test(c[0]))
      .map(c => c[1]);
  assert.deepEqual(agesFor(61), ['At 70', 'At 75', 'At 80', 'At 85', 'At 90']);
  assert.deepEqual(agesFor(78), ['At 85', 'At 90']);
});

test('a goal goes to one list only: a monthly amount before work stops, a spend at an age after', () => {
  const p = base();
  p.goals = [
    trip,
    { id: 'g2', kind: 'car', cost: 15000, when: 'y3' },
    { id: 'g3', kind: 'other', cost: 8000, when: 'after', repeat: 5 },
  ];
  const before = goalPlans(p, NOW),
    after = afterGoals(p);
  assert.deepEqual(
    before.map(g => g.id),
    ['g2']
  );
  // The cushion is 6 months (30 / 5) of $3,000 = $18,000, so $12,000 of the $30,000 cash is above it and counts.
  // (14,450 - 12,000) / 36 months = 68.06, to the next $10: $70 a month.
  assert.equal(before[0].mine, 12000);
  assert.equal(before[0].monthly, 70);
  assert.deepEqual(
    after.map(g => [g.id, g.age, g.years, g.net, g.by]),
    [
      ['g1', 70, 1, 16120, 'age 70'],
      ['g3', 65, 5, 8000, 'age 65'],
    ]
  );
});

test('what goals after work stops add to the number, worked by hand', () => {
  const one = [{ net: 20000, age: 70, years: 1 }];
  // $20,000 at 70 for someone who stops at 65: 20,000 / 1.07^5 = 14,259.72.
  near(goalPile(one, 65, 0.07), 14259.72);
  // Two years in a row, at 70 and 71: + 20,000 / 1.07^6 = 13,326.84. Together 27,586.57.
  near(goalPile([{ net: 20000, age: 70, years: 2 }], 65, 0.07), 27586.57);
  // Stopping at 72, past both years: both left savings at their ages (the forecast pays each at its age), so the
  // number holds nothing for them. Stopping at 71: the first is paid, the second is due that day, in full.
  assert.equal(goalPile([{ net: 20000, age: 70, years: 2 }], 72, 0.07), 0);
  assert.equal(goalPile([{ net: 20000, age: 70, years: 2 }], 71, 0.07), 20000);
  assert.equal(goalPile([], 65, 0.07), 0);
  // As years of spending: in its own year, and only the years still ahead for someone who stops later.
  assert.deepEqual(goalYears([{ net: 20000, age: 70, years: 1, name: 'the trip' }], 65), [[70, 71, 20000, 'the trip']]);
  assert.deepEqual(goalYears([{ net: 8000, age: 65, years: 5, name: 'your goal' }], 68), [[68, 70, 8000, 'your goal']]);
  assert.deepEqual(goalYears([{ net: 8000, age: 65, years: 2, name: 'your goal' }], 68), []);
});

test('a goal after work stops is in the retirement number, in spending by age, and nowhere in the months before', () => {
  const p = base(),
    q = base();
  q.goals = [trip];
  const a = forecast(p, NOW),
    b = forecast(q, NOW);
  assert.equal(a.goals, 0);
  // The number holds the trip marked down from 70 to the age the plan gets there.
  near(b.goals, 16120 / 1.07 ** (70 - b.fiAge));
  assert.ok(b.fi > a.fi && b.fiAge >= a.fiAge);
  assert.equal(retirement(q, NOW).fi, b.fi);
  near(retirement(q, NOW).fiGoals, b.goals);
  assert.match(retirement(q, NOW).how, /plus \$[\d,]+ for the trip after work stops/);
  // Nothing is set aside for it month by month.
  assert.equal(goalPlans(q, NOW).length, 0);
  // Spending by age: stopping at 60, the year at 70 asks $16,120 more (before tax) and the pile starts larger by
  // 16,120 / 1.07^10 = 8,194.59.
  const flat = { first: 1900, stocks: Array(40).fill(0.07), bonds: Array(40).fill(0.07) },
    w0 = afterWork(p, flat, { stop: 60 }, NOW),
    w1 = afterWork(q, flat, { stop: 60 }, NOW);
  near(w1.start - w0.start, 8194.59);
  assert.deepEqual(w1.goals, [[70, 71, 16120, 'the trip']]);
  w1.args.extra.forEach(([age, , amt], i) => {
    const more = amt - w0.args.extra[i][2];
    if (age === 70) assert.ok(more >= 16120 && more < 16120 * 1.4, `age 70: ${more} (the trip and the tax on it)`);
    else near(more, 0);
  });
  assert.match(w1.how, /plus \$16,120 for the trip at 70/);
});

test('fix: the headline retirement number counts lasting life changes, like the forecast and the Planned chip', () => {
  const p = base();
  p.stretches = [
    { id: 's1', sim: 'afford', x: { how: 'monthly', amount: 300 }, start: '2027-06', title: 'A car payment' },
  ];
  const fc = forecast(p, NOW),
    ret = retirement(p, NOW);
  // $300 a month for good: 300 x 12 / 4% = $90,000 more. Everyday life: 3,000 x 12 / 4% = 900,000, so 990,000.
  assert.equal(fc.more, 90000);
  assert.equal(ret.fiEveryday, 990000);
  assert.equal(ret.fi, fc.fi);
  assert.equal(ret.planAge, fc.fiAge);
  near(ret.fi, 990000 + fc.hp.v, 0.01);
  assert.match(ret.how, /\$90,000 more for the life changes you saved that last/);
  // The headline and its Planned chip say the same number and the same age.
  const head = five(p, NOW).find(x => x.id === 'future'),
    chips = threeStates(p, 'future', NOW);
  assert.equal(head.value, '$1.2M');
  assert.match(head.sub, /around age 49$/);
  assert.equal(chips.planned.say, '$1.2M, age 49');
  assert.equal(chips.now.say, '$1.1M, age 47');
  // After work stops and the engine's facts spend the same $300 a month more.
  const flat = { first: 1900, stocks: Array(50).fill(0.07), bonds: Array(50).fill(0.07) };
  assert.equal(afterWork(p, flat, {}, NOW).spend, 3300 * 12);
  assert.equal(factsOf(p, {}, NOW).spend, 3300 * 12);
});

test('what a goal moves: the plan run with it and without it', () => {
  const q = base();
  q.goals = [trip, { id: 'g2', kind: 'car', cost: 15000, when: 'y3' }];
  const m = goalMoves(q, 'g1', NOW),
    a = forecast(withoutGoal(q, 'g1'), NOW),
    b = forecast(q, NOW);
  assert.deepEqual(m.fi, [a.fi, b.fi]);
  assert.deepEqual(m.age, [a.fiAge, b.fiAge]);
  assert.match(m.say, /^Work optional: .*Retirement number: \$[\d,]+00 more\.$/);
  assert.match(m.how, /run twice/);
  assert.match(m.how, /paid from the retirement money at age 70/);
  // A goal before work stops: its monthly amount is not invested in those months.
  const c = goalMoves(q, 'g2', NOW);
  assert.ok(c.age[1] >= c.age[0]);
  assert.match(c.how, /\$70 a month goes to it until Dec 2029/);
  // The first goal (from the questions) can be taken out the same way; the saved plan is never touched.
  const f = base({ goal_kind: 'home', goal_amt: 60000, goal_when: 'y5' }),
    kept = JSON.stringify(f);
  assert.equal(goalPlans(withoutGoal(f, 'goal'), NOW).length, 0);
  assert.ok(goalMoves(f, 'goal', NOW).age[1] > goalMoves(f, 'goal', NOW).age[0]);
  assert.equal(JSON.stringify(f), kept);
  assert.equal(goalMoves(f, 'nope', NOW), null);
});

test('the growth chart runs the whole life, with each goal as a mark', () => {
  const q = base();
  q.goals = [trip, { id: 'g2', kind: 'car', cost: 15000, when: 'y3' }];
  const g = growth(q, NOW),
    fc = forecast(q, NOW);
  assert.equal(g.ages[0], 30);
  assert.equal(g.ages.at(-1), 95);
  assert.equal(g.stop, Math.round(fc.fiAge));
  // Until work stops the line is the forecast.
  for (let a = 30; a <= g.stop; a += 1) assert.equal(g.plan[a - 30], fc.vals[a - 30]);
  // After: each year the money pays what that year asks, then grows 7%. Checked against the list of years the
  // test against history is handed (spending, health, the goal, tax, less what comes in).
  const flat = { first: 2026, stocks: Array(95 - g.stop).fill(0.07), bonds: Array(95 - g.stop).fill(0.07) },
    w = afterWork(q, flat, { stop: g.stop, start: g.plan[g.stop - 30] }, NOW);
  let pile = g.plan[g.stop - 30];
  for (let a = g.stop; a < 95; a += 1) {
    const asks = w.spend + w.args.extra.filter(([from]) => from === a).reduce((s, e) => s + e[2], 0);
    pile = Math.max(0, (pile - Math.max(0, asks)) * 1.07);
    near(g.plan[a + 1 - 30], pile, 1);
  }
  assert.deepEqual(
    g.marks.map(m => [m.n, m.age, m.name, m.cost]),
    [
      [1, 33, 'a car', 14450],
      [2, 70, 'the trip', 16120],
    ]
  );
  assert.equal(g.marks[1].v, g.plan[70 - 30]);
  // Today's pace is drawn until it crosses the FI line, then stops.
  assert.equal(g.vals.at(-1), null);
  assert.ok(g.cap >= g.fi * 2);
});

test('every client: goals on both sides run, and a number that waits keeps waiting', () => {
  for (const c of CLIENTS) {
    const p = structuredClone(c.plan);
    p.goals = [
      ...(p.goals ?? []),
      { id: 'g-b', kind: 'car', cost: 15000, when: 'y3' },
      { id: 'g-a', kind: 'travel', cost: 20000, when: 'age:75' },
      { id: 'g-r', kind: 'other', cost: 8000, when: 'after', repeat: 5 },
    ];
    const kept = JSON.stringify(p),
      before = goalPlans(p, NOW),
      after = afterGoals(p),
      fc = forecast(p, NOW),
      g = growth(p, NOW);
    assert.ok(before.length + after.length >= 3, c.id);
    assert.ok(
      after.some(x => x.id === 'g-r' && x.years === 5),
      c.id
    );
    if (isRetired(p)) assert.equal(before.length, 0, `${c.id}: every goal is after work stops`);
    if (fc) {
      // A plan that gets there after every spend has paid them all by then: the number holds none of them.
      assert.ok(Number.isFinite(fc.fi) && (fc.goals > 0 || fc.fiAge > 75), c.id);
      assert.equal(retirement(p, NOW).fi, fc.fi, c.id);
    }
    if (g) {
      assert.ok(
        g.plan.every(v => v == null || Number.isFinite(v)),
        c.id
      );
      assert.ok(
        g.marks.every(m => m.age >= g.ages[0] && m.age <= g.end && Number.isFinite(m.v)),
        c.id
      );
    }
    for (const id of ['g-b', 'g-a', 'g-r']) {
      const m = goalMoves(p, id, NOW);
      assert.ok(m && typeof m.say === 'string' && m.say.length > 10, `${c.id} ${id}`);
      if (notCounted(p).needs('fi')) assert.ok(m.wait && /needs \d+ amounts? first/.test(m.say), `${c.id}: ${m.say}`);
      assert.doesNotMatch(m.say + m.how, /\u2014|too much|bad|should|fail|behind/i, `${c.id} ${id}`);
      const chip = threeStates(p, `goal:${id}`, NOW);
      assert.ok(chip.wait || chip.now.say, `${c.id} ${id}`);
    }
    assert.equal(JSON.stringify(p), kept, `${c.id}: the plan is not touched`);
  }
});

// ---- Part 4: skills lower a goal's price ----
const S = new Function(
  'window',
  `${readFileSync(new URL('../../game/data/skills.js', import.meta.url), 'utf8')};return window.SKILLS`
)({});

test('the map: every kind of goal has skills, every skill is in the skill tree, every row is a guess with a source', () => {
  // Every kind that is a purchase. 'other' (a deductible, a gift, a fund) has none: no skill lowers a fixed amount.
  assert.deepEqual(
    Object.keys(GOAL_SKILLS).sort(),
    Object.keys(GOALS)
      .filter(k => k !== 'other')
      .sort()
  );
  for (const [kind, rows] of Object.entries(GOAL_SKILLS)) {
    assert.ok(rows.length >= 1, kind);
    for (const r of rows) {
      const [group, i] = r.skill.split(':');
      assert.ok(S[group]?.skills[i], `${kind}: ${r.skill} is in the skill tree`);
      assert.ok(r.low > 0 && r.low < r.high && r.high <= 0.5, `${kind} ${r.skill}: ${r.low} to ${r.high}`);
      assert.equal(r.guess, true);
      assert.match(r.source, /SLAM\u2019s own guess/);
      assert.match(r.date, /^\d{4}-\d\d-\d\d$/);
    }
  }
});

test('three prices for a trip, worked by hand', () => {
  const p = base(),
    g = { kind: 'travel', cost: 20000 };
  // No skill done: with skills you have is the full price.
  let sp = skillPrices(p, g, S);
  assert.deepEqual([sp.full, sp.have], [20000, 20000]);
  // Every skill at the middle of its range: a signup bonus 6.5% (3% to 10%), a trip on points 27.5% (15% to 40%),
  // the cheap season 17.5% (10% to 25%), each off what is left: 20,000 x 0.935 x 0.725 x 0.825 = 11,185.
  assert.equal(sp.could, 11185);
  // The range: all at the high end 20,000 x 0.90 x 0.60 x 0.75 = 8,100; all at the low end
  // 20,000 x 0.97 x 0.85 x 0.90 = 14,841.
  assert.deepEqual([sp.couldLow, sp.couldHigh], [8100, 14841]);
  assert.deepEqual(
    sp.rows.map(r => r.name),
    ['Earn a signup bonus', 'Book a big trip on points', 'Buy things in their cheap season']
  );
  // One skill done on Learn (p.skills): the cheap season. 20,000 x 0.825 = 16,500.
  p.skills = { 'deals-smart-buying:5': '2026-12-01' };
  sp = skillPrices(p, g, S);
  assert.equal(sp.have, 16500);
  assert.match(sp.how, /With the skills you have: Buy things in their cheap season 17.5% \(10% to 25%\).*\$16,500/);
  assert.match(sp.how, /a guess/);
  // A kind with no row, or no cost yet: nothing to take off.
  assert.equal(skillPrices(p, { kind: 'nope', cost: 500 }).have, 500);
  assert.equal(skillPrices(p, { kind: 'travel' }).have, 0);
});

test('ticking a skill changes the monthly amount, and the chips and what it moves follow', () => {
  // A plan with no cash above the cushion, so the whole price is saved month by month.
  const p = base();
  p.accounts[0].bal = 18000; // exactly the cushion: 6 months of $3,000
  p.goals = [{ id: 'g1', kind: 'travel', cost: 20000, when: 'y2' }];
  // At its date, in two years: 20,000 x 0.97866 = 19,573.12, so $19,570. / 24 months = 815.42, to the next $10: $820.
  assert.equal(goalPlans(p, NOW)[0].monthly, 820);
  assert.equal(threeStates(p, 'goal:g1', NOW).now.say, '$820 a month by Dec 2028, fits');
  const slow = goalMoves(p, 'g1', NOW);
  p.skills = { 'deals-smart-buying:5': '2026-12-01' };
  // 16,500 x 0.97866 = 16,147.82, so $16,150. / 24 = 672.92, to the next $10: $680 a month. The full price is still said.
  const g = goalPlans(p, NOW)[0];
  assert.deepEqual([g.cost, g.rise.today, g.price, g.monthly], [20000, 16500, 16150, 680]);
  assert.equal(threeStates(p, 'goal:g1', NOW).now.say, '$680 a month by Dec 2028, fits');
  const quick = goalMoves(p, 'g1', NOW);
  assert.match(quick.how, /\$680 a month goes to it/);
  assert.ok(quick.age[1] <= slow.age[1]);
  // A goal after work stops: the spend at that age is the lower price too. Points and season: 0.725 x 0.825.
  p.skills['credit-cards:10'] = '2026-12-02';
  p.goals = [{ id: 'g2', kind: 'travel', cost: 20000, when: 'age:70' }];
  // 20,000 x 0.725 x 0.825 = 11,962.50, to the dollar 11,963. At 70: x 0.80594 = 9,641.40, so $9,640.
  near(afterGoals(p)[0].rise.today, 11962.5, 0.5);
  assert.equal(afterGoals(p)[0].net, 9640);
});

test('every client: the three prices run for every kind of goal, with and without skills', () => {
  for (const c of CLIENTS)
    for (const kind of Object.keys(GOAL_SKILLS)) {
      const p = structuredClone(c.plan);
      p.goals = [{ id: 'g1', kind, cost: 30000, when: 'y5' }];
      const none = skillPrices(p, p.goals[0], S);
      p.skills = Object.fromEntries(GOAL_SKILLS[kind].map(r => [r.skill, '2026-12-01']));
      const all = skillPrices(p, p.goals[0], S),
        g = everyGoal(p, NOW).find(x => x.id === 'g1');
      assert.equal(none.have, 30000, `${c.id} ${kind}`);
      assert.equal(all.have, all.could, `${c.id} ${kind}`);
      assert.ok(all.couldLow <= all.could && all.could <= all.couldHigh && all.couldHigh < 30000, `${c.id} ${kind}`);
      assert.equal(g.rise.today, all.could, `${c.id} ${kind}`); // the price at its date starts from this one
      assert.ok(goalMoves(p, 'g1', NOW).say.length > 10, `${c.id} ${kind}`);
      assert.doesNotMatch(all.how, /\u2014|undefined|NaN/);
    }
});

// KRUG 4. One source says whether a goal fits and when it can be ready: goalPlans. Cards: $574 left over, and the two
// cards at 26% and 29% are gone in month 13 (Jan 2028), which frees their $234 + $79 minimums: $887 a month. The
// trip ($2,000 by Dec 2027, at its date 2,000 x 0.98927 = $1,980) waits for the debt, then takes ceil(1,980 / 887) = 3
// months: month 16, Apr 2028. The car ($8,000 by Dec 2029, month 36, at its date 8,000 x 0.96358 = $7,710) takes the 21
// months from the third of those: 7,710 / 21 = 367.14, to the next $10: $370. 20 months of that and one of $310 end in
// month 36: it fits, in place the month it is wanted, Dec 2029.
test('the goal card, the timeline and the chip read one fit and one date', async () => {
  const { milestones } = await import('../js/math/plan/life.js'),
    p = structuredClone(CLIENTS.find(c => c.id === 'cards').plan);
  p.goals = [
    { id: 'g1', kind: 'travel', cost: 2000, when: 'y1' },
    { id: 'g3', kind: 'car', cost: 8000, when: 'y3' },
  ];
  const [trip, car] = goalPlans(p, NOW),
    rows = Object.values(milestones(p, NOW));
  assert.deepEqual([trip.at, trip.fits, car.at, car.fits], [16, false, 36, true]);
  // The debt is gone in Jan 2028, after Dec 2027: the sentence says both, on the card and in what it moves.
  assert.match(trip.say, /^It starts in Jan 2028: .*high-interest debt .* so your plan has it in place by Apr 2028\./);
  // A late goal still takes its money, so what it moves is said with it. By then the $1,980 would have grown to
  // 1,980 x 1.07^32.75 = $18,154, and the plan adds about $8,100 a month at that point: a little over 2 months.
  assert.equal(goalMoves(p, 'g1', NOW).short, 'does not fit yet, work optional 2 months later');
  assert.deepEqual(
    ['g1', 'g3'].map(id => rows.find(r => r.id === id).canText),
    ['Apr 2028', 'Dec 2029']
  );
  assert.match(threeStates(p, 'goal:g1', NOW).now.say, /by Apr 2028, later than Dec 2027$/);
  assert.match(threeStates(p, 'goal:g3', NOW).now.say, /by Dec 2029, fits$/);
  // Every client: a goal's row on the timeline is the month goalPlans gives, and "not fit" always says why.
  for (const c of CLIENTS) {
    const q = structuredClone(c.plan);
    q.goals = [...(q.goals ?? []), ...p.goals];
    const tl = Object.values(milestones(q, NOW));
    for (const g of goalPlans(q, NOW)) {
      const row = tl.find(r => r.id === g.id);
      if (row) assert.equal(row.can ?? null, g.at, `${c.id}: ${g.id}`);
      assert.ok(g.say.length > 10, `${c.id}: ${g.id} ${g.say}`);
    }
  }
});

// KRUG 3. The growth chart never cuts its line without words: when the plan's line passes the top of the chart, the
// words name the cut and the real top.
test('a growth chart that is cut says so in words, with both figures', () => {
  for (const c of CLIENTS) {
    const g = growth(c.plan, NOW);
    if (!g) continue;
    const top = Math.max(...g.plan);
    assert.equal(!!g.capSay, top > g.cap, c.id);
    if (g.capSay) assert.ok(g.capSay.includes(`it goes on up to $${Math.round(top).toLocaleString('en-US')}.`), c.id);
  }
});
