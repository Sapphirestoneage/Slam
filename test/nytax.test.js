// SPDX-License-Identifier: AGPL-3.0-only
// New York State income tax at higher income: the lower rates are taken back (Tax Law 601(d), the tax computation
// worksheets of Form IT-201-I for 2026), and the rates of 2027 to 2032. Every expected number below is worked by hand
// from the form's own lines, with the steps beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { takenBack, byBrackets } from '../js/math/taxcore.js';
import { stateTax, householdTax, takeHomeFromGross } from '../js/math/income.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const NY = ref.tax.state.NY, rule = NY.recapture, place = { state: 'NY' };
const near = (got, want, name, by = 0.005) => assert.ok(Math.abs(got - want) <= by, `${name}: ${got}, expected ${want}`);
const tax = (gross, filingStatus = 'Single', more = {}) => stateTax({ gross, filingStatus, place, ...more }, ref);

test('the dollar amounts printed on the 2026 form: each line\'s tax and each step\'s take-back', () => {
  const bases = { single: [332, 473, 586, 4191, 12141, 71198], joint: [669, 953, 1174, 8391, 17928, 143430] };
  for (const [k, want] of Object.entries(bases)) want.forEach((v, i) => near(byBrackets(NY.brackets[k][i + 1][0], NY.brackets[k]).tax, v, `${k} line ${i + 1}`, 1.5));
  // The first step, all of it: an income 50,000 or more over the line. Then the step of each higher bracket.
  const first = { single: 568, joint: 333, head: 787 }, next = { single: [2047, 30172], joint: [807, 3071, 60350], head: [2559, 45260] };
  for (const k of ['single', 'joint', 'head']) {
    near(takenBack(107650, 157650, NY.brackets[k], rule), first[k], `${k}, first step`, 1);
    NY.brackets[k].filter(([start]) => start > rule.over && start < 5000000).forEach(([start], i) =>
      near(takenBack(start + 1, start + 50000, NY.brackets[k], rule) - takenBack(start + 1, start, NY.brackets[k], rule), next[k][i], `${k}, from ${start}`, 1.5));
  }
});

test('nothing is taken back up to the line, half of the first step half way across, all of it at the end', () => {
  // Single, 107,650: 8,000 off, 99,650 taxed. 4,190.10 at 80,650, then 19,000 at 5.9% = 1,121.00.
  near(tax(107650).state, 5311.10, 'at the line'); assert.equal(tax(107650).takenBack, 0);
  // Single, 132,650: 124,650 taxed. 4,190.10 + 44,000 x 5.9% = 6,786.10. Flat 5.9% = 7,354.35, 568.25 more; half: 284.125.
  near(tax(132650).state, 6786.10 + 284.125, 'half way'); near(tax(132650).takenBack, 284.125, 'half of the step');
  // Single, 160,000: all of it. 152,000 x 5.9%.
  near(tax(160000).state, 152000 * 0.059, 'a flat rate at the end');
});

test('each higher bracket takes its own step back, across the next 50,000 above its start', () => {
  // Single, 240,400: 232,400 taxed. 12,140.35 at 215,400, then 17,000 at 6.85% = 1,164.50. Back: 568.25 and half of 2,046.30.
  near(tax(240400).state, 12140.35 + 1164.5 + 568.25 + 1023.15, 'single, in the second step');
  // Joint, 300,000: 283,950 taxed. Both steps are in: 5.9% of all of it.
  near(tax(300000, 'Married jointly').state, 283950 * 0.059, 'joint, two steps in');
  // Head of household, 120,000: 108,800 taxed. 499.20 + 213.40 + 167.375 + 4,684.50 = 5,564.475 at 107,650, then 1,150 at
  // 5.9% = 67.85. Back: 12,350 of the 50,000 has come in, so 24.7% of 786.875.
  const head = 12800 * 0.039 + 4850 * 0.044 + 3250 * 0.0515 + 86750 * 0.054 + 1150 * 0.059;
  near(tax(120000, 'Head of household').state, head + 786.875 * (120000 - 107650) / 50000, 'head, a quarter in');
});

test('taxable income under the flat rate\'s own bracket still moves to the flat rate', () => {
  // Income 160,000 with 100,000 off (a long list of deductions): 60,000 taxed, all of it at 5.9%.
  near(byBrackets(60000, NY.brackets.single).tax + takenBack(60000, 160000, NY.brackets.single, rule), 3540, 'single');
  assert.equal(takenBack(60000, 160000, NY.brackets.single, undefined), 0, 'a state with no such rule');
});

test('two jobs on one return: the rows add up to the return\'s tax, take-back and all', () => {
  const rows = [{ id: 'a', person: 'Me', gross: 180000, taxType: 'W-2' }, { id: 'b', person: 'Partner', gross: 120000, taxType: 'W-2' }];
  const hh = householdTax(rows, { filingStatus: 'Married jointly', place }, ref), by = Object.fromEntries(Object.entries(hh.rows ?? hh).filter(([k]) => 'ab'.includes(k)));
  near(by.a.state + by.b.state, 283950 * 0.059, 'the two rows together');
});

test('self-employed: New York starts after half of the self-employment tax, as the federal return does', () => {
  // 80,000 x 92.35% x 15.3% = 11,303.64, half: 5,651.82. 74,348.18 less 8,000: 66,348.18 taxed.
  const want = 585.6 + (66348.18 - 13900) * 0.054;
  near(takeHomeFromGross({ gross: 80000, selfEmployed: true, place }, ref).stateTax.state, want, 'on its own');
  const hh = householdTax([{ id: 'a', person: 'Me', gross: 80000, taxType: '1099' }], { place }, ref);
  near((hh.rows ?? hh).a.state, want, 'as a row of the household');
});

test('2027 to 2032: the same lines, the five lower rates a tenth of a point lower', () => {
  const B = ref.rules2027.state.NY.brackets;
  for (const k of ['single', 'joint', 'head']) B[k].forEach(([start, rate], i) => {
    assert.equal(start, NY.brackets[k][i][0]); near(rate, NY.brackets[k][i][1] - (i < 5 ? 0.001 : 0), `${k} ${start}`, 1e-9);
  });
  // The law's own dollar amounts at 25,000,000: joint $2,477,616, head of household $2,493,626.
  near(byBrackets(25e6, B.joint).tax, 2477616, 'joint, the top line', 1.5); near(byBrackets(25e6, B.head).tax, 2493626, 'head, the top line', 1.5);
});
