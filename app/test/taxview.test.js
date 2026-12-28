// SPDX-License-Identifier: AGPL-3.0-only
// The tax view (js/math/tax/taxview.js): a year in Form 1040 order from the plan's own numbers, this year and next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { taxView, taxYears, paycheckYear, LIMITS } from '../js/math/tax/taxview.js';
import { premiumCredit } from '../js/math/tax/taxcredits.js';
import { taxOn, taxFacts } from '../js/math/tax/tax.js';
import { payScope } from '../js/math/tax/payyear.js';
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
  assert.match(y.note, /uses the 2027 numbers that are published/);
  assert.equal(y.then.rulesYear, 2027);
  assert.ok(LIMITS.length >= 4);
});

test('every made-up household gets a view once filing and state are in, with no NaN in it', () => {
  for (const c of CLIENTS) {
    const p = plan(c.id, { filing: c.plan.a.couple === 'yes' ? 'joint' : 'single', state: 'NY' }),
      v = taxView(p);
    if (!v) continue;
    // A row that waits for an answer has no amount: it says what it needs and which question to tap to.
    for (const r of v.rows) assert.ok(r.q ? r.v === null && r.needs : Number.isFinite(r.v), `${c.id} ${r.name}`);
    assert.ok(Number.isFinite(v.total) && Number.isFinite(v.marginal.v), c.id);
  }
});

test('a credit that waits for an answer says what it needs, with the question to tap to', () => {
  const kids = { filing: 'joint', state: 'NY', couple: 'yes', dependents: ['kids'] },
    needs = (a, more) => taxView(plan('couple-kids', a, more)).rows.filter(r => r.kind === 'need'),
    clear = { kids_n: undefined, care_year: undefined, care_kids: undefined };
  // Kids, and the number under 17 not answered: no credit, and the row says so.
  const open = needs({ ...kids, ...clear });
  assert.deepEqual(
    open.map(r => [r.line, r.name, r.needs, r.q, r.v]),
    [
      ['19', 'Child Tax Credit', 'needs the number of kids under 17', 'kids_n', null],
      ['20', 'Child and dependent care credit', 'needs what child care costs a year', 'care_year', null],
    ]
  );
  assert.equal(taxView(plan('couple-kids', { ...kids, ...clear })).t.credits.child, 0);
  // Answered: the credit is there and the row is gone. A zero is an answer too.
  const two = taxView(plan('couple-kids', { ...kids, ...clear, kids_n: 2, care_year: 0 }));
  assert.equal(two.rows.filter(r => r.kind === 'need').length, 0);
  assert.equal(two.rows.find(r => r.line === '19').v, -4400);
  assert.equal(needs({ ...kids, ...clear, kids_n: 0, care_year: 0 }).length, 0);
  // Care costs given, the number of kids in care not: the care credit waits for that.
  assert.deepEqual(
    needs({ ...kids, ...clear, kids_n: 1, care_year: 6000 }).map(r => [r.needs, r.q]),
    [['needs how many kids are in care', 'care_kids']]
  );
  // Low pay with kids: the earned income credit depends on the same answer, and says so too.
  const low = { ...kids, ...clear, care_year: 0, couple: 'no', filing: 'head', pay_amt: 900, p_pay_amt: undefined };
  assert.deepEqual(
    needs(low).map(r => [r.name, r.q]),
    [
      ['Child Tax Credit', 'kids_n'],
      ['Earned income credit', 'kids_n'],
    ]
  );
  // No kids and no age, low pay: the earned income credit needs the age (25 to 64 without children).
  const solo = { filing: 'single', state: 'NY', couple: 'no', dependents: [], pay_amt: 500, retire_monthly: 0 };
  assert.deepEqual(
    needs({ ...solo, age: undefined }).map(r => [r.name, r.needs, r.q]),
    [['Earned income credit', 'needs your age', 'age']]
  );
  assert.equal(needs({ ...solo, age: 30 }).length, 0);
  // A household with no kids is asked nothing about them.
  assert.equal(needs({ filing: 'joint', state: 'NY', dependents: ['partner'], ...clear }).length, 0);
});

test('two earners: the Social Security pay limit is for each worker, Medicare has none', () => {
  // One earns $200,000 and the other $100,000, filing together. 2026: Social Security on $184,500 + $100,000 =
  // $284,500 x 6.2% = $17,639. Medicare 1.45% of $300,000 = $4,350. Extra Medicare 0.9% of the $50,000 over
  // $250,000 = $450. In all $22,439. 2027: the limit is $192,300, so $292,300 x 6.2% = $18,122.60.
  const a = { gross: 300000, filing: 'joint', place: 'none', second: 1 / 3 },
    now = taxOn(a),
    then = taxOn({ ...a, rulesYear: 2027 }),
    near = (x, y) => assert.ok(Math.abs(x - y) < 0.005, `${x} and ${y}`);
  near(now.parts.socialSecurity, 17639);
  near(now.parts.medicare, 4350);
  near(now.parts.extraMedicare, 450);
  near(now.payroll, 22439);
  near(then.parts.socialSecurity, 18122.6);
  near(then.payroll - now.payroll, 7800 * 0.062);
  // One worker with the same pay: one limit. $184,500 x 6.2% = $11,439.
  near(taxOn({ ...a, second: 0 }).parts.socialSecurity, 11439);
  // Both under the limit ($115,877 and $77,252 of $193,129): every dollar is taxed, and both years match.
  const both = { gross: 193129, filing: 'joint', place: 'none', second: 0.4 };
  near(taxOn(both).payroll, 193129 * 0.0765);
  near(taxOn({ ...both, rulesYear: 2027 }).payroll, 193129 * 0.0765);
  // The plan splits the pay by each one's take-home: $3,300 and $2,200 every two weeks is 40% the partner's.
  near(taxFacts(plan('couple-kids', { filing: 'joint', state: 'NY' })).second, 0.4);
  assert.equal(taxFacts(plan('spark', { filing: 'single', state: 'NY' })).second, 0);
  const v = taxYears(plan('couple-kids', { filing: 'joint', state: 'NY' }));
  // Both under the limit: Social Security is taxed on every dollar Medicare is, this year and next.
  for (const y of [v.now, v.then]) near(y.t.parts.socialSecurity / 0.062, y.t.parts.medicare / 0.0145);
});

test('My paycheck and the tax view end on the same number, for every household whose paycheck is the year', () => {
  const extras = [
    {},
    { taxx: { ira: 4000, hsaDirect: 500 } },
    { taxx: { left: 6, earlier: { gross: 40000, federal: 5000 }, prior: { gross: 30000, federal: 2500 } } },
    { sources: [{ id: 'u', kind: 'unemp', amt: 500, per: 'week', ends: 'm3' }] },
  ];
  let seen = 0;
  for (const c of CLIENTS)
    for (const more of extras)
      for (const gross of [3000, 12000]) {
        const p = plan(c.id, { filing: 'single', state: 'NYC' }, { pay: { ...stub, gross }, ...more });
        if (payScope(p) !== 'whole') continue;
        const end = taxView(p).rows.find(r => r.kind === 'end'),
          y = paycheckYear(p);
        assert.ok(Math.abs((end.line === '37' ? end.v : -end.v) - y.owed) < 0.011, `${c.id} ${gross}`);
        seen += 1;
      }
  assert.ok(seen > 20);
});

test('work for yourself with no employer: no paycheck to rebuild, and no refund from one on either page', () => {
  // A paycheck typed in by a self-employed person before the page knew: it is left out of the year.
  const p = plan(
    'freelancer',
    { filing: 'single', state: 'other', state_rate: 0.05 },
    { pay: { ...stub, gross: 5800 } }
  );
  assert.equal(payScope(p), 'none');
  assert.equal(paycheckYear(p).proj, null);
  const v = taxView(p);
  assert.ok(!v.rows.some(r => r.kind === 'end' || r.kind === 'paid'));
  assert.ok(rowOf(v, '23', 'Self-employment').v > 5000);
  // A job as well, with the business as the main work: the stub and the W-2 show, the year stays with the answers.
  const both = plan('freelancer', { filing: 'single', state: 'none', works: ['self', 'job'] }, { pay: stub }),
    y = paycheckYear(both);
  assert.equal(payScope(both), 'job');
  assert.ok(y.w2.box1 > 0 && y.owed == null && y.line == null);
  assert.ok(!taxView(both).rows.some(r => r.kind === 'end'));
});

test('a year so far that is half typed leaves both pages on the whole year', () => {
  const a = { filing: 'single', state: 'none' },
    whole = paycheckYear(plan('cards', a, { pay: stub })),
    half = paycheckYear(plan('cards', a, { pay: stub, taxx: { left: 1 } }));
  assert.deepEqual(half.soFar.missing, ['some']);
  assert.equal(half.owed, whole.owed);
  assert.match(whole.line, /^About/);
  assert.match(
    taxView(plan('cards', a, { pay: stub, taxx: { left: 2, prior: { gross: 9, federal: 1 } } })).why,
    /so far/
  );
});

test('deductions larger than income: the next dollar is taxed at nothing, and the room says how much more fits', () => {
  const v = taxView(
    plan('retired', { filing: 'single', state: 'none' }, { taxx: { benefits: 25200, withdrawals: 0 } })
  );
  assert.equal(v.marginal.v, 0);
  assert.equal(v.room.rate, 0);
  assert.equal(v.room.nextRate, 0.1);
  assert.ok(v.room.v > 0);
  assert.match(v.room.how, /before any federal income tax/);
});
