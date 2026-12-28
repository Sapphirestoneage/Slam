// SPDX-License-Identifier: AGPL-3.0-only
// Every way a number comes in is read the same: one made-up month written the way different banks export it, a
// statement line the way different statements print it, and an amount the way people type it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sortOut } from '../js/math/money/actual.js';
import { readBank } from '../js/math/money/bankfile.js';
import { pdfRows } from '../js/math/money/pdf.js';
import { typed } from '../js/math/core/fmt.js';
import * as csv from '../../js/import/csv.js';

const words = JSON.parse(readFileSync(new URL('../data/places.json', import.meta.url))).words;
// One month: [month/day, what the bank calls it, amount with money out as minus].
const MONTH = [
  ['10/01', 'ACME CORP PAYROLL PPD ID: 123', 2600],
  ['10/02', 'RENT PAYMENT OAK PROPERTY MANAGEMENT', -1600],
  ['10/03', 'TRADER JOE S #552 NEW YORK NY', -84.12],
  ['10/05', 'MTA*NYCT PAYGO', -34],
  ['10/10', 'SPOTIFY USA', -11.99],
  ['10/15', 'ACME CORP PAYROLL PPD ID: 123', 2600],
];
const us = d => `${d}/2026`,
  iso = d => `2026-${d.replace('/', '-')}`,
  f2 = n => n.toFixed(2),
  q = s => `"${s}"`,
  out = MONTH.filter(r => r[2] < 0),
  lines = (head, rows, line) => [head, ...rows.map(line)].filter(Boolean).join('\n');

// name: [the file, true when it holds the card's spending only (no pay)]
const FILES = {
  'Chase checking (a Details column before the description)': [
    lines('Details,Posting Date,Description,Amount,Type,Balance,Check or Slip #', MONTH, ([d, s, a]) =>
      [a > 0 ? 'CREDIT' : 'DEBIT', us(d), q(s), f2(a), 'ACH', '1000.00', ''].join(',')
    ),
  ],
  'Chase card': [
    lines('Transaction Date,Post Date,Description,Category,Type,Amount,Memo', out, ([d, s, a]) =>
      [us(d), us(d), s, 'Shopping', 'Sale', f2(a), ''].join(',')
    ),
    true,
  ],
  'Amex (a charge is a plus)': [
    lines('Date,Description,Card Member,Account #,Amount', out, ([d, s, a]) =>
      [us(d), s, 'A B', '-41001', f2(-a)].join(',')
    ),
    true,
  ],
  'Capital One (Debit and Credit columns)': [
    lines('Transaction Date,Posted Date,Card No.,Description,Category,Debit,Credit', MONTH, ([d, s, a]) =>
      [iso(d), iso(d), '1234', s, 'Other', a < 0 ? f2(-a) : '', a > 0 ? f2(a) : ''].join(',')
    ),
  ],
  'Bank of America (summary lines above the header)': [
    'Description,,Summary Amt.\nBeginning balance as of 10/01/2026,,"1,000.00"\nTotal credits,,"5,200.00"\n\n' +
      lines('Date,Description,Amount,Running Bal.', MONTH, ([d, s, a]) =>
        [us(d), q(s), q(f2(a)), '"1,000.00"'].join(',')
      ),
  ],
  'Wells Fargo (no header line)': [lines('', MONTH, ([d, s, a]) => [q(us(d)), q(f2(a)), '"*"', '""', q(s)].join(','))],
  'Rocket Money (an Account Name column, a charge is a plus)': [
    lines(
      'Date,Original Date,Account Type,Account Name,Account Number,Institution Name,Name,Custom Name,Amount,Description,Category',
      MONTH,
      ([d, s, a]) =>
        [iso(d), iso(d), 'Cash', 'Total Checking', '1234', 'Chase', s, '', f2(-a), s, a > 0 ? 'Income' : 'Bills'].join(
          ','
        )
    ),
  ],
  'Dollar signs and (parentheses)': [
    lines('Date,Description,Amount', MONTH, ([d, s, a]) =>
      [us(d), q(s), a < 0 ? `"($${f2(-a)})"` : `"$${f2(a)}"`].join(',')
    ),
  ],
  'Tabs between the columns': [lines('Date\tDescription\tAmount', MONTH, ([d, s, a]) => [us(d), s, f2(a)].join('\t'))],
  'Semicolons, 1.600,00 and 02.10.2026': [
    lines('Datum;Beschreibung;Betrag', MONTH, ([d, s, a]) =>
      [`${d.split('/').reverse().join('.')}.2026`, s, f2(a).replace('.', ',')].join(';')
    ),
  ],
};
for (const [name, [text, cardOnly]] of Object.entries(FILES))
  test(`a bank file reads the same however it is written: ${name}`, () => {
    const rows = readBank(text, csv),
      m = sortOut(rows, words, {}).byMonth['2026-10'];
    assert.equal(rows.length, cardOnly ? out.length : MONTH.length);
    assert.match(rows[0].description, /ACME|RENT/);
    assert.deepEqual(
      [m.g.spend_home, m.g.spend_food, m.g.spend_move, m.g.spend_bills, m.pay],
      [1600, 84.12, 34, 11.99, cardOnly ? 0 : 5200]
    );
  });

test('a savings file (mostly deposits) keeps its signs: the one withdrawal is the money out', () => {
  const text = lines(
    'Date,Description,Amount',
    [
      ['10/01', 'ONLINE TRANSFER FROM CHK', 500],
      ['10/08', 'ONLINE TRANSFER FROM CHK', 500],
      ['10/31', 'INTEREST PAYMENT', 14.2],
      ['10/20', 'RENT PAYMENT OAK PROPERTY MANAGEMENT', -1600],
    ],
    ([d, s, a]) => [us(d), q(s), f2(a)].join(',')
  );
  assert.equal(sortOut(readBank(text, csv), words, {}).byMonth['2026-10'].g.spend_home, 1600);
});

test('a file with nothing to read gives no rows, and never throws', () => {
  for (const text of ['', 'hello', 'a,b,c\n1,2,3', 'Date,Description,Amount'])
    assert.deepEqual(readBank(text, csv), []);
});

test('a statement line reads whichever way the date is printed', () => {
  const read = s =>
    pdfRows([
      [
        { str: s, x: 0, y: 10 },
        { str: 'Statement 2026', x: 0, y: 500 },
      ],
    ])[0];
  for (const s of [
    '10/03 TRADER JOE S #552 84.12',
    '10/03/26 TRADER JOE S 84.12',
    '10/03 10/04 TRADER JOE S $84.12',
    'Oct 3 TRADER JOE S $84.12',
    'Oct 03 Oct 04 TRADER JOE S $84.12',
    '03 Oct TRADER JOE S 84.12',
    '10/03/26* TRADER JOE S $84.12',
    '10-03 TRADER JOE S 84.12',
  ])
    assert.deepEqual([read(s)?.date, read(s)?.amount], ['2026-10-03', 84.12], s);
  assert.equal(read('10/03 TRADER JOE S 84.12 CR').amount, -84.12);
  assert.equal(read('Total fees for October 84.12'), undefined);
});

test('a typed amount reads the way it was meant', () => {
  const pairs = [
    ['1800', 1800],
    ['1,800', 1800],
    ['$1,800.50', 1800.5],
    ['1 800', 1800],
    ['5k', 5000],
    ['1.8k', 1800],
    ['65K', 65000],
    ['1.2m', 1200000],
    ['1.800,00', 1800],
    ['$2,400/mo', 2400],
    ['about 1800', 1800],
    ['$85,000 a year', 85000],
    ['12 months', 12],
    ['1800-2000', 1900],
    ['(500)', 500],
    ['6.66%', 6.66],
    ['0', 0],
    ['-500', null],
    ['', null],
    ['no idea', null],
  ];
  for (const [text, want] of pairs) assert.equal(typed(text), want, text);
});

// A debt on the list with no balance yet is not "nothing owed".
test('a debt with no balance yet: no page says nothing is owed, and the one-page plan keeps it open', async () => {
  const { fourNumbers } = await import('../js/math/today/today.js');
  const { keepDoing } = await import('../js/math/today/todo.js');
  const { pieces } = await import('../js/math/plan/onepage.js');
  const { focusAll } = await import('../js/math/today/focus.js');
  const NOW = new Date(2026, 11, 1),
    p = {
      a: {
        why: ['debt'],
        age: 31,
        work: 'job',
        pay_every: 'month',
        pay_amt: 4000,
        debts_done: true,
        accounts_done: true,
      },
      st: {},
      done: {},
      log: [],
      debts: [{ id: 'd1', kind: 'card' }],
      accounts: [],
    };
  const tile = fourNumbers(p, NOW).find(t => t.label === 'Debt-free date');
  assert.deepEqual([tile.value, tile.sub], ['needs 1 amount', '1 debt has no amount yet']);
  assert.ok(!keepDoing(p).includes('You owe nothing'));
  assert.equal(pieces(p).find(x => x.label === 'Each debt, with its rate').ok, false);
  assert.match(focusAll(p, NOW)[0].line, /^Your debt-free date needs 1 amount\.$/);
  // With the balance in, it is a debt like any other. With the debt gone from the list, nothing is owed.
  p.debts = [];
  assert.ok(keepDoing(p).includes('You owe nothing'));
  assert.equal(fourNumbers(p, NOW).find(t => t.label === 'Debt-free date').value, 'No debt');
});

// SLAM-NIGHT-1: six lines added, one balance typed, "Go on, I will fill the rest in later". Before this, the reveal
// said "Debt free by May 2027" and the one-page plan said Owed $5,000, Net worth -$5,000 and Emergency fund 0 months.
test('a blank balance is never zero: totals read "at least", dates wait, and each page names what is not counted', async () => {
  const { CLIENTS } = await import('./clients.js');
  const { fourNumbers, pathView } = await import('../js/math/today/today.js');
  const { onePage } = await import('../js/math/plan/onepage.js');
  const { focusAll } = await import('../js/math/today/focus.js');
  const { ratios } = await import('../js/math/plan/ratios.js');
  const { notCounted } = await import('../js/math/core/waits.js');
  const { firstSnapshot } = await import('../js/math/plan/outlook.js');
  const NOW = new Date(2026, 11, 26),
    p = structuredClone(CLIENTS.find(c => c.id === 'blanks').plan),
    SAY = '2 debts and 3 accounts have no amount yet',
    nc = notCounted(p);
  assert.equal(nc.say, SAY);
  assert.deepEqual(
    nc.lines.map(x => `${x.list} ${x.id}`),
    [
      'debts d-card-blank',
      'debts d-student-blank',
      'accounts a-checking-blank',
      'accounts a-savings-blank',
      'accounts a-k401-blank',
    ],
    'one tap to each blank line'
  );
  const o = onePage(p, NOW),
    top = Object.fromEntries(o.top.map(t => [t.label, t.value])),
    four = Object.fromEntries(fourNumbers(p, NOW).map(t => [t.label, t]));
  assert.deepEqual(
    [top['Net worth'], top['Emergency fund'], top['Debt, not the mortgage']],
    ['needs 5 amounts', 'needs 4 amounts', 'at least $5,000']
  );
  assert.deepEqual(
    o.worth.map(r => `${r[0]}: ${r[2]}`),
    [
      'Cash: needs 2 amounts',
      'Retirement accounts: needs 1 amount',
      'Owed: at least $5,000',
      'Net worth: needs 5 amounts',
    ]
  );
  assert.deepEqual(o.retire, [
    ['Invested today', 'needs 1 amount'],
    ['Work optional, on this plan', 'needs 5 amounts'],
  ]);
  assert.deepEqual(o.dates, [
    ['Debt free', 'needs 4 amounts'],
    ['Starter emergency fund saved', 'needs 2 amounts'],
    ['Full emergency fund saved', 'needs 4 amounts'],
    ['Work optional', 'needs 5 amounts'],
  ]);
  assert.deepEqual(
    [four['Net worth'].value, four['Net worth'].sub, four['Debt-free date'].value],
    ['needs 5 amounts', SAY, 'needs 4 amounts']
  );
  assert.equal(focusAll(p, NOW)[0].line, 'You owe at least $5,000. Your debt-free date needs 4 amounts.');
  assert.ok(
    o.line.includes(SAY) &&
      ratios(p)
        .find(r => r.id === 'nw')
        .how.includes(SAY),
    'named on the page and in the ratios'
  );
  // No date and no age anywhere on Today, the road or the one-page plan while an amount is missing.
  o.day = '';
  assert.doesNotMatch(
    JSON.stringify([o, fourNumbers(p, NOW), pathView(p, NOW), focusAll(p, NOW)]),
    /[A-Z][a-z]{2} 20\d\d|bout age \d/
  );
  assert.equal(firstSnapshot(p, NOW), undefined, 'no net worth is kept in the history yet');
  // Every amount typed, a 0 included: the totals and the dates are back.
  for (const x of [...p.debts, ...p.accounts]) x.bal ??= 0;
  assert.equal(notCounted(p).n, 0);
  assert.equal(onePage(p, NOW).top[0].value, '-$5,000');
  assert.equal(fourNumbers(p, NOW).find(t => t.label === 'Debt-free date').value, 'May 2027');
  assert.equal(firstSnapshot(p, NOW)[0].nw, -5000);
});

test('a tap question that was skipped counts as skipped, not as answered for good', async () => {
  const { stillOpen, steps, answered } = await import('../js/flow.js');
  const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
  const p = { a: {}, st: { why: 'skip', work: 'skip' }, debts: [], accounts: [] };
  assert.ok(
    answered(
      steps(p, data).find(s => s.key === 'why'),
      p
    ),
    'the flow moves on'
  );
  assert.equal(stillOpen(p, data).areas.find(r => r.id === 'you').skipped, 2);
});

// "Skip for now" is on every kind of question, list pages too. A list set aside lets the flow go on, shows as skipped,
// and stops showing as skipped once the list is done. The words are the same everywhere: no question has its own.
test('a list page can be set aside like any question, and no question words its own skip', async () => {
  const { skipped, steps, answered, nextOpen } = await import('../js/flow.js');
  const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url)));
  const p = { a: { work: 'job' }, st: {}, debts: [], accounts: [] },
    debts = () => steps(p, data).find(s => s.key === 'debts');
  assert.equal(answered(debts(), p), false);
  p.st.debts = 'skip';
  assert.equal(answered(debts(), p), true, 'the flow moves on');
  assert.notEqual(nextOpen(p, data, 'debts')?.key, 'debts');
  assert.ok(
    skipped(p, data).some(s => s.key === 'debts'),
    'and Today lists it as skipped'
  );
  p.a.debts_done = true;
  assert.ok(!skipped(p, data).some(s => s.key === 'debts'), 'done later: no longer skipped');
  assert.deepEqual(
    data.questions.filter(q => q.skip).map(q => q.id),
    [],
    'a way on in its own words is an answer choice (alt), never the skip'
  );
  assert.deepEqual(data.questions.find(q => q.id === 'p_match_amt').altIs, 0, '"No match" is an answer of 0');
});
