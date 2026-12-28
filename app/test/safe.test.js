// SPDX-License-Identifier: AGPL-3.0-only
// Safe to spend (Eli, answer to 682): what is left in each category this month, the one number on the plan page,
// what going over does, and covering it from another category. Worked by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { safeToSpend, spentThisMonth, coverFrom, daysLater, nextGoal, freeToSpend } from '../js/math/today/safe.js';
import { fourNumbers } from '../js/math/today/today.js';
import { logMove, moneyLog, spendFrom } from '../js/math/money/keep.js';
import { sortOut } from '../js/math/money/actual.js';
import { leftOver, val } from '../js/math/core/picture.js';

const { words } = JSON.parse(readFileSync(new URL('../data/places.json', import.meta.url), 'utf8'));
// The 12th of a 31-day month: 19 days to go. The 19th: 12 days to go.
const DEC12 = new Date('2026-12-12T12:00:00Z'),
  DEC19 = new Date('2026-12-19T12:00:00Z');
// $4,000 comes in. Home $1,500, food $520, getting around $150, bills $250, fun and everything else $640: $3,060
// goes out, and the $940 left over is what the plan sets aside.
const plan = () => ({
  v: 1,
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    pay_every: 'month',
    pay_amt: 4000,
    spend_home: 1500,
    spend_food: 520,
    spend_move: 150,
    spend_bills: 250,
    spend_fun: 640,
    debts_done: true,
    accounts_done: true,
  },
  st: {},
  accounts: [{ id: 'chk', kind: 'checking', bal: 5000 }],
  debts: [],
  done: {},
  log: [],
});
const spend = (p, g, amt, at = '2026-12-10') => logMove(p, { amt, from: 'chk', to: 'out', at, g });
const row = (s, k) => s.rows.find(r => r.k === k);

test('safe to spend: the full amount before anything is logged, then what is left with the days to go', () => {
  const p = plan();
  assert.equal(leftOver(p).v, 940);
  // $4,000 - $2,170 needs - $250 bills - $0 debt payments - $940 the plan sets aside = $640 for wants.
  assert.equal(freeToSpend(p).v, 640);
  let s = safeToSpend(p, DEC12);
  assert.equal(s.value, '$640');
  assert.equal(s.sub, 'Nothing logged yet this month. 19 days to go');
  assert.deepEqual(
    s.rows.map(r => r.line),
    [
      'Home: $1,500 left of $1,500',
      'Food: $520 left of $520',
      'Getting around: $150 left of $150',
      'Bills and subscriptions: $250 left of $250',
      'Fun and everything else: $640 left of $640',
    ]
  );
  assert.equal(s.holds, true);
  // $340 on food and $230 on fun: "Food: $180 left of $520", and $640 - $230 = $410 safe to spend.
  spend(p, 'spend_food', 340);
  spend(p, 'spend_fun', 230);
  s = safeToSpend(p, DEC19);
  assert.equal(row(s, 'spend_food').line, 'Food: $180 left of $520');
  assert.equal(s.value, '$410 left of $640');
  assert.equal(s.sub, '12 days to go');
  // Inside every category: the dates hold, and the screen says so.
  assert.equal(s.holds, true);
  assert.equal(s.holdLine, 'You are inside every category, so the dates on your plan hold.');
  assert.match(s.how, /\$640 - \$230 = \$410\. From the spending in your money log\./);
  // The tile on the plan page shows the same number.
  const tile = fourNumbers(p, DEC19)[0];
  assert.equal(tile.label, 'Safe to spend this month');
  assert.equal(tile.value, '$410 left of $640');
  assert.equal(tile.sub, '12 days to go');
  assert.match(tile.how, /This is for wants: fun and everything else\./);
  // Nothing here changes how much the plan sets aside.
  assert.equal(leftOver(p).v, 940);
  // The last day of the month, and a spend with no category (it counts as fun and everything else).
  logMove(p, { amt: 10, from: 'chk', to: 'out', at: '2026-12-11' });
  s = safeToSpend(p, new Date('2026-12-31T12:00:00Z'));
  assert.equal(s.value, '$400 left of $640');
  assert.equal(s.sub, 'Last day of the month');
  // Last month's spending is not this month's.
  assert.equal(safeToSpend(p, new Date('2027-01-05T12:00:00Z')).value, '$640');
  // A rough total for spending cannot be split: no categories, and left over stands in on the tile.
  const rough = plan();
  delete rough.a.spend_fun;
  assert.equal(safeToSpend(rough, DEC12), null);
  assert.equal(fourNumbers(rough, DEC12)[0].label, 'Left over each month');
});

test('going over: which date moves and by how much, and covering it from another category so nothing moves', () => {
  const p = plan();
  spend(p, 'spend_food', 620);
  spend(p, 'spend_fun', 230);
  let s = safeToSpend(p, DEC19);
  const food = row(s, 'spend_food'),
    goal = nextGoal(p, DEC19);
  // Food is $100 past its $520. The plan sets aside $940 a month, so $100 is 100 / 940 x 30.44 = 3 days of it.
  assert.equal(food.line, 'Food: $100 over $520');
  assert.deepEqual(daysLater(100, 940), { days: 3, words: 'about 3 days' });
  assert.ok(goal?.label);
  assert.ok(
    food.route.startsWith(`Recalculating route. If nothing else changes, ${goal.label} moves about 3 days later`)
  );
  assert.match(food.route, /\$100 is about 3 days of the \$940 a month your plan sets aside\./);
  assert.match(food.route, /Cover it from another category and nothing moves\.$/);
  // No blame words, no verdict words.
  assert.doesNotMatch(food.route + s.holdLine, /mistake|overspen|blew|bad|fail|wrong/i);
  assert.equal(s.holds, false);
  assert.equal(s.holdLine, 'Food went past its amount this month. Cover it and the dates on your plan hold.');
  // The one number already counts it: $640 - $230 on fun - $100 that food went over = $310.
  assert.equal(s.value, '$310 left of $640');
  // The offers: the categories a person can choose to spend less in, the one with the most room first. Never home
  // or bills, which are owed whatever happens.
  assert.deepEqual(
    food.covers.map(c => c.label),
    ['Cover $100 from Fun and everything else ($410 left)', 'Cover $100 from Getting around ($150 left)']
  );
  // Cover it from fun: for this month food has $620 and fun $540. Nothing is over, so the dates hold.
  coverFrom(p, food.covers[0], DEC19);
  s = safeToSpend(p, DEC19);
  assert.equal(row(s, 'spend_food').line, 'Food: $0 left of $620');
  assert.equal(row(s, 'spend_fun').line, 'Fun and everything else: $310 left of $540');
  assert.equal(s.value, '$310 left of $640');
  assert.equal(s.holds, true);
  assert.match(s.how, /\$100 moved to cover another category/);
  // The plan's own amounts, and what it sets aside, are as they were. Next month starts clean.
  assert.equal(val(p, 'spend_food'), 520);
  assert.equal(leftOver(p).v, 940);
  assert.equal(row(safeToSpend(p, new Date('2027-01-05T12:00:00Z')), 'spend_food').line, 'Food: $520 left of $520');
  // Covered from getting around instead, the money for wants is not touched: $640 - $230 = $410.
  const q = plan();
  spend(q, 'spend_food', 620);
  spend(q, 'spend_fun', 230);
  coverFrom(q, row(safeToSpend(q, DEC19), 'spend_food').covers[1], DEC19);
  assert.equal(safeToSpend(q, DEC19).value, '$410 left of $640');
  assert.equal(row(safeToSpend(q, DEC19), 'spend_move').line, 'Getting around: $50 left of $50');
});

test('going over by more than there is room for, and with nothing set aside', () => {
  // Fun is $700 past its $640 and the others have $670 of room between them: a cover takes what a category has.
  const p = plan();
  spend(p, 'spend_fun', 1340);
  let s = safeToSpend(p, DEC19);
  assert.equal(s.value, '$0 left of $640');
  assert.equal(s.sub, '12 days to go. $700 past it: recalculating route');
  assert.deepEqual(
    row(s, 'spend_fun').covers.map(c => [c.from, c.amt]),
    [
      ['spend_food', 520],
      ['spend_move', 150],
    ]
  );
  // $700 over with $940 a month set aside: 700 / 940 x 30.44 = 23 days, said as weeks.
  assert.deepEqual(daysLater(700, 940), { days: 23, words: 'about 3 weeks' });
  assert.deepEqual(daysLater(60, 380), { days: 5, words: 'about 5 days' });
  assert.equal(daysLater(1000, 380).words, 'about 3 months');
  assert.equal(daysLater(0, 380), null);
  // A month with nothing set aside: the extra comes out of cash, said plainly.
  const tight = plan();
  tight.a.pay_amt = 3060;
  assert.equal(leftOver(tight).v, 0);
  spend(tight, 'spend_move', 190);
  s = safeToSpend(tight, DEC19);
  assert.match(row(s, 'spend_move').route, /^Recalculating route\. Nothing is set aside this month, so the \$40 comes/);
});

test('spending from a bank file and from the log: a dollar is counted once', () => {
  // The file for December reaches the 9th. What was logged up to the 9th is already in it; the 10th is added.
  const rows = [
    { date: '2026-12-03', description: 'WHOLE FOODS MARKET', amount: -120 },
    { date: '2026-12-09', description: 'TRADER JOES', amount: -80 },
  ];
  const got = sortOut(rows, words);
  assert.equal(got.byMonth['2026-12'].to, '2026-12-09');
  assert.equal(got.byMonth['2026-12'].g.spend_food, 200);
  const p = plan();
  p.months = got.byMonth;
  spend(p, 'spend_food', 50, '2026-12-05');
  spend(p, 'spend_food', 30, '2026-12-10');
  const spent = spentThisMonth(p, DEC12);
  assert.equal(spent.g.spend_food, 230);
  assert.equal(spent.fromFile, true);
  const s = safeToSpend(p, DEC12);
  assert.equal(row(s, 'spend_food').line, 'Food: $290 left of $520');
  assert.match(s.how, /Your files cover this month up to 2026-12-09; spending logged after that day is added\./);
});

test('the money log: money that went out carries what it was for', () => {
  const p = plan();
  spend(p, 'spend_food', 40);
  assert.equal(p.flows[0].g, 'spend_food');
  assert.equal(p.accounts[0].bal, 4960);
  assert.equal(moneyLog(p, DEC12).rows[0].text, 'Out: $40 from Checking, food');
  // "Log a spend" opens the log with the hub picked, else a checking account; with neither, nothing is picked.
  assert.equal(spendFrom(p), 'chk');
  assert.equal(
    spendFrom({
      ...p,
      accounts: [
        { id: 's', kind: 'savings', bal: 5 },
        { id: 'h', kind: 'savings', role: 'hub' },
      ],
    }),
    'h'
  );
  assert.equal(spendFrom({ ...p, accounts: [{ id: 's', kind: 'savings', bal: 5 }] }), null);
  // The tile on the plan page carries the button.
  assert.equal(fourNumbers(p, DEC12)[0].log, true);
  // Money coming in, or moved between places, has no category.
  logMove(p, { amt: 100, from: 'in', to: 'chk', at: '2026-12-10', g: 'spend_food' });
  assert.equal('g' in p.flows[0], false);
});

// Six months off from Dec 2026, with no pay. $3,060 goes out: $2,170 needs, $250 bills, $640 for wants. 6 x 3,060 =
// $18,360 is what the time off takes.
const away = (bal, more = {}) => {
  const p = plan();
  Object.assign(p.a, more);
  p.accounts[0].bal = bal;
  p.stretches = [{ id: 's', sim: 'break', title: 'Time off', x: { who: 'me', months: 6, back: 0 }, start: '2026-12' }];
  return p;
};
test('no pay, and savings carry the whole time off: the wants money is what the plan has for it', () => {
  // $20,000 is more than $18,360, so $3,060 a month comes from savings: 0 + 3,060 - 2,170 - 250 = $640.
  const p = away(20000),
    f = freeToSpend(p, DEC12);
  assert.equal(f.v, 640);
  assert.equal(f.why, null);
  assert.match(f.how, /^No pay comes in until Jun 2027\. \$0 came in \+ \$3,060 from your savings - \$2,170/);
  assert.match(f.how, /Cash and investments carry it to Jun 2027\.$/);
  assert.equal(fourNumbers(p, DEC12)[0].sub, 'No pay comes in until Jun 2027');
});

test('no pay, and savings end before pay is back: needs come first, nothing is safe to spend, and the line says why', () => {
  // $16,200 is $2,160 short of $18,360. It is $2,700 a month, which covers the $2,420 of needs and bills with $280 over.
  // That $280 used to be safe to spend. It stays in savings: 0 + 2,420 - 2,170 - 250 = $0.
  const p = away(16200),
    f = freeToSpend(p, DEC12),
    tile = fourNumbers(p, DEC12)[0],
    why = 'No pay comes in until Jun 2027, and what you have saved does not last until then: needs come first';
  assert.equal(f.v, 0);
  assert.equal(f.why, why);
  assert.match(f.how, /The months to Jun 2027 take \$18,360 past what comes in, and you have \$16,200 in cash/);
  assert.deepEqual([tile.value, tile.sub, tile.tone], ['$0', why, 'warn']);
  // The wants line of the month says the same, and the needs keep their amounts. $30 on fun is $30 past it.
  let s = safeToSpend(p, DEC12);
  assert.equal(row(s, 'spend_fun').line, 'Fun and everything else: $0 left of $0');
  assert.equal(row(s, 'spend_food').line, 'Food: $520 left of $520');
  spend(p, 'spend_fun', 30);
  s = safeToSpend(p, DEC12);
  assert.deepEqual([s.left, s.past, row(s, 'spend_fun').over], [0, 30, 30]);
  assert.match(row(s, 'spend_fun').route, /Nothing is set aside this month, so the \$30 comes out of your cash/);
  // Not even the needs are covered by $5,000: still nothing, and never less than nothing.
  assert.equal(freeToSpend(away(5000), DEC12).v, 0);
});

test('one of two pays stopped and savings end first: wants get what the other pay leaves after needs, nothing from savings', () => {
  // The other pay is $2,500: 3,060 - 2,500 = $560 a month is missing, 6 x 560 = $3,360, and there is $1,000.
  // 2,500 - 2,170 - 250 = $80 is left for wants. With $3,360 or more in savings it is 2,500 + 560 - 2,420 = $640.
  const two = { couple: 'yes', p_age: 30, p_work: 'job', p_pay_every: 'month', p_pay_amt: 2500 };
  assert.equal(freeToSpend(away(1000, two), DEC12).v, 80);
  assert.match(freeToSpend(away(1000, two), DEC12).why, /^Only \$2,500 a month comes in until Jun 2027, and what you/);
  assert.equal(freeToSpend(away(3360, two), DEC12).v, 640);
});
