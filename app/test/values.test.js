// What matters to you (math/plan/values.js): the weights from the pairs, the real floor, the month beside the weights,
// and the order of goals. Made-up people only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { weights, nextPair, pairKey, realFloor, match, goalLean, valuesProgress } from '../js/math/plan/values.js';
import { valuesSaid, firmSay, orderSay } from '../js/math/plan/values.js';
import { AREAS, PAIRS, COUNTS_AS, GOAL_AREA, IDEAL, tagsFor } from '../js/math/plan/valuelist.js';
import { GOALS } from '../js/math/plan/goalplans.js';
import { rankedGoals, goalsInOrder } from '../js/math/plan/life.js';
import { onePage } from '../js/math/plan/onepage.js';
import { RULES } from '../js/math/core/rules.js';

const plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 0.0005, `${why}: ${a} is not ${b}`);
const ids = AREAS.map(a => a[0]);
// The winner of each of the ten pairs, in the order they are asked.
const TEN = ['home', 'people', 'fun', 'safety', 'home', 'freedom', 'people', 'fun', 'home', 'work'];
const said = picks => Object.fromEntries(PAIRS.slice(0, picks.length).map((pr, i) => [pairKey(pr), picks[i]]));

test('the data: ten pairs, every area asked at least 3 times, never twice in a row, shares that add to 1', () => {
  assert.equal(PAIRS.length, 10);
  assert.equal(new Set(PAIRS.map(pr => [...pr].sort().join())).size, 10);
  for (const id of ids) assert.ok(PAIRS.filter(pr => pr.includes(id)).length >= 3, id);
  PAIRS.slice(1).forEach((pr, i) => assert.ok(!pr.some(a => PAIRS[i].includes(a)), `${pr} follows ${PAIRS[i]}`));
  for (const [line, shares] of Object.entries(COUNTS_AS)) {
    near(
      Object.values(shares).reduce((t, x) => t + x, 0),
      1,
      line
    );
    for (const a of Object.keys(shares)) assert.ok(ids.includes(a), `${line}: ${a}`);
  }
  assert.deepEqual(Object.keys(GOAL_AREA).sort(), Object.keys(GOALS).sort());
  for (const [, , a] of IDEAL) assert.ok(ids.includes(a));
});

test('weights from all ten pairs, worked by hand', () => {
  const p = plan('cards');
  p.values = { pairs: said(TEN) };
  const w = Object.fromEntries(weights(p).rows.map(r => [r.id, r]));
  // Home won 3 of 3: (3 + 1) / (3 + 2) = 0.8. Fun 2 of 3: 3 / 5 = 0.6. Work 1 of 3: 2 / 5 = 0.4.
  // People 2 of 4: 3 / 6 = 0.5. Safety 1 of 3: 0.4. Freedom 1 of 4: 2 / 6 = 0.3333. Sum 3.0333.
  assert.deepEqual(
    ids.map(id => [w[id].wins, w[id].asked]),
    [
      [3, 3],
      [1, 3],
      [2, 3],
      [2, 4],
      [1, 3],
      [1, 4],
    ]
  );
  near(w.home.w, 0.8 / 3.03333, 'home');
  near(w.home.w, 0.2637, 'home');
  near(w.fun.w, 0.1978, 'fun');
  near(w.people.w, 0.1648, 'people');
  near(w.work.w, 0.1319, 'work');
  near(w.safety.w, 0.1319, 'safety');
  near(w.freedom.w, 0.1099, 'freedom');
  near(
    weights(p).rows.reduce((t, r) => t + r.w, 0),
    1,
    'they add to 1'
  );
  assert.equal(nextPair(p), null);
});

test('stopping part way keeps what was tapped; a skipped pair is not counted; no taps means equal weights', () => {
  const p = plan('student');
  for (const r of weights(p).rows) near(r.w, 1 / 6, r.id);
  assert.deepEqual(nextPair(p), PAIRS[0]);
  // Three taps: Home over Fun, then the pair People or Freedom skipped, then Fun over Work.
  p.values = { pairs: said(['home', 'skip', 'fun']) };
  const w = Object.fromEntries(weights(p).rows.map(r => [r.id, r]));
  assert.equal(weights(p).answered, 2);
  assert.deepEqual(nextPair(p), PAIRS[3]);
  // Home 1 of 1: 2 / 3. Fun 1 of 2: 2 / 4. Work 0 of 1: 1 / 3. People, Safety and Freedom, not asked: 1 / 2 each.
  // Sum: 0.6667 + 0.5 + 0.3333 + 0.5 + 0.5 + 0.5 = 3. So Home is 0.2222, Fun 0.1667, Work 0.1111.
  near(w.home.w, 0.2222, 'home');
  near(w.fun.w, 0.1667, 'fun');
  near(w.work.w, 0.1111, 'work');
  assert.deepEqual([w.people.asked, w.freedom.asked, w.safety.asked], [0, 0, 0]);
});

test('the real floor, worked by hand: trimmed by the house share, then by the person\u2019s own', () => {
  const p = plan('cards'); // 1,750 home + 650 food + 160 getting around + 280 bills + 700 fun = 3,540
  assert.equal(realFloor(p).said, false);
  assert.equal(realFloor(p).v, 3540);
  p.values = { groups: { spend_home: 'fixed', spend_food: 'trim', spend_bills: 'trim', spend_fun: 'drop' } };
  assert.equal(RULES.valuesTrim, 0.25);
  // Food 650 x 25% = 162.50, rounds to 163. Bills 280 x 25% = 70. Fun dropped: 700. Getting around has no mark.
  // 3,540 - 163 - 70 - 700 = 2,607.
  const f = realFloor(p);
  assert.deepEqual([f.v, f.cut, f.said], [2607, 933, true]);
  assert.match(
    f.how,
    /\$3,540 a month now - \$163 \(Food, trimmed 25%\).*- \$700 \(Fun and everything else, dropped\) = \$2,607/
  );
  assert.match(f.how, /is a guess/);
  // Their own share, 10%: 65 + 28 + 700 = 793. 3,540 - 793 = 2,747.
  p.values.trim = 0.1;
  assert.equal(realFloor(p).v, 2747);
  assert.match(realFloor(p).how, /You set the trim at 10%/);
});

test('home can be Fixed or Could trim, never Could drop: a floor still has somewhere to live in it', () => {
  assert.deepEqual(
    tagsFor('spend_home').map(t => t[0]),
    ['fixed', 'trim']
  );
  for (const g of ['spend_food', 'spend_move', 'spend_bills', 'spend_fun'])
    assert.deepEqual(
      tagsFor(g).map(t => t[0]),
      ['fixed', 'trim', 'drop']
    );
  // A plan that somehow holds Could drop on Home reads it as Could trim: 1,750 x 25% = 437.50, rounds to 438.
  // 3,540 - 438 = 3,102, not 3,540 - 1,750.
  const p = plan('cards');
  p.values = { groups: { spend_home: 'drop' } };
  const f = realFloor(p);
  assert.equal(f.v, 3102);
  assert.equal(f.parts.find(x => x.id === 'spend_home').tag, 'trim');
  assert.match(f.how, /- \$438 \(Home, trimmed 25%\) = \$3,102/);
});

test('your month beside what matters, worked by hand, with no judging word', () => {
  const p = plan('cards');
  assert.equal(match(p).ready, false); // no pair answered yet
  p.values = { pairs: said(TEN) };
  const m = match(p),
    by = Object.fromEntries(m.rows.map(r => [r.id, r]));
  // Home: 1,750 + 70% of 650 (455) = 2,205. Fun: 195 + half of 280 (140) + 70% of 700 (490) = 825.
  // Work: half of 160 = 80. Freedom: 80. Safety: 140. People: 30% of 700 = 210. Total 3,540.
  assert.deepEqual(
    ids.map(id => by[id].amt),
    [2205, 80, 825, 210, 140, 80]
  );
  assert.equal(m.total, 3540);
  near(by.home.share, 2205 / 3540, 'home share');
  near(by.home.w, 0.2637, 'home weight');
  assert.doesNotMatch(m.how, /too much|too little|should|overspend|bad|good|wrong|right/i);
  // What goes to retirement counts as Freedom: 400 a month makes the total 3,940 and Freedom 480.
  p.a.retire_monthly = 400;
  assert.equal(match(p).rows.find(r => r.id === 'freedom').amt, 480);
});

test('goals nobody ranked by hand: firm first, then what matters most; a hand ranking still wins', () => {
  const p = plan('home-buyer');
  p.goals = [
    { id: 'trip', kind: 'travel', cost: 4000, when: 'y2' },
    { id: 'car', kind: 'car', cost: 9000, when: 'y3' },
  ];
  const order = () =>
    rankedGoals(p, new Date(2026, 11, 15))
      .map(g => g.id)
      .filter(id => id !== 'goal');
  assert.deepEqual(order(), ['trip', 'car']); // nothing said: the order they were added
  // Work beats Fun in every pair it is in, so the car (Work) comes before the trip (Fun).
  p.values = { pairs: { 'work|fun': 'work', 'work|people': 'work', 'home|fun': 'home' } };
  assert.ok(goalLean(p, { id: 'car', kind: 'car' }) > goalLean(p, { id: 'trip', kind: 'travel' }));
  assert.deepEqual(order(), ['car', 'trip']);
  // The trip has a firm date: firm comes before any weight.
  p.values.goals = { trip: { date: 'firm', price: 'flex' } };
  assert.deepEqual(order(), ['trip', 'car']);
  p.life = { rank: ['car', 'trip'] };
  assert.deepEqual(order(), ['car', 'trip']);
});

test('every client: weights, floor, match and the row on Today work with nothing said and with everything said', () => {
  for (const c of CLIENTS) {
    for (const full of [false, true]) {
      const p = structuredClone(c.plan);
      if (full)
        p.values = {
          pairs: said(TEN),
          groups: {
            spend_home: 'fixed',
            spend_food: 'trim',
            spend_move: 'trim',
            spend_bills: 'trim',
            spend_fun: 'drop',
          },
          ideal: ['travel'],
        };
      const f = realFloor(p),
        m = match(p),
        s = valuesProgress(p);
      near(
        weights(p).rows.reduce((t, r) => t + r.w, 0),
        1,
        c.id
      );
      assert.ok(f.v == null || (f.v >= 0 && f.v <= f.now), `${c.id}: floor ${f.v} of ${f.now}`);
      if (f.v != null) assert.equal(f.v, f.now - f.cut, c.id);
      if (m.total > 0)
        near(
          m.rows.reduce((t, r) => t + r.share, 0),
          1,
          `${c.id} shares`
        );
      for (const text of [f.how, m.how, weights(p).how, s.line]) assert.doesNotMatch(text, /NaN|undefined|null/, c.id);
      assert.equal(s.started, full);
      assert.equal(s.done, false);
    }
  }
});

// KRUG 15, 26, 30. Done says what changed, a goal's card says Firm or Flexible, and Goals says who set the order.
test('what Done says: the top two areas, the real floor, the goals in their order; nothing said, nothing claimed', () => {
  const p = plan('home-buyer');
  p.goals = [
    { id: 'trip', kind: 'travel', cost: 4000, when: 'y2' },
    { id: 'car', kind: 'car', cost: 9000, when: 'y3' },
  ];
  assert.deepEqual(valuesSaid(p, ['Trip', 'Car']), [
    ['Your goals are now in this order: Trip, Car. Goals and life shows it.', 'life'],
  ]);
  assert.equal(firmSay(p, 'trip'), '');
  assert.equal(orderSay(p, p.goals), '');
  // All ten pairs (TEN, worked above): Home 0.8 and Fun 0.6 are the two heaviest.
  p.values = { pairs: said(TEN), goals: { trip: { date: 'firm', price: 'flex' }, car: { price: 'firm' } } };
  const [top, order] = valuesSaid(p, ['Trip', 'Car']);
  assert.equal(top[0], 'What matters most now: Home and Fun. Your values plan puts your spending in that order.');
  assert.deepEqual([top[1], order[1]], ['valuesplan', 'life']);
  assert.equal(firmSay(p, 'trip'), 'Price flexible, date firm');
  assert.equal(firmSay(p, 'car'), 'Price firm');
  assert.match(orderSay(p, p.goals), /^What you said matters sets the order of your goals/);
  // Ranked by hand: the hand order is the order, so the line goes.
  p.life = { rank: ['car', 'trip'] };
  assert.equal(orderSay(p, p.goals), '');
  // Done then says the goals stay where the person put them.
  assert.equal(
    valuesSaid(p, ['Car', 'Trip'])[1][0],
    'Your goals stay in the order you ranked: Car, Trip. Goals and life shows it.'
  );
  // The floor is said only once a group was sorted, and it is the floor Money out shows. Cards, as worked above:
  // 3,540 - 163 (food) - 70 (bills) - 700 (fun) = 2,607.
  const q = plan('cards');
  q.values = { groups: { spend_home: 'fixed', spend_food: 'trim', spend_bills: 'trim', spend_fun: 'drop' } };
  assert.deepEqual(valuesSaid(q, []), [['Your real floor is $2,607 a month. Money out shows it.', 'out']]);
});

// One order, one home. The two lists of goals and the one-page plan read goalsInOrder, and the words that send you to
// Rank your goals stand right above it.
test('one order of goals: both screens and the one-page plan read it, and the ranking is where the words say', async () => {
  const NOW = new Date(2026, 11, 15),
    p = plan('home-buyer');
  p.goals = [
    { id: 'trip', kind: 'travel', cost: 4000, when: 'y2' },
    { id: 'late', kind: 'travel', cost: 5000, when: 'age:80' },
    { id: 'car', kind: 'car', cost: 9000, when: 'y3' },
  ];
  const order = () => goalsInOrder(p, NOW).map(g => g.id),
    sheet = () => onePage(p, NOW).goals.map(g => g.name);
  // Nothing said: as they were added, and the one after work stops comes last.
  assert.deepEqual(order(), ['goal', 'trip', 'car', 'late']);
  assert.deepEqual(sheet(), ['Home', 'Trip', 'Car']);
  // The car is firm on price and date: firm comes before any weight, and every list follows.
  p.values = { goals: { car: { price: 'firm', date: 'firm' } } };
  assert.deepEqual(order().slice(0, 1), ['car']);
  assert.equal(sheet()[0], 'Car');
  // Ranked by hand: that order, everywhere.
  p.life = { rank: ['trip', 'goal', 'car'] };
  assert.deepEqual(order(), ['trip', 'goal', 'car', 'late']);
  assert.deepEqual(sheet(), ['Trip', 'Home', 'Car']);
  // The control: only on the goals card, in the source right after the line that names it. No other screen ranks.
  const { readFileSync, readdirSync } = await import('node:fs'),
    dir = new URL('../js/screens/', import.meta.url),
    code = readdirSync(dir, { recursive: true })
      .filter(f => f.endsWith('.js'))
      .map(f => [f, readFileSync(new URL(f, dir), 'utf8')]),
    draws = code.filter(([, s]) => /rankGoals\(p/.test(s) && !/export function rankGoals/.test(s)).map(([f]) => f);
  assert.deepEqual(draws, ['plan/goals.js']);
  const card = code.find(([f]) => f === 'plan/goals.js')[1],
    [says, control, list] = ['orderSay(p, dated) &&', 'rankGoals(p, redraw)', 'goalRow(g)'].map(t => card.indexOf(t));
  assert.ok(says > 0 && says < control && control < list, `${says} ${control} ${list}`);
  assert.doesNotMatch(card, /under List/);
});
