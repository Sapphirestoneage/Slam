// SPDX-License-Identifier: AGPL-3.0-only
// BL.4 (SLAM-APP-ALL-1, sitting 3): a purpose tag on an account funds the goal of the same name on Plan, Goals.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gfFunding } from '../js/math/goalfund.js';
import { goalFundingOf, goalFromTag } from '../js/goalfund.js';
import { Store, newHousehold } from '../js/records.js';

const now = new Date(2026, 11, 27); // Dec 27 2026

test('by hand: two accounts tagged "House" fund the House goal; a tag with no goal is loose', () => {
  const F = gfFunding([{ id: 'g1', name: 'House', amount: 60000, date: '2028-12-01' }, { id: 'g2', name: 'Sabbatical', amount: 20000, date: null }],
    [{ id: 'a1', name: 'Ally', tags: [{ name: 'House', dollars: 12000 }, { name: 'Wedding', dollars: 3000, target: 9000, date: '2027-06' }] }, { id: 'a2', name: 'Brokerage', tags: [{ name: ' house ', dollars: 6000 }] }], { now });
  assert.equal(F.ready, true); assert.equal(F.goals.length, 1, 'Sabbatical has no tag, so no account funds it');
  const g = F.goals[0];
  assert.equal(g.saved, 18000, '12,000 + 6,000'); assert.equal(g.target, 60000); assert.equal(g.funded, 0.3); assert.equal(g.left, 42000);
  assert.equal(g.months, 24, 'Dec 2026 to Dec 2028'); assert.equal(g.monthly, 1750, '42,000 / 24');
  assert.deepEqual(g.from.map(f => [f.account, f.dollars]), [['Ally', 12000], ['Brokerage', 6000]]);
  assert.equal(F.loose.length, 1); assert.equal(F.loose[0].name, 'Wedding'); assert.ok(Math.abs(F.loose[0].funded - 1 / 3) < 1e-12); assert.equal(F.loose[0].monthly, 1000, '6,000 left over 6 months');
  assert.equal(F.tagged, 21000);
});

test('empty is not zero: no tags, a goal with no price, a tag with no dollars', () => {
  assert.equal(gfFunding([{ id: 'g', name: 'House', amount: 1 }], [{ id: 'a', name: 'A', tags: [] }], { now }).ready, false);
  const F = gfFunding([{ id: 'g', name: 'Car', amount: null, date: null }, { id: 'h', name: 'Trip', amount: 4000 }], [{ id: 'a', name: 'A', tags: [{ name: 'Car', dollars: 2000 }, { name: 'Trip' }] }], { now });
  const [car, trip] = F.goals;
  assert.equal(car.saved, 2000); assert.equal(car.target, null); assert.equal(car.funded, null); assert.equal(car.monthly, null);
  assert.equal(trip.saved, null, 'no dollars on the tag is not $0'); assert.equal(trip.funded, null);
  const T = gfFunding([{ id: 'g', name: 'Car' }], [{ id: 'a', name: 'A', tags: [{ name: 'Car', dollars: 500, target: 5000, date: '2027-10' }] }], { now }).goals[0];
  assert.equal(T.target, 5000); assert.equal(T.targetFrom, 'tag'); assert.equal(T.dateFrom, 'tag'); assert.equal(T.monthly, 450, '4,500 over 10 months');
});

test('in the plan: a tag is loose until its goal is added, then funds it; a milestone "When true" has no date', () => {
  const s = new Store(newHousehold({ name: 'T' }));
  s.add('account', { name: 'Ally', values: { group: 'cash', balance: 9000, tags: [{ name: 'New roof', dollars: 4000, target: 16000, date: '2027-12' }] } }, { type: 'Savings' });
  let F = goalFundingOf(s.records, now);
  assert.equal(F.goals.length, 0); assert.equal(F.loose.length, 1);
  const g = goalFromTag(F.loose[0]); assert.deepEqual(g, { name: 'New roof', amount: 16000, values: { mode: 'date', date: '2027-12-01' } });
  s.add('milestone', g, { type: 'Custom' });
  F = goalFundingOf(s.records, now);
  assert.equal(F.loose.length, 0); assert.equal(F.goals[0].saved, 4000); assert.equal(F.goals[0].funded, 0.25); assert.equal(F.goals[0].monthly, 1000, '12,000 over 12 months');
  s.undo(); assert.equal(goalFundingOf(s.records, now).loose.length, 1, 'adding the goal is undoable');
});
