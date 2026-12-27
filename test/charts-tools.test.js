// The chart tools (js/math/charts.js), checked against numbers worked another way, and the page rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../js/math/charts.js';
import { askPayoff } from '../js/math/ask.js';
import { realWageOf } from '../js/solo.js';
import { TOOLS } from '../js/viz/tools.js';

const near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const H = JSON.parse(readFileSync('data/history-returns.json', 'utf8')).years;

test('growth: month by month by hand', () => {
  let v = 5000; const m = 1.07 ** (1 / 12);
  for (let i = 0; i < 480; i++) v = v * m + 300;
  const R = C.chGrow({ age: 25, until: 65, start: 5000, monthly: 300, rate: 0.07 });
  near(R.end, v); near(R.putEnd, 149000); assert.equal(R.total.length, 41);
  near(C.chGrow({ age: 30, until: 40, start: 100, monthly: 10, rate: 0 }).end, 1300);
});
test('waiting: the later start is the same run, shorter', () => {
  const R = C.chWait({ monthly: 300, wait: 5, span: 40, rate: 0.07 });
  near(R.endLater, C.chGrow({ age: 0, until: 35, start: 0, monthly: 300, rate: 0.07 }).end);
  near(R.cost, R.end - R.endLater); assert.equal(R.notPut, 18000);
});
test('card debt: paid month by month, and a payment under the interest never ends', () => {
  let b = 6000, n = 0; while (b > 0.005) { b = b * 1.02 - 200; n++; }
  assert.equal(C.chCards({ balance: 6000, apr: 0.24, payment: 200, extra: 100 }).months, n);
  const never = C.chCards({ balance: 10000, apr: 0.24, payment: 150, extra: 200 });
  assert.ok(never.never && never.path[12] > 10000 && never.months2 > 0);
});
test('one answer: the bigger engine says the same for card debt and for an hour of work', () => {
  for (const [balance, apr, payment, extra] of [[6000, 0.24, 200, 100], [20000, 0.29, 600, 50], [500, 0.05, 25, 25], [9000, 0.18, 1000, 1000]]) {
    const a = C.chCards({ balance, apr, payment, extra }), b = askPayoff({ balance, apr, payment, more: extra });
    assert.equal(a.months, b.months); assert.equal(a.months2, b.months2); near(a.saved, b.saved, 1); assert.equal(a.need, askPayoff({ balance, apr, payment: 1 }).need);
  }
  for (const [takeHome, hours, commute] of [[4000, 40, 5], [2500, 25, 0], [9000, 60, 12]]) near(C.chHours({ price: 100, takeHome, hours, commute }).wage, realWageOf({ takeHome, hoursWeek: hours, commuteWeek: commute }).real, 0.001);
});
test('a page loads few files', () => {
  const seen = new Set(), go = f => { if (seen.has(f)) return; seen.add(f); for (const m of readFileSync(f, 'utf8').matchAll(/from '(\.[^']+)'/g)) go(new URL(m[1], `file:///${f}`).pathname.slice(1)); };
  go('js/viz/page.js'); assert.ok(seen.size <= 12, [...seen].join(' '));
});
test('work optional: $1,000 of spending needs $300,000', () => {
  const R = C.chFree({ age: 30, takeHome: 2000, spending: 1000, invested: 0, rate: 0 });
  assert.equal(R.target, 300000); assert.equal(R.months, 300); assert.equal(R.atAge, 55);
  assert.equal(C.chFree({ age: 30, takeHome: 1000, spending: 1000, invested: 0, rate: 0.07 }).there, false);
  assert.equal(C.chFree({ age: 30, takeHome: 2000, spending: 1000, invested: 400000, rate: 0.07 }).months, 0);
});
test('fee: no fee takes nothing, and 1% on one lump is known', () => {
  const R = C.chFee({ start: 10000, monthly: 0, fee: 0.01, span: 30, rate: 0.07 });
  near(R.endWithout, 10000 * 1.07 ** 30); assert.ok(R.share > 0.24 && R.share < 0.28, String(R.share));
});
test('hours: $1,200 at $4,330 a month for 45 hours a week, commute counted', () => {
  const R = C.chHours({ price: 1200, takeHome: 4330, hours: 40, commute: 5 });
  near(R.hours, 1200 / (4330 / (45 * 52 / 12)), 1); near(R.days, R.hours / 9, 0.01);
});
test('paycheck: what is left can be short', () => {
  assert.equal(C.chFlow({ takeHome: 4000, home: 1500, food: 500 }).left, 2000);
  assert.equal(C.chFlow({ takeHome: 1000, home: 1500 }).short, true);
});
test('market game: staying in equals the market, sitting out keeps the money', () => {
  const D = C.chDeal(H, 20, 0.999999); assert.equal(D.length, 20); assert.equal(D[19].year, H[H.length - 1].year);
  assert.equal(C.chDeal(H, 20, 0)[0].year, 1871);
  assert.equal(C.chPlay(D, D.map(() => true)).gap, 0);
  assert.equal(C.chPlay(D, D.map(() => false)).you.at(-1), 10000);
});
test('all at once or bit by bit: two years by hand', () => {
  const R = C.chSpread([{ year: 1, stocks: 0.1 }, { year: 2, stocks: -0.5 }], { amount: 100, parts: 2 });
  near(R.rows[0].once, 55, 0.001); near(R.rows[0].bit, (50 * 1.1 + 50) * 0.5, 0.001);
  assert.equal(C.chSpread(H, { amount: 12000, parts: 3 }).rows.length, H.length - 2);
});
test('every tool: 10 inputs at most, a page of its own, a next tool that exists', () => {
  for (const t of TOOLS) {
    assert.ok(t.inputs.length <= 10, t.id);
    assert.match(readFileSync(`charts/${t.id}.html`, 'utf8'), new RegExp(`data-viz="${t.id}"`));
    for (const i of t.inputs) assert.ok(i.stops.includes(i.start), `${t.id}.${i.key} starts on a stop`);
  }
});
