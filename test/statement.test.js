// SPDX-License-Identifier: AGPL-3.0-only
// A statement file read into the spending map's three numbers (js/math/statement.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitFromCsv, splitFromRows, rowsOfPdf, outAsMinus } from '../js/math/statement.js';
import { RULES } from '../js/registry/assumptions.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url)));
const file = name => readFileSync(new URL(`../fixtures/import/${name}.csv`, import.meta.url), 'utf8');

test('a Rocket Money export gives needs, wants and pay for an average month', () => {
  const R = splitFromCsv(file('rocket-money-nov'), ref);
  assert.equal(R.name, 'Rocket Money');
  assert.equal(R.rows, 23);
  assert.equal(R.takeHome, 4800);
  assert.ok(R.needs > 1750 && R.wants > 0 && R.needs + R.wants < R.takeHome);
  assert.ok(R.tops[0].label === 'Rent or mortgage' && R.tops[0].want === false);
});
test('a bank file with debit and credit columns is read by its header words', () => {
  const R = splitFromCsv(file('bank-nov'), ref);
  assert.equal(R.name, 'your bank file');
  assert.equal(R.needs, 1798);
  assert.equal(R.wants, 66);
});
test('a file with no date, description and amount says what it needs', () => {
  assert.match(splitFromCsv(file('unknown-nov'), ref).problem, /date, a description and an amount/);
  assert.ok(splitFromCsv('', ref).problem);
});
test('a row with no match counts as a want and the share is reported', () => {
  const rows = [{ date: '2026-11-01', description: 'PARKSIDE RENT', amount: 1000 }, { date: '2026-11-20', description: 'ZZQ 4471', amount: 250 }];
  const R = splitFromRows(rowsOfPdf(rows), ref);
  assert.equal(R.needs, 1000);
  assert.equal(R.wants, 250);
  assert.equal(R.looseShare, 0.2);
  assert.equal(R.takeHome, null);
});
test('two months of rows are averaged to one month', () => {
  const rows = [{ date: '2026-09-01', description: 'RENT', amount: -1000 }, { date: '2026-10-01', description: 'RENT', amount: -1000 }, { date: '2026-10-31', description: 'NETFLIX', amount: -61 }];
  const R = splitFromRows(rowsOfPdf(rows), ref);
  assert.equal(R.months, 2);
  assert.ok(Math.abs(R.needs - 1000) < 5 && Math.abs(R.wants - 30) < 2);
});
test('money out written as a plus is turned around; a wants category is a known category', () => {
  assert.deepEqual(outAsMinus([{ amount: 5 }, { amount: 7 }, { amount: -100 }]).map(t => t.amount), [-5, -7, 100]);
  const known = new Set(ref.categoryDefaults.map(c => c.category));
  for (const w of RULES.splitWants) assert.ok(known.has(w), w);
});
