// SPDX-License-Identifier: AGPL-3.0-only
// The paycheck rebuilder (js/math/tax/paycheck.js): one stub line by line, the compare with the real stub, and the
// year. The amounts here are worked by hand from the 2026 brackets in ref.js; the independent proof of the same
// math is test/proof.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PAY } from '../js/math/core/payref.js';
import {
  rebuild,
  compare,
  projectYear,
  federalWithholding,
  yearSoFar,
  payOfYear,
  homeOffer,
  shareTaps,
  OFF_BY,
} from '../js/math/tax/paycheck.js';

const near = (a, b, what, by = 0.011) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`);
const line = (built, id) => Math.abs(built.lines.find(l => l.id === id)?.v ?? 0);
const single = { gross: 3000, every: 'two_weeks', filing: 'single', place: 'none', pretax: { health: 60 } };

test('payref.js is exactly what the data file gives, and every rule in the file has a source and a date', () => {
  const { build } = createRequire(import.meta.url)('../../tools/app_payref.cjs'),
    data = JSON.parse(readFileSync(new URL('../data/payroll-2026.json', import.meta.url), 'utf8'));
  assert.deepEqual(PAY, JSON.parse(JSON.stringify(build(data))));
  const rules = [data.withholding, data.pretax, data.salt, data.dependentStandard, data.qbi, data.education];
  for (const r of [...rules, data.iraDeduction, data.premium, data.rmd, ...Object.values(data.statePrograms).flat()]) {
    assert.ok(r.source?.length > 20, `a source for ${JSON.stringify(r).slice(0, 40)}`);
    assert.match(r.date, /^\d{4}-\d\d-\d\d$/);
  }
});

test('a single person paid every two weeks: federal tax, Social Security, Medicare and net pay', () => {
  const b = rebuild(single);
  // 2,940 taxed, times 26 is 76,440; less 16,100 is 60,340; 10% of 12,400 + 12% of 38,000 + 22% of 9,940 = 7,986.80.
  near(line(b, 'federal'), 7986.8 / 26, 'federal');
  near(line(b, 'ss'), 2940 * 0.062, 'Social Security');
  near(line(b, 'medicare'), 2940 * 0.0145, 'Medicare');
  near(b.net, 3000 - 60 - 307.18 - 182.28 - 42.63, 'net');
  assert.ok(
    b.lines.every(l => l.how.length > 10),
    'every line can show its math'
  );
});

test('the W-4: Step 2 halves the table, Step 3 takes credits off, Step 4(c) adds to each paycheck', () => {
  const base = { taxable: 4000, every: 'two_weeks', filing: 'joint' };
  // Joint, 104,000 a year: less 32,200 is 71,800; 2,480 + 12% of 47,000 = 8,120.
  near(federalWithholding(base).v, 8120 / 26, 'joint');
  // Step 2 ticked: half the deduction and half of every bracket. Less 16,100 is 87,900; 14,050 in tax.
  near(federalWithholding({ ...base, w4: { step2: true } }).v, 14050 / 26, 'joint, two jobs');
  near(federalWithholding({ ...base, w4: { step3: 4400 } }).v, (8120 - 4400) / 26, 'two children');
  near(federalWithholding({ ...base, w4: { c: 50 } }).v, 8120 / 26 + 50, 'extra each paycheck');
  // Single with Step 2: half the deduction and half of every bracket. 78,000 less 8,050 is 69,950.
  // 10% of 6,200 + 12% of 19,000 + 22% of 27,650 + 24% of 17,100 = 13,087.
  near(
    federalWithholding({ taxable: 3000, every: 'two_weeks', filing: 'single', w4: { step2: true } }).v,
    13087 / 26,
    'single 2'
  );
  assert.equal(federalWithholding({ taxable: 300, every: 'week', filing: 'single' }).v, 0);
});

test('a 401(k) lowers income tax only; health, HSA, FSA and commuter lines lower Social Security and Medicare too', () => {
  const b = rebuild({ ...single, pretax: { k401: 300, hsa: 50, health: 60, commuter: 40 } });
  assert.equal(b.taxable, 3000 - 450);
  assert.equal(b.payrollPay, 3000 - 150);
  near(line(b, 'ss'), 2850 * 0.062, 'Social Security');
});

test('New York: disability stops at 60 cents a week, Paid Family Leave at its yearly limit, and the city has a line', () => {
  const b = rebuild({ ...single, place: 'NYC' });
  near(line(b, 'sdi'), 1.2, 'disability for two weeks');
  near(line(b, 'pfl'), 3000 * 0.00432, 'family leave');
  assert.ok(line(b, 'state') > 0 && line(b, 'city') > 0);
  assert.equal(line(rebuild({ ...single, place: 'NYC', ytdProgram: { pfl: 411.91 } }), 'pfl'), 0);
  // Lives in a state with no programs here, works in New York: the programs follow the job.
  assert.ok(line(rebuild({ ...single, works: 'NY' }), 'sdi') > 0);
  assert.equal(line(rebuild({ ...single, place: 'NY', works: null }), 'sdi'), 0);
});

test('Social Security stops at the wage limit, and Medicare adds 0.9% over $200,000 for the year', () => {
  const big = { gross: 20000, every: 'twice', filing: 'single', place: 'none' };
  near(line(rebuild({ ...big, ytdPayroll: 180000 }), 'ss'), 4500 * 0.062, 'the last part under the limit');
  assert.equal(line(rebuild({ ...big, ytdPayroll: 190000 }), 'ss'), 0);
  near(line(rebuild({ ...big, ytdPayroll: 190000 }), 'medicare'), 20000 * 0.0145 + 10000 * 0.009, 'crossing 200,000');
});

test('after-tax lines come out of net pay and change no tax', () => {
  const a = rebuild(single),
    b = rebuild({ ...single, after: { roth401k: 100, garnishment: 75, other: 10 } });
  assert.equal(line(a, 'federal'), line(b, 'federal'));
  near(a.net - b.net, 185, 'net');
});

test(`compare: a line off by more than $${OFF_BY} is flagged with a reason in plain words; a close one is not`, () => {
  const b = rebuild(single),
    c = compare(b, { federal: 345, ss: 182.28, medicare: 44, net: 2400 });
  assert.equal(c.checked, 4);
  assert.deepEqual(
    c.rows.filter(r => r.flag).map(r => r.id),
    ['federal', 'net']
  );
  assert.match(c.rows[0].why, /W-4/);
  assert.equal(c.rows[1].why, null);
  for (const r of c.rows.filter(x => x.flag)) assert.ok(!/\u2014/.test(r.why) && r.why.length > 30);
  // The other way: the stub takes less.
  assert.match(compare(b, { federal: 250 }).rows[0].why, /before tax/);
});

test('the year: W-2 boxes from the paycheck, and a refund or an amount owed', () => {
  const y = projectYear({ ...single, pretax: { k401: 200, health: 60 }, after: { roth401k: 100 } });
  assert.equal(y.w2.box1, 26 * 2740);
  assert.equal(y.w2.box3, 26 * 2940);
  assert.equal(y.w2.box5, 26 * 2940);
  near(y.w2.box4, 26 * 2940 * 0.062, 'box 4', 0.02);
  assert.deepEqual(y.w2.box12, { D: 5200, AA: 2600 });
  // One job all year with a plain W-4: the paychecks hold back the tax almost to the dollar.
  assert.ok(Math.abs(y.owed) < 5, `owed ${y.owed}`);
  assert.match(y.how, /refund|to pay with your return/);
});

test('a job change mid-year: each job withheld as if it ran all year, so the year shows a refund or a bill', () => {
  // 13 paychecks of 5,076.92 after 13 of 3,692.31 that already had tax taken as if they ran all year.
  const first = rebuild({ gross: 3692.31, every: 'two_weeks', filing: 'single', place: 'none' }),
    earlier = { gross: 48000, box1: 48000, payroll: 48000, federal: 13 * line(first, 'federal') },
    y = projectYear({ gross: 5076.92, every: 'two_weeks', filing: 'single', place: 'none' }, { left: 13, earlier });
  near(y.w2.box1, 114000, 'box 1', 0.05);
  // The tax on 114,000 is less than the two halves held back... or more: the brackets decide. It must add up.
  near(y.owed, y.tax - y.withheld, 'owed');
  assert.ok(Math.abs(y.owed) < 600);
});

test('children on the plan lower the tax of the year, so the same paychecks leave a refund', () => {
  const i = { gross: 3833.33, every: 'twice', filing: 'joint', place: 'none' };
  assert.ok(projectYear(i, { facts: { kids: 2 } }).owed < projectYear(i).owed - 4000);
});

test('a job with pay so far this year: every W-2 box is a number for the year, never one paycheck', () => {
  // New York City, $288 into the 401(k) each time. One paycheck to come after 12 like it already paid.
  const i = { gross: 4800, every: 'two_weeks', filing: 'single', place: 'NYC', pretax: { k401: 288 } },
    one = rebuild(i),
    earlier = { gross: 12 * 4800, federal: 12 * line(one, 'federal') },
    y = projectYear(i, { left: 1, earlier });
  // Nobody gave the state tax or the 401(k) so far: each is this paycheck's share of the pay so far.
  near(y.w2.box17, 13 * line(one, 'state'), 'box 17', 0.05);
  near(y.w2.box19, 13 * line(one, 'city'), 'box 19', 0.05);
  assert.equal(y.w2.box12.D, 13 * 288);
  near(y.w2.box1, 13 * (4800 - 288), 'box 1', 0.05);
  assert.equal(y.w2.box16, y.w2.box1);
  assert.ok(y.shared);
  // The same year as 13 paychecks from the start.
  const whole = projectYear(i, { left: 13 });
  near(y.owed, whole.owed, 'owed', 0.05);
  // A so-far number from the stub is used as given.
  near(projectYear(i, { left: 1, earlier: { ...earlier, state: 2500 } }).w2.box17, 2500 + line(one, 'state'), 'given');
});

test("a job left this year counts in the tax of the year and in what was held back, not in this job's W-2", () => {
  const i = { gross: 5000, every: 'two_weeks', filing: 'single', place: 'none' },
    alone = projectYear(i, { left: 13, earlier: {} }),
    both = projectYear(i, { left: 13, prior: { gross: 48000, federal: 5200 } });
  assert.deepEqual(both.w2, alone.w2);
  near(both.withheld, alone.withheld + 5200, 'held back');
  assert.ok(both.tax > alone.tax + 48000 * 0.2, 'the pay of the job left is taxed on top');
  assert.equal(both.args.gross, 13 * 5000 + 48000);
  assert.deepEqual(payOfYear(i, { left: 13, prior: { gross: 48000, box1: 45000 } }), {
    gross: 113000,
    pretax: 3000,
    ficaFree: 0,
  });
  assert.match(both.how, /plus \$5,200 so far/);
});

test('a half-typed year so far moves nothing: the year uses the set only once it is complete', () => {
  assert.deepEqual(yearSoFar({}), { started: false, ready: false, missing: [], use: {} });
  assert.deepEqual(yearSoFar({ left: 1 }).missing, ['some']);
  assert.deepEqual(yearSoFar({ left: 1 }).use, {});
  assert.deepEqual(yearSoFar({ left: 1, earlier: { gross: 57000 } }).missing, ['earlier.federal']);
  assert.deepEqual(yearSoFar({ earlier: { gross: 57000, federal: 8000 } }).missing, ['left']);
  const full = yearSoFar({ left: 1, earlier: { gross: 57000, federal: 8000 }, prior: { gross: 9000 } });
  assert.deepEqual(full.missing, ['prior.federal']);
  const done = yearSoFar({ left: 1, prior: { gross: 9000, federal: 0 } });
  assert.ok(done.ready);
  assert.deepEqual(done.use, { left: 1, earlier: {}, prior: { gross: 9000, federal: 0 } });
});

test('compare: a net pay that is off by the lines already marked says so, and does not send you after a missing line', () => {
  const b = rebuild(single),
    fed = line(b, 'federal'),
    c = compare(b, { federal: fed + 13, ss: 182.28, net: b.net - 13 });
  assert.match(c.rows.find(r => r.id === 'net').why, /lines marked above add up/);
  // Off by more than the marked lines explain: a line may be missing.
  assert.match(
    compare(b, { federal: fed + 13, net: b.net - 80 }).rows.find(r => r.id === 'net').why,
    /Other, after tax/
  );
});

test('a line typed from the real stub is used for the year in place of the rebuilt one', () => {
  const b = rebuild(single),
    y = projectYear({ ...single, stub: { federal: line(b, 'federal') + 20, net: 2000 } });
  near(y.withheld, projectYear(single).withheld + 26 * 20, 'held back');
});

test("the take-home the plan runs on is offered the paycheck's net pay, the real stub first", () => {
  const at = { planEvery: 'two_weeks', planAmt: 3400, every: 'two_weeks', net: 3021.4 };
  assert.deepEqual(homeOffer(at), { v: 3021, was: 3400, real: false });
  assert.deepEqual(homeOffer({ ...at, stubNet: 3000 }), { v: 3000, was: 3400, real: true });
  assert.equal(homeOffer({ ...at, planAmt: 3020 }), null);
  assert.equal(homeOffer({ ...at, planEvery: 'varies' }), null);
  assert.deepEqual(shareTaps(4800, [3, 6]), [
    [144, '3%: $144'],
    [288, '6%: $288'],
  ]);
});
