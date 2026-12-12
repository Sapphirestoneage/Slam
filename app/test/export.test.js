// SPDX-License-Identifier: AGPL-3.0-only
// Joy per dollar, and the plan as a spreadsheet: every live formula gives the same number the app shows, and the
// shared writer turns the rows into a real .xlsx with those formulas in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { joy, joyLines, hourly } from '../js/math/joy.js';
import { book, bookText } from '../js/math/book.js';
import { afterWork } from '../js/math/later.js';
import { spending, leftOver, netWorth, savingsRate } from '../js/math/picture.js';
import { taxes } from '../js/math/tax.js';
import { SIM } from '../js/math/rules.js';
import { planBookPlan, PLAN_TAB } from '../../js/sheet/planbook.js';
import { forGoogle, functionsIn, BOTH_KNOW } from '../js/math/bookin.js';
import { workbookBuffer, readWorkbook } from '../../js/sheet/excel.js';

const history = JSON.parse(readFileSync(new URL('../data/history.json', import.meta.url)));
const NOW = new Date(2026, 11, 1);
const plan = (more = {}) => ({
  a: {
    age: 31,
    couple: 'no',
    work: 'job',
    health: 'job',
    dependents: ['none'],
    pay_every: 'month',
    pay_amt: 5200,
    retire_monthly: 300,
    match_amt: 100,
    spend_home: 1600,
    spend_food: 500,
    spend_move: 150,
    spend_bills: 250,
    spend_fun: 400,
    yearly: 1250,
    retire_age: 60,
    debts_done: true,
    accounts_done: true,
    filing: 'single',
    state: 'NYC',
    ...more,
  },
  st: {},
  accounts: [
    { id: 'c', kind: 'checking', bal: 9000, inst: 'Chase' },
    { id: 'r', kind: 'roth', bal: 15000 },
    { id: 'k', kind: 'k401', bal: 22000 },
  ],
  debts: [
    { id: 'd', kind: 'card', bal: 2400, rate: 0.24, min: 80 },
    { id: 's', kind: 'student', bal: 9000, rate: 0.055, min: 110 },
  ],
});
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);

test('joy per dollar: joy per $100, hours of work, and the joy of an average dollar', () => {
  const p = plan();
  assert.equal(joy(p).ready, false);
  assert.equal(joyLines(p).length, 5);
  p.joy = { spend_home: 4, spend_food: 5, spend_fun: 2 };
  const j = joy(p),
    by = Object.fromEntries(j.groups.map(l => [l.id, l]));
  assert.equal(j.rated, 3);
  assert.equal(by.spend_food.per100, 1);
  assert.equal(by.spend_home.per100, 0.25);
  assert.equal(by.spend_move.per100, null);
  // The most joy per $100 comes first; a group with no tap goes last and is left out of the average.
  assert.equal(j.most.id, 'spend_food');
  assert.equal(j.least.id, 'spend_home');
  near(j.dollarJoy, (4 * 1600 + 5 * 500 + 2 * 400) / 2500, 'average dollar');
  near(j.lovedShare, 2100 / 2500, 'loved share');
  // An hour of work is take-home over a full-time month: 5,200 / 173.3 = $30.
  near(hourly(p), 5200 / SIM.workHours, 'hourly');
  near(by.spend_food.hours, 500 / hourly(p), 'hours of work');
  near(by.spend_food.perHour, 5 / by.spend_food.hours, 'joy per hour');
  near(by.spend_food.share, 0.2, 'share of the rated money');
  near(by.spend_food.joyShare, 5 / 11, 'share of the joy');
});

test('joy per dollar: the bills that repeat in the bank files can be rated on their own', () => {
  const p = plan();
  p.seen = { 'netflix.com': { g: 'spend_bills', m: { '2026-10': 17.99, '2026-11': 17.99 } } };
  p.joy = { 'place:netflix.com': 5 };
  const j = joy(p);
  assert.equal(j.bills.length, 1);
  near(j.bills[0].per100, 5 / 0.1799, 'a bill');
  // Bills sit inside their group, so they never count toward the average dollar.
  assert.equal(j.ready, false);
});

// A small reader for the formulas the sheet uses: cells in column C, SUM over a range, ROUND, MAX and FV.
function reader(data) {
  const rowOf = n => data.rows[n - 2];
  const value = n => {
    const r = rowOf(n);
    if (!r.f) return r.v;
    const js = r.f
      .slice(1)
      .replace(/SUM\(C(\d+):C(\d+)\)/g, (_, a, b) => `sum(${a},${b})`)
      .replace(/C(\d+)/g, (_, k) => `cell(${k})`);
    const sum = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => value(a + i)).reduce((x, y) => x + y, 0),
      FV = (rate, n2, pmt, pv) =>
        rate ? -pv * (1 + rate) ** n2 - (pmt * ((1 + rate) ** n2 - 1)) / rate : -pv - pmt * n2;
    return new Function('cell', 'sum', 'ROUND', 'MAX', 'FV', `return ${js};`)(
      value,
      sum,
      (x, d) => Number(x.toFixed(d)),
      Math.max,
      FV
    );
  };
  return value;
}

test('the sheet: every live formula gives the number the app shows', () => {
  const p = plan();
  p.joy = { spend_food: 5, spend_fun: 2 };
  const test = afterWork(p, history, {}, NOW),
    data = book(p, { test }, NOW),
    value = reader(data);
  let formulas = 0;
  data.rows.forEach((r, i) => {
    if (!r.f) return;
    formulas += 1;
    near(value(i + 2), r.v, r.label);
  });
  assert.ok(formulas >= 14, String(formulas));
  // And those numbers are the app's own.
  const at = key => value(Number(data.cells[key].slice(1)));
  assert.equal(at('spend'), spending(p).v);
  assert.equal(at('left'), leftOver(p).v);
  assert.equal(at('worth'), netWorth(p).v);
  near(at('rate'), savingsRate(p).v, 'savings rate');
  near(at('tax'), taxes(p).total, 'tax');
  near(at('fi'), (spending(p).v * 12) / 0.04, 'FI number');
  near(at('odds'), test.share, 'share that lasted');
  near(at('per_spend_food'), 1, 'joy per $100');
  // Change an input the way someone would in the file, and the formulas follow.
  data.rows.find(r => r.label === 'Food').v = 700;
  assert.equal(at('spend'), spending(p).v + 200);
  assert.equal(at('left'), leftOver(p).v - 200);
});

test('the sheet: inputs are plain, what a spreadsheet cannot follow is carried with a note', () => {
  const data = book(plan(), {}, NOW),
    row = label => data.rows.find(r => r.label === label);
  assert.equal(row('Take-home pay').v, 5200);
  assert.equal(row('Take-home pay').f, undefined);
  assert.equal(row('Chase Checking').v, 9000);
  assert.match(row('Work optional at about this age, on your plan').note, /spreadsheet cannot follow/);
  assert.equal(row('Federal income tax, before credits').carried, true);
  assert.deepEqual(
    data.rows.filter(r => r.section !== undefined).map(r => r.section),
    ['A month of money', 'What you own', 'What you owe', 'When work is optional', 'Taxes for the year']
  );
  assert.equal(data.tabs[0].name, 'Over time');
  assert.equal(data.fire.age, 31);
  assert.equal(data.fire.spending, spending(plan()).v * 12);
  // Text to paste at A1: a header line, then one line for each row, so C<row> lines up.
  const lines = bookText(data).split('\n');
  assert.equal(lines[0], 'Section\tName\tValue');
  assert.equal(lines.length, data.rows.length + 1);
  assert.match(lines[Number(data.cells.left.slice(1)) - 1], /^\tLeft over a month\t=C\d+-C\d+-C\d+$/);
  // Before the plan has its numbers, the FIRE tab says what it needs.
  assert.deepEqual(book({ a: {} }, {}, NOW).fire.needs, ['your age', 'what you spend', 'your accounts']);
});

test('the shared writer makes a real .xlsx from it, with the formulas inside', async () => {
  const ExcelJS = createRequire(import.meta.url)('exceljs'),
    p = plan(),
    data = book(p, { test: afterWork(p, history, {}, NOW) }, NOW),
    laid = planBookPlan(data);
  assert.deepEqual(
    laid.sheets.map(s => s.name),
    ['FIRE sheet', PLAN_TAB, 'Over time']
  );
  const grid = await readWorkbook(ExcelJS, await workbookBuffer(ExcelJS, laid)),
    rows = grid[PLAN_TAB],
    left = Number(data.cells.left.slice(1)) - 1;
  assert.equal(rows[left][1], 'Left over a month');
  assert.ok(grid._formulas[PLAN_TAB].has(`${left}:2`));
  assert.ok(!grid._formulas[PLAN_TAB].has(`${Number(data.cells.home.slice(1)) - 1}:2`));
  assert.ok(grid['FIRE sheet'].length > 60);
});

// ---- Export with a choice (Eli, Dec 12 2026)
const laidOut = (p, more) => planBookPlan(book(p, more, NOW));

test('the file for Google Sheets: every formula uses a function Google has, so none becomes a value', () => {
  const p = plan(),
    laid = laidOut(p, { test: afterWork(p, history, {}, NOW) }),
    used = new Set(
      laid.sheets.flatMap(s => s.rows.flatMap(r => (r || []).flatMap(c => (c?.f ? functionsIn(c.f) : []))))
    ),
    g = forGoogle(laid);
  assert.ok(used.size >= 5, 'the workbook has live formulas');
  assert.deepEqual(
    [...used].filter(fn => !BOTH_KNOW.includes(fn)),
    []
  );
  assert.equal(g.swapped, 0);
  assert.equal(g.sheets.length, laid.sheets.length);
  // A function Google does not have would come through as the number it gave, never as a broken cell.
  const odd = forGoogle({
    sheets: [{ rows: [[{ f: 'STOCKHISTORY(A1)+SUM(B1:B2)', cached: 7, fmt: 'number' }, { f: 'SUM(B1:B2)' }]] }],
  });
  assert.equal(odd.swapped, 1);
  assert.deepEqual(odd.sheets[0].rows[0], [{ v: 7, s: 'app', fmt: 'number' }, { f: 'SUM(B1:B2)' }]);
});
