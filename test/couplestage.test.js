// SPDX-License-Identifier: AGPL-3.0-only
// BL.10 (SLAM-APP-ALL-1, sitting 3): two people at four stages, three ways to split.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csStages, CS_STAGES } from '../js/math/couplestage.js';
import { federalTax } from '../js/math/income.js';
import { readFileSync } from 'node:fs';

// a tax to work by hand: 10% of pay for a single filer, 9% on a joint return
const flat = (gross, status) => gross * (status === 'joint' ? 0.09 : 0.1);
const X = { pay: [90000, 60000], bills: 3000, rent: 2000, wedding: 24000, weddingMonths: 12, housePay: 2900, coverNow: 500, coverOne: 420 };

test('the four stages by hand, split by share of pay', () => {
  const R = csStages({ ...X, split: 'pay' }, { taxOf: flat });
  assert.deepEqual(R.stages.map(s => s.id), CS_STAGES.map(s => s[0]));
  assert.equal(R.myShare, 0.6); // 90,000 of 150,000
  assert.equal(R.apart, 15000); assert.equal(R.joint, 13500); // 9,000 + 6,000; 9% of 150,000
  const [now, eng, mar, house] = R.stages;
  // now: 3,000 + 500 cover = 3,500; 60% = 2,100 and 1,400
  assert.deepEqual([now.shared, now.mine, now.theirs, now.tax, now.taxLess, now.filing], [3500, 2100, 1400, 15000, 0, 'single']);
  // engaged: + 24,000 / 12 = 2,000 -> 5,500; 3,300 and 2,200
  assert.deepEqual([eng.extra, eng.shared, eng.mine, eng.theirs, eng.tax], [2000, 5500, 3300, 2200, 15000]);
  // married: joint, one plan at 420 -> 3,420; 2,052 and 1,368; tax 1,500 less a year
  assert.deepEqual([mar.shared, mar.mine, mar.theirs, mar.tax, mar.taxLess, mar.filing], [3420, 2052, 1368, 13500, 1500, 'joint']);
  // a house: 3,000 - 2,000 rent + 2,900 = 3,900, + 420 = 4,320; 2,592 and 1,728
  assert.deepEqual([house.bills, house.shared, house.mine, house.theirs, house.tax], [3900, 4320, 2592, 1728, 13500]);
});

test('half each and one pot; a stage with its own number missing says what it needs', () => {
  const H = csStages({ ...X, split: 'half' }, { taxOf: flat });
  assert.deepEqual([H.stages[0].mine, H.stages[0].theirs], [1750, 1750]); assert.equal(H.myShare, 0.5);
  const P = csStages({ ...X, split: 'pot' }, { taxOf: flat });
  assert.equal(P.stages[2].mine, null); assert.equal(P.stages[2].shared, 3420);
  const bare = csStages({ pay: [90000, 60000], bills: 3000 }, { taxOf: flat });
  assert.equal(bare.stages[0].shared, 3000, 'no cover typed: none added'); assert.equal(bare.stages[0].cover, null);
  assert.deepEqual(bare.stages[1].needs, ['what the wedding costs', 'the months until it']); assert.equal(bare.stages[1].ready, false); assert.equal(bare.stages[1].shared, undefined);
  assert.equal(bare.stages[2].shared, 3000); assert.equal(bare.stages[2].taxLess, 1500);
  assert.deepEqual(bare.stages[3].needs, ['the house payment', 'the rent inside your bills']); assert.equal(bare.stages[3].taxLess, 1500, 'the tax of the stage is still known');
  assert.deepEqual(csStages({ pay: [90000], bills: 3000 }, { taxOf: flat }).needs, ['your partner\'s pay']);
  assert.deepEqual(csStages({}, { taxOf: flat }).needs, ['your pay', 'your partner\'s pay', 'the bills you share']);
  // an odd cent stays whole: 3,333.33 shared at 1/3 and 2/3
  const odd = csStages({ pay: [30000, 60000], bills: 3333.33 }, { taxOf: flat });
  assert.equal(odd.stages[0].mine + odd.stages[0].theirs, 3333.33);
});

test('with the real federal tax: the joint return of two unequal pays is never more than the two single ones (2026 brackets), and equal pays come out the same', () => {
  const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
  const taxOf = (gross, status) => federalTax({ gross, filingStatus: status }, ref).value ?? 0;
  const U = csStages({ pay: [120000, 30000], bills: 3000 }, { taxOf });
  assert.ok(U.joint < U.apart, `${U.joint} < ${U.apart}`); assert.equal(U.stages[2].taxLess, Math.round((U.apart - U.joint) * 100) / 100);
  const E = csStages({ pay: [75000, 75000], bills: 3000 }, { taxOf });
  assert.ok(Math.abs(E.joint - E.apart) < 1, `${E.joint} against ${E.apart}`);
});
