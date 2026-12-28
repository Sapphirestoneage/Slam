// SPDX-License-Identifier: AGPL-3.0-only
// Looking ahead: key dates, growth and payoff curves, What if, assumptions, safety net, the money-feeling check-in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { keyDates, growth, debtCurve, whatIf, outlook, safety, feelCheck } from '../js/math/plan/outlook.js';
import { retirement } from '../js/math/retire/retire.js';
import { leftOver, takeHome, spending } from '../js/math/core/picture.js';

const NOW = new Date(2026, 11, 1);
const base = () => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 300,
    match: 'yes',
    match_amt: 150,
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    autopay: 'yes',
    health: 'job',
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 3000 },
    { id: 'k', kind: 'k401', bal: 40000 },
  ],
  debts: [{ id: 'v', kind: 'card', bal: 24000, rate: 0.24 }],
  done: {},
});

test('growth starts at what is invested today and crosses the FI line at the FI age', () => {
  const p = base(),
    g = growth(p),
    r = retirement(p);
  assert.equal(g.vals[0], 40000);
  assert.equal(g.ages[0], 30);
  const cross = g.ages[g.vals.findIndex(v => v >= g.fi)];
  assert.ok(Math.abs(cross - r.fiAge) <= 1, `${cross} vs ${r.fiAge}`);
});

test('the payoff curve starts at what is owed and ends at zero on the debt-free month', () => {
  const dc = debtCurve(base(), NOW);
  assert.equal(dc.vals[0], 24000);
  assert.equal(dc.vals[dc.vals.length - 1], 0);
  assert.equal(dc.months[dc.months.length - 1], dc.done);
});

test('key dates come from the same math the plan uses', () => {
  const ids = keyDates(base(), NOW).map(d => d.id);
  assert.ok(ids.includes('debtfree') && ids.includes('fi') && ids.includes('v'));
});

test('What if never touches the saved plan, and spare money goes to heavy debt first', () => {
  const p = base(),
    before = outlook(p, NOW),
    q = whatIf(p, { spend: 300, earn: 200 });
  assert.equal(p.a.adj_out, undefined);
  assert.equal(spending(q).v, spending(p).v - 300);
  assert.equal(leftOver(q).v, leftOver(p).v + 500);
  const after = outlook(q, NOW);
  assert.ok(after.debtFree < before.debtFree);
  assert.ok(after.fi < before.fi); // spending less lowers the FI number too
});

test('with no heavy debt, What if sends the difference to investing', () => {
  const p = base();
  p.debts = [];
  const q = whatIf(p, { earn: 500 });
  assert.equal(leftOver(q).v, leftOver(p).v); // not double counted
  // Earning more raises left over on the screen (Eli, Dec 12 2026), and the same money is what gets invested.
  assert.equal(outlook(q, NOW).left, outlook(p, NOW).left + 500);
  assert.equal(outlook(whatIf(p, { spend: 100, earn: 200 }), NOW).left, outlook(p, NOW).left + 300);
  assert.equal(takeHome(q).v, takeHome(p).v);
  assert.equal(retirement(q).monthly, retirement(p).monthly + 500);
  assert.ok(retirement(q).fiAge < retirement(p).fiAge);
});

test('assumptions: a higher return and withdrawal rate bring FI sooner; kept ones apply everywhere', () => {
  const p = base(),
    r0 = retirement(p);
  const q = whatIf(p, { realReturn: 0.08, withdrawal: 0.047 });
  assert.ok(retirement(q).fiAge < r0.fiAge);
  p.assume = { withdrawal: 0.05 };
  // Everyday spending over the kept rate, plus the health part (worked out with the same rate).
  const r = retirement(p);
  assert.equal(r.fiEveryday, (spending(p).v * 12) / 0.05);
  assert.equal(r.fi, r.fiEveryday + r.fiHealth);
  assert.ok(r.fiHealth > 0 && r.fiHealth < retirement(base()).fiHealth * 1.01);
});

test('safety net counts only what applies to you', () => {
  const p = base(),
    s = safety(p);
  assert.deepEqual(
    s.items.map(i => i.label),
    [
      'Health coverage',
      'Starter emergency fund',
      'Full emergency fund',
      'Minimums on autopay',
      'No high-interest debt',
      'Beneficiaries named',
    ]
  );
  assert.equal(s.have, 3); // health, little e, autopay
  p.a.dependents = ['kids'];
  p.a.life = 'no';
  assert.equal(safety(p).items.find(i => i.label === 'Life insurance').ok, false);
});

test('the money feeling comes back after 30 days and shows the change', () => {
  const p = base();
  assert.equal(feelCheck(p, NOW).due, false);
  p.feels = [{ v: '2', at: '2026-10-01T12:00:00Z' }];
  assert.equal(feelCheck(p, NOW).due, true);
  p.feels.push({ v: '4', at: '2026-11-25T12:00:00Z' });
  const f = feelCheck(p, NOW);
  assert.equal(f.due, false);
  assert.deepEqual([f.from, f.to, f.moved], ['Worried', 'Okay', true]);
});
