// SPDX-License-Identifier: AGPL-3.0-only
// The audit (is every number current), the full ratios, the card check, and the quiz engine the app borrows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { audit, cardFit } from '../js/math/audit.js';
import { ratios } from '../js/math/ratios.js';
import { minimums } from '../js/math/picture.js';
import * as store from '../js/store.js';
import { qzFlow, qzResult, qzCard } from '../../js/math/quizcore.js';
import { WEB_SKINS } from '../../js/quiz/skins/index.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
globalThis.window = {};
createRequire(import.meta.url)('../../game/data/cards2026.js');
const LIB = window.CARDS2026;
const NOW = new Date(2026, 11, 4);
const base = () => ({
  started: '2026-06-01T12:00:00Z',
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 6000,
    retire_monthly: 300,
    match: 'yes',
    match_amt: 150,
    spend_home: 1800,
    spend_food: 600,
    spend_move: 200,
    spend_bills: 300,
    spend_fun: 600,
    autopay: 'yes',
    health: 'job',
    deductible: 1000,
    retire_age: 60,
    benef: 'yes',
    accounts_done: true,
    debts_done: true,
  },
  st: { pay_amt: 'exact', spend_fun: 'guess' },
  when: { pay_amt: '2026-11-20' },
  accounts: [
    { id: 'c', kind: 'checking', bal: 8000, at: '2026-12-01' },
    { id: 'k', kind: 'k401', bal: 50000 },
  ],
  debts: [{ id: 's', kind: 'student', bal: 12000, rate: 0.05, at: '2026-12-01' }],
  done: {},
});

test('audit: fresh numbers pass; old balances, old spending and guesses are listed, oldest first', () => {
  const a = audit(base(), data, NOW),
    by = k => a.items.find(i => i.label.includes(k));
  assert.equal(by('lands each payday')?.state ?? by('payday').state, 'ok');
  assert.equal(by('Checking: balance').state, 'ok');
  assert.equal(by('401(k)').state, 'stale'); // no date of its own: counted from the day they started, June 1
  assert.equal(a.items.find(i => i.to === 'q/spend_fun?from=plan').state, 'guess');
  assert.equal(a.items.find(i => i.to === 'q/spend_home?from=plan').state, 'stale');
  assert.equal(a.items[0].state, 'stale');
  assert.match(a.todo[0].label, /^1 balance is over a month old$/);
  assert.ok(!a.todo.some(i => i.label.includes('401(k)')));
});

test('audit: a debt with no rate of its own is marked assumed', () => {
  const p = base();
  delete p.debts[0].rate;
  assert.equal(audit(p, data, NOW).items.find(i => i.label.includes('Student')).state, 'assumed');
});

test('the store remembers the day an answer or a balance changed', () => {
  store.load({ getItem: () => JSON.stringify(base()), setItem() {} });
  store.answer('spend_food', 650, 'close');
  store.change(p => {
    p.accounts[1].bal = 51000;
  });
  const p = store.get(),
    today = new Date().toISOString().slice(0, 10);
  assert.equal(p.when.spend_food, today);
  assert.equal(p.accounts[1].at, today);
  assert.equal(p.accounts[0].at, '2026-12-01');
  assert.equal(p.when.pay_amt, '2026-11-20');
});

test('ratios: the full sets, every one with a target, a source and a bar', () => {
  const t = ratios(base(), 'traditional'),
    f = ratios(base(), 'fire');
  assert.ok(t.length >= 12 && f.length >= 7);
  for (const id of ['needs', 'wants', 'back', 'retrate', 'd2a', 'invshare'])
    assert.ok(
      t.find(r => r.id === id),
      id
    );
  for (const r of [...t, ...f]) {
    assert.ok(r.target && r.source, r.id);
    assert.ok(r.bar == null || (r.bar >= 0 && r.bar <= 1), r.id);
  }
  assert.equal(t.find(r => r.id === 'wants').show, '10%'); // 600 of 6,000
  const min = minimums(base()).v;
  assert.equal(t.find(r => r.id === 'needs').show, `${(((2900 + min) / 6000) * 100).toFixed(0)}%`); // spending without fun, plus the loan minimum
  assert.equal(t.find(r => r.id === 'back').ok, (1800 + min) / 6000 <= 0.36);
});

test('card check: heavy debt says not yet; the spending test uses everyday spending', () => {
  const p = base(),
    csp = LIB.offers.find(c => c.id === 'chase-sapphire-preferred'),
    f = cardFit(p, csp, LIB);
  assert.equal(f.value, 750 - 95);
  assert.equal(f.fits, true); // needs 1,667 a month; everyday spending is 1,700
  assert.ok(f.checks.some(c => c.ok === null && /5\/24/.test(c.label)));
  p.debts.push({ id: 'v', kind: 'card', bal: 4000, rate: 0.26 });
  assert.equal(cardFit(p, csp, LIB).fits, false);
  for (const c of LIB.offers) assert.ok(Number.isFinite(cardFit(base(), c, LIB).value), c.id);
});

test('every quiz the app lists runs to a card on the one engine', () => {
  assert.ok(WEB_SKINS.length >= 10);
  for (const def of WEB_SKINS.filter(s => !s.soon)) {
    const answers = {};
    for (let i = 0; i < 200; i += 1) {
      const F = qzFlow(def, answers);
      if (!F.next) break;
      answers[F.next.id] = F.next.options ? F.next.options[0].id : def.scale[0][0];
    }
    assert.ok(qzFlow(def, answers).done, def.id);
    const r = qzResult(def, answers);
    if (r.ready) assert.ok(qzCard(def, r)?.title, def.id);
  }
});
