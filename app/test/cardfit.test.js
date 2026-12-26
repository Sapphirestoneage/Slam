// SPDX-License-Identifier: AGPL-3.0-only
// The card vault's own checks: who a card could fit, and what holds it back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cardFit } from '../js/math/money/cardfit.js';
import { CLIENTS } from './clients.js';

const lib = { units: { cash: { v: 0.01, cash: true } }, scoreBands: { excellent: 740, good: 670 } },
  card = { bank: 'Test', n: 'Card', unit: 'cash', amt: 50000, fee: 95, spend: 3000, months: 3, min: 'good' },
  plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  held = f => f.checks.filter(k => k.ok === false).map(k => k.label);

test('high-interest debt holds every card back', () => {
  const f = cardFit(plan('cards'), card, lib);
  assert.equal(f.fits, false);
  assert.ok(held(f).includes('No high-interest debt first'));
});

test('someone who pays in full and spends enough: it could fit, worth the offer less the fee', () => {
  const f = cardFit(plan('high-spender'), card, lib);
  assert.equal(f.fits, true);
  assert.equal(f.value, 405);
});

test('no money coming in: a card with a yearly fee waits', () => {
  const p = plan('high-spender');
  p.a.pay_amt = 0;
  assert.ok(held(cardFit(p, card, lib)).includes('Money coming in to cover the fee'));
  assert.ok(!held(cardFit(p, { ...card, fee: 0 }, lib)).includes('Money coming in to cover the fee'));
});

test('money sent to a parent is not card spending', () => {
  const p = plan('single-parent'),
    everyday = ['spend_food', 'spend_move', 'spend_bills', 'spend_fun'].reduce((n, k) => n + p.a[k], 0);
  p.a.yearly = 0;
  assert.ok(p.a.support_amt > 0);
  const note = cardFit(p, card, lib).checks.find(k => /spending more/.test(k.label)).note;
  assert.ok(note.includes(`$${everyday.toLocaleString('en-US')}.`), note);
});
