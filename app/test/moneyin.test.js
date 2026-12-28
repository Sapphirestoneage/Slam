// SPDX-License-Identifier: AGPL-3.0-only
// What comes in is taxed by its own kind: only pay from work has Social Security and Medicare tax on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { taxes, payRows } from '../js/math/tax/tax.js';
import { taxView, taxInputs } from '../js/math/tax/taxview.js';
import { freeToSpend } from '../js/math/today/safe.js';
import { moneyIn } from '../js/math/tax/moneyin.js';

const client = (name, filing) => {
  const p = structuredClone(CLIENTS.find(c => c.id === name).plan);
  Object.assign(p.a, { filing, state: 'NY' });
  return p;
};
const near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const year = p => taxView(p).rows.find(r => r.line === '24').v;

test('a retired couple: no payroll tax, and the same tax on every page', () => {
  // 5,550 a month x 12 = 66,600, all of it Social Security. Half is 33,300, less 32,000 = 1,300, and half of that,
  // 650, is taxed. The deduction for two people over 65 is 47,500, so no tax.
  const p = client('retired-couple', 'joint'),
    t = taxes(p);
  assert.equal(t.payroll, 0);
  near(t.benefitsTaxed, 650);
  assert.equal(t.total, 0);
  assert.equal(t.gross, 66600);
  assert.equal(year(p), 0);
  assert.equal(payRows(p), null); // no pay from work, so no pay lines
});

test('a retired couple: what savings pay is taxed next to Social Security', () => {
  // Invested 810,000 x 4% = 32,400, of it 720/810 pre-tax = 28,800. 28,800 + 33,300 = 62,100. Taxed benefits:
  // 6,000 + 85% x (62,100 - 44,000) = 21,385. Income 50,185 - 47,500 = 2,685 at 10% = 268.50 a year, 22.38 a month.
  // 1,100 for fun + 2,700 from savings - 22.38 = 3,777.63.
  near(freeToSpend(client('retired-couple', 'joint')).v, 3777.63, 0.02);
});

test('amounts typed on the Tax view reach the household tax', () => {
  const p = client('retired-couple', 'joint');
  p.taxx = { benefits: 51600, pension: 15000, withdrawals: 28800 };
  // Income 43,800 + 25,800 = 69,600. Taxed benefits 6,000 + 85% x 25,600 = 27,760. 71,560 - 47,500 = 24,060 at 10%.
  const t = taxes(p);
  near(t.federal, 2406);
  near(year(p), 2406);
  near(t.total, 2406 + t.state);
});

test('unemployment is taxed with no payroll tax, for the months it runs, once', () => {
  // 504 a week x 52 / 12 = 2,184 a month, for 3 months: 6,552. Under the standard deduction: no tax.
  const p = client('between', 'single'),
    t = taxes(p);
  assert.equal(t.payroll, 0);
  near(t.gross, 6552);
  assert.equal(t.total, 0);
  near(taxInputs(p).args.gross, 6552);
});

test('family help is not income, and a second source leaves the tax on the paycheck alone', () => {
  const p = client('retired-couple', 'joint');
  p.sources = [{ id: 'f', kind: 'family', amt: 1000, per: 'month' }];
  // Spending of 54,000 less the 12,000 comes from savings: 42,000, under the 47,500 deduction. The gift is not in it.
  assert.equal(taxes(p).gross, 42000);
  assert.equal(taxes(p).federal, 0);
  assert.equal(moneyIn(p).free, 12000);
  const w = { a: { filing: 'single', state: 'NY', work: 'job', pay_every: 'month', pay_amt: 4000 }, conf: {} },
    alone = taxes(w),
    both = taxes({ ...w, sources: [{ id: 'f', kind: 'family', amt: 1000, per: 'month' }] });
  near(both.total, alone.total, 0.01);
  near(both.pay, alone.pay, 0.01);
});
