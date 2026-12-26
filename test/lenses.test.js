// SPDX-License-Identifier: AGPL-3.0-only
// Lenses (SLAM-APP-ALL-1, sitting 3): js/math/lenses.js, with numbers worked by hand, and js/lenses.js on a household.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/math/lenses.js';
import { pyramidOf } from '../js/lenses.js';
import { Store, newHousehold } from '../js/records.js';
import { metrics } from '../js/math/metrics.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const NOW = new Date('2026-12-27T12:00:00Z');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

test('the Life Pyramid, by hand: a month on each level and its share', () => {
  // Rent 1500 and groceries 500 start on the basics, health insurance 300 on safety, dining out 200 on belonging,
  // courses 100 on growth, giving 150 on purpose; streaming 30 has no starting level and no tap, so it waits.
  const cats = [{ cat: 'Rent or mortgage', key: 'Accommodation', amt: 1500 }, { cat: 'Groceries', key: 'Food', amt: 500 }, { cat: 'Health insurance', key: 'Therapy', amt: 300 },
    { cat: 'Dining out', key: 'Food', amt: 200 }, { cat: 'Education', key: 'Other', amt: 100 }, { cat: 'Giving', key: 'Other', amt: 150 }, { cat: 'Streaming', key: 'Bills', amt: 30 }];
  const P = L.lnPyramid(cats);
  assert.equal(P.ready, true);
  assert.deepEqual(P.levels.map(l => [l.id, l.amt]), [['basics', 2000], ['safety', 300], ['belonging', 200], ['growth', 100], ['purpose', 150]]);
  assert.equal(P.placedTotal, 2750); assert.equal(P.total, 2780); assert.equal(P.unplaced, 30);
  near(P.base, 2000 / 2750); // 72.7% of what is placed is the base
  assert.equal(P.above, 450); // 200 + 100 + 150
  assert.equal(P.widest, 'basics'); assert.equal(P.own, 0); assert.equal(P.placed, 6); assert.equal(P.of, 7);
  // the person's taps win: streaming is a way to be with their people, and dining out is a basic for them
  const Q = L.lnPyramid(cats, { Streaming: 'belonging', 'Dining out': 'basics', Giving: 'not a level' });
  assert.deepEqual(Q.levels.map(l => l.amt), [2200, 300, 30, 100, 150]);
  assert.equal(Q.unplaced, 0); assert.equal(Q.own, 2);
  assert.equal(Q.cats.find(c => c.cat === 'Giving').own, false, 'a tap that is not a level is not a tap');
  near(Q.levels[0].share, 2200 / 2780);
});

test('the Life Pyramid with nothing to read says what it needs and shows no number', () => {
  assert.deepEqual([L.lnPyramid([]).ready, L.lnPyramid([]).need], [false, 'amounts on your Budget lines']);
  const P = L.lnPyramid([{ cat: 'Streaming', key: 'Bills', amt: 30 }, { cat: 'Rent or mortgage', key: 'Accommodation', amt: null }, { cat: 'Travel', key: 'Wants', amt: 0 }]);
  assert.equal(P.ready, false); assert.equal(P.of, 1); assert.equal(P.need, 'a level tapped for at least one category');
  assert.equal(P.levels.every(l => l.share === null && l.amt === 0), true, 'a blank is not a zero share');
});

test('the planner: the pyramid reads the Budget\'s own lines (your share), and a tap is kept in settings.lenses', () => {
  const s = new Store(newHousehold({ name: 'T' }));
  s.add('bill', { name: 'Rent', amount: 1200, per: 'month', values: { draftt: 'Accommodation', category: 'Rent or mortgage' } });
  s.add('bill', { name: 'Electric', amount: 100, per: 'month', values: { draftt: 'Accommodation', category: 'Electric, gas, water' } });
  s.add('bill', { name: 'Dates', amount: 1200, per: 'year', values: { draftt: 'Wants', category: 'Dates' } });
  s.add('bill', { name: 'Card payment', amount: 300, per: 'month', values: { draftt: 'Debt' } });
  let P = pyramidOf(s.doc, metrics(s.doc, ref, { now: NOW }));
  assert.deepEqual(P.levels.map(l => l.amt), [1300, 0, 100, 0, 0], 'a yearly line counts a twelfth; the debt payment is not spending');
  s.setDoc('settings', { lenses: { pyramid: { Dates: 'purpose' } } });
  P = pyramidOf(s.doc, metrics(s.doc, ref, { now: NOW }));
  assert.deepEqual(P.levels.map(l => l.amt), [1300, 0, 0, 0, 100]);
  s.undo();
  assert.equal(pyramidOf(s.doc, metrics(s.doc, ref, { now: NOW })).levels[2].amt, 100, 'undoable like any change');
});
