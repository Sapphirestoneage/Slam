// SPDX-License-Identifier: AGPL-3.0-only
// Plan versus what happened: a bank file and a card file (made up, in test/files) sort into the five spending
// groups, transfers and debt payments stay out, and the person's own choice for a place wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { sortOut, outAsMinus, groupOf, placeOf, versus, GROUPS } from '../js/math/actual.js';
import { parseCsv, guessMap, toTransactions } from '../../js/import/csv.js';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const { words } = JSON.parse(read('../data/places.json'));
const rowsOf = f => {
  const table = parseCsv(read(f));
  return outAsMinus(toTransactions(table, guessMap(table[0])));
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} vs ${b}`);

test('places.json is exactly what the reference file gives', () => {
  const tool = createRequire(import.meta.url)('../../tools/app_reference.cjs');
  const made = tool.places(JSON.parse(read('../../data/reference-2026.json')));
  assert.deepEqual(JSON.parse(read('../data/places.json')), made);
  const groups = new Set(words.map(w => w[1]));
  for (const g of groups) assert.ok(g === 'skip' || GROUPS.some(x => x[0] === g), g);
});

test('a description lands in its group by its words; the longer name is tried first', () => {
  assert.equal(groupOf('TRADER JOE S #552 NEW YORK NY', words), 'spend_food');
  assert.equal(groupOf('UBER EATS PENDING', words), 'spend_food');
  assert.equal(groupOf('UBER TRIP HELP.UBER.COM', words), 'spend_move');
  assert.equal(groupOf('CON EDISON BILL PAYMENT', words), 'spend_home');
  assert.equal(groupOf('ACME CORP PAYROLL', words), 'skip');
  assert.equal(groupOf('NELNET STUDENT LN PAYMENT', words), 'skip');
  assert.equal(groupOf('SOME SHOP NOBODY KNOWS', words), 'spend_fun');
  // A word matches a whole word or the start of one, never the middle: "bar" is not in "embark".
  assert.equal(groupOf('EMBARK VETERINARY', words), 'spend_fun');
});

test('a place keeps one name from month to month', () => {
  assert.equal(placeOf('TRADER JOE S #552 NEW YORK NY'), placeOf('Trader Joe s #119  New York NY'));
  assert.equal(placeOf('MTA*NYCT PAYGO 10/04'), placeOf('MTA*NYCT PAYGO 11/21'));
});

test('a bank file: a month of spending by group, paychecks, transfers and debt payments left out', () => {
  const s = sortOut(rowsOf('./files/bank.csv'), words);
  assert.equal(s.months, 1);
  assert.equal(s.count, 16);
  near(s.groups.spend_home, 1600 + 96.4);
  near(s.groups.spend_food, 84.12 + 31.8 + 91.3 + 6.5);
  near(s.groups.spend_move, 34);
  near(s.groups.spend_bills, 17.99 + 70);
  near(s.groups.spend_fun, 148 + 52.19);
  near(s.leftOut, 420 + 300 + 210);
  assert.equal(s.places[0].name, 'rent payment oak property ma');
  assert.ok(s.places.length <= 12);
});

test('a card file writes spending as a plus: it is turned around, and the payment is left out', () => {
  const rows = rowsOf('./files/card.csv');
  assert.ok(rows.filter(r => r.amount < 0).length === 5);
  const s = sortOut(rows, words);
  near(s.groups.spend_food, 62.4 + 14.35);
  near(s.groups.spend_fun, 79.9);
  near(s.leftOut, 0);
});

test('two files together, and more months means a smaller month', () => {
  const both = [...rowsOf('./files/bank.csv'), ...rowsOf('./files/card.csv')],
    s = sortOut(both, words);
  near(s.groups.spend_food, 213.72 + 76.75);
  const later = both.map(r => ({ ...r, date: r.date.replace('2026-10', '2026-11') })),
    two = sortOut([...both, ...later], words);
  assert.equal(two.months, 2);
  near(two.groups.spend_food, 213.72 + 76.75);
});

test('the person moves a place and the totals follow', () => {
  const rows = rowsOf('./files/bank.csv'),
    mine = { [placeOf('TICKETMASTER 800-653-8000')]: 'skip', [placeOf('AMAZON MKTPL*2X81K')]: 'spend_home' };
  const s = sortOut(rows, words, mine);
  near(s.groups.spend_fun, 0);
  near(s.groups.spend_home, 1696.4 + 52.19);
  near(s.leftOut, 930 + 148);
});

test('versus sets the plan next to what happened', () => {
  const p = {
    a: { spend_home: 1600, spend_food: 500, spend_move: 150, spend_bills: 250, spend_fun: 400, yearly: 1200 },
  };
  const v = versus(p, sortOut(rowsOf('./files/bank.csv'), words));
  assert.deepEqual(
    v.rows.map(r => r.plan),
    [1600, 500, 150, 250, 400]
  );
  assert.equal(v.plan, 3000);
  near(v.actual, 1696.4 + 213.72 + 34 + 87.99 + 200.19);
  near(v.diff, v.actual - 3000);
  assert.match(v.how, /16 rows from 2026-10-01 to 2026-10-30, counted as 1 month/);
  assert.match(v.how, /yearly things/);
  assert.equal(v.when, 'Oct 2026');
  assert.equal(versus(p, null), null);
  assert.equal(sortOut([], words), null);
});
