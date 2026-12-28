// SPDX-License-Identifier: AGPL-3.0-only
// Learning from bank files: a bank file and a card file (made up, in test/files) sort into the five spending
// groups, each upload adds months to what the plan knows, repeating bills and the paycheck are read, and the plan
// is offered the real numbers.
import test from 'node:test';
import { forAccount, withDevice } from '../js/math/core/device.js';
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
} from '../js/math/money/actual.js';
import { RULES } from '../js/math/core/rules.js';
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

test('a refund from a place the plan knows comes off its group; other money coming in is left out', () => {
  const rows = [
    { date: '2026-10-03', description: 'TRADER JOES #552', amount: -120 },
    { date: '2026-10-09', description: 'TRADER JOES #552 REFUND', amount: 20 },
    { date: '2026-10-12', description: 'ZELLE FROM SAM R', amount: 300 },
    { date: '2026-10-20', description: 'NETFLIX.COM', amount: -18 },
  ];
  const got = sortOut(rows, words),
    m = got.byMonth['2026-10'];
  assert.equal(groupOf('TRADER JOES', words), 'spend_food');
  assert.equal(m.g.spend_food, 100, 'the $20 back comes off Food');
  assert.equal(m.g.spend_fun, 0, 'a deposit from a name the plan cannot place lowers nothing');
  assert.equal(got.seen['trader joes'].m['2026-10'], 100);
  // A refund bigger than the month's spending in that group stops at nothing, not below it.
  const back = sortOut([{ date: '2026-11-02', description: 'TRADER JOES REFUND', amount: 50 }, rows[3]], words);
  assert.equal(back.byMonth['2026-11'] ?? back.byMonth['2026-10'], back.byMonth['2026-11']);
  assert.equal(back.byMonth['2026-11'].g.spend_food, 0);
});

test('a full year of files finds the once-a-year costs, offers them, and keeps them out of the average month', () => {
  const rows = [];
  for (let mo = 1; mo <= 12; mo += 1) {
    const ym = `2026-${String(mo).padStart(2, '0')}`;
    rows.push({ date: `${ym}-01`, description: 'RENT PAYMENT', amount: -1500 });
    rows.push({ date: `${ym}-10`, description: 'TRADER JOES', amount: -400 });
    rows.push({ date: `${ym}-28`, description: 'NETFLIX.COM', amount: -18 });
  }
  rows.push({ date: '2026-03-15', description: 'GEICO AUTO INSURANCE', amount: -1200 });
  rows.push({ date: '2026-08-04', description: 'DELTA AIR LINES', amount: -600 });
  const p = { a: { spend_home: 1500, spend_food: 400, spend_move: 0, spend_bills: 20, spend_fun: 0, yearly: 500 } };
  const some = remember(
    { a: p.a },
    sortOut(
      rows.filter(r => r.date < '2026-07'),
      words
    )
  );
  assert.equal(learned(some).yearly, null, 'six months is not a year');
  remember(p, sortOut(rows, words));
  const know = learned(p),
    names = know.yearly.places.map(x => x.name);
  assert.ok(names.some(n => n.includes('geico')) && names.some(n => n.includes('delta')), names.join());
  assert.ok(!names.some(n => n.includes('netflix') || n.includes('rent')), 'a monthly bill is not a yearly cost');
  assert.ok(Math.abs(know.yearly.year - 1800) < 20, `about $1,800 a year, got ${know.yearly.year}`);
  // The insurance is not also in the average month of its group, and the total still holds all of it.
  const month = rows.reduce((n, r) => n - r.amount, 0) / 12;
  assert.ok(Math.abs(know.total - month) < 25, `${know.total} vs ${month}`);
  assert.ok(know.groups.spend_move < 20, 'getting around no longer carries the insurance');
  const offer = know.offers.find(o => o.id === 'yearly');
  assert.deepEqual(offer.set, { yearly: 1800 });
  assert.match(offer.line, /^Once-a-year costs: your files show \$1,800 a year \(geico/);
  const row = versus(p).rows.at(-1);
  assert.deepEqual([row.k, row.label, row.plan], ['yearly', 'Once-a-year costs', 41.67]);
  near(row.actual, know.yearly.year / 12);
});

test('the names of places stay on the device unless the person shares them', () => {
  const p = {
    a: { spend_food: 400 },
    months: { '2026-10': { g: {}, days: 31 } },
    seen: { 'dr patel': { g: 'spend_bills', m: { '2026-10': 180 } } },
    places: { 'dr patel': 'spend_bills' },
    joy: { spend_food: 4, 'place:dr patel': 2 },
    curve: { spend_food: 'survival', 'place:dr patel': 'past' },
    paySeen: { amount: 2600, every: 'two_weeks' },
  };
  const saved = forAccount(p);
  assert.ok(!JSON.stringify(saved).includes('patel'), 'no place name leaves the device');
  assert.deepEqual(saved.months, p.months, 'the totals are saved as before');
  assert.deepEqual(saved.joy, { spend_food: 4 });
  assert.deepEqual(saved.curve, { spend_food: 'survival' });
  assert.deepEqual(saved.paySeen, p.paySeen);
  assert.ok(p.seen && p.places, 'the device copy is untouched');
  // Coming back from the account, this device's names are put back.
  assert.deepEqual(withDevice(saved, p), p);
  // A device that never had the files gets what was saved, nothing more.
  assert.deepEqual(withDevice(saved, {}), saved);
  // With sharing on, everything is saved, and the saved names win over the device's.
  const open = { ...p, sharePlaces: true };
  assert.equal(forAccount(open), open);
  assert.deepEqual(withDevice(open, { seen: { other: {} } }).seen, p.seen);
});

test('a mortgage, a student loan servicer and a transit pass do not land in Fun', () => {
  const g = d => groupOf(d, words);
  assert.equal(g('PENNYMAC LOAN SERVICES'), 'spend_home');
  assert.equal(g('ROCKET MORTGAGE LOAN PAYMENT'), 'spend_home');
  assert.equal(g('DEPT EDUCATION STUDENT LN'), 'debt');
  assert.equal(g('EDFINANCIAL SVCS'), 'debt');
  assert.equal(g('SEPTA KEY PASS'), 'spend_move');
  assert.equal(g('CAPITAL TRANSIT MONTHLY PASS'), 'spend_move');
});
