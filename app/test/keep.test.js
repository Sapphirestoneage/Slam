// SPDX-License-Identifier: AGPL-3.0-only
// Between sessions (js/math/keep.js): the money log changes the balances it names and can be taken back; the
// investments statement adds up to what the plan already counts as invested.
import test from 'node:test';
import assert from 'node:assert/strict';
import { places, logMove, unlog, moneyLog, investments, upTo } from '../js/math/keep.js';
import { retirement } from '../js/math/retire.js';
import { snapshot } from '../js/math/outlook.js';

const NOW = new Date('2026-12-12T12:00:00Z');
const plan = () => ({
  a: {
    age: 30,
    work: 'job',
    pay_every: 'two_weeks',
    pay_amt: 1500,
    accounts_done: true,
    debts_done: true,
    spend_home: 1200,
    spend_food: 400,
    spend_move: 100,
    spend_bills: 100,
    spend_fun: 200,
    retire_monthly: 200,
  },
  st: {},
  debts: [
    { id: 'card', kind: 'card', name: 'Visa', bal: 2000, rate: 0.24, min: 60 },
    { id: 'old', kind: 'card', name: 'Old card', bal: 0, status: 'closed' },
  ],
  accounts: [
    { id: 'chk', kind: 'checking', name: 'Checking', bal: 1500 },
    { id: 'sav', kind: 'hysa', name: 'Savings', bal: 500 },
    { id: 'roth', kind: 'roth', name: 'Roth', bal: 6000 },
    { id: 'k', kind: 'k401', name: 'Work plan', bal: 2000 },
  ],
});
const bal = (p, id) => [...p.accounts, ...p.debts].find(x => x.id === id).bal;

test('every open account and debt is a place a move can name; a closed one is not', () => {
  assert.deepEqual(
    places(plan()).map(x => x.id),
    ['chk', 'sav', 'roth', 'k', 'card']
  );
});

test('a logged move changes both ends: pay in, spending out, a transfer, a card payment, a charge', () => {
  const p = plan(),
    log = (amt, from, to) => logMove(p, { amt, from, to, at: '2026-12-10' });
  log(1500, 'in', 'chk');
  assert.equal(bal(p, 'chk'), 3000);
  log(80, 'chk', 'out');
  assert.equal(bal(p, 'chk'), 2920);
  log(200, 'chk', 'sav');
  assert.deepEqual([bal(p, 'chk'), bal(p, 'sav')], [2720, 700]);
  log(300, 'chk', 'card'); // paying the card: checking down, owed down
  assert.deepEqual([bal(p, 'chk'), bal(p, 'card')], [2420, 1700]);
  log(45, 'card', 'out'); // a charge on the card: owed up
  assert.equal(bal(p, 'card'), 1745);
  const l = moneyLog(p, NOW);
  assert.equal(l.rows.length, 5);
  assert.equal(l.rows[0].text, 'Out: $45 from Visa');
  assert.equal(l.rows[2].text, 'Moved: $200 from Checking to Savings');
  assert.equal(l.rows[4].text, 'In: $1,500 to Checking');
  assert.deepEqual([l.in, l.out, l.moved], [1500, 125, 500]);
});

test('taking a move back puts both balances back; a move with no amount or one place is not logged', () => {
  const p = plan();
  logMove(p, { amt: 200, from: 'chk', to: 'sav', at: '2026-12-10' });
  logMove(p, { amt: 300, from: 'chk', to: 'card', at: '2026-12-11' });
  unlog(p, p.flows[1].id);
  unlog(p, p.flows[0].id);
  assert.deepEqual([bal(p, 'chk'), bal(p, 'sav'), bal(p, 'card')], [1500, 500, 2000]);
  assert.equal(p.flows.length, 0);
  logMove(p, { amt: 0, from: 'chk', to: 'sav', at: '2026-12-10' });
  logMove(p, { amt: 50, from: 'chk', to: 'chk', at: '2026-12-10' });
  assert.equal(p.flows.length, 0);
});

test('last month is in the log and not in this month’s totals', () => {
  const p = plan();
  logMove(p, { amt: 100, from: 'in', to: 'chk', at: '2026-11-28' });
  assert.equal(moneyLog(p, NOW).in, 0);
  assert.equal(moneyLog(p, NOW).rows.length, 1);
});

test('the investments statement: only invested accounts, shares add to 1, the total is the plan’s own', () => {
  const p = plan(),
    s = investments(p);
  assert.deepEqual(
    s.rows.map(r => r.id),
    ['roth', 'k']
  );
  assert.equal(s.total, 8000);
  assert.equal(s.total, retirement(p).invested);
  assert.ok(Math.abs(s.rows.reduce((t, r) => t + r.share, 0) - 1) < 1e-9);
  assert.equal(s.going, retirement(p).monthly);
  assert.match(s.how, /^\$8,000 invested\. \$200 a month goes in/);
  assert.equal(investments({ ...p, accounts: p.accounts.slice(0, 2) }), null);
});

test("here's where you're up to: no check-in yet, then what moved since the last one, logged moves included", () => {
  const p = plan();
  p.done = { a: 'done', b: 'later' };
  const first = upTo(p, NOW);
  assert.match(first.step, /^Step \d of 9: /);
  assert.equal(first.done, '1 thing done so far.');
  assert.equal(first.since, null);
  assert.equal(first.due, true);
  assert.match(first.last, /^No check-in yet/);
  p.history = [snapshot(p, new Date('2026-12-02T12:00:00Z'))];
  assert.equal(upTo(p, NOW).since, 'Nothing has moved since Dec 2.');
  assert.equal(upTo(p, NOW).last, 'Last check-in: 10 days ago.');
  assert.equal(upTo(p, NOW).due, false);
  logMove(p, { amt: 300, from: 'chk', to: 'card', at: '2026-12-10' }); // cash down 300, owed down 300: net worth the same
  assert.equal(upTo(p, NOW).since, 'Since Dec 2: what you owe down $300, cash down $300.');
  logMove(p, { amt: 1000, from: 'in', to: 'chk', at: '2026-12-11' });
  assert.equal(upTo(p, NOW).since, 'Since Dec 2: net worth up $1,000, what you owe down $300, cash up $700.');
});
