// SPDX-License-Identifier: AGPL-3.0-only
// The values plan (js/math/plan/valuesplan.js): one list of the spending groups in three orders, each worked by hand from
// answers already given, and the two lines the one-page plan shows. Made-up people only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { valuesPlan, firstOrder, valuesLine, ORDERS } from '../js/math/plan/valuesplan.js';
import { pairKey, match, topAreas } from '../js/math/plan/values.js';
import { PAIRS } from '../js/math/plan/valuelist.js';
import { onePage } from '../js/math/plan/onepage.js';

const plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
// The winner of each of the ten pairs, as in values.test.js, where the weights are worked by hand: Home 26.37%,
// Fun 19.78%, People 16.48%, Work 13.19%, Safety 13.19%, Freedom 10.99%.
const TEN = ['home', 'people', 'fun', 'safety', 'home', 'freedom', 'people', 'fun', 'home', 'work'];
const pairs = picks => Object.fromEntries(PAIRS.slice(0, picks.length).map((pr, i) => [pairKey(pr), picks[i]]));
const names = v => v.rows.map(r => r.name);

test('most important: each group by the weight of the areas it counts as', () => {
  const p = plan('cards'); // 1,750 home, 650 food, 160 getting around, 280 bills, 700 fun
  p.values = { pairs: pairs(TEN) };
  const v = valuesPlan(p, 'matters');
  // Home is all Home: 26.37%. Food: 70% x 26.37 + 30% x 19.78 = 24.40%. Fun: 70% x 19.78 + 30% x 16.48 = 18.79%.
  // Bills: half of 13.19 + half of 19.78 = 16.48%. Getting around: half of 13.19 + half of 10.99 = 12.09%.
  assert.deepEqual(
    v.rows.map(r => [r.id, Number((r.matters * 100).toFixed(1))]),
    [
      ['spend_home', 26.4],
      ['spend_food', 24.4],
      ['spend_fun', 18.8],
      ['spend_bills', 16.5],
      ['spend_move', 12.1],
    ]
  );
  assert.equal(v.need, null);
  assert.equal(v.rows[1].why, 'Counts as Home 70%, Fun 30%');
  assert.match(v.uses, /^Made from the pairs you answered \(10 of 10\)/);
  assert.match(v.how, /Food: 70% x Home 26\.4% \+ 30% x Fun 19\.8% = 24\.4%/);
});

test('most joy: the joy taps, 5 first, a tie to the bigger amount, no tap last', () => {
  const p = plan('cards');
  p.joy = { spend_fun: 4, spend_food: 5, spend_move: 4 };
  const v = valuesPlan(p, 'joy');
  // Food 5. Fun and getting around are both 4, and $700 is more than $160. Home ($1,750) and bills ($280) have no tap.
  assert.deepEqual(
    v.rows.map(r => r.id),
    ['spend_food', 'spend_fun', 'spend_move', 'spend_home', 'spend_bills']
  );
  assert.deepEqual([v.rows[0].why, v.rows[4].why], ['You tapped 5 of 5', 'No joy tap yet']);
  assert.match(v.uses, /your joy taps \(3 of 5 groups\)/);
});

test('easiest to cut: could drop, could trim, not said, fixed; then what frees the most', () => {
  const p = plan('cards');
  p.values = { groups: { spend_home: 'fixed', spend_food: 'trim', spend_bills: 'trim', spend_fun: 'drop' } };
  const v = valuesPlan(p, 'cut');
  // Fun could go: 700. Food trims 650 x 25% = 163, bills 280 x 25% = 70. Getting around has no mark. Home is fixed.
  assert.deepEqual(
    v.rows.map(r => [r.id, r.why]),
    [
      ['spend_fun', 'Could drop: all $700 a month'],
      ['spend_food', 'Could trim: about $163 a month'],
      ['spend_bills', 'Could trim: about $70 a month'],
      ['spend_move', 'Not said yet'],
      ['spend_home', 'Fixed'],
    ]
  );
  assert.match(v.how, /= \$2,607/); // the real floor, as on Money out
});

test('an order asks for one answer only when it has none, and the list opens on an order that can be made', () => {
  const p = plan('cards');
  assert.deepEqual(
    ORDERS.map(([id]) => {
      const { need, rows } = valuesPlan(p, id);
      return [id, need.to, need.part ?? null, rows.length];
    }),
    [
      ['matters', 'values', 0, 0],
      ['joy', 'joy', null, 0],
      ['cut', 'values', 1, 0],
    ]
  );
  assert.equal(firstOrder(p), 'matters');
  p.joy = { spend_food: 3 };
  assert.equal(firstOrder(p), 'joy');
  // One tap is enough: every group with an amount is on the list.
  assert.equal(valuesPlan(p, 'joy').rows.length, 5);
  // Spending given as one total has nothing to list: the way in is the first group.
  const one = plan('unsure');
  for (const k of ['spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun']) delete one.a[k];
  Object.assign(one, { joy: { spend_food: 3 } });
  one.a.spend_total = 3000;
  assert.equal(valuesPlan(one, 'joy').need.say, 'Your spending is one total so far.');
  assert.match(valuesPlan(one, 'joy').need.to, /^q\/spend_home$/);
  assert.equal(valuesPlan(one, 'joy').need.label, 'Split it by group');
});

test('each group carries its three facts and what its price does', () => {
  const p = plan('cards');
  p.values = { pairs: pairs(TEN), groups: { spend_food: 'trim' } };
  p.joy = { spend_food: 5 };
  const food = valuesPlan(p, 'matters').rows.find(r => r.id === 'spend_food');
  assert.deepEqual(food.facts, [
    ['Counts as', 'Home 70%, Fun 30%'],
    ['Joy', 'You tapped 5 of 5'],
    ['What it could give', 'Could trim: about $163 a month'],
  ]);
  // Food: 1.0289 / 1.0254 = 1.00341. 650 x 1.00341^10 = 650 x 1.03466 = 672.53, so $670.
  assert.match(food.price.say, /In 10 years this \$650 a month is about \$670 in today\u2019s dollars/);
});

test('the one-page plan: the share of the month in what matters most, two lines, or one tap to start', () => {
  const p = plan('cards');
  // Nothing said: one tap to start, and no number.
  assert.deepEqual(valuesLine(p), {
    ready: false,
    lines: ['A few quick taps say what matters most to you.'],
    start: { label: 'Start', to: 'values' },
    how: '',
  });
  p.values = { pairs: pairs(TEN) };
  // Home and Fun are the two heaviest. Home holds 1,750 + 455 = 2,205 and Fun 195 + 140 + 490 = 825 (values.test.js):
  // 3,030 of 3,540 = 85.6%.
  const v = valuesLine(p);
  assert.equal(v.ready, true);
  assert.deepEqual(v.lines, [
    'About 86% of your month goes to Home and Fun, what you said matters most.',
    'That is $3,030 of $3,540. Where each group counts is SLAM\u2019s own guess.',
  ]);
  // One pair answered: only the area that was picked is named. Home over Fun: 2,205 / 3,540 = 62.3%.
  p.values = { pairs: pairs(['home']) };
  assert.deepEqual(
    topAreas(p).map(r => r.id),
    ['home']
  );
  assert.match(valuesLine(p).lines[0], /^About 62% of your month goes to Home, what you said matters most\.$/);
  // Every pair skipped is nothing said.
  p.values = { pairs: pairs(['skip', 'skip']) };
  assert.equal(valuesLine(p).start.to, 'values');
});

test('nothing else on the one-page plan waits for it: the same pieces, steps and numbers with it and without it', () => {
  const NOW = new Date(2026, 11, 15),
    p = plan('cards'),
    { values: before, ...rest } = onePage(p, NOW);
  p.values = { pairs: pairs(TEN) };
  const { values: after, ...same } = onePage(p, NOW);
  assert.deepEqual([before.ready, after.ready], [false, true]);
  assert.deepEqual(same, rest);
  assert.ok(!rest.pieces.some(x => /values|matters/i.test(x.label + x.to)));
});

test('spending as one total: no share is made up, and the row leads to the first group', () => {
  // With only a total, what is put away for later would read as 100% Freedom.
  const p = plan('cards');
  for (const k of ['spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun']) delete p.a[k];
  Object.assign(p.a, { spend_total: 3540, retire_monthly: 400 });
  p.values = { pairs: pairs(TEN) };
  assert.equal(match(p).ready, false);
  const v = valuesLine(p);
  assert.deepEqual(
    [v.ready, v.lines[0], v.start.to],
    [false, 'Your spending is one total so far.', 'q/spend_home?from=onepage']
  );
});

test('every client, every order: no judging word, nothing broken, and the plan is not touched', () => {
  for (const c of CLIENTS) {
    const p = plan(c.id);
    p.values = { pairs: pairs(TEN), groups: { spend_fun: 'trim', spend_home: 'fixed' } };
    p.joy = { spend_fun: 4, spend_home: 2 };
    const kept = JSON.stringify(p);
    for (const [order] of ORDERS) {
      const v = valuesPlan(p, order),
        text = JSON.stringify(v) + JSON.stringify(valuesLine(p));
      assert.ok(v.need ? v.need.to : v.rows.length, `${c.id} ${order}`);
      assert.equal(new Set(names(v)).size, v.rows.length, c.id);
      assert.doesNotMatch(text, /\u2014|NaN|undefined|Infinity/, `${c.id} ${order}`);
      assert.doesNotMatch(text, /too much|too little|should|overspend|wasted|wrong|score/i, `${c.id} ${order}`);
    }
    assert.equal(JSON.stringify(p), kept, c.id);
  }
});
