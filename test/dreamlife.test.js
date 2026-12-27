// SPDX-License-Identifier: AGPL-3.0-only
// The best case (spec F235): a life in your own words and a rough cost a month, and what that cost asks of the plan, on
// the lifetime engine (js/math/lifechange.js lcDream, js/lifetime/goals.js dreamLifeChange). Worked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lcDream, lcDreamWords, lcDreamPicks } from '../js/math/lifechange.js';
import { dreamLifeChange } from '../js/lifetime/goals.js';
import { planInputOf } from '../js/lifetime/inputs.js';
import { metrics } from '../js/math/metrics.js';
import { householdFromInputs } from '../js/demo.js';
import { importFile, Store, newHousehold } from '../js/records.js';
import { buildWorkbook } from '../js/sheet/workbook.js';
import { compare, applyChanges, linesOf, gridFromPlan, locate } from '../js/import-sheet.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ref = JSON.parse(read('data/reference-2026.json')), NOW = new Date('2026-12-26T12:00:00.000Z'), money = v => `$${Math.round(v).toLocaleString('en-US')}`;
const demo = () => { const d = householdFromInputs(JSON.parse(read('fixtures/demo.json')).inputs, { name: 'Demo client' }); return d.doc ?? d; };
const persona = id => { const d = importFile(read(`fixtures/personas/${id}.json`)); return d.doc ?? d.household ?? d; };
const M = doc => metrics(doc, ref, { now: NOW }), DREAM = doc => dreamLifeChange(doc, ref, M(doc), { now: NOW }), withDream = (doc, dreamLife) => ({ ...doc, profile: { ...doc.profile, dreamLife } });
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);

// BY HAND. Age 60, plan to 69, no growth. $100,000 already taxed, $20,000 a year saved while working, $20,000 a year after.
// Stopping at A has 100,000 + 20,000 x (A - 60) and needs a year's cost x (70 - A).
const plain = { age: 60, planAge: 69, retireAge: 60, realReturn: 0, rmdAge: 75, start: { taxable: 100000, basis: 100000, pretax: 0, roth: 0, rothFree: 0 }, work: { income: 60000, saving: { pretax: 0, roth: 0, taxable: 20000 }, wait: { years: 0, pretax: 0 } },
  spendingAfter: 20000, eras: null, ss: { claimAge: 65, yearly: 0 }, partTime: null, blocks: [], strategy: { id: 'fixed', rate: 0.04 }, tax: { filingStatus: 'Single', place: null, fill: 'none', health: 0, aca: true }, partner: null };

test('a best case that costs more, by hand: the age, the amount at the same age, and the saving that holds the age', () => {
  // As the plan is: 63 has 160,000 against 140,000, so 63. At $2,500 a month (30,000 a year) 63 is short, 160,000 against
  // 210,000; 64 has 180,000 against 180,000, so 64. To hold 63: 50,000 more in three working years, 16,667 a year, $1,389 a month.
  const D = lcDream(plain, ref, { cost: 2500 });
  assert.deepEqual([D.plan.age, D.dream.age, D.at, D.later], [63, 64, 63, true]);
  near(D.plan.needed, 140000, 100); near(D.dream.needed, 210000, 100); near(D.gap, 2500 - 20000 / 12, .01); near(D.keep, 50000 / 36, 1.01);
  const W = lcDreamWords(D, money);
  assert.equal(W.lead, 'At $2,500 a month, work can be optional at 64 on a steady market, a year later than on the $1,667 a month your plan counts now. Stopping at 63 takes about $210,000. Your plan has about $160,000 by then, about $50,000 short of that.');
  assert.equal(W.gap, 'That is $833 a month more than your plan counts once work stops.');
  assert.equal(W.keep, 'To live it from 63, the age your plan has now: save about $1,390 a month more from today until then.');
  assert.match(W.basis, /to age 69\./);
  assert.ok(W.math.some(t => t === 'As your plan is: work can stop at 63.') && W.math.some(t => t === 'Your best case: work can stop at 64.'));
});
test('what more to save says where the month stands: short, counted already, or left over', () => {
  const D = lcDream(plain, ref, { cost: 2500 }), keep = month => lcDreamWords(D, money, { month }).keep; // $1,390 a month more, by hand above
  assert.match(keep({ left: -343, counted: true }), /then\. Your month is \$343 short now, so that is about \$1,733 a month to find in all\.$/, '1,390 + 343');
  assert.match(keep({ left: 5675, counted: true }), /then\. Your plan already counts the \$5,675 left in your month, so this is on top of that: more coming in or less going out\.$/);
  assert.match(keep({ left: 400, counted: false }), /\$400 left that your plan does not count as saved, so about \$990 is still to find\.$/);
  assert.match(keep({ left: 2000, counted: false }), /\$2,000 left that your plan does not count as saved: that covers it\.$/);
  assert.match(keep({ left: 0, counted: true }), /Nothing is left in your month now, so all of it is still to find\.$/);
  assert.match(keep(null), /from today until then\.$/, 'not known: nothing is said');
});
test('someone retired with enough: what it takes next to what they have, never "more" on its own', () => {
  const D = lcDream({ ...plain, start: { ...plain.start, taxable: 420000, basis: 420000 } }, ref, { cost: 2500, retired: true }); // 30,000 a year for ten years
  assert.equal(D.have, 420000); near(D.dream.needed, 300000, 100);
  assert.equal(lcDreamWords(D, money).lead, 'At $2,500 a month, your money lasts to 69, the same as on the $1,667 a month your plan counts now. Lasting that long takes about $300,000. You have about $420,000.');
});
test('one that costs less, one that costs the same, and one no saving reaches', () => {
  // $1,000 a month is 12,000 a year: 60 has 100,000 against 120,000, short; 61 has 120,000 against 108,000. So 61, two years sooner.
  const less = lcDream(plain, ref, { cost: 1000 });
  assert.deepEqual([less.dream.age, less.later, less.keep], [61, false, 0]);
  assert.match(lcDreamWords(less, money).lead, /^At \$1,000 a month, work can be optional at 61 on a steady market, 2 years sooner than on /);
  assert.equal(lcDreamWords(less, money).keep, null, 'nothing more to save, so nothing is asked');
  const same = lcDream(plain, ref, { cost: 20000 / 12 });
  assert.match(lcDreamWords(same, money).lead, /no change in whole years compared with the \$1,667 a month your plan counts now\.$/);
  assert.equal(lcDreamWords(same, money).gap, null);
  // $400,000 a month is 4,800,000 a year, 33.6 million for seven years: more than $50,000 a month can put there in three.
  const far = lcDream(plain, ref, { cost: 400000 });
  assert.equal(far.keep, null);
  assert.match(lcDreamWords(far, money).keep, /^Saving more is not enough on its own to live it from 63\./);
});
test('work optional today, and someone retired', () => {
  const rich = { ...plain, start: { ...plain.start, taxable: 200000, basis: 200000 } }, D = lcDream(rich, ref, { cost: 2500 }); // 60 needs 200,000 now, 300,000 then
  assert.deepEqual([D.plan.age, D.dream.age, D.keep], [60, 62, null]); // 61: 220,000 against 270,000; 62: 240,000 against 240,000
  assert.match(lcDreamWords(D, money).keep, /^Work is optional today on what your plan counts now/);
  const done = lcDream({ ...plain, start: { ...plain.start, taxable: 120000, basis: 120000 } }, ref, { cost: 2500, retired: true }); // 60 to 65 are paid on 20,000; 60 to 63 on 30,000
  assert.deepEqual([done.plan.short, done.dream.short], [66, 64]);
  assert.match(lcDreamWords(done, money).lead, /^At \$2,500 a month, your money runs short at 64, 2 years sooner than on the \$1,667 a month your plan counts now\. Lasting that long takes about \$300,000\. You have about \$120,000, about \$180,000 short of that\.$/);
});
test('amounts to tap: a quarter more, half more and double, to the nearest $100', () => {
  assert.deepEqual(lcDreamPicks(1737.35), [2200, 2600, 3500]);
  assert.deepEqual(lcDreamPicks(null), []);
});

// ---------- the person's own file ----------
test('on the plan: one engine, the plan\'s own month, and a blank cost works nothing out', () => {
  for (const [id, doc] of [['demo', demo()], ...['couple-joint', 'maya', 'teacher', 'deficit'].map(x => [x, persona(x)])]) {
    const none = DREAM(doc), x = planInputOf(doc, ref, M(doc), { now: NOW }).x;
    assert.deepEqual([none.ready, none.needs], [false, []], id);
    near(none.monthly, x.spendingAfter / 12, 1e-9);
    const D = DREAM(withDream(doc, { text: 'A small house by the sea', cost: Math.round(none.monthly * 2) }));
    assert.equal(D.ready, true, id);
    assert.ok((D.dream.age ?? 999) >= (D.plan.age ?? 999), `${id}: twice the cost is never sooner`);
    if (D.at != null && D.dream.needed != null) assert.ok(D.dream.needed > D.plan.needed, id);
    assert.ok(lcDreamWords(D, money).lead.startsWith(`At ${money(Math.round(none.monthly * 2))} a month, `), id);
  }
  const d = demo(), a = M(d), b = M(withDream(d, { text: 'x', cost: 9000 }));
  assert.deepEqual([b.monthsToFi.value, b.fiNumber.value, b.surplus.value], [a.monthsToFi.value, a.fiNumber.value, a.surplus.value], 'a what-if: no number of the plan changes');
  const empty = newHousehold('Empty'); assert.ok(DREAM(empty).needs.length > 0, 'an empty plan says what is missing');
});
test('one engine: no second projection behind it', () => {
  for (const f of ['js/ui/dream-ui.js', 'js/lifetime/goals.js', 'js/math/lifechange.js']) assert.ok(!/projection\.js'/.test(read(f)), f);
  assert.match(read('js/math/lifechange.js'), /from '\.\/lifetime\.js'/);
});
test('the words and the cost survive the spreadsheet there and back', () => {
  const s = new Store(newHousehold('Test')), life = { text: 'A small house by the sea, two dogs', cost: 6500 };
  s.setDoc('profile', { dreamLife: life });
  const grid = gridFromPlan(buildWorkbook(s.doc, ref, { now: NOW }));
  assert.deepEqual(linesOf(compare(grid, s.doc, { ref })), [], 'untouched, nothing changed');
  const where = locate(grid).fields, put = (k, v) => { const c = where.get(`profile.dreamLife.${k}`); grid[c.tab][c.ri][c.ci] = v; };
  put('text', 'A flat in the city'); put('cost', 5200); // typed in the sheet, it lands in the plan
  const res = compare(grid, s.doc, { ref });
  assert.equal(linesOf(res).length, 2);
  for (const l of linesOf(res)) l.decision = 'keep';
  applyChanges(s, res);
  assert.deepEqual(s.doc.profile.dreamLife, { text: 'A flat in the city', cost: 5200 });
});
