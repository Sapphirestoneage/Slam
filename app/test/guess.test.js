// SPDX-License-Identifier: AGPL-3.0-only
// One rough total and the real lines under it (ticket 16): the guess stays the total until the lines fill it, and
// lines over the guess win. For money in, money out, what you owe and the cash you have.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fill, fillSay, listFill, settle } from '../js/math/core/guess.js';
import { spending, takeHome, netWorth, leftOver } from '../js/math/core/picture.js';
import { ladder } from '../js/math/core/flow.js';

const plan = (a = {}, more = {}) => ({
  v: 1,
  a: { ...a },
  st: {},
  debts: [],
  accounts: [],
  done: {},
  log: [],
  ...more,
});

test('the guess stays the total until the lines fill it, then the lines win', () => {
  assert.deepEqual(fill(2500, 1900), { guess: 2500, identified: 1900, rest: 600, over: 0, total: 2500 });
  assert.equal(fillSay(fill(2500, 1900)), '$1,900 identified, $600 not yet accounted for.');
  assert.equal(fill(2500, 2700).total, 2700);
  assert.equal(fillSay(fill(2500, 2700)), '$2,700 identified, $200 over your guess of $2,500. The lines win.');
  assert.equal(fill(undefined, 100), null);
});

test('spending: a rough total alone is enough, and groups draw it down', () => {
  const p = plan({ spend_total: 2500 });
  assert.equal(spending(p).v, 2500);
  Object.assign(p.a, { spend_home: 1400, spend_food: 500 });
  assert.equal(spending(p).v, 2500);
  assert.match(spending(p).how, /\$1,900 identified, \$600 not yet accounted for/);
  p.a.spend_fun = 900;
  assert.equal(spending(p).v, 2800);
  assert.match(spending(p).how, /\$300 over your guess/);
});

test('income: a rough monthly total stands until the pay lines pass it', () => {
  const p = plan({ work: 'job', in_total: 4000 });
  assert.equal(takeHome(p).v, 4000);
  Object.assign(p.a, { pay_every: 'month', pay_amt: 3000 });
  assert.equal(takeHome(p).v, 4000);
  p.a.pay_amt = 4500;
  assert.equal(takeHome(p).v, 4500);
});

test('debts: the part of the guess no line accounts for counts in everything, as one line', () => {
  const p = plan(
    { owe_total: 12000, debts_done: true, accounts_done: true },
    { debts: [{ id: 'a', kind: 'card', bal: 5000, rate: 0.2 }] }
  );
  settle(p);
  assert.equal(listFill(p, 'debts').rest, 7000);
  const rest = p.debts.find(d => d.rough);
  assert.equal(rest.bal, 7000);
  assert.equal(netWorth(p).v, -12000);
  // A new line draws the rest down. Lines over the guess: the rest line goes away and the lines win.
  p.debts.push({ id: 'b', kind: 'car', bal: 6000 });
  settle(p);
  assert.equal(p.debts.find(d => d.rough).bal, 1000);
  p.debts.push({ id: 'c', kind: 'student', bal: 4000 });
  settle(p);
  assert.equal(
    p.debts.some(d => d.rough),
    false
  );
  assert.equal(netWorth(p).v, -15000);
  settle(p);
  assert.equal(p.debts.length, 3, 'settling twice changes nothing');
});

test('cash: guessed cash with no account is cash outside the hub on the ladder', () => {
  const p = plan(
    {
      have_total: 3000,
      accounts_done: true,
      debts_done: true,
      work: 'job',
      pay_every: 'month',
      pay_amt: 4000,
      spend_total: 3000,
    },
    { accounts: [{ id: 'chk', kind: 'checking', bal: 500, role: 'hub' }] }
  );
  settle(p);
  const rest = p.accounts.find(x => x.rough);
  assert.equal(rest.bal, 2500);
  assert.equal(rest.role, undefined);
  const l = ladder(p);
  assert.equal(l.littlee.have, 1000, 'the guessed cash fills little e');
  assert.equal(l.cash, 3000);
  assert.equal(leftOver(p).v, 1000);
});

test('a rough total from before this rule becomes the guess, and taking the guess away removes its line', () => {
  const p = plan(
    { debts_done: true },
    {
      debts: [
        { id: 'x', kind: 'other', bal: 9000, rough: true },
        { id: 'a', kind: 'card', bal: 1000 },
      ],
    }
  );
  settle(p);
  assert.equal(p.a.owe_total, 10000);
  assert.equal(p.debts.find(d => d.rough).bal, 9000);
  p.a.owe_total = null;
  settle(p);
  assert.equal(
    p.debts.some(d => d.rough),
    false
  );
});
