// SPDX-License-Identifier: AGPL-3.0-only
// The tax view (js/math/taxview.js): a year in Form 1040 order from the plan's own numbers, this year and next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { taxView, taxYears, premiumCredit, LIMITS } from '../js/math/taxview.js';
import { CLIENTS } from './clients.js';

const plan = (id, a = {}, more = {}) => {
  const c = structuredClone(CLIENTS.find(x => x.id === id).plan);
  return { ...c, a: { ...c.a, ...a }, ...more };
};
const rowOf = (v, line, name) => v.rows.find(r => r.line === line && (!name || r.name.includes(name)));
const stub = { gross: 3000, every: 'two_weeks', filing: 'single', place: 'none', pretax: { health: 60 } };

test('nothing shows until filing status and state are answered', () => {
  assert.equal(taxView(plan('cards')), null);
  assert.ok(taxView(plan('cards', { filing: 'single', state: 'none' })));
});

test('the rows run in the order of the form, and the sums add up', () => {
  const v = taxView(plan('cards', { filing: 'single', state: 'none' }, { pay: stub }));
  const order = v.rows.map(r => parseInt(r.line, 10));
  assert.deepEqual(
    order,
    [...order].sort((x, y) => x - y)
  );
  // 26 paychecks of 2,940 taxed pay; student loan interest comes off; the standard deduction; the brackets.
  assert.equal(rowOf(v, '1a').v, 76440);
  const agi = rowOf(v, '11').v,
    taxable = rowOf(v, '15').v;
  assert.equal(agi, 76440 + rowOf(v, '10', 'Student loan').v);
  assert.equal(taxable, agi - 16100);
  assert.ok(Math.abs(rowOf(v, '16').v - (5800 + 0.22 * (taxable - 50400))) < 0.01);
  for (const r of v.rows) assert.ok(!/\u2014/.test(r.name + r.how));
});

test('marginal rate, effective rate and room left in the bracket', () => {
  const v = taxView(plan('cards', { filing: 'single', state: 'none' }, { pay: stub }));
  assert.equal(v.marginal.v, 0.22);
  assert.equal(v.room.v, 105700 - rowOf(v, '15').v);
  assert.equal(v.room.nextRate, 0.24);
  assert.ok(v.effective.v > 0.08 && v.effective.v < 0.14);
  assert.match(v.room.how, /more fits at 22%/);
});

test('with a pay stub the view ends in a refund or an amount owed; without one it stops at the total', () => {
  const withStub = taxView(plan('cards', { filing: 'single', state: 'none' }, { pay: stub })),
    without = taxView(plan('cards', { filing: 'single', state: 'none' }));
  assert.ok(withStub.rows.some(r => r.kind === 'end'));
  assert.ok(!without.rows.some(r => r.kind === 'end') && without.estimated);
});

test('credits the plan can know: children, child care, college, saving at a lower income', () => {
  const a = { filing: 'head', state: 'none', kids_n: 1, care_year: 7800, care_kids: 1, gross: 58000 },
    v = taxView(plan('head-hsa', a, { taxx: { tuition: 3000, tuitionEarly: true } }));
  assert.ok(rowOf(v, '19').v <= -2000);
  assert.ok(rowOf(v, '20', 'care').v < 0);
  assert.ok(rowOf(v, '20', 'Education').v <= -2000);
});

test('a traditional IRA comes off income, less so with a plan at work at higher pay', () => {
  const low = taxView(plan('cards', { filing: 'single', state: 'none', gross: 60000 }, { taxx: { ira: 5000 } })),
    high = taxView(plan('cards', { filing: 'single', state: 'none', gross: 120000 }, { taxx: { ira: 5000 } }));
  assert.equal(rowOf(low, '10', 'IRA').v, -5000);
  assert.equal(rowOf(high, '10', 'IRA'), undefined);
});

test('itemized or standard: the larger one is used and the row says which', () => {
  const v = taxView(plan('high-income', { filing: 'joint', state: 'NYC', gross: 720000, prop_tax: 31000, kids_n: 2 }));
  assert.match(rowOf(v, '12').name, /Itemized/);
  assert.match(rowOf(taxView(plan('cards', { filing: 'single', state: 'none' })), '12').name, /Standard/);
});

test('already retired: Social Security is taxed in part, with no payroll tax', () => {
  const v = taxView(
    plan('retired', { filing: 'single', state: 'none' }, { taxx: { benefits: 25200, withdrawals: 18000 } })
  );
  assert.equal(rowOf(v, '6a').v, 25200);
  assert.ok(rowOf(v, '6b').v > 0 && rowOf(v, '6b').v < 0.85 * 25200);
  assert.equal(v.payroll, 0);
});

test('self-employed: self-employment tax is its own line, and half of it comes off income', () => {
  const v = taxView(plan('freelancer', { filing: 'single', state: 'NYC' }));
  assert.ok(rowOf(v, '23', 'Self-employment').v > 5000);
  assert.ok(rowOf(v, '10', 'Half').v < 0);
  assert.ok(rowOf(v, '13').v < 0);
  assert.ok(v.premium && typeof v.premium.v === 'number');
});

test('the premium credit: a share of income, and none over four times the poverty line', () => {
  // One person at 200% of the line (31,300) pays 6.6% of income toward a 9,000 benchmark plan.
  const c = premiumCredit({ income: 31300, size: 1, benchmark: 9000 });
  assert.ok(Math.abs(c.share - 0.066) < 1e-9);
  assert.ok(Math.abs(c.v - (9000 - 0.066 * 31300)) < 0.01);
  assert.equal(premiumCredit({ income: 70000, size: 1, benchmark: 9000 }).v, 0);
});

test('this year and next year: next year is a year older and says which rules it uses', () => {
  const y = taxYears(plan('near-retired', { filing: 'single', state: 'NY', age: 64 }));
  assert.equal(y.then.year, y.now.year + 1);
  // 65 next year: the larger deductions at 65 lower the tax.
  assert.ok(y.then.total < y.now.total);
  assert.match(y.note, /uses the 2026 brackets/);
  assert.ok(LIMITS.length >= 4);
});

test('every made-up household gets a view once filing and state are in, with no NaN in it', () => {
  for (const c of CLIENTS) {
    const p = plan(c.id, { filing: c.plan.a.couple === 'yes' ? 'joint' : 'single', state: 'NY' }),
      v = taxView(p);
    if (!v) continue;
    for (const r of v.rows) assert.ok(Number.isFinite(r.v), `${c.id} ${r.name}`);
    assert.ok(Number.isFinite(v.total) && Number.isFinite(v.marginal.v), c.id);
  }
});
