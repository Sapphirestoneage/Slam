// SPDX-License-Identifier: AGPL-3.0-only
// Joy per dollar, and the plan as a spreadsheet: every live formula gives the same number the app shows, and the
// shared writer turns the rows into a real .xlsx with those formulas in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { joy, joyLines, hourly } from '../js/math/money/joy.js';
import { CLIENTS } from './clients.js';
import { book, bookText } from '../js/math/people/book.js';
import { afterWork } from '../js/math/retire/later.js';
import { forecast } from '../js/math/plan/forecast.js';
import { spending, leftOver, netWorth, savingsRate } from '../js/math/core/picture.js';
import { taxes } from '../js/math/tax/tax.js';
import { SIM } from '../js/math/core/rules.js';
import { planBookPlan, PLAN_TAB } from '../../js/sheet/planbook.js';
import {
  withIds,
  forGoogle,
  functionsIn,
  BOTH_KNOW,
  sheetDiff,
  bringIn,
  ID_HEAD,
  ID_COL,
} from '../js/math/people/bookin.js';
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

// A small reader for the formulas the sheet uses: cells in column C, SUM over a range, ROUND, MAX, MIN, FV and ^.
function reader(data) {
  const rowOf = n => data.rows[n - 2];
  const value = n => {
    const r = rowOf(n);
    if (!r.f) return r.v;
    const js = r.f
      .slice(1)
      .replace(/SUM\(C(\d+):C(\d+)\)/g, (_, a, b) => `sum(${a},${b})`)
      .replace(/\^/g, '**')
      .replace(/C(\d+)/g, (_, k) => `cell(${k})`);
    const sum = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => value(a + i)).reduce((x, y) => x + y, 0),
      FV = (rate, n2, pmt, pv) =>
        rate ? -pv * (1 + rate) ** n2 - (pmt * ((1 + rate) ** n2 - 1)) / rate : -pv - pmt * n2;
    return new Function('cell', 'sum', 'ROUND', 'MAX', 'MIN', 'FV', `return ${js};`)(
      value,
      sum,
      (x, d) => Number(x.toFixed(d)),
      Math.max,
      Math.min,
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
  near(at('fi'), (spending(p).v * 12) / 0.04 + forecast(p, NOW).hp.v, 'FI number');
  near(at('odds'), test.share, 'share that lasted');
  near(at('per_spend_food'), 1, 'joy per $100');
  // Change an input the way someone would in the file, and the formulas follow.
  data.rows.find(r => r.label === 'Food').v = 700;
  assert.equal(at('spend'), spending(p).v + 200);
  assert.equal(at('left'), leftOver(p).v - 200);
});

test('the FI number in the sheet for a retired couple: one on Medicare, one not yet, is the app\u2019s own', () => {
  // You 68, already on Medicare: those costs are in your spending. Your partner 60: theirs are added, from 65.
  const both = structuredClone(CLIENTS.find(c => c.id === 'retired-couple').plan),
    data = p => book(p, {}, NOW),
    ages = p => forecast(p, NOW).hp.ages.length;
  for (const [p_age, n] of [
    [66, 0],
    [60, 1],
  ]) {
    const p = { ...both, a: { ...both.a, age: 68, p_age } },
      d = data(p),
      value = reader(d);
    assert.equal(ages(p), n);
    for (const key of ['fihealth', 'fi']) {
      const at = Number(d.cells[key].slice(1));
      near(value(at), d.rows[at - 2].v, `${key} with a partner of ${p_age}`);
    }
  }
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

// ---- Export with a choice, and the way back (Eli, Dec 12 2026)
const laidOut = (p, more) => withIds(planBookPlan(book(p, more, NOW)), book(p, more, NOW));
const fileOf = async (p, edit) => {
  const ExcelJS = createRequire(import.meta.url)('exceljs'),
    wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await workbookBuffer(ExcelJS, laidOut(p)));
  const ws = wb.getWorksheet(PLAN_TAB),
    cell = id => {
      let found = null;
      ws.eachRow(row => (row.getCell(ID_COL + 1).value === id ? (found = row.getCell(3)) : null));
      return found;
    };
  edit?.(cell, wb);
  return readWorkbook(ExcelJS, await wb.xlsx.writeBuffer());
};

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

test('every row of "My plan" is named in the last column, and the names stay with their lines', () => {
  const p = plan(),
    data = book(p, {}, NOW),
    tab = laidOut(p).sheets.find(s => s.name === PLAN_TAB);
  assert.equal(tab.rows[0][ID_COL].v, ID_HEAD);
  const ids = data.rows.filter(r => r.id).map(r => r.id);
  assert.equal(new Set(ids).size, ids.length, 'no id twice');
  assert.ok(ids.includes('accounts.c') && ids.includes('debts.s') && ids.includes('spend_home'));
  assert.equal(tab.rows[Number(data.cells.home.slice(1)) - 1][ID_COL].v, 'home');
});

test('a changed sheet comes back as one line for each difference, and nothing changes until it is brought in', async () => {
  const p = plan(),
    was = JSON.stringify(p);
  const grid = await fileOf(p, cell => {
    cell('spend_home').value = 1650;
    cell('accounts.c').value = 9500;
    cell('debts.d').value = 2000;
    cell('age').value = 32;
    cell('draw').value = 0.035;
    cell('yearly').value = { formula: '1000+500', result: 1500 }; // a formula in a place for a number
    cell('left').value = 999; // typed over a worked-out row
    cell('home').value = 6000; // take-home comes from the pay answers
    cell('stop').value = 400; // does not fit
    cell('spend_food').value = 'lots';
  });
  const d = sheetDiff(p, grid, {}, NOW);
  assert.equal(JSON.stringify(p), was, 'looking changes nothing');
  assert.match(d.rows[0].say, /: \$1,600 to \$1,650$/);
  assert.deepEqual(
    d.rows.map(r => r.to),
    ['a:spend_home', 'accounts:c:bal', 'debts:d:bal', 'a:age', 'assume:withdrawal']
  );
  assert.equal(d.rows.find(r => r.to === 'a:age').say, 'Your age: 31 to 32');
  assert.match(d.rows.find(r => r.to === 'assume:withdrawal').say, /4\.0% to 3\.5%$/);
  assert.equal(d.left.length, 5);
  assert.ok(d.left.some(w => /^Costs that come once or twice a year.*holds a formula now/.test(w)));
  assert.ok(d.left.some(w => /^Left over a month is worked out from the other numbers/.test(w)));
  assert.ok(d.left.some(w => /^Take-home pay comes from other answers/.test(w)));
  assert.ok(d.left.some(w => /400 does not fit there/.test(w)));
  assert.ok(d.left.some(w => /"lots" is not a number/.test(w)));
  // Only the ticked lines come in; each is marked Close, like a typed number.
  const q = bringIn(
    structuredClone(p),
    d.rows.filter(r => r.to !== 'a:age')
  );
  assert.equal(q.a.spend_home, 1650);
  assert.equal(q.st.spend_home, 'close');
  assert.equal(q.accounts[0].bal, 9500);
  assert.equal(q.accounts[0].st.bal, 'close');
  assert.equal(q.debts[0].bal, 2000);
  assert.equal(q.assume.withdrawal, 0.035);
  assert.equal(q.a.age, 31, 'the line left unticked stays');
  assert.equal(q.a.yearly, 1250, 'a formula cell is never an answer');
  assert.equal(spending(q).v, spending(p).v + 50);
  // Bringing the same file in again finds nothing new for those lines.
  assert.deepEqual(
    sheetDiff(q, grid, {}, NOW).rows.map(r => r.to),
    ['a:age']
  );
});

test('a file that is not a SLAM export changes nothing and says so; an untouched export has nothing to bring in', async () => {
  const ExcelJS = createRequire(import.meta.url)('exceljs'),
    p = plan(),
    other = new ExcelJS.Workbook();
  other.addWorksheet('Budget').getCell('A1').value = 'Rent';
  const not = sheetDiff(p, await readWorkbook(ExcelJS, await other.xlsx.writeBuffer()), {}, NOW);
  assert.deepEqual(not, {
    ok: false,
    why: 'That file is not a spreadsheet exported from SLAM, so nothing was changed.',
  });
  // A workbook with a tab of the same name and no row names (the game's file) is refused too.
  const plain = await readWorkbook(ExcelJS, await workbookBuffer(ExcelJS, planBookPlan(book(p, {}, NOW))));
  assert.equal(sheetDiff(p, plain, {}, NOW).ok, false);
  assert.equal(sheetDiff(p, null).ok, false);
  const clean = sheetDiff(p, await fileOf(p), {}, NOW);
  assert.deepEqual([clean.ok, clean.rows, clean.left], [true, [], []]);
});

test('the Google Sheets buttons: off in the repository, and the app names no Google host while they are', async () => {
  const { sheetsOn, GOOGLE_POLICY } = await import('../../js/sheet/google.js');
  if (sheetsOn()) return; // switched on by the owner: ELI-TODO.md section 6 says what the page's policy needs then
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const host of Object.values(GOOGLE_POLICY).flat()) assert.ok(!page.includes(host), host);
});
