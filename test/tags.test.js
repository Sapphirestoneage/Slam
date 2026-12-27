// SPDX-License-Identifier: AGPL-3.0-only
// Tags on Budget lines (spec F100 need or want, F102 whose value, F103 the priority it serves; Dec 27 2026):
// js/math/tags.js with numbers worked by hand, js/tags.js on a household, and the spreadsheet there and back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../js/math/tags.js';
import { lineTagsOf, tagLinesOf, mattersOf } from '../js/tags.js';
import { rankedOf } from '../js/ranked.js';
import { Store, newHousehold } from '../js/records.js';
import { metrics, keyNumbers } from '../js/math/metrics.js';
import { RULES } from '../js/registry/assumptions.js';
import { SPLIT_RULE } from '../js/solo.js';
import { foldDoc, SHARE } from '../js/privacy.js';
import { buildWorkbook } from '../js/sheet/workbook.js';
import { compare, applyChanges, linesOf, gridFromPlan, locate } from '../js/import-sheet.js';
import { check, lineOf, missing as WB_MISSING } from '../tools/workbook-check.mjs';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const NOW = new Date('2026-12-27T12:00:00Z');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);
const at = (rows, id) => rows.find(r => r.id === id);

// By hand, a month: rent 1,500 and groceries 500 are needs, dining out 200 and the gym 60 are wants, music 12 has no
// tag, dog food is a need with no amount yet, and 128 is typed on a group with no line under it: 2,400 in all.
const LINES = [
  { id: 'rent', amt: 1500, need: 'Need' }, { id: 'food', amt: 500, need: 'Need', whose: 'Family', serves: 'Family' },
  { id: 'dine', amt: 200, need: 'Want', whose: 'Me', serves: 'Friends and community' }, { id: 'gym', amt: 60, need: 'Want', whose: 'Me', serves: 'health' },
  { id: 'music', amt: 12 }, { id: 'dog', amt: null, need: 'Need' },
];

test('need or want, by hand: the month by tag, and what is not tagged is said, never called a want', () => {
  const R = T.tgTotals(LINES, { loose: 128 });
  assert.equal(R.total, 2400, '1,500 + 500 + 200 + 60 + 12 + 128');
  const [need, want] = R.need.rows;
  assert.deepEqual([need.id, need.amt, need.n, need.blank], ['Need', 2000, 3, 1], 'the dog food is a need with no amount yet: counted apart');
  assert.deepEqual([want.id, want.amt, want.n, want.blank], ['Want', 260, 2, 0]);
  assert.deepEqual([R.need.none.amt, R.need.none.n, R.need.tagged, R.need.of], [12, 1, 5, 6]);
  assert.equal(need.amt + want.amt + R.need.none.amt + R.loose, R.total, 'the parts are the whole');
  near(need.share, 2000 / 2400); near(want.share, 260 / 2400); near(R.need.none.share, 12 / 2400);
  assert.equal(R.blank, 1); near(R.looseShare, 128 / 2400); assert.equal(R.tagged, 5, 'every line but the music has at least one tag');
  // a word that is not an answer is not a tag
  assert.equal(T.tgTotals([{ id: 'x', amt: 10, need: 'Maybe' }]).need.none.n, 1);
});

test('whose value, by hand: me, partner, family, other', () => {
  const R = T.tgTotals(LINES, { loose: 128 });
  assert.deepEqual(R.whose.rows.map(r => [r.id, r.amt, r.n]), [['Me', 260, 2], ['Partner', null, 0], ['Family', 500, 1], ['Other', null, 0]], 'a tag with no line has no amount: a blank, not a zero');
  assert.deepEqual([R.whose.none.amt, R.whose.none.n, R.whose.none.blank], [1512, 3, 1], '1,500 + 12, and the line with no amount');
});

test('what it serves, by hand: the list in its order, a word no longer on it kept, and a priority with nothing yet', () => {
  const R = T.tgTotals(LINES, { matters: ['Family', 'Health', 'Freedom and time'], loose: 128 });
  assert.deepEqual(R.serves.rows.map(r => [r.id, r.amt, r.n, r.listed]), [['Family', 500, 1, true], ['Health', 60, 1, true], ['Freedom and time', null, 0, true], ['Friends and community', 200, 1, false]], 'capitals do not matter; a word taken off the list stays on its line until you change it');
  assert.deepEqual([R.serves.none.amt, R.serves.none.n], [1512, 3]);
  assert.deepEqual(R.matters, ['Family', 'Health', 'Freedom and time']);
});

test('nothing to read is not a zero', () => {
  const R = T.tgTotals([], {});
  assert.deepEqual([R.ready, R.total, R.need.rows.map(r => r.amt), R.need.rows.map(r => r.share)], [false, 0, [null, null], [null, null]]);
  const blank = T.tgTotals([{ id: 'a', amt: null, need: 'Want' }]);
  assert.deepEqual([at(blank.need.rows, 'Want').amt, at(blank.need.rows, 'Want').n, blank.total], [null, 1, 0]);
});

test('the list of what matters: tapped in order, each word once, six at most, and safe for one cell of a sheet', () => {
  assert.equal(T.TG_MATTERS_TOP, 6);
  assert.deepEqual(T.TG_MATTERS.length, 12); assert.deepEqual(T.tgMatters(T.TG_MATTERS), T.TG_MATTERS, 'no word offered twice, none with a comma');
  let L = T.tgTap([], 'Family'); L = T.tgTap(L, 'Health'); L = T.tgTap(L, 'My garden, and the bees');
  assert.deepEqual(L, ['Family', 'Health', 'My garden and the bees'], 'a comma would split the word in the sheet');
  assert.deepEqual(T.tgTap(L, 'health'), ['Family', 'My garden and the bees'], 'a second tap takes it off');
  assert.deepEqual(T.tgTap(L, '  '), L);
  const six = ['a', 'b', 'c', 'd', 'e', 'f'];
  assert.deepEqual(T.tgTap(six, 'g'), six, 'a full list takes no more'); assert.deepEqual(T.tgTap(six, 'c'), ['a', 'b', 'd', 'e', 'f']);
  assert.deepEqual(T.tgMatters(['Fun', 'fun ', '', null, 'Faith']), ['Fun', 'Faith']); assert.deepEqual(T.tgMatters(null), []); assert.deepEqual(T.tgMatters('Fun'), []);
  assert.equal(T.tgWord('x'.repeat(60)).length, T.TG_WORD_MAX);
});

test('tag the rest of a group reaches only the lines with no tag, so it never writes over one', () => {
  assert.deepEqual(T.tgLeft(LINES, 'need').map(l => l.id), ['music']);
  assert.deepEqual(T.tgLeft(LINES, 'serves').map(l => l.id), ['rent', 'music', 'dog']);
});

test('needs and wants next to take-home pay, with the 50/30/20 budget\'s lines: one rule, read by the page too', () => {
  const P = T.tgOfPay({ need: 2000, want: 260, takeHome: 4000 });
  assert.deepEqual([P.ready, P.need, P.want], [true, 0.5, 0.065], '2,000 and 260 of 4,000');
  assert.deepEqual(P.lines, { need: 0.5, want: 0.3 });
  assert.deepEqual(SPLIT_RULE, { needs: RULES.splitNeedShare, wants: RULES.splitWantShare, left: RULES.splitKeepShare });
  assert.equal(RULES.splitNeedShare + RULES.splitWantShare + RULES.splitKeepShare, 1);
  assert.equal(T.tgOfPay({ need: 2000, takeHome: null }).ready, false); assert.equal(T.tgOfPay({ takeHome: 4000 }).ready, false);
  assert.equal(T.tgOfPay({ need: 2000, takeHome: 4000 }).want, null, 'no want tagged is not 0% wants');
});

// ---------- on a household ----------
function plan() {
  const s = new Store(newHousehold({ name: 'T' })); s.now = () => NOW.toISOString();
  s.setDoc('profile', { filingStatus: 'Single' });
  s.add('income', { name: 'Job', amount: 4000, per: 'month', values: { basis: 'Take-home' } }, { type: 'W-2 job' });
  const bill = (name, amount, values, extra = {}) => s.add('bill', { name, amount, per: 'month', ...extra, values });
  const ids = {
    rent: bill('Rent', 1200, { draftt: 'Accommodation', category: 'Rent or mortgage' }).id,
    power: bill('Electric', 100, { draftt: 'Accommodation', category: 'Electric, gas, water', whoPays: 'Split', splitBy: 2, amountIs: 'The whole bill' }).id,
    trip: bill('Trip home', 1200, { draftt: 'Wants', category: 'Travel', irregular: true }, { per: 'year' }).id,
    food: bill('Groceries', 400, { draftt: 'Food', category: 'Groceries' }).id,
    card: bill('Card payment', 300, { draftt: 'Debt' }).id,
    ira: bill('Roth IRA', 200, { draftt: 'Retirement' }).id,
    cut: bill('Old gym', 50, { draftt: 'Wants' }, { status: 'Not for me' }).id,
    faded: bill('Phone', null, { draftt: 'Bills', category: 'Phone', typical: 60 }).id,
    blank: bill('Vet', null, { draftt: 'Wants', category: 'Pets' }).id,
  };
  return { s, ids };
}
const bill = (s, name) => s.doc.records.find(r => r.name === name);

test('the Budget\'s own lines, your share a month: a debt, saving, a line cut and a faded starter are not in it', () => {
  const { s } = plan(), m = metrics(s.doc, ref, { now: NOW });
  assert.equal(bill(s, 'Old gym').status, 'Not for me');
  assert.deepEqual(tagLinesOf(m).map(l => [l.name, l.amt]), [['Rent', 1200], ['Electric', 50], ['Trip home', 100], ['Groceries', 400], ['Vet', null]], 'half the electric bill, a twelfth of the yearly trip, and the vet with no amount yet');
  const R = lineTagsOf(s.doc, m);
  assert.deepEqual([R.total, R.need.none.n, R.need.tagged, R.pay.ready], [2050, 5, 0, false], 'nothing tagged: 1,200 + 50 + 100 + 400 not tagged, and the 300 card payment');
});

test('a tag sorts the month and changes no number of the plan; taking it off is a tap or an undo', () => {
  const { s, ids } = plan(), before = keyNumbers(metrics(s.doc, ref, { now: NOW }));
  s.setDoc('profile', { whatMatters: ['Family', 'Health'] });
  s.update(ids.rent, { need: 'Need' }); s.update(ids.food, { need: 'Need', serves: 'Health' });
  s.update(ids.trip, { need: 'Want', whose: 'Family', serves: 'Family' });
  const m = metrics(s.doc, ref, { now: NOW }), R = lineTagsOf(s.doc, m);
  assert.deepEqual(keyNumbers(m), before, 'the plan reads the same');
  assert.deepEqual(R.need.rows.map(r => r.amt), [1900, 100]); assert.equal(R.need.none.amt, 50);
  assert.deepEqual(R.serves.rows.map(r => [r.id, r.amt]), [['Family', 100], ['Health', 400]]);
  assert.deepEqual([R.pay.need, R.pay.want], [0.475, 0.025], '1,600 + the 300 card payment, and 100, of 4,000 a month');
  s.undo();
  assert.equal(lineTagsOf(s.doc, metrics(s.doc, ref, { now: NOW })).serves.rows[0].amt, null, 'undone in one step');
  assert.deepEqual(mattersOf(s.doc), ['Family', 'Health']);
});

// ---------- the home payment and the other debts are needs ----------
// By hand, a month: needs tagged 480 + 260 + 75 + 950 + 1,150 + 180 + 165 + 120 + 240 = 3,620; wants 1,128; the mortgage
// 2,150 and two cards 160 + 45 = 205; take-home 6,950. Needs: (3,620 + 2,150 + 205) / 6,950 = 86%.
const OWNERS = [['Property tax', 480, 'Accommodation', 'Need'], ['Electric, gas and water', 260, 'Accommodation', 'Need'], ['Internet', 75, 'Accommodation', 'Need'], ['Groceries', 950, 'Food', 'Need'], ['Preschool', 1150, 'Other', 'Need'],
  ['Gas for the car', 180, 'Transportation', 'Need'], ['Car insurance', 165, 'Transportation', 'Need'], ['Phones', 120, 'Bills', 'Need'], ['Therapist', 240, 'Therapy', 'Need'], ['Dining out', 420, 'Food', 'Want'], ['Everything fun', 708, 'Wants', 'Want']];
function owners() {
  const s = new Store(newHousehold({ name: 'T' })); s.now = () => NOW.toISOString();
  s.setDoc('profile', { filingStatus: 'Single', housing: 'Own' });
  s.add('income', { name: 'Job', amount: 6950, per: 'month', values: { basis: 'Take-home' } }, { type: 'W-2 job' });
  for (const [name, amount, draftt, need] of OWNERS) s.add('bill', { name, amount, per: 'month', values: { draftt, need } });
  const debt = (type, name, values) => s.add('debt', { name, values }, { type }).id;
  return { s, home: debt('Mortgage', 'Mortgage', { balance: 310000, apr: 0.064, payment: 2150 }), card: debt('Credit card', 'Travel card', { balance: 4800, apr: 0.2499, payment: 160, payChoice: 'Custom' }), store: debt('Credit card', 'Store card', { balance: 1100, apr: 0.2999, payment: 45, payChoice: 'Custom' }) };
}
const read = s => { const m = metrics(s.doc, ref, { now: NOW }); return { m, R: lineTagsOf(s.doc, m) }; };

test('needs hold the home payment and the payments on other debts, by hand: 86% of take-home, and the total is the Budget\'s', () => {
  const { s } = owners(), { m, R } = read(s), [need, want] = R.need.rows;
  assert.equal(need.amt, 5975, '3,620 + 2,150 + 205');
  assert.equal(Math.round(R.pay.need * 100), 86);
  assert.deepEqual([need.lines, R.debts, want.amt, R.need.none.n], [3620, 2355, 1128, 0]);
  assert.equal(R.total, 7103); assert.equal(m.inputs.lineTotal, 7103); assert.equal(R.apart, 0, 'one total with the Budget');
  assert.deepEqual(R.owed.unknown, []);
  const F = rankedOf(s.doc, m, s.records, { now: NOW });
  assert.deepEqual([F.fund.rows[0].amt, F.fund.rows[0].debts], [5975, 2355], 'Your needs on Fund first is the same number');
});

test('a debt payment is counted once: said the same, looking the same, and the home payment of someone who owns', () => {
  const { s, home } = owners(), line = s.add('bill', { name: 'Mortgage payment', amount: 2150, per: 'month', values: { draftt: 'Accommodation', need: 'Need' } }).id;
  let { m, R } = read(s);
  assert.equal(m.inputs.askOf[line].sourceId, home, 'the Budget is asking');
  assert.deepEqual([R.need.rows[0].amt, R.owed.twice, R.total, R.apart], [5975, 2150, 7103, 2150], 'the Budget has it two times until it is answered, and the screen says so');
  assert.deepEqual(R.owed.same, [{ name: 'Mortgage payment', debt: 'Mortgage', amt: 2150 }]);
  s.update(line, { sameAs: home }); R = read(s).R;
  assert.deepEqual([R.need.rows[0].amt, R.owed.twice, R.total, R.apart], [5975, 0, 7103, 0], 'answered Yes: left out here and on the Budget');
  s.update(line, { sameAs: null, notSame: [home] }); R = read(s).R;
  assert.deepEqual([R.need.rows[0].amt, R.owed.twice, R.apart], [8125, 0, 0], 'answered No: a second payment, counted');
  s.update(line, { notSame: null, name: 'Home', category: 'Rent or mortgage' }); R = read(s).R;
  assert.deepEqual([R.need.rows[0].amt, R.owed.twice], [5975, 2150], 'no question on it, and it is still the home payment of someone who owns');
  s.setDoc('profile', { housing: 'Rent' }); s.update(line, { amount: 900 });
  assert.equal(read(s).R.need.rows[0].amt, 6875, 'a renter with a mortgage on another place pays both');
});

test('a small line that shares a word with the mortgage does not hide it, and a payment typed in the Debt group counts', () => {
  const { s } = owners();
  s.add('bill', { name: 'Mortgage insurance', amount: 90, per: 'month', values: { draftt: 'Accommodation', need: 'Need' } });
  assert.equal(read(s).R.need.rows[0].amt, 5975, 'of 2,150 and 90 that look the same, the larger one counts');
  const p = plan();
  assert.equal(read(p.s).R.debts, 300, 'the card payment typed on the Budget, with nothing on Debt');
  p.s.add('spending', { amount: 500 }, { type: 'Debt' });
  assert.deepEqual([read(p.s).R.debts, read(p.s).R.apart], [500, 0], '300 on the line and 200 more typed on the group');
});

test('a debt with no payment on file is named and not counted, never $0; paid in full and paid off are not in it', () => {
  const { s, home, card, store } = owners();
  s.update(home, { payment: null });
  let R = read(s).R;
  assert.deepEqual([R.debts, R.need.rows[0].amt, R.owed.unknown.map(d => d.name)], [205, 3825, ['Mortgage']]);
  s.update(store, { balance: 0 }); s.update(card, { payChoice: 'In full' }); R = read(s).R;
  assert.deepEqual([R.debts, R.need.rows[0].amt, R.owed.unknown.map(d => d.name)], [null, 3620, ['Mortgage']]);
  s.update(home, { payment: 0 });
  assert.deepEqual(read(s).R.owed.unknown, [], 'a typed 0 is an answer');
  s.update(card, { payChoice: 'Minimum', payment: null }); const m = metrics(s.doc, ref, { now: NOW });
  assert.equal(lineTagsOf(s.doc, m).debts, Math.round(m.inputs.debts.find(d => d.id === card).payment * 100) / 100, 'a card with no payment typed: the minimum the plan uses (M30)');
});

test('an amount typed on a group with no line under it is in the total and said on its own, as the Budget counts it', () => {
  const { s } = plan();
  s.add('spending', { amount: 300 }, { type: 'Transportation' });
  const m = metrics(s.doc, ref, { now: NOW }), R = lineTagsOf(s.doc, m);
  assert.equal(R.loose, 300); assert.deepEqual(R.looseGroups.map(g => g.key), ['Transportation']);
  assert.equal(R.total, 2350); assert.equal(R.total, m.inputs.lineTotal, 'one total with the Budget, the 300 card payment too');
});

test('a private line: what it serves and whose it is stay home, need or want stays so the totals match', () => {
  const { s, ids } = plan();
  s.update(ids.trip, { need: 'Want', whose: 'Other', serves: 'My garden', seen: 'Me and my coach' });
  const row = foldDoc(s.doc, SHARE, ref).records.find(r => r.id === ids.trip);
  assert.deepEqual([row.values.need, row.values.whose, row.values.serves], ['Want', undefined, undefined]);
  assert.equal(s.get(ids.trip).values.serves, 'My garden', 'the plan itself is untouched');
});

test('the spreadsheet there and back: the tags and the list come home untouched, and typed in the sheet they land', () => {
  const { s, ids } = plan();
  s.setDoc('profile', { whatMatters: ['Family', 'Friends and community', 'My garden'] });
  s.update(ids.rent, { need: 'Need', whose: 'Family', serves: 'My garden' });
  const grid = gridFromPlan(buildWorkbook(s.doc, ref, { now: NOW }));
  assert.deepEqual(linesOf(compare(grid, s.doc, { ref })), [], 'untouched, nothing changed');
  const where = locate(grid), t = where.tables.spending, col = k => t.keys.indexOf(k), row = name => t.data.find(ri => grid[t.tab][ri][col('name')] === name);
  assert.ok(col('need') > 0 && col('whose') > 0 && col('serves') > 0, 'a column each on Money out');
  assert.deepEqual(['need', 'whose', 'serves'].map(k => grid[t.tab][row('Rent')][col(k)]), ['Need', 'Family', 'My garden']);
  grid[t.tab][row('Groceries')][col('need')] = 'Want'; grid[t.tab][row('Groceries')][col('serves')] = 'Family'; grid[t.tab][row('Rent')][col('whose')] = null;
  const list = where.fields.get('profile.whatMatters');
  assert.ok(list, 'the list has its box on The future');
  const res = compare(grid, s.doc, { ref });
  assert.equal(linesOf(res).length, 3);
  for (const l of linesOf(res)) l.decision = 'keep';
  applyChanges(s, res);
  assert.deepEqual([s.get(ids.food).values.need, s.get(ids.food).values.serves, s.get(ids.rent).values.whose, s.get(ids.rent).values.need], ['Want', 'Family', null, 'Need']);
  assert.deepEqual(mattersOf(s.doc), ['Family', 'Friends and community', 'My garden']);
});

test('the spreadsheet\'s own formulas give the same month by tag, recalculated in LibreOffice', { skip: WB_MISSING, timeout: 120000 }, async () => {
  const { s, ids } = plan();
  s.setDoc('profile', { whatMatters: ['Family', 'My garden and bees'] });
  s.update(ids.rent, { need: 'Need', whose: 'Family' }); s.update(ids.power, { need: 'Need' }); s.update(ids.trip, { need: 'Want', whose: 'Me', serves: 'My garden and bees' }); s.update(ids.blank, { need: 'Want', serves: 'Family' });
  s.update(ids.card, { need: 'Need' }); // a payment to a debt is a need with or without a tag, and counted once
  const res = await check([['tags', () => s.doc]], { now: NOW, keep: true });
  assert.deepEqual(res.tags.filter(o => /M8B/.test(o.where)).map(lineOf), [], 'each formula gives the app\'s number');
  const got = {}; res.tags.wb.getWorksheet('Math').eachRow(r => { const id = String(r.getCell(1).value ?? ''), v = r.getCell(3).value; if (id.startsWith('M8B')) got[id.replace('M8B · ', '')] = v?.formula ? v.result ?? 0 : v; });
  assert.deepEqual([got.M8B, got.want, got.lines, got.none, got.family, got.me, got.p2], [1550, 100, 1750, 400, 1200, 100, 100], 'needs 1,200 + 50 + the 300 card payment, wants 100, not tagged the 400 of groceries');
  assert.deepEqual([got.partner, got.p1, got.p3].map(v => v || ''), ['', '', ''], 'no line, or no amount yet: blank');
});
