// SPDX-License-Identifier: AGPL-3.0-only
// Spec F233 (scenario blocks, the life simulator) and F210 (an expected inheritance, a what-if only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LS_KINDS, lsNeeds, lsWhole, lsBlocks, lsOrdered, lsMove, lsStep, lsRun, lsWords, lsDir } from '../js/math/lifesim.js';
import { lcOutcome } from '../js/math/lifechange.js';
import { planInputOf } from '../js/lifetime/inputs.js';
import { lifeSimChange } from '../js/lifetime/goals.js';
import { metrics } from '../js/math/metrics.js';
import { householdFromInputs } from '../js/demo.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url)));
const NOW = new Date('2026-12-26T12:00:00.000Z');
const demo = () => { const d = householdFromInputs(JSON.parse(readFileSync(new URL('../fixtures/demo.json', import.meta.url))).inputs, { name: 'Demo client' }); return d.doc ?? d; };

test('the nine blocks of the spec are all there', () => {
  assert.deepEqual(LS_KINDS.map(k => k.id), ['home', 'car', 'kid', 'job', 'sabbatical', 'move', 'marriage', 'side', 'inheritance']);
});

test('a block with no number counts nothing and says what it needs: a blank is never a zero', () => {
  assert.deepEqual(lsNeeds({ kind: 'car' }), ['when', 'an amount']);
  assert.deepEqual(lsBlocks({ kind: 'car', year: 2 }, 30), []);
  assert.deepEqual(lsNeeds({ kind: 'car', year: 2, monthly: 400 }), ['for how long']);
  assert.deepEqual(lsNeeds({ kind: 'job', year: 2, monthly: 500 }), ['which way it goes']);
  assert.equal(lsDir({ kind: 'job', dir: 'payLess' }), 'payLess'); assert.equal(lsDir({ kind: 'job', dir: 'spend' }), null);
  assert.equal(lsWhole({ kind: 'inheritance', year: 10, once: 100000 }), true);
});

test('each event becomes the lifetime engine\'s own blocks, by hand, in whole years', () => {
  // a car in year 2 for someone aged 30: $8,000 at 32, then $400 a month for 48 months = $4,800 a year, 32 to 35
  assert.deepEqual(lsBlocks({ id: 'c', kind: 'car', year: 2, once: 8000, monthly: 400, months: 48 }, 30), [
    { id: 'c', name: 'A car', fromAge: 32, toAge: 32, once: 8000 }, { id: 'c', name: 'A car', fromAge: 32, toAge: 35, spending: 4800 }]);
  // six months off in year 3 with $5,000 a month of take-home stopping: one year, 6 x 5,000 less pay
  assert.deepEqual(lsBlocks({ kind: 'sabbatical', year: 3, monthly: 5000, months: 6 }, 30), [{ id: null, name: 'Time off work', fromAge: 33, toAge: 33, income: -30000, when: 'work' }]);
  // 18 months: a whole year, then a year with 6 months of it
  assert.deepEqual(lsBlocks({ kind: 'sabbatical', year: 3, monthly: 5000, months: 18 }, 30).map(b => [b.fromAge, b.toAge, b.income]), [[33, 33, -60000], [34, 34, -30000]]);
  // an inheritance is money coming in, once
  assert.deepEqual(lsBlocks({ kind: 'inheritance', year: 10, once: 100000 }, 30), [{ id: null, name: 'An inheritance', fromAge: 40, toAge: 40, once: -100000 }]);
  // a child: 18 years of costs, fixed, 31 to 48
  assert.deepEqual(lsBlocks({ kind: 'kid', year: 1, monthly: 1000 }, 30).map(b => [b.fromAge, b.toAge, b.spending]), [[31, 48, 12000]]);
  // a raise goes on while they work; for someone retired, pay that stops changes nothing and money that starts counts
  const raise = lsBlocks({ kind: 'job', year: 1, monthly: 500, dir: 'pay' }, 30)[0];
  assert.equal(raise.income, 6000); assert.equal(raise.when, 'work'); assert.ok(raise.toAge > 100);
  assert.deepEqual(lsBlocks({ kind: 'sabbatical', year: 3, monthly: 5000, months: 6 }, 70, { retired: true }), []);
  assert.equal(lsBlocks({ kind: 'job', year: 1, monthly: 500, dir: 'pay' }, 70, { retired: true })[0].when, 'free');
});

// Tester's N14 (Dec 27 2026): Earlier and Later used to trade years with the neighbour, so a car the person had not
// touched went from year 3 to year 10. They now move the tapped event's own year one step along the years offered.
test('order: by year; Earlier and Later move only the tapped event, one step along the years offered', () => {
  const bs = [{ id: 'a', kind: 'car', year: 5 }, { id: 'b', kind: 'home', year: 2 }, { id: 'c', kind: 'kid', year: 5 }];
  assert.deepEqual(lsOrdered(bs).map(b => b.id), ['b', 'a', 'c']);
  const up = lsMove(bs, 'a', -1); // 5 goes to 3, the step before it; b and c stay where they are
  assert.deepEqual(up.map(b => [b.id, b.year]), [['a', 3], ['b', 2], ['c', 5]]);
  assert.deepEqual(lsMove(bs, 'a', 1).map(b => [b.id, b.year]), [['a', 10], ['b', 2], ['c', 5]]);
  // the tester's case: an inheritance in year 10 and a car in year 3. Earlier on the inheritance: 10 to 5. The car stays in 3.
  const two = [{ id: 'car', kind: 'car', year: 3 }, { id: 'gift', kind: 'inheritance', year: 10 }];
  assert.deepEqual(lsMove(two, 'gift', -1), [{ id: 'car', kind: 'car', year: 3 }, { id: 'gift', kind: 'inheritance', year: 5 }]);
  assert.deepEqual(lsMove(two, 'car', 1), [{ id: 'car', kind: 'car', year: 5 }, { id: 'gift', kind: 'inheritance', year: 10 }]);
  for (const by of [-1, 1]) for (const id of ['car', 'gift']) { const out = lsMove(two, id, by); for (const b of two) if (b.id !== id) assert.equal(out.find(x => x.id === b.id), b, 'the other event is the same object, untouched'); }
  // the ends, a year between two steps, and no year yet
  assert.equal(lsStep({ year: 1 }, -1), null); assert.equal(lsStep({ year: 20 }, 1), null); assert.equal(lsStep({ year: 4 }, -1), 3); assert.equal(lsStep({ year: 4 }, 1), 5); assert.equal(lsStep({ year: null }, 1), null);
  const edge = [{ id: 'x', kind: 'car', year: 1 }]; assert.equal(lsMove(edge, 'x', -1), edge, 'year 1 cannot go earlier');
});

// Rewritten Dec 27 2026 for the lifetime engine: the same properties the old month-by-month screen output held
// (a cost never sooner, money in never later, the plan untouched, the shares add up), now in whole years.
const at = doc => planInputOf(doc, ref, metrics(doc, ref, { now: NOW }), { now: NOW });
test('the Demo client: costs move the age later, money in moves it sooner, and the plan itself is untouched', () => {
  const doc = demo(), before = JSON.stringify(doc), run = es => lifeSimChange(doc, ref, metrics(doc, ref, { now: NOW }), es, { now: NOW });
  const none = run([]); assert.equal(none.count, 0); assert.equal(none.moved, 0); assert.equal(none.base.age, none.all.age);
  assert.match(lsWords(none).lead, /^Pick an event below/);
  const kid = { id: 'k', kind: 'kid', year: 2, once: 5000, monthly: 1500 }, gift = { id: 'in1', kind: 'inheritance', year: 10, once: 250000 }, half = { id: 'h', kind: 'home', year: 3 };
  const R = run([kid, gift, half]), by = Object.fromEntries(R.each.map(e => [e.id, e]));
  assert.equal(R.count, 2, 'the event with no number is left out'); assert.equal(R.base.age, none.base.age);
  assert.ok(by.k.moved > 0); assert.ok(by.in1.moved < 0); assert.equal(by.h.moved, null); assert.deepEqual(by.h.needs, ['an amount']);
  // the same engine called straight, with every event's blocks in one run
  const { x } = at(doc); assert.equal(R.all.age, lcOutcome({ ...x, blocks: [...x.blocks, ...lsBlocks(kid, x.age), ...lsBlocks(gift, x.age)] }, ref).age);
  assert.ok(run([{ ...gift, year: 5 }]).moved <= run([gift]).moved, 'the same money sooner has longer to grow');
  assert.equal(JSON.stringify(doc), before, 'a what-if: nothing is written to the plan');
  const W = lsWords(R);
  assert.match(W.lead, /^With these 2 events, work can be optional at \d+ on a steady market, (a year|\d+ years) (later|sooner) than without them\.$/);
  assert.match(W.rows.find(r => r.id === 'k').text, /later$/); assert.match(W.rows.find(r => r.id === 'in1').text, /sooner$/);
  assert.equal(W.rows.find(r => r.id === 'h').text, 'Needs an amount');
  assert.ok(W.rows.find(r => r.id === 'in1').parts[0].includes('$250,000 comes in in year 10'));
  assert.doesNotMatch(JSON.stringify([W.lead, W.rows.map(r => r.text), W.groups]), /month/, 'answers are whole years');
});

// BY HAND. Age 60, plan to 69, no growth. $100,000 already taxed, $20,000 a year saved while working, $20,000 a year
// spent after. Stopping at A needs 20,000 x (70 - A) and has 100,000 + 20,000 x (A - 60):
//   62: 140,000 against 160,000, short. 63: 160,000 against 140,000, enough. So 63.
const plain = { age: 60, planAge: 69, retireAge: 60, realReturn: 0, rmdAge: 75, start: { taxable: 100000, basis: 100000, pretax: 0, roth: 0, rothFree: 0 }, work: { income: 60000, saving: { pretax: 0, roth: 0, taxable: 20000 }, wait: { years: 0, pretax: 0 } },
  spendingAfter: 20000, eras: null, ss: { claimAge: 67, yearly: 0 }, partTime: null, blocks: [], strategy: { id: 'fixed', rate: 0.04 }, tax: { filingStatus: 'Single', place: null, fill: 'none', health: 0, aca: true }, partner: null };
test('N15 by hand: each event is what it adds on top of the ones before it, and the lines add up to the headline', () => {
  // A child from year 1 at $500 a month: 6,000 a year from 61 to 69, 54,000 in all. 63: 106,000 against 140,000, short.
  //   64: 180,000 - 54,000 = 126,000 against 120,000. So 64, a year later.
  // Then $40,000 inherited in year 3 (at 63). 63: 146,000 against 140,000, enough. 62: 126,000 against 160,000. So 63, a year sooner.
  const kid = { id: 'k', kind: 'kid', year: 1, monthly: 500 }, gift = { id: 'g', kind: 'inheritance', year: 3, once: 40000 }, R = lsRun(plain, ref, [gift, kid]);
  assert.equal(R.base.age, 63); assert.deepEqual(R.each.map(e => [e.id, e.moved]), [['k', 1], ['g', -1]]); assert.equal(R.moved, 0); assert.equal(R.adds, true);
  assert.equal(lsWords(R).lead, 'With these 2 events, work can still be optional at 63 on a steady market: no change in whole years.');
  assert.match(lsWords(R).sum, /Added up, they come to this\./);
  // Half a year off in year 2 at $5,000 a month: 30,000 less at 62. 63: 130,000 against 140,000, short. 64: 150,000 against 120,000. So 64.
  const off = lsRun(plain, ref, [{ id: 's', kind: 'sabbatical', year: 2, monthly: 5000, months: 6 }]);
  assert.equal(off.moved, 1); assert.equal(lsWords(off).lead, 'With this event, work can be optional at 64 on a steady market, a year later than without it.'); assert.equal(lsWords(off).sum, null);
  // The same half year in year 5: work can stop at 63, before it, so it changes nothing, and the line says so.
  const late = lsRun(plain, ref, [{ id: 's', kind: 'sabbatical', year: 5, monthly: 5000, months: 6 }]);
  assert.equal(late.moved, 0); assert.equal(lsWords(late).rows[0].text, 'It starts after work can stop, so it changes nothing');
});
test('a cost no age can carry, then money that undoes it: one line for the two together, and it still adds up', () => {
  // $500,000 goes out at 61 (a home): no age up to 80 pays for it. The same $500,000 comes in at 62: back to 63.
  const R = lsRun({ ...plain, blocks: [] }, ref, [{ id: 'h', kind: 'home', year: 1, once: 5000000 }, { id: 'g', kind: 'inheritance', year: 2, once: 5000000 }]);
  if (R.all.age == null) assert.equal(R.moved, null); else { assert.equal(R.groups.length, 1); assert.equal(R.groups[0].moved, R.moved); assert.equal(R.adds, true); assert.match(lsWords(R).groups[0], /^Buy a home and An inheritance together/); }
  const never = lsRun(plain, ref, [{ id: 'h', kind: 'home', year: 1, once: 5000000 }]);
  assert.equal(never.all.age, null); assert.equal(never.moved, null);
  assert.equal(lsWords(never).lead, 'With this event, no stopping age up to 80 makes the money last to 69. Without it, work can be optional at 63 on a steady market.');
});
test('someone retired: the answer is how long the money lasts', () => {
  // Retired at 60 with $120,000, no growth, $20,000 a year: 60 to 65 are paid, 66 is short. $30,000 in at 62 pays 66 too (and half of 67).
  const x = { ...plain, start: { ...plain.start, taxable: 120000, basis: 120000 }, work: { income: 0, saving: { pretax: 0, roth: 0, taxable: 0 }, wait: { years: 0, pretax: 0 } } }, R = lsRun(x, ref, [{ id: 'g', kind: 'inheritance', year: 2, once: 30000 }], { retired: true });
  assert.equal(R.base.short, 66); assert.equal(R.all.short, 67); assert.equal(R.moved, 1);
  assert.equal(lsWords(R).lead, 'With this event, your money runs short at 67, a year later than without it.'); assert.equal(lsWords(R).rows[0].text, 'A year longer');
});
test('a cost never makes it sooner and money in never later, over the kinds, years and amounts on the screen', () => {
  const doc = demo(), { x } = at(doc), base = lcOutcome(x, ref).age, val = r => r.all.age ?? 999;
  for (const K of LS_KINDS) for (const year of [1, 5, 20]) {
    const dirs = K.dirs ?? [null];
    for (const dir of dirs) for (const i of [0, -1]) {
      const e = { id: 'e', kind: K.id, year, dir, once: K.once?.[2]?.at(i) ?? null, monthly: K.monthly && dir !== 'spendLess' ? K.monthly[2].at(i) : null, months: Array.isArray(K.months) ? K.months.at(i) : null };
      if (dir === 'spendLess') { e.once = null; e.monthly = K.monthly[2].at(i); }
      if (!lsWhole(e)) continue;
      const R = lsRun(x, ref, [e]), moneyIn = K.id === 'inheritance' || ['pay', 'spendLess'].includes(lsDir(e));
      if (moneyIn) assert.ok(val(R) <= base, `${K.id} ${dir} year ${year}: ${R.all.age} after ${base}`); else assert.ok(val(R) >= base, `${K.id} ${dir} year ${year}: ${R.all.age} before ${base}`);
    }
  }
});
