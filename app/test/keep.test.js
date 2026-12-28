// SPDX-License-Identifier: AGPL-3.0-only
// Between sessions (js/math/money/keep.js): the money log changes the balances it names and can be taken back; the
// investments statement adds up to what the plan already counts as invested.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  places,
  logMove,
  unlog,
  tagEvent,
  events,
  moneyLog,
  investments,
  upTo,
  calendar,
  paydays,
  passes,
  premises,
} from '../js/math/money/keep.js';
import { retirement } from '../js/math/retire/retire.js';
import { snapshot } from '../js/math/plan/outlook.js';
import { pdfRows } from '../js/math/money/pdf.js';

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

test('the cash flow calendar: paydays, home and minimums on their days, the low point, and what is assumed', () => {
  const p = plan();
  p.accounts[0].role = 'hub';
  assert.deepEqual(
    calendar(p, NOW).asks.map(x => x.key),
    ['payday']
  );
  p.a.payday = '2026-12-18';
  const c = calendar(p, NOW);
  assert.equal(c.hub, 'Checking');
  assert.deepEqual(paydays(p, NOW, new Date('2027-01-16T12:00:00Z')), ['2026-12-18', '2027-01-01', '2027-01-15']);
  assert.deepEqual(
    c.rows.map(r => [r.date, r.items.map(i => i.label).join('+')]),
    [
      ['2026-12-15', 'Debt minimums'],
      ['2026-12-18', 'Pay lands'],
      ['2027-01-01', 'Pay lands+Home'],
      ['2027-01-15', 'Pay lands+Debt minimums'],
    ]
  );
  assert.ok(c.rows[0].items[0].assumed, 'the day minimums leave is assumed until told');
  // Two-week pay of $1,500 is $3,250 a month; everything but home is $800 a month: about $26 a day.
  assert.equal(c.daily, Math.round(800 / (365.25 / 12)));
  // Dec 15: 1500 start, 3 days of everyday spending, the $60 minimum.
  assert.equal(c.rows[0].bal, Math.round(1500 - 3 * (800 / (365.25 / 12)) - 60));
  assert.equal(c.low.date, '2026-12-17');
  assert.match(c.line, /^Lowest point: about \$1,30\d around Dec 17\.$/);
  p.a.min_day = '25';
  const d = calendar(p, NOW);
  assert.equal(d.rows.find(r => r.items.some(i => i.label === 'Debt minimums')).date, '2026-12-25');
  assert.ok(!d.rows.flatMap(r => r.items).find(i => i.label === 'Debt minimums').assumed);
  p.accounts[0].bal = 20;
  assert.match(calendar(p, NOW).line, /^Checking dips \$\d+ under \$0 around Dec 17\./);
});

test('a payday in the past rolls forward; twice a month lands on the same two days each month', () => {
  const p = plan();
  p.a.payday = '2026-10-02';
  assert.equal(paydays(p, NOW, new Date('2026-12-31T12:00:00Z'))[0], '2026-12-25');
  p.a.pay_every = 'twice';
  p.a.payday = '2026-12-15';
  assert.deepEqual(paydays(p, NOW, new Date('2027-01-20T12:00:00Z')), ['2026-12-15', '2026-12-30', '2027-01-15']);
  p.a.payday = '2026-12-30'; // a day February does not have: the last day of the month stands in
  assert.deepEqual(paydays(p, new Date('2027-02-01T12:00:00Z'), new Date('2027-02-28T12:00:00Z')), [
    '2027-02-15',
    '2027-02-28',
  ]);
  p.a.pay_every = 'month';
  assert.deepEqual(paydays(p, NOW, new Date('2027-02-28T12:00:00Z')), ['2026-12-30', '2027-01-30', '2027-02-28']);
});

test('budget passes: Gut, then By category, then Actual; the next pass is the first one not done', () => {
  const p = { a: { accounts_done: true, debts_done: true }, st: {}, debts: [], accounts: [] };
  let b = passes(p);
  assert.deepEqual(
    b.rows.map(r => [r.name, r.done]),
    [
      ['Gut', false],
      ['By category', false],
      ['Actual', false],
    ]
  );
  assert.equal(b.at, 0);
  assert.equal(b.line, null);
  p.a.spend_total = 2700;
  p.st.spend_total = 'guess';
  b = passes(p);
  assert.equal(b.at, 1);
  assert.equal(b.rows[1].to, 'q/spend_home?from=plan');
  Object.assign(p.a, { spend_home: 1200, spend_food: 500, spend_move: 216, spend_bills: 300, spend_fun: 500 });
  p.st.spend_home = 'close';
  b = passes(p);
  assert.equal(b.rows[1].value, 2716);
  assert.equal(b.rows[1].sub, '5 of 5 groups filled in, 1 of them close or exact.');
  assert.equal(b.rows[1].to, 'q/spend_food?from=plan'); // the first group that is still a guess
  assert.equal(b.at, 2);
  assert.equal(b.rows[2].to, 'actual');
  assert.equal(b.line, 'Your gut said $2,700. By category it comes to $2,716.');
  delete p.a.spend_total; // the gut number was skipped: with the groups in, it is not asked for again
  assert.equal(passes(p).at, 2);
});

test('rows from a PDF statement: a line that starts with a date and ends with an amount', () => {
  const line = (y, ...parts) => parts.map(([x, str]) => ({ str, x, y, w: 10 }));
  const pages = [
    [
      ...line(700, [50, 'Statement period 11/01/2026 to 11/30/2026']),
      ...line(650, [50, 'Date'], [120, 'Description'], [400, 'Amount']),
      ...line(630, [400, '5.75'], [50, '11/03'], [120, 'COFFEE SHOP #12 NEW YORK NY']), // pieces out of order
      ...line(610, [50, '11/05'], [90, '11/06'], [120, 'GROCERY MART'], [400, '$1,084.20']),
      ...line(590, [50, '11/15'], [120, 'PAYMENT THANK YOU'], [400, '-250.00']),
      ...line(570, [50, '11/20/26'], [120, 'REFUND SHOE STORE'], [400, '40.00 CR']),
      ...line(550, [50, '11/28'], [120, 'RENT'], [400, '1,500.00'], [470, '2,310.44']), // a running balance at the end
      ...line(530, [50, 'Total fees this period'], [400, '0.00']),
    ],
  ];
  assert.deepEqual(pdfRows(pages, 2020), [
    { date: '2026-11-03', description: 'COFFEE SHOP #12 NEW YORK NY', amount: 5.75 },
    { date: '2026-11-05', description: 'GROCERY MART', amount: 1084.2 },
    { date: '2026-11-15', description: 'PAYMENT THANK YOU', amount: -250 },
    { date: '2026-11-20', description: 'REFUND SHOE STORE', amount: -40 },
    { date: '2026-11-28', description: 'RENT', amount: 1500 },
  ]);
  assert.deepEqual(pdfRows([line(10, [5, 'Nothing here'])]), []);
});

test('Still true? Monthly premises at a check-in; the long list and the limits once the year has turned', () => {
  const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
  const p = plan();
  Object.assign(p.a, { work: ['job'], home: 'rent', couple: 'no', filing: 'single', will: 'no' });
  p.started = '2026-10-01T10:00:00Z';
  p.when = { work: '2026-12-01', home: '2026-10-01', couple: '2026-10-01', filing: '2026-10-01' };
  const dec = premises(p, data, NOW);
  assert.equal(dec.yearly, false);
  assert.equal(dec.limits, null);
  // Work was confirmed 11 days ago, so it is not asked again. Filing and the will wait for the yearly review.
  assert.deepEqual(
    dec.rows.map(r => r.key),
    ['couple', 'pay_every', 'home']
  );
  assert.equal(dec.rows.find(r => r.key === 'home').said, 'I rent');
  const jan = premises(p, data, new Date('2027-01-10T12:00:00Z'));
  assert.equal(jan.yearly, true);
  assert.ok(jan.rows.some(r => r.key === 'filing') && jan.rows.some(r => r.key === 'will'));
  assert.match(
    jan.limits,
    /^The latest limits the app has are for 2026: \$24,500 into a 401\(k\), \$7,500 into an IRA/
  );
  p.yearly = '2027';
  assert.equal(premises(p, data, new Date('2027-01-10T12:00:00Z')).yearly, false);
});

test('several moves under one event: one total, money back comes off, a transfer costs nothing, balances stay (BL.16)', () => {
  const p = {
      a: {},
      st: {},
      debts: [],
      accounts: [
        { id: 'chk', kind: 'checking', bal: 1000 },
        { id: 'sav', kind: 'savings', bal: 0 },
      ],
    },
    move = (id, at, amt, from, to) => ({ id, at, amt, from, to });
  p.flows = [
    move('a', '2026-11-30', 60, 'chk', 'out'), // train
    move('b', '2026-12-01', 85.5, 'chk', 'out'), // food
    move('c', '2026-12-02', 40, 'in', 'chk'), // a friend's share
    move('d', '2026-12-02', 200, 'chk', 'sav'),
    move('e', '2026-12-03', 25, 'chk', 'out'), // not part of it
  ];
  assert.deepEqual(events(p), []);
  tagEvent(p, ['a', 'b', 'c', 'd'], '  Day trip  ');
  // 60 + 85.50 = 145.50 out, 40 back: 105.50, across two months.
  const [e, ...more] = events(p);
  assert.equal(more.length, 0);
  assert.deepEqual([e.name, e.n, e.total], ['Day trip', 4, 105.5]);
  assert.match(e.when, /Nov.* to .*Dec/);
  assert.match(e.how, /between your own places is not a cost/);
  assert.equal(p.accounts[0].bal, 1000, 'a tag never moves money');
  tagEvent(p, ['a', 'b', 'c', 'd'], '');
  assert.deepEqual(events(p), []);
  assert.ok(!('ev' in p.flows[0]));
});
