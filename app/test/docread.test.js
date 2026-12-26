// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents (js/math/docs/docread.js, docpaper.js, docstatement.js, doclist.js, docfields.js, doccheck.js):
// every reader finds its values on a made-up document, Social Security numbers never get past scrub, a document
// beats a guess, two documents that disagree are asked about, a value is Close until the person confirms it, a
// statement asks which card it is before it writes, the checklist shrinks, and the question flow skips what a
// document filled. The documents are in docs.fixtures.js: invented people and employers only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scrub, linesOf, linesOfText, kindOf, readDoc, unreadable, DOCS, FIELDS } from '../js/math/docs/docread.js';
import { place, take, keep, confirm, enter, whichLine, openFields } from '../js/math/docs/docfields.js';
import { checklist, valuesOf, show } from '../js/math/docs/doccheck.js';
import { steps, answered } from '../js/flow.js';
import * as F from './docs.fixtures.js';

const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
const blank = () => ({ v: 1, a: {}, st: {}, debts: [], accounts: [], sources: [], done: {}, log: [], started: null });
// A document as the browser reads it: PDF pieces to printed lines, which kind it is, then its values by field.
const read = doc => {
  const lines = linesOf(F.asPages(doc)),
    kind = kindOf(lines),
    values = readDoc(lines, kind);
  return { lines, kind, values, v: Object.fromEntries(values.map(x => [x.k, x.v])) };
};
// Read a document into a plan the way the screen does: take, then keep what can be used.
// to: the answer to "Which card is this?" when the screen has to ask it (the id of a line, or 'new').
const bring = (p, doc, to = null) => {
  const r = read(doc),
    t = take(p, r.kind, r.values, to);
  keep(p, r.kind, t.put, to);
  return { ...r, ...t };
};

test('scrub takes out every form of a Social Security number', () => {
  const forms = [
    'SSN: 123-45-6789',
    'ssn 123 45 6789',
    "Employee's social security number 123456789",
    'Social Security No. 123.45.6789',
    'Soc Sec # 123-45-6789 Dept 4',
    'SS# 123456789',
    'Dana Whitlock 123-45-6789 Hired 03/02/2021',
    'Taxpayer 123 45 6789 Spouse 987 65 4321',
    'Social Security Number: XXX-XX-6789',
    '***-**-6789',
  ];
  for (const text of forms) {
    const out = scrub(text);
    assert.doesNotMatch(out, /6789|4321|123.?45/, `${text} became ${out}`);
    assert.equal(scrub(out), out, 'running it twice changes nothing more');
  }
  // The words and the numbers around it stay.
  assert.equal(scrub('Dana Whitlock 123-45-6789 Hired 03/02/2021'), 'Dana Whitlock  Hired 03/02/2021');
  // Amounts on the Social Security lines of a stub and a W-2 are not numbers of a person.
  assert.equal(scrub('Social Security 151.28 3,328.16'), 'Social Security 151.28 3,328.16');
  assert.equal(scrub('3 Social security wages 65000.00 4030.00'), '3 Social security wages 65000.00 4030.00');
});

test('scrub keeps only the last 4 digits of an account number', () => {
  const cut = [
    ['Account Number: 4400123498761234 Balance 1,804.12', 'Account Number: ****1234 Balance 1,804.12'],
    ['Acct # 1234-5678-9012', 'Acct # ****9012'],
    ['Card Number 5500 1234 5678 9921 Limit 6,000.00', 'Card Number ****9921 Limit 6,000.00'],
    ['Loan Number: 0098123477', 'Loan Number: ****3477'],
    ['Account 77005512', 'Account ****5512'],
    ['Routing 021000021 Account 000123454321', 'Routing ****0021 Account ****4321'],
    ['paid from 4111-1111-1111-1234', 'paid from ****1234'],
    ['Reference 123456789012', 'Reference ****9012'],
  ];
  for (const [text, want] of cut) assert.equal(scrub(text), want);
  // Amounts, dates and short numbers are left alone.
  for (const same of [
    'Loan: 250000.00',
    'Account 1234 5000.00',
    'Account ending in 9921',
    'Paid 12345678.90 on 11/30/2026',
  ])
    assert.equal(scrub(same), same);
});

test('linesOf: the pieces of a PDF page become its printed lines, top to bottom, already scrubbed', () => {
  const lines = linesOf(F.asPages(F.STUB_A));
  assert.equal(lines.length, F.STUB_A.length);
  assert.equal(lines[0], F.STUB_A[0]);
  assert.equal(lines[4], 'Gross Pay 2,500.00 55,000.00');
  assert.equal(lines[1], 'Employee: Dana Whitlock SSN: ');
  assert.equal(
    linesOfText('Date,Description,Amount\n11/06,"Card 5500 1234 5678 9921",12.00')[1],
    '11/06 Card ****9921 12.00'
  );
});

test('three pay stub layouts: this period is read, not the year so far', () => {
  const a = read(F.STUB_A);
  assert.equal(a.kind, 'stub');
  assert.deepEqual(a.v, {
    net: 1742.04,
    every: 'two_weeks',
    gross: 2500,
    federal: 210,
    ss: 151.28,
    medicare: 35.38,
    state: 98.4,
    city: 61.15,
    k401: 125,
    health: 60,
    dental: 12.5,
    vision: 4.25,
    ytd_gross: 55000,
  });
  const b = read(F.STUB_B);
  assert.equal(b.kind, 'stub');
  assert.deepEqual(b.v, {
    net: 2103.7,
    every: 'twice',
    gross: 3125,
    federal: 301.11,
    ss: 187.55,
    medicare: 43.86,
    state: 120.03,
    k401: 156.25,
    roth401k: 62.5,
    health: 100,
    hsa: 50,
    ytd_gross: 59375,
  });
  const c = read(F.STUB_C);
  assert.equal(c.kind, 'stub');
  assert.deepEqual(c.v, {
    net: 772.11,
    every: 'week',
    gross: 960,
    federal: 62.4,
    ss: 59.52,
    medicare: 13.92,
    state: 28.05,
    vision: 4,
    fsa: 20,
    ytd_gross: 48000,
  });
  // Each value comes back with its label and the printed line it was read from.
  const net = a.values.find(x => x.k === 'net');
  assert.equal(net.label, 'Take-home pay of one paycheck');
  assert.equal(net.line, 'Net Pay 1,742.04 38,324.88');
});

test('a W-2: the boxes, the codes of box 12, and the state', () => {
  const r = read(F.W2);
  assert.equal(r.kind, 'w2');
  assert.deepEqual(r.v, {
    w2_1: 61750,
    w2_2: 5460,
    w2_3: 65000,
    w2_4: 4030,
    w2_5: 65000,
    w2_6: 942.5,
    w2_16: 61750,
    w2_17: 2558.4,
    w2_18: 61750,
    w2_19: 1589.9,
    w2_12d: 3250,
    w2_12dd: 7800,
    w2_12w: 1300,
    w2_state: 'NYC',
  });
  // Box amounts printed beside their names, a state with no local tax, a Roth 401(k) code.
  const beside = [
    'Wage and Tax Statement',
    '1 Wages, tips, other compensation 48200.00 2 Federal income tax withheld 4100.00',
    '12a AA 2400.00',
    '15 State TX',
  ];
  const v = Object.fromEntries(readDoc(beside, 'w2').map(x => [x.k, x.v]));
  assert.deepEqual(v, { w2_1: 48200, w2_2: 4100, w2_12aa: 2400, w2_state: 'none' });
});

test('a Form 1040: filing status and the lines, a blank line left out', () => {
  const r = read(F.RETURN);
  assert.equal(r.kind, 'return');
  assert.deepEqual(r.v, {
    filing: 'head',
    f_1a: 61750,
    f_11: 61750,
    f_12: 23625,
    f_15: 38125,
    f_24: 4151,
    f_25d: 5460,
    f_34: 1309,
  });
  // The printed form lists every status. With no mark on one of them, none is read: the person taps it.
  const bare = ['Form 1040', 'Filing Status Single Married filing jointly Married filing separately Head of household'];
  assert.equal(
    readDoc(bare, 'return').find(x => x.k === 'filing'),
    undefined
  );
  const marked = ['Form 1040', 'Filing Status [ ] Single [X] Married filing jointly [ ] Head of household'];
  assert.equal(readDoc(marked, 'return').find(x => x.k === 'filing').v, 'joint');
});

test('bank, card, 401(k), loan and benefits: each reader finds its values', () => {
  assert.deepEqual(read(F.BANK).v, {
    bank_acct: '1234',
    bank_kind: 'checking',
    bank_end: 2345.67,
    bank_begin: 1804.12,
    bank_in: 5226.12,
    bank_out: 4684.57,
  });
  assert.deepEqual(read(F.CARD).v, {
    card_acct: '9921',
    card_bal: 2131.77,
    card_min: 64,
    card_apr: 0.2499,
    card_limit: 6000,
  });
  assert.deepEqual(read(F.INVEST).v, {
    inv_acct: '5512',
    inv_type: 'k401',
    inv_end: 40556.15,
    inv_you: 812.5,
    inv_job: 406.25,
  });
  assert.deepEqual(read(F.LOAN).v, {
    loan_acct: '3477',
    loan_kind: 'mortgage',
    loan_bal: 248310.55,
    loan_rate: 0.06125,
    loan_pay: 2020.56,
    loan_escrow: 455,
  });
  assert.deepEqual(read(F.BENEFITS).v, {
    match_pct: 0.5,
    match_cap: 0.06,
    hsa_job: 750,
    health: 62,
    dental: 12.5,
    vision: 4.25,
  });
  for (const [doc, kind] of [
    [F.BANK, 'bank'],
    [F.CARD, 'card'],
    [F.INVEST, 'invest'],
    [F.LOAN, 'loan'],
    [F.BENEFITS, 'benefits'],
  ])
    assert.equal(read(doc).kind, kind);
});

test('the kind of document is told from its words, so a W-2 on the pay stub card is caught', () => {
  const stubCard = DOCS.find(d => d.id === 'stub'),
    kind = kindOf(linesOf(F.asPages(F.W2)));
  assert.equal(kind, 'w2');
  assert.ok(!stubCard.kinds.includes(kind));
  assert.equal(DOCS.find(d => d.kinds.includes(kind)).name, 'W-2');
  assert.equal(kindOf(['Grocery list', 'eggs 4.00', 'milk 3.50']), null);
  assert.equal(kindOf([]), null);
});

test('a scan or a photo has no text: unreadable, and the card has the same fields to tap', () => {
  assert.equal(unreadable([[]]), true);
  assert.equal(unreadable([[{ str: ' ', x: 0, y: 0 }], [{ str: '1', x: 0, y: 0 }]]), true);
  assert.equal(unreadable(''), true);
  assert.equal(unreadable(F.asPages(F.STUB_A)), false);
  assert.equal(unreadable(F.STUB_A), false);
  assert.equal(DOCS.length, 7);
  for (const d of DOCS) {
    assert.ok(d.name && d.fills && d.fields.length > 3, d.id);
    for (const f of d.fields) {
      assert.ok(['money', 'percent', 'pick', 'last4'].includes(f.kind), f.k);
      if (f.kind === 'pick') assert.ok(f.picks.length > 1, `${f.k} has choices to tap`);
    }
  }
  // Every value a reader can give is a field of its card.
  for (const doc of [F.STUB_A, F.STUB_B, F.STUB_C, F.W2, F.RETURN, F.BANK, F.CARD, F.INVEST, F.LOAN, F.BENEFITS]) {
    const r = read(doc);
    for (const x of r.values)
      assert.ok(
        FIELDS[r.kind].some(f => f.k === x.k),
        `${r.kind}: ${x.k}`
      );
  }
});

test('a value from a document beats a guess and a typed close number; an exact one is asked about', () => {
  const p = blank();
  Object.assign(p.a, { pay_amt: 1500, pay_every: 'month', filing: 'single' });
  Object.assign(p.st, { pay_amt: 'guess' });
  p.pay = { gross: 2400, st: { gross: 'close' } };
  const t = take(p, 'stub', read(F.STUB_A).values);
  assert.equal(JSON.stringify(p.pay), '{"gross":2400,"st":{"gross":"close"}}', 'take changes nothing');
  assert.deepEqual(t.clash, []);
  keep(p, 'stub', t.put);
  assert.equal(p.a.pay_amt, 1742.04);
  assert.equal(p.a.pay_every, 'two_weeks');
  assert.equal(p.pay.gross, 2500);
  assert.equal(p.pay.every, 'two_weeks');
  assert.deepEqual(p.pay.stub, { net: 1742.04, federal: 210, ss: 151.28, medicare: 35.38, state: 98.4, city: 61.15 });
  assert.deepEqual(p.pay.pretax, { k401: 125, health: 60, dental: 12.5, vision: 4.25 });
  // What follows from the stub for the questions: a year of gross pay, and retirement from pay each month.
  assert.equal(p.a.gross, 65000);
  assert.equal(p.a.retire_monthly, Math.round((125 * 26) / 12));
  assert.equal(p.a.roth_split, 'pretax');
  // A number the person marked exact is not replaced: both are shown.
  const q = blank();
  q.a.pay_amt = 1700;
  q.st.pay_amt = 'exact';
  const asked = take(q, 'stub', read(F.STUB_A).values).clash;
  assert.deepEqual(asked, [
    {
      k: 'net',
      label: 'Take-home pay of one paycheck',
      kind: 'money',
      a: { v: 1700, from: 'you' },
      b: { v: 1742.04, from: 'stub' },
    },
  ]);
});

test('close until confirmed, then exact: Yes, or a changed number', () => {
  const p = blank();
  bring(p, F.STUB_A);
  assert.equal(p.st.pay_amt, 'close');
  assert.equal(p.pay.st.gross, 'close');
  assert.equal(p.pay.st['stub.federal'], 'close');
  assert.ok(Object.values(p.docs.values).every(x => x.sure === false));
  assert.ok(!JSON.stringify(p).includes('"exact"'), 'nothing a document read is exact before the tap');
  confirm(p, 'net', true);
  assert.equal(p.st.pay_amt, 'exact');
  assert.equal(p.pay.st['stub.net'], 'exact');
  assert.deepEqual(p.docs.values.net, { v: 1742.04, from: 'stub', sure: true });
  assert.equal(p.pay.st.gross, 'close', 'only the one confirmed');
  confirm(p, 'gross', 2550);
  assert.equal(p.pay.gross, 2550);
  assert.equal(p.pay.st.gross, 'exact');
  assert.equal(p.a.gross, 2550 * 26);
  // A number typed over the one that was read is the person's own from then on, not "from your pay stub".
  assert.deepEqual(p.docs.values.gross, { v: 2550, from: 'you', sure: true });
  confirm(p, 'gross', 2560);
  assert.equal(p.pay.gross, 2560, 'changed a second time, it is still written');
  // Reading the same stub again does not undo the Yes, and asks about the number that was typed.
  const again = bring(p, F.STUB_A);
  assert.equal(p.docs.values.net.sure, true);
  assert.deepEqual(
    again.clash.map(c => [c.k, c.a, c.b]),
    [['gross', { v: 2560, from: 'you' }, { v: 2500, from: 'stub' }]]
  );
});

test('two documents that disagree show both, and the one picked is written', () => {
  const p = blank();
  bring(p, F.STUB_A);
  const b = bring(p, F.BENEFITS);
  // Health is $60.00 on the stub and $62.00 on the benefits summary. Dental and vision agree.
  assert.deepEqual(b.clash, [
    {
      k: 'health',
      label: 'Health insurance, each paycheck',
      kind: 'money',
      a: { v: 60, from: 'stub' },
      b: { v: 62, from: 'benefits' },
    },
  ]);
  assert.equal(p.pay.pretax.health, 60, 'nothing is written until the person picks');
  confirm(p, 'health', 62, 'benefits');
  assert.equal(p.pay.pretax.health, 62);
  assert.equal(p.pay.st['pretax.health'], 'exact');
  assert.deepEqual(p.docs.values.health, { v: 62, from: 'benefits', sure: true });
  // The match: 50% of what you put in up to 6% of pay. $125 of $2,500 is 5%, so half of 5% of a month's pay.
  assert.equal(p.a.match, 'partly');
  assert.equal(p.a.match_amt, Math.round(((2500 * 26) / 12) * 0.05 * 0.5));
  // A second W-2 with another box 2 is asked about too.
  bring(p, F.W2);
  assert.equal(p.taxx.withheld, 5460);
  const other = F.W2.map(l => l.replace('61750.00 5460.00', '61750.00 5100.00'));
  assert.deepEqual(bring(p, other).clash[0].a, { v: 5460, from: 'w2' });
});

test('statements land on the matching line of the lists, by the last 4, or add a line', () => {
  const p = blank();
  p.debts = [{ id: 'c1', kind: 'card', name: 'Copperleaf 9921', bal: 1800, rough: true, st: { bal: 'guess' } }];
  p.accounts = [{ id: 'k1', kind: 'k401', bal: 30000, st: { bal: 'guess' } }];
  bring(p, F.CARD);
  assert.equal(p.debts.length, 1);
  assert.deepEqual(
    { ...p.debts[0] },
    {
      id: 'c1',
      kind: 'card',
      name: 'Copperleaf 9921',
      bal: 2131.77,
      st: { bal: 'close', min: 'close', rate: 'close', limit: 'close' },
      min: 64,
      rate: 0.2499,
      limit: 6000,
    }
  );
  bring(p, F.INVEST);
  assert.equal(p.accounts.length, 1, 'the one 401(k) on the plan is the one on the statement');
  assert.equal(p.accounts[0].bal, 40556.15);
  assert.equal(p.accounts[0].name, '401(k) or 403(b) ending 5512');
  bring(p, F.BANK);
  bring(p, F.BANK);
  assert.equal(p.accounts.length, 2, 'read twice, added once');
  assert.equal(p.accounts[1].name, 'Checking ending 1234');
  assert.equal(p.accounts[1].bal, 2345.67);
  bring(p, F.LOAN);
  const loan = p.debts[1];
  assert.deepEqual([loan.kind, loan.bal, loan.rate, loan.min], ['mortgage', 248310.55, 0.06125, 2020.56]);
  assert.equal(loan.name, 'Mortgage ending 3477');
  // What has no home in the plan yet is kept for the tax view, and says so.
  const kept = place(p, 'loan', read(F.LOAN).values).find(x => x.k === 'loan_escrow:3477');
  assert.equal(kept.kept, true);
  assert.equal(p.docs.values['loan_escrow:3477'].v, 455);
  confirm(p, 'loan_bal:3477', true);
  assert.equal(loan.st.bal, 'exact');
  assert.equal(p.debts.length, 2);
});

test('no Social Security number, no account number and no line of text reaches the plan', () => {
  const p = blank();
  for (const doc of [F.STUB_A, F.STUB_B, F.STUB_C, F.W2, F.RETURN, F.BANK, F.CARD, F.INVEST, F.LOAN, F.BENEFITS]) {
    const r = bring(p, doc);
    for (const line of r.lines) assert.doesNotMatch(line, /123.?45.?6789|6789/, line);
    for (const x of r.values) assert.doesNotMatch(String(x.line), /6789/, x.k);
    for (const c of r.clash) confirm(p, c.k, c.b.v, c.b.from);
  }
  for (const k of Object.keys(p.docs.values)) confirm(p, k, true);
  const all = JSON.stringify(p);
  for (const bit of ['6789', '123-45', '123 45', '4400123498761234', '5500 1234', '0098123477', '77005512'])
    assert.ok(!all.includes(bit), `${bit} is in the plan`);
  for (const name of ['Whitlock', 'Pell', 'Okafor', 'Maple Hollow', 'Harborlight', 'Gross Pay', 'Net Pay'])
    assert.ok(!all.includes(name), `${name} is in the plan`);
  // p.docs holds numbers and short picks only: a value, the kind of document, and whether it was confirmed.
  assert.deepEqual(Object.keys(p.docs), ['values', 'seen']);
  for (const [k, x] of Object.entries(p.docs.values)) {
    // line: the id of the card, loan or account the value was written on. An id the app made, never a number.
    assert.deepEqual(
      Object.keys(x).filter(key => key !== 'line'),
      ['v', 'from', 'sure'],
      k
    );
    assert.ok(typeof x.v === 'number' || (typeof x.v === 'string' && x.v.length <= 10), `${k}: ${x.v}`);
    assert.ok(x.line === undefined || [...p.debts, ...p.accounts].some(l => l.id === x.line), `${k}: ${x.line}`);
  }
  assert.deepEqual(p.docs.seen, ['stub', 'w2', 'return', 'bank', 'card', 'invest', 'loan', 'benefits']);
});

test('the checklist is one list that shrinks as documents come in', () => {
  const p = blank(),
    start = checklist(p);
  assert.equal(start.got.length, 0);
  assert.ok(start.need.length > 20);
  assert.ok(start.need.every(n => DOCS.some(d => d.id === n.doc)));
  let last = start.need.length;
  for (const doc of [F.STUB_A, F.W2, F.RETURN, F.BANK, F.CARD, F.INVEST, F.LOAN, F.BENEFITS]) {
    bring(p, doc);
    const now = checklist(p);
    assert.ok(now.need.length < last, `${read(doc).kind} takes something off the list`);
    assert.equal(now.got.length + now.need.length >= start.need.length, true);
    last = now.need.length;
  }
  assert.equal(last, 0);
  assert.ok(checklist(p).got.some(g => g.k === 'net' && g.from === 'stub'));
  // What the questions already answered counts as got, and a list the person finished with no card asks for none.
  const q = blank();
  Object.assign(q.a, { pay_amt: 2000, filing: 'joint', debts_done: true });
  const c = checklist(q);
  assert.deepEqual(
    c.got.map(g => [g.k, g.from]),
    [
      ['net', 'answers'],
      ['filing', 'answers'],
    ]
  );
  assert.ok(!c.need.some(n => n.k.startsWith('card_') || n.k.startsWith('loan_')));
  assert.ok(c.need.some(n => n.k === 'bank_end'));
});

test('the question flow skips what a document filled', () => {
  const p = blank();
  Object.assign(p.a, { works: ['job'], work: 'job', couple: 'no' });
  const step = (id, level = 1) => steps(p, data, level).find(s => s.key === id),
    open = (id, level) => !answered(step(id, level), p);
  for (const [id, level] of [
    ['pay_amt', 1],
    ['pay_every', 1],
    ['retire_monthly', 1],
    ['filing', 3],
    ['state', 3],
    ['gross', 3],
  ])
    assert.ok(open(id, level), `${id} is asked before any document`);
  bring(p, F.STUB_A);
  bring(p, F.W2);
  bring(p, F.RETURN);
  for (const [id, level] of [
    ['pay_amt', 1],
    ['pay_every', 1],
    ['retire_monthly', 1],
    ['filing', 3],
    ['state', 3],
    ['gross', 3],
  ])
    assert.ok(!open(id, level), `${id} is skipped once a document filled it`);
  assert.equal(p.a.filing, 'head');
  assert.equal(p.a.state, 'NYC');
  // A question no document answers is still asked.
  assert.ok(open('age', 1));
});

test('entered by taps from a paper the app cannot read: the same fields, with how sure it is', () => {
  const p = blank();
  enter(p, 'stub', [{ k: 'net', v: 1800 }], 'net', 'guess');
  assert.equal(p.a.pay_amt, 1800);
  assert.equal(p.st.pay_amt, 'guess');
  assert.deepEqual(p.docs.values.net, { v: 1800, from: 'stub', sure: false });
  const tapped = [
    { k: 'card_acct', v: '4410' },
    { k: 'card_apr', v: 0.199 },
  ];
  enter(p, 'card', tapped, 'card_apr', 'exact');
  assert.deepEqual(p.debts[0].st, { rate: 'exact' });
  assert.equal(p.debts[0].name, 'Credit card ending 4410');
  assert.equal(p.docs.values['card_apr:4410'].sure, true);
  // The list a card shows, and each value in words.
  const rows = valuesOf(
    p,
    DOCS.find(d => d.id === 'bank')
  );
  assert.deepEqual(
    rows.map(r => [r.k, r.sure]),
    [['card_apr:4410', true]]
  );
  assert.equal(show('card', 'card_apr:4410', 0.199), '19.9%');
  assert.equal(show('stub', 'net', 1800), '$1,800.00');
  assert.equal(show('stub', 'every', 'two_weeks'), 'Every 2 weeks');
});

// The tests below are built from the layouts a usability test found the readers got wrong (docs.fixtures.js).

test('a pay stub is not taken for a 401(k) statement because it has a 401(k) line', () => {
  const d = read(F.STUB_D);
  assert.equal(d.kind, 'stub');
  assert.deepEqual(d.v, {
    net: 3300,
    every: 'two_weeks',
    gross: 4807.69,
    federal: 512.33,
    ss: 285.06,
    medicare: 66.67,
    state: 156.71,
    k401: 276.92,
    health: 210,
    ytd_gross: 120192.25,
  });
  assert.equal(read(F.INVEST_C).kind, 'invest', 'a 401(k) statement that names a dental office is still one');
});

test('the year so far is never read from the amount of another label on the same line', () => {
  const e = read(F.STUB_E);
  assert.equal(e.kind, 'stub');
  // "TOTAL GROSS ... 3,076.92 FICA - OASDI ... 190.77": 190.77 is the Social Security tax. This stub prints no
  // year so far, so none is read. "Bi-Weekly" is on the line under PAY FREQUENCY.
  assert.deepEqual(e.v, {
    net: 2284.4,
    every: 'two_weeks',
    gross: 3076.92,
    federal: 368.1,
    ss: 190.77,
    medicare: 44.62,
    state: 104.03,
    k401: 0,
    health: 85,
  });
  assert.ok(!('ytd_gross' in e.v));
});

test('a W-2 with "12a Code D" over its amount, and a Form 1040 printed as "Line 11 ...: 59,540."', () => {
  const w = read(F.W2_B);
  assert.equal(w.kind, 'w2');
  assert.equal(w.v.w2_12d, 2160);
  assert.equal(w.v.w2_12w, 1800);
  assert.equal(w.v.w2_1, 59540);
  assert.equal(w.v.w2_17, 1630.46);
  const r = read(F.RETURN_B);
  assert.equal(r.kind, 'return');
  assert.deepEqual(r.v, { filing: 'head', f_1a: 59540, f_11: 59540, f_12: 22500, f_15: 37040, f_24: 2118, f_34: 1735 });
});

test('a card statement: the rate for purchases from a table of rates, and a statement printed as boxes', () => {
  const b = read(F.CARD_B);
  assert.equal(b.kind, 'card');
  assert.deepEqual(b.v, { card_acct: '4407', card_bal: 7400, card_min: 185, card_apr: 0.2624, card_limit: 9000 });
  const c = read(F.CARD_C);
  assert.equal(c.kind, 'card');
  // Each label is over its value. 29.99% is the cash advance rate and is not the card's rate.
  assert.deepEqual(c.v, { card_acct: '8890', card_bal: 1900, card_min: 57, card_apr: 0.2399, card_limit: 4000 });
  // A count that does not fit is left alone: two labels, one amount under them.
  const odd = ['Sample Card Statement Minimum Payment Due', 'New Balance Credit Limit', '$1,900.00'];
  assert.deepEqual(
    readDoc(odd, 'card').map(x => x.k),
    []
  );
});

test('an account number in groups gives its last 4, and no part of the rest is kept', () => {
  assert.equal(scrub('Account number: 600412-778-0931'), 'Account number: ****0931');
  assert.equal(scrub('Loan account number: 88-2041-776530'), 'Loan account number: ****6530');
  assert.equal(scrub('paid from 600412-778-0931 on 12/05/2026'), 'paid from ****0931 on 12/05/2026');
  assert.equal(scrub('HSA custodian account number: 31-0044-7760'), 'HSA custodian account number: ****7760');
  // Dates, a range of years and amounts are not account numbers.
  for (const same of [
    'Period 11/01/2026-11/14/2026',
    'Plan year 2026-2027',
    'Paid 1,250.00-1,300.00',
    'Account 4455 12-05',
  ])
    assert.equal(scrub(same), same);
  const i = read(F.INVEST_B);
  assert.equal(i.v.inv_acct, '0931');
  for (const line of i.lines) assert.doesNotMatch(line, /600412|0412|778/, line);
  const p = blank();
  bring(p, F.INVEST_B);
  assert.equal(p.accounts[0].name, '401(k) or 403(b) ending 0931');
  assert.doesNotMatch(JSON.stringify(p), /600412|0412|778/);
  assert.deepEqual(read(F.INVEST_C).v, {
    inv_acct: '4478',
    inv_type: 'k401',
    inv_end: 9000,
    inv_you: 540,
    inv_job: 270,
  });
});

test('a bank export (CSV): the balance after the newest row, and nothing about the account from a row', () => {
  const lines = linesOfText(F.BANK_CSV);
  for (const line of lines) assert.doesNotMatch(line, /4400123454321|6789|5412753498214407|123-45/, line);
  const v = Object.fromEntries(readDoc(lines, 'bank').map(x => [x.k, x.v]));
  // "TRANSFER TO SAVINGS" does not make it a savings account, and a card number in a row is not its last 4.
  assert.deepEqual(v, { bank_kind: 'checking', bank_end: 3154.33 });
  const [head, ...rows] = F.BANK_CSV.split('\n'),
    newestFirst = linesOfText([head, ...rows.reverse()].join('\n'));
  assert.equal(readDoc(newestFirst, 'bank').find(x => x.k === 'bank_end').v, 3154.33);
  // 4 digits that start an amount are not the last 4 of an account.
  assert.deepEqual(
    readDoc(['Card payment 2500.00', 'New balance $310.00'], 'card').map(x => x.k),
    ['card_bal']
  );
});

test('a benefits summary: what health cover costs each paycheck, printed under the name of the plan', () => {
  const b = read(F.BENEFITS_B);
  assert.equal(b.kind, 'benefits');
  assert.deepEqual(b.v, { match_pct: 0.5, match_cap: 0.06, hsa_job: 500, health: 112 });
});

test('a card statement fills the card the person points to, and never adds a debt on its own', () => {
  const p = blank();
  p.debts = [
    { id: 'c1', kind: 'card', name: 'Store card', bal: 1200, st: { bal: 'close' } },
    { id: 'c2', kind: 'card', name: 'Travel card', bal: 7400, st: { bal: 'close' } },
    { id: 's1', kind: 'student', bal: 21000, st: { bal: 'close' } },
  ];
  const before = JSON.stringify(p),
    r = read(F.CARD_B),
    ask = whichLine(p, 'card', r.values);
  // Two cards, neither carries 4407: the person is asked. The card with the same balance is first; no loan is offered.
  assert.equal(ask.ask, 'Which card is this?');
  assert.equal(ask.fresh, 'A new card');
  assert.deepEqual(ask.lines, [
    { id: 'c2', name: 'Travel card', has: '$7,400.00' },
    { id: 'c1', name: 'Store card', has: '$1,200.00' },
  ]);
  assert.equal(JSON.stringify(p), before, 'asking writes nothing');
  bring(p, F.CARD_B, 'c2');
  assert.equal(p.debts.length, 3, 'no fourth debt');
  const card = p.debts[1];
  assert.deepEqual([card.bal, card.min, card.rate, card.limit], [7400, 185, 0.2624, 9000]);
  assert.equal(
    card.st.rate,
    'close',
    'the rate printed on the statement is on the card, where a typical rate was assumed'
  );
  assert.equal(p.debts[0].rate, undefined, 'the other card is not touched');
  assert.equal(p.docs.values['card_apr:4407'].line, 'c2');
  // Yes on a value writes to the same card. The same statement read again asks nothing and adds nothing.
  confirm(p, 'card_bal:4407', true);
  confirm(p, 'card_min:4407', 190);
  assert.deepEqual([card.st.bal, card.min, p.debts.length], ['exact', 190, 3]);
  assert.equal(whichLine(p, 'card', r.values), null);
  bring(p, F.CARD_B);
  assert.equal(p.debts.length, 3);
  // Another statement, for a card that is new: one line is added, with all of its numbers.
  assert.ok(whichLine(p, 'card', read(F.CARD_C).values));
  bring(p, F.CARD_C, 'new');
  assert.equal(p.debts.length, 4);
  const added = p.debts[3];
  assert.deepEqual([added.name, added.bal, added.min, added.rate], ['Credit card ending 8890', 1900, 57, 0.2399]);
  // A card whose name carries the last 4 is matched with no question, and so is a list with no card on it.
  assert.equal(whichLine(p, 'card', read(F.CARD_C).values), null);
  assert.equal(whichLine(blank(), 'card', r.values), null);
});

test('the same question for a loan and for an account: nothing replaces a number before the person says which', () => {
  const p = blank();
  p.debts = [{ id: 'm1', kind: 'mortgage', bal: 349000, rate: 0.06, st: { bal: 'close', rate: 'close' } }];
  p.accounts = [
    { id: 'a1', kind: 'checking', bal: 8000, st: { bal: 'close' } },
    { id: 'k1', kind: 'k401', bal: 30000, st: { bal: 'guess' } },
  ];
  const loan = whichLine(p, 'loan', read(F.LOAN).values);
  assert.equal(loan.ask, 'Which loan is this?');
  assert.deepEqual(loan.lines, [{ id: 'm1', name: 'Mortgage', has: '$349,000.00' }]);
  bring(p, F.LOAN, 'm1');
  assert.deepEqual([p.debts.length, p.debts[0].bal, p.debts[0].rate], [1, 248310.55, 0.06125]);
  const bank = whichLine(p, 'bank', read(F.BANK).values);
  assert.equal(bank.ask, 'Which account is this?');
  assert.deepEqual(
    bank.lines.map(x => x.id),
    ['a1'],
    'a bank statement is not offered the 401(k)'
  );
  bring(p, F.BANK, 'new');
  assert.deepEqual([p.accounts.length, p.accounts[0].bal, p.accounts[2].bal], [3, 8000, 2345.67]);
  assert.deepEqual(
    whichLine(p, 'invest', read(F.INVEST).values).lines.map(x => x.id),
    ['k1']
  );
  // A pay stub, a W-2 and a return belong to no line of a list: nothing to ask.
  assert.equal(whichLine(p, 'stub', read(F.STUB_A).values), null);
  // Entered by taps: the same answer, and the next number from the same paper lands on the same line.
  const q = blank();
  q.debts = [{ id: 'c1', kind: 'card', name: 'Store card', bal: 1200, st: { bal: 'close' } }];
  const line = enter(q, 'card', [{ k: 'card_bal', v: 900 }], 'card_bal', 'close', 'new');
  enter(q, 'card', [{ k: 'card_min', v: 35 }], 'card_min', 'close', line);
  assert.deepEqual([q.debts.length, q.debts[0].bal, q.debts[1].bal, q.debts[1].min], [2, 1200, 900, 35]);
});

test('what a paper usually shows and was not found on it is listed, to be entered by taps', () => {
  const p = blank(),
    names = x => x.map(f => f.k);
  assert.deepEqual(names(openFields(p, 'return').need), ['filing', 'f_1a', 'f_11', 'f_12', 'f_15', 'f_24', 'f_25d']);
  bring(p, F.RETURN_B);
  // Line 25d is not on this copy of the return. The refund and the amount owed are not on every return.
  assert.deepEqual(names(openFields(p, 'return').need), ['f_25d']);
  assert.deepEqual(names(openFields(p, 'return').more), ['f_37']);
  bring(p, F.CARD_C);
  assert.deepEqual(names(openFields(p, 'card', '8890').need), []);
  assert.deepEqual(names(openFields(p, 'card', '1111').need), ['card_bal', 'card_min', 'card_apr']);
});
