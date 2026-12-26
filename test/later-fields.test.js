// SPDX-License-Identifier: AGPL-3.0-only
// BL.1 (SLAM-APP-ALL-1, sitting 3): Will get it on the Debt and Spending boxes that are read off a statement or an
// app. The pure part: each parked box is a line on the Homework list, named in plain words, with where to look; it can
// be taken back; and every box the screens park has those words (so the list never shows a field's code name).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, newHousehold } from '../js/records.js';
import { homeworkList, whereToFind, fieldLabel, LATER } from '../js/homework.js';

const NEW = ['limit', 'dueDay', 'promoApr', 'promoEnd', 'annualFee', 'servicer', 'plan', 'monthsLeft', 'yearsLeft', 'rateType', 'paymentsLeft', 'reimbursed'];

test('each new box has a plain name and a place to look', () => {
  for (const f of NEW) {
    assert.notEqual(fieldLabel(f), f, `${f}: the Homework list would show the code name`);
    assert.ok(whereToFind(f)?.length > 10, `${f}: where to look`);
  }
});

test('a card with no limit yet: Will get it puts "Find: Visa credit limit" on the Homework list, and Undo takes it off', () => {
  const s = new Store(newHousehold({ name: 'T' }));
  const card = s.add('debt', { name: 'Visa', values: { balance: 900 } }, { type: 'Credit card' });
  const loan = s.add('debt', { name: 'Navient', values: { balance: 12000 } }, { type: 'Student loan' });
  const rent = s.add('bill', { name: 'Rent', amount: 1500, per: 'month', values: { draftt: 'Accommodation' } });
  s.setFieldStatus(card.id, 'limit', LATER); s.setFieldStatus(loan.id, 'servicer', LATER); s.setFieldStatus(rent.id, 'dueDay', LATER);
  const H = homeworkList(s.doc, s.records);
  assert.deepEqual(H.map(x => [x.label, x.where]), [
    ['Find: Visa credit limit', 'Card app or statement: credit limit'],
    ['Find: Navient loan servicer', 'studentaid.gov for a federal loan, or the loan statement'],
    ['Find: Rent due day', 'The bill or statement: payment due date']]);
  s.setFieldStatus(card.id, 'limit', null);
  assert.equal(homeworkList(s.doc, s.records).length, 2);
  s.undo();
  assert.equal(homeworkList(s.doc, s.records).length, 3, 'undoable like any change');
});

test('every box the Debt and Spending screens park is one the Homework list has words for', () => {
  const src = readFileSync(new URL('../js/ui/lists.js', import.meta.url), 'utf8');
  const parked = [...src.matchAll(/lookUp\(ctx, r, '([a-zA-Z]+)'/g)].map(m => m[1]), groups = [...src.matchAll(/lookUpGroup\(ctx, r, \[([^\]]+)\]/g)].flatMap(m => m[1].split(',').map(x => x.trim().replace(/'/g, '')));
  const all = [...new Set([...parked, ...groups])].sort();
  assert.deepEqual(all, [...NEW].sort(), 'the screens and this list name the same boxes');
});
