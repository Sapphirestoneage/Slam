// SPDX-License-Identifier: AGPL-3.0-only
// Learning from bank files: a bank file and a card file (made up, in test/files) sort into the five spending
// groups, each upload adds months to what the plan knows, repeating bills and the paycheck are read, and the plan
// is offered the real numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  sortOut,
  outAsMinus,
  groupOf,
  placeOf,
  remember,
  learned,
  repeatsOf,
  versus,
  GROUPS,
} from '../js/math/actual.js';
import { RULES } from '../js/math/rules.js';
import { parseCsv, guessMap, toTransactions } from '../../js/import/csv.js';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const { words } = JSON.parse(read('../data/places.json'));
const rowsOf = f => {
  const table = parseCsv(read(f));
  return outAsMinus(toTransactions(table, guessMap(table[0])));
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.006, `${a} vs ${b}`);
const BANK = rowsOf('./files/bank.csv'),
  CARD = rowsOf('./files/card.csv');
// The same rows in a later month, a little changed, for "more months teach more".
const inMonth = (rows, ym, times = 1) =>
  rows.map(r => ({
    ...r,
    date: r.date.replace('2026-10', ym),
    amount: /TRADER|WHOLE/.test(r.description) ? r.amount * times : r.amount,
  }));
const plan = (more = {}) => ({
  a: {
    pay_every: 'month',
    pay_amt: 5000,
    spend_home: 1600,
    spend_food: 500,
    spend_move: 150,
    spend_bills: 250,
    spend_fun: 400,
    ...more,
  },
  st: {},
});
const taught = (p, ...uploads) => {
  for (const rows of uploads) remember(p, sortOut(rows, words, p.places ?? {}));
  return p;
};

test('places.json is exactly what the reference file gives', () => {
  const tool = createRequire(import.meta.url)('../../tools/app_reference.cjs');
  const made = tool.places(JSON.parse(read('../../data/reference-2026.json')));
  assert.deepEqual(JSON.parse(read('../data/places.json')), made);
  const groups = new Set(words.map(w => w[1]));
  for (const g of groups) assert.ok(['pay', 'transfer', 'debt'].includes(g) || GROUPS.some(x => x[0] === g), g);
});

test('a description lands in its group by its words; the longer name is tried first', () => {
  assert.equal(groupOf('TRADER JOE S #552 NEW YORK NY', words), 'spend_food');
  assert.equal(groupOf('UBER EATS PENDING', words), 'spend_food');
  assert.equal(groupOf('UBER TRIP HELP.UBER.COM', words), 'spend_move');
  assert.equal(groupOf('CON EDISON BILL PAYMENT', words), 'spend_home');
  assert.equal(groupOf('ACME CORP PAYROLL', words), 'pay');
  assert.equal(groupOf('NELNET STUDENT LN PAYMENT', words), 'debt');
  assert.equal(groupOf('SOME SHOP NOBODY KNOWS', words), 'spend_fun');
  // A word matches a whole word or the start of one, never the middle: "bar" is not in "embark".
  assert.equal(groupOf('EMBARK VETERINARY', words), 'spend_fun');
});

test('a place keeps one name from month to month', () => {
  assert.equal(placeOf('TRADER JOE S #552 NEW YORK NY'), placeOf('Trader Joe s #119  New York NY'));
  assert.equal(placeOf('MTA*NYCT PAYGO 10/04'), placeOf('MTA*NYCT PAYGO 11/21'));
});

test('a bank file: the month by group, with pay, transfers and debt payments left out of spending', () => {
  const s = sortOut(BANK, words),
    m = s.byMonth['2026-10'];
  assert.deepEqual(Object.keys(s.byMonth), ['2026-10']);
  assert.equal(s.count, 16);
  assert.equal(m.days, 30);
  near(m.g.spend_home, 1600 + 96.4);
  near(m.g.spend_food, 84.12 + 31.8 + 91.3 + 6.5);
  near(m.g.spend_move, 34);
  near(m.g.spend_bills, 17.99 + 70);
  near(m.g.spend_fun, 148 + 52.19);
  near(m.left, 420 + 300 + 210);
  near(m.debt, 420 + 210);
  near(m.pay, 5200);
  assert.equal(s.places[0].name, 'rent payment oak property ma');
  // Two paychecks, 14 days apart.
  assert.deepEqual(s.pay, { amount: 2600, every: 'two_weeks', seen: 2 });
  // One month cannot show what repeats.
  assert.deepEqual(repeatsOf(s.seen), []);
});

test('a card file writes spending as a plus: it is turned around, and the payment is left out', () => {
  assert.equal(CARD.filter(r => r.amount < 0).length, 5);
  const m = sortOut(CARD, words).byMonth['2026-10'];
  near(m.g.spend_food, 62.4 + 14.35);
  near(m.g.spend_fun, 79.9);
  near(m.left, 0);
});

test('the person moves a place and the totals follow', () => {
  const mine = { [placeOf('TICKETMASTER 800-653-8000')]: 'skip', [placeOf('AMAZON MKTPL*2X81K')]: 'spend_home' };
  const m = sortOut(BANK, words, mine).byMonth['2026-10'];
  near(m.g.spend_fun, 0);
  near(m.g.spend_home, 1696.4 + 52.19);
  near(m.left, 930 + 148);
});

test('each upload adds to what the plan knows, and a month added again takes the place of the old one', () => {
  const p = taught(plan(), [...BANK, ...CARD]);
  let k = learned(p);
  assert.equal(k.months, 1);
  assert.equal(k.sure, 'close');
  near(k.groups.spend_food, ((213.72 + 76.75) / 30) * 30.44);
  assert.ok(k.next.some(n => /more months/.test(n)) && k.next.some(n => /which bills repeat/.test(n)));
  // November and December arrive later, in their own upload.
  taught(p, [...inMonth(BANK, '2026-11', 2), ...inMonth(CARD, '2026-11', 2)], inMonth(BANK, '2026-12'));
  k = learned(p);
  assert.equal(k.months, 3);
  assert.deepEqual([k.from, k.to], ['2026-10', '2026-12']);
  assert.equal(k.sure, 'exact');
  assert.equal(k.trend.length, 3);
  assert.ok(k.trend[1].total > k.trend[0].total);
  assert.ok(!k.next.some(n => /more months/.test(n)));
  assert.ok(k.next.some(n => /full year/.test(n)));
  // October again, with the card left out: that month is replaced, the others stay.
  const before = p.months['2026-11'];
  taught(p, BANK);
  assert.deepEqual(p.months['2026-11'], before);
  near(p.months['2026-10'].g.spend_food, 213.72);
  assert.equal(learned({ a: {} }), null);
});

test('bills that repeat are found once two months are in, even from separate uploads', () => {
  // One month at a time, the way a monthly check-in goes.
  const p = taught(plan(), BANK, inMonth(BANK, '2026-11', 2)),
    k = learned(p),
    names = k.repeats.map(r => r.name);
  assert.ok(names.includes('rent payment oak property ma') && names.includes('netflix.com'));
  // Groceries doubled in November, so they do not count as a bill that repeats. Pay and transfers never do.
  assert.ok(!names.some(n => n.startsWith('trader joe')));
  assert.ok(!names.some(n => /payroll|zelle|nelnet|chase credit/.test(n)));
  assert.equal(k.repeats[0].amount, 1600);
  near(
    k.repeatTotal,
    k.repeats.reduce((n, r) => n + r.amount, 0)
  );
  // A month added again replaces what was kept for it, places too.
  taught(p, CARD);
  assert.deepEqual(Object.keys(p.seen['rent payment oak property ma'].m), ['2026-11']);
  assert.ok(!JSON.stringify(p).includes('#552'));
});

test('the plan is offered the real numbers where they differ, and the paycheck', () => {
  const p = taught(plan(), [...BANK, ...CARD]),
    k = learned(p),
    ids = k.offers.map(o => o.id);
  // Food: about 295 seen against 500 planned. Home: 1,721 against 1,600 is within 10%, so no offer.
  assert.ok(ids.includes('spend_food') && ids.includes('spend_move') && ids.includes('spend_bills'));
  assert.ok(!ids.includes('spend_home'));
  const food = k.offers.find(o => o.id === 'spend_food');
  assert.deepEqual(food.set, { spend_food: 290 });
  assert.match(food.line, /Food: your files say \$290 a month\. Your plan says \$500\./);
  // The plan says 5,000 once a month; the files show 2,600 every two weeks.
  const pay = k.offers.find(o => o.id === 'pay');
  assert.deepEqual(pay.set, { pay_amt: 2600, pay_every: 'two_weeks' });
  assert.match(pay.line, /\$2,600 every two weeks/);
  // Once the plan matches, the offers are gone.
  Object.assign(p.a, ...k.offers.map(o => o.set));
  assert.deepEqual(learned(p).offers, []);
  assert.ok(RULES.offerGap > 0);
});

test('versus sets the plan next to an average month', () => {
  const p = taught(plan({ yearly: 1200 }), BANK),
    v = versus(p);
  assert.deepEqual(
    v.rows.map(r => r.plan),
    [1600, 500, 150, 250, 400]
  );
  assert.equal(v.plan, 3000);
  near(v.actual, ((1696.4 + 213.72 + 34 + 87.99 + 200.19) / 30) * 30.44);
  assert.equal(v.when, 'Oct 2026');
  assert.match(v.how, /16 rows over 30 days in 1 month/);
  assert.match(v.how, /yearly things/);
  assert.equal(versus(plan()), null);
  assert.equal(sortOut([], words), null);
});
