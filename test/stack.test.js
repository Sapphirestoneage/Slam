// SPDX-License-Identifier: AGPL-3.0-only
// My stack (js/math/stack.js, NEXTQ-1 step 5): several answers on one timeline, and where the stack is kept (js/profile.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STACK_SLOTS, stackRun, stackTotals, stackConflicts, pairsWell, stackMove, stackWhen } from '../js/math/stack.js';
import { STACK_KEYS, stackOf, stackPut, stackTake, stackOrder } from '../js/profile.js';
import { Store, newHousehold } from '../js/records.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), ref = JSON.parse(read('data/reference-2026.json'));
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
const base = { takeHome: 6000, spending: 4500, cash: 20000, invested: 50000, debt: null };
const buy = { tool: 'rentbuy', name: 'Buy a home', effects: [{ kind: 'oneTime', amount: -72000 }, { kind: 'monthly', amount: -800 }, { kind: 'asset', amount: 400000, growth: 0.03 }, { kind: 'debt', amount: 320000, growth: 0.065, end: 360 }] };
const fund = { tool: 'efund', name: 'Emergency fund', effects: [{ kind: 'asset', amount: 27000, as: 'cash' }] };
const card = { tool: 'payoff', name: 'Card payoff', effects: [{ kind: 'debt', amount: 5000, growth: 0.22, end: 30 }, { kind: 'monthly', amount: -230, end: 30 }] };

test('nothing stacked: what is left each month is invested, and cash stays where it is', () => {
  const R = stackRun([], base, ref);
  const g = (1.07 * 1.02) ** (1 / 12); // a month of growth, before inflation is taken back out
  assert.equal(R.flowNow, 1500); near(R.cash[0], 20000); near(R.invested[0], 50000 * g + 1500, 0.01);
  // a year on, in today's dollars: $50,000 grown 7% after inflation, plus 12 deposits of $1,500
  const rm = 1.07 ** (1 / 12); let b = 50000 * 1.07 * 1.02 ** (1 / 12); for (let m = 0; m < 12; m++) b += 1500 * rm ** (11 - m);
  near(R.invested[11], b, 0.01);
  near(R.netWorth[0], 20000 + 50000 * g + 1500, 0.01);
  assert.ok(R.fiMonth > 200 && R.fiMonth < 320, `FI in about 24 years: ${R.fiMonth}`); // $1,350,000 needed
  assert.deepEqual(R.missing, []); assert.deepEqual(stackRun([], {}, ref).missing, ['takeHome', 'spending', 'cash', 'invested']);
  assert.equal(stackRun([], {}, ref).fiMonth, null, 'no spending on file: no FI date is made up');
});

test('a piece that uses no cash starts today; its monthly amount changes the cash flow', () => {
  const R = stackRun([card], { ...base, debt: 5000 }, ref);
  assert.equal(R.pieces[0].start, 0); assert.equal(R.pieces[0].end, 30); assert.equal(R.flowNow, 1270);
  near(R.netWorth[0], 20000 + 50000 * (1.07 * 1.02) ** (1 / 12) + 1270 - 5000, 0.01); // the card in the piece stands in for the $5,000 on file: counted once
});

test('order changes timing: whoever is first gets today\'s cash first', () => {
  const a = stackRun([buy, fund], base, ref), b = stackRun([fund, buy], base, ref);
  assert.ok(a.pieces[0].start > 24 && a.pieces[0].start < 60, `the down payment is saved first: month ${a.pieces[0].start}`);
  assert.equal(a.pieces[1].start, a.pieces[0].start, 'the fund waits its turn behind it');
  assert.equal(b.pieces[0].start, 0); assert.ok(b.pieces[1].start > a.pieces[0].start, 'with the fund first, the home waits longer');
  assert.equal(a.pieces[0].short, false); assert.equal(a.low, null, 'it waited, so cash never fell under little e');
  assert.ok(a.cash.every(c => c >= 999), 'cash holds little e');
});

test('what to look at: the same cash counted twice, cash under little e, or no cash on file', () => {
  const two = stackRun([buy, fund], base, ref), C = stackConflicts(two, base);
  assert.equal(C[0].kind, 'sameCash'); assert.equal(C[0].need, 99000); assert.equal(C[0].have, 20000); assert.equal(C[0].pieces.length, 2);
  assert.deepEqual(stackConflicts(stackRun([buy], { ...base, cash: 200000 }, ref), { ...base, cash: 200000 }), []);
  // spending over pay: waiting cannot help, so the piece starts now and the run says cash falls under little e
  const tight = { takeHome: 4000, spending: 4200, cash: 30000, invested: 0 }, T = stackRun([buy], tight, ref), L = stackConflicts(T, tight);
  assert.equal(T.pieces[0].start, 0); assert.equal(T.pieces[0].short, true); assert.equal(L.at(-1).kind, 'lowCash'); assert.equal(L.at(-1).month, 0); assert.deepEqual(L.at(-1).short, ['Buy a home']);
  assert.equal(stackConflicts(stackRun([fund], { takeHome: 5000, spending: 4000 }, ref), { takeHome: 5000, spending: 4000 })[0].kind, 'noCash');
});

test('totals: with the pieces and without, in today\'s dollars', () => {
  const T = stackTotals([card, fund], { ...base, debt: 5000 }, ref);
  assert.equal(T.without.flowNow, 1500); assert.equal(T.with.flowNow, 1270);
  assert.ok(T.with.at[5] > 0 && T.with.at[10] > T.with.at[5] && T.with.at[20] > T.with.at[10]);
  assert.ok(T.with.fiMonth >= T.without.fiMonth, 'holding more cash and paying interest does not bring FI closer');
  // a raise is pay, not a change in spending: it brings FI closer and leaves the amount needed alone
  const up = stackTotals([{ tool: 'windfall', name: 'A raise', effects: [{ kind: 'monthly', amount: 400, as: 'income' }] }], base, ref);
  assert.ok(up.with.fiMonth < up.without.fiMonth);
});

test('pairs well with: tools that share an input or an output, stackable ones first', () => {
  const tools = JSON.parse(read('data/site/tools.json')).tools;
  for (const t of tools) assert.ok(Array.isArray(t.io) && t.io.length, `${t.id}: says what it reads or gives (io)`);
  assert.deepEqual(tools.filter(t => t.stack).map(t => t.id).sort(), ['car', 'debtinvest', 'efund', 'payoff', 'rentbuy', 'windfall']);
  const P = pairsWell(['rentbuy'], tools);
  assert.ok(P.length > 0 && P.length <= 3); assert.ok(P.every(x => x.tool.id !== 'rentbuy' && x.shared.length));
  assert.ok(P[0].tool.stack, 'a tool that can be stacked comes first');
  assert.deepEqual(pairsWell([], tools), []);
});

test('moving a piece, and a month as a date', () => {
  assert.deepEqual(stackMove(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']); assert.deepEqual(stackMove(['a', 'b'], 0, 5), ['a', 'b']);
  assert.deepEqual(stackWhen(14, new Date('2026-12-20T12:00:00Z')), { year: 2028, month: 1, years: 1.2 }); assert.equal(stackWhen(null), null);
});

test('the stack is kept with the plan: four slots, one piece a tool in each', () => {
  assert.deepEqual(STACK_KEYS, STACK_SLOTS.map(s => s[0]));
  const st = new Store(newHousehold({ name: 'Sam' }));
  assert.deepEqual(stackOf(st.doc, 'main'), []);
  assert.equal(stackPut(st, 'main', { tool: 'efund', name: 'Emergency fund', page: 'emergency-fund-size.html', values: { age: 30 }, effects: fund.effects }), true);
  stackPut(st, 'main', { ...card, page: 'credit-card-payoff.html', values: {} }); stackPut(st, 'sim1', { ...card, values: {} });
  stackPut(st, 'main', { tool: 'efund', name: 'Emergency fund', values: { age: 40 }, effects: fund.effects });
  assert.deepEqual(stackOf(st.doc, 'main').map(p => [p.tool, p.values.age ?? null]), [['efund', 40], ['payoff', null]], 'stacking a tool again takes the old piece\'s place');
  assert.ok(stackOf(st.doc, 'main')[0].at);
  stackOrder(st, 'main', stackMove(stackOf(st.doc, 'main'), 0, 1)); assert.deepEqual(stackOf(st.doc, 'main').map(p => p.tool), ['payoff', 'efund']);
  stackTake(st, 'main', 'payoff'); assert.deepEqual(stackOf(st.doc, 'main').map(p => p.tool), ['efund']); assert.equal(stackOf(st.doc, 'sim1').length, 1);
  assert.equal(stackPut(st, 'main', { tool: 'x' }), false); assert.throws(() => stackPut(st, 'sim9', card));
});
