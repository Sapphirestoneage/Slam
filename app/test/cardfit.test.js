// SPDX-License-Identifier: AGPL-3.0-only
// The card vault's own checks: who a card could fit, and what holds it back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardFit, bestCards } from '../js/math/money/cardfit.js';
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

test('the best card for each kind of spending: yours, with no fee, and a fee that pays for itself (ML.4)', () => {
  // A small library made for the hand count. Points at half a cent; a miles card is never named.
  const offer = (n, fee, unit, base, rates = [], more = {}) => ({
      bank: 'Bank',
      n,
      fee,
      unit,
      earn: { base, rates, picks: [], ...more },
    }),
    small = {
      units: { cash: { v: 1, cash: true }, pts: { v: 0.005, cash: true }, miles: { v: 0.02, cash: false } },
      offers: [
        offer('Two', 0, 'cash', 2),
        offer('Food', 0, 'cash', 1, [{ cat: 'groceries', x: 3, cap: 6000, per: 'year', then: 1 }]),
        offer('Food Plus', 95, 'cash', 1, [{ cat: 'groceries', x: 6, cap: 6000, per: 'year', then: 1 }]),
        offer('Points', 0, 'pts', 1, [{ cat: 'dining', x: 5 }]),
        offer('Miles', 0, 'miles', 9),
        offer('Picker', 0, 'cash', 1, [], { picks: [{ x: 5, count: 1, from: ['dining'] }], words: '5% in one kind' }),
      ],
    },
    p = { a: {}, st: {}, debts: [{ id: 'c', kind: 'card', bal: 0, inst: 'Bank', name: 'Food' }] },
    b = bestCards(p, small),
    at = l => b.rows.find(r => r.label === l);
  // Groceries: 3% up to 6,000 / 12 = $500 a month. The $95 card adds $3 on $100: 95 / 3 x 100 / 12 = $263.89 a month.
  assert.equal(at('Groceries').own, 'Bank Food: $3 back on $100, up to $500 a month');
  assert.match(
    at('Groceries').paid,
    /^Bank Food Plus: \$6 back.*\$95 yearly fee pays for itself from \$264 a month here\.$/
  );
  // Eating out: 5 points at half a cent is $2.50, more than the 2% card.
  assert.equal(at('Eating out').free, 'Bank Points: $2.50 back on $100');
  assert.equal(at('Everything else').free, 'Bank Two: $2 back on $100');
  assert.equal(at('Everything else').paid, null);
  assert.match(b.pick, /Bank Picker, no yearly fee\. 5% in one kind\./);
  // High-interest debt first, and a card with no amount yet is not zero.
  assert.equal(bestCards({ ...p, debts: [{ id: 'c', kind: 'card', bal: 900, rate: 0.24 }] }, small).state, 'debt');
  assert.equal(bestCards({ ...p, debts: [{ id: 'c', kind: 'card' }] }, small).state, 'blank');
  // The real library: every kind has an answer with no broken number.
  const w = {};
  new Function('window', readFileSync(new URL('../../game/data/cards2026.js', import.meta.url), 'utf8'))(w);
  assert.doesNotMatch(JSON.stringify(bestCards(p, w.CARDS2026).rows), /NaN|undefined|\?\?/);
});
