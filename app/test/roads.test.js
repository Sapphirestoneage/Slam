// SPDX-License-Identifier: AGPL-3.0-only
// SLAM-ROADS-1. The parts of road 2 that are math: the spending split's typical rows, and a credit report read into
// rows, matched to the lines of the plan, and written only after Yes. Made-up people and made-up reports only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { splitOf } from '../js/math/core/guess.js';
import { readCredit, matchCredit, takeCredit } from '../js/math/docs/doccredit.js';

test('the split: typical amounts in $5 steps that add up to the total, whatever the total', () => {
  assert.equal(splitOf({ a: {} }), null, 'no total, nothing to split');
  for (const total of [0, 37, 1234, 2600, 4321, 18250]) {
    const s = splitOf({ a: { spend_total: total } });
    assert.equal(
      s.rows.reduce((n, r) => n + r.v, 0),
      total,
      `${total}`
    );
    assert.ok(s.rows.every(r => r.typical && r.v >= 0));
    assert.ok(s.rows.slice(0, -1).every(r => r.v % 5 === 0));
  }
});

test('the split: a row the person gave stays, and the grey rows share what is left', () => {
  const s = splitOf({ a: { spend_total: 3000, spend_home: 1400 } }),
    by = k => s.rows.find(r => r.k === k);
  assert.deepEqual([by('spend_home').v, by('spend_home').typical], [1400, false]);
  assert.equal(
    s.rows.filter(r => r.typical).reduce((n, r) => n + r.v, 0),
    1600
  );
  assert.equal(s.over, 0);
  // Rows that come to more than the total: nothing goes below zero, and the page is told by how much.
  const over = splitOf({ a: { spend_total: 1000, spend_home: 1400 } });
  assert.equal(over.over, 400);
  assert.ok(over.rows.every(r => r.v >= 0));
});

// Three ways a bureau prints the same account. None of this is a real report.
const LABELLED = [
  'JAMIE EXAMPLE',
  'Personal credit report',
  'Account name: CAPITAL ONE',
  'Account type: Credit card',
  'Balance: $2,431',
  'Credit limit: $5,000',
  'Monthly payment: $75',
  'Highest balance: $4,900',
  'Account name: NELNET',
  'Loan type: Student loan',
  'Current balance $18,204.55',
  'Scheduled payment amount $190',
];
const CAPS = [
  'SYNCB/AMAZON #6045',
  'Account Type Revolving account',
  'Balance $310 Credit Limit $2,000',
  'Payment amount $29',
  'TOYOTA MOTOR CREDIT',
  'Type: Auto loan',
  'Original balance $24,000',
  'Balance $11,950',
  'Monthly payment $412',
];

test('a credit report reads into rows: creditor, kind, balance, limit, payment', () => {
  assert.deepEqual(readCredit(LABELLED), [
    { kind: 'card', creditor: 'Capital One', bal: 2431, limit: 5000, pay: 75 },
    { kind: 'student', creditor: 'Nelnet', bal: 18204.55, pay: 190 },
  ]);
  assert.deepEqual(readCredit(CAPS), [
    { kind: 'card', creditor: 'Syncb/Amazon', bal: 310, limit: 2000, pay: 29 },
    { kind: 'car', creditor: 'Toyota Motor Credit', bal: 11950, pay: 412 },
  ]);
  // A page with no account on it gives no rows: the screen then offers the rows as taps.
  assert.deepEqual(readCredit(['Your rights under the law', 'Page 3 of 9']), []);
  assert.deepEqual(readCredit(null), []);
});

const plan = () => ({
  a: {},
  st: {},
  accounts: [],
  debts: [
    { id: 'c1', kind: 'card', inst: 'Capital One' },
    { id: 'c2', kind: 'card', bal: 300 },
    { id: 's1', kind: 'student' },
    { id: 'old', kind: 'car', status: 'paid' },
  ],
});

test('each row finds its line: same lender, a near balance, the only blank of its kind, or a new one', () => {
  const p = plan(),
    before = JSON.stringify(p),
    rows = matchCredit(p, [...readCredit(LABELLED), ...readCredit(CAPS)]);
  assert.deepEqual(
    rows.map(r => r.to),
    ['c1', 's1', 'c2', 'new'] // the paid-off car loan is not offered
  );
  assert.equal(JSON.stringify(p), before, 'matching writes nothing');
  // No line is matched twice.
  const twice = matchCredit(p, [readCredit(LABELLED)[0], readCredit(LABELLED)[0]]);
  assert.deepEqual(
    twice.map(r => r.to),
    ['c1', 'new']
  );
});

test('a row is in the plan only after Yes: on its line as Close, or as a new line', () => {
  const p = plan(),
    [card, loan] = readCredit(LABELLED),
    car = readCredit(CAPS)[1];
  assert.equal(takeCredit(p, card, 'c1'), 'c1');
  assert.deepEqual(p.debts[0], {
    id: 'c1',
    kind: 'card',
    inst: 'Capital One',
    bal: 2431,
    limit: 5000,
    min: 75,
    st: { bal: 'close', limit: 'close', min: 'close' },
  });
  takeCredit(p, loan, 's1');
  assert.deepEqual([p.debts[2].bal, p.debts[2].inst, p.debts[2].limit], [18204.55, 'Nelnet', undefined]);
  const id = takeCredit(p, car, 'new'),
    made = p.debts.find(d => d.id === id);
  assert.equal(p.debts.length, 5);
  assert.deepEqual([made.kind, made.bal, made.min, made.inst], ['car', 11950, 412, 'Toyota Motor Credit']);
});

test('every test client, on the way in: lines with no balance under a rough total give real numbers, never NaN', async () => {
  const { CLIENTS } = await import('./clients.js');
  const { five } = await import('../js/math/today/five.js');
  const { ratios } = await import('../js/math/plan/ratios.js');
  const { settle } = await import('../js/math/core/guess.js');
  const { waiting } = await import('../js/math/core/waits.js');
  const sum = xs => xs.reduce((n, x) => n + (x.bal ?? 0), 0);
  for (const c of CLIENTS) {
    const p = structuredClone(c.plan),
      cash = (p.accounts ?? []).filter(x => ['checking', 'savings', 'hysa'].includes(x.kind));
    Object.assign(p.a, { owe_total: sum(p.debts ?? []), have_total: sum(cash) });
    for (const x of [...(p.debts ?? []), ...cash]) delete x.bal;
    settle(p);
    assert.ok(!waiting(p).some(w => ['debt', 'cash'].includes(w)) || !(p.debts ?? []).length, c.id);
    const said = JSON.stringify([five(p, new Date(2026, 11, 1)), ratios(p)]);
    assert.doesNotMatch(said, /NaN|undefined|Infinity/, c.id);
  }
});
