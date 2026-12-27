// The profit engine of a one-person business (js/math/profit.js), worked by hand: leads, room and price give the
// month's profit; what holds it back; what a little more of each lever adds; how many could say no at a higher price;
// how many it takes to cover a month. Empty is never zero.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PROFIT_KEYS, profitOf, profitMore, profitSlack, profitUnitsFor } from '../js/math/profit.js';

const near = (a, b, tol = 0.005) => assert.ok(a != null && Math.abs(a - b) < tol, `${a} is not ${b}`);
// A made-up tutor: 10 people ask in a month and 4 of 10 say yes; she can do 12; one is $150 and costs her $20; $100 a
// month goes out with no clients too. One takes 2 hours, she takes 4 weeks off, and 25% is set aside for tax.
const TUTOR = { asks: 10, yes: 0.4, room: 12, price: 150, cost: 20, fixed: 100, hours: 2, off: 4, share: 0.25 };

test('the month by hand: 4 want in, 4 x $130 less $100 is $420', () => {
  const P = profitOf(TUTOR);
  assert.equal(P.each, 130); assert.equal(P.want, 4); assert.equal(P.served, 4);
  assert.equal(P.open, 8, '12 spots less 4'); assert.equal(P.away, 0); assert.equal(P.holds, 'asks');
  assert.equal(P.moneyIn, 600); assert.equal(P.costs, 80);
  assert.equal(P.before, 520, '600 less 80'); assert.equal(P.profit, 420, 'less the 100 of the month');
  assert.equal(P.full, 1460, '12 x 130 = 1,560 less 100');
  near(P.even, 100 / 130); near(P.evenAsks, 100 / 130 / 0.4); // 0.77 of one pays for the month's costs: 1.92 people asking
  near(P.perHour, 52.5); // 420 over 4 x 2 hours
  assert.equal(P.keep, 315, '420 less a quarter');
  near(P.year, 4560); // 520 x 12 x 48/52 = 5,760, less 12 x 100
});

test('ten percent more of each lever, by hand: price $60, people $52, costs $18, room nothing', () => {
  const M = profitMore(TUTOR);
  assert.deepEqual(M.rows.map(r => r.k), ['price', 'asks', 'costs', 'room']);
  const of = k => M.rows.find(r => r.k === k).add;
  near(of('price'), 60); // 4 x $15
  near(of('asks'), 52); // 4.4 want in: 0.4 x 130
  near(of('costs'), 18); // 4 x $2, and $10 of the month
  near(of('room'), 0); // 8 spots are open already
});

test('the other side of a higher price: at $165, 3.59 people give the same profit, so 0.41 of the 4 could say no', () => {
  const S = profitSlack(TUTOR);
  near(S.at, 165); near(S.need, 520 / 145); near(S.leave, 4 - 520 / 145); near(S.share, 1 - 520 / 145 / 4);
  // the same profit, checked the long way
  near(profitOf({ ...TUTOR, price: S.at, asks: S.need / TUTOR.yes }).profit, 420);
});

test('a full month: 15 want in and there is room for 12, so more people add nothing and room does', () => {
  const full = { asks: 30, yes: 0.5, room: 12, price: 80, cost: 5, fixed: 300 }, P = profitOf(full), of = k => profitMore(full).rows.find(r => r.k === k).add;
  assert.equal(P.served, 12); assert.equal(P.away, 3); assert.equal(P.open, 0); assert.equal(P.holds, 'room');
  assert.equal(P.profit, 600, '12 x 75 less 300'); assert.equal(P.full, 600);
  near(of('asks'), 0); near(of('room'), 90); near(of('price'), 96); near(of('costs'), 36); // 1.2 x 75; 12 x 8; 12 x 0.5 + 30
  const S = profitSlack(full);
  near(S.need, 900 / 83); near(S.leave, 15 - 900 / 83); // the 3 on the list go first: 4.16 of the 15 could say no
});

test('to cover $1,400 of the month after 25% tax: 15.1 clients, 37.8 people asking, more than the room', () => {
  const U = profitUnitsFor({ ...TUTOR, month: 1400 / 0.75 });
  near(U.units, (1866.6667 + 100) / 130); near(U.asks, 37.82); assert.equal(U.fits, false); near(U.short, U.units - 4);
  assert.equal(profitUnitsFor({ ...TUTOR, month: 300 }).fits, true);
  const part = profitUnitsFor({ month: 1300, price: 150, cost: 20 }); // the monthly costs are not known: said, not guessed
  assert.equal(part.units, 10); assert.equal(part.withFixed, false); assert.equal(part.asks, null); assert.equal(part.fits, null); assert.equal(part.short, null);
});

test('empty is not zero, and 0 is an answer', () => {
  const none = profitOf({});
  assert.equal(none.ready, false); assert.deepEqual(none.missing, PROFIT_KEYS);
  for (const k of ['each', 'want', 'served', 'before', 'profit', 'full', 'even', 'keep', 'year', 'perHour', 'holds', 'open', 'away']) assert.equal(none[k], null, k);
  assert.deepEqual(profitMore({}).rows, []); assert.equal(profitSlack({}), null); assert.equal(profitUnitsFor({}), null);
  const noFixed = profitOf({ ...TUTOR, fixed: null });
  assert.equal(noFixed.profit, null); assert.equal(noFixed.before, 520, 'the profit before the monthly costs is known'); assert.deepEqual(noFixed.missing, ['fixed']);
  const noAsks = profitOf({ ...TUTOR, asks: '' });
  assert.equal(noAsks.profit, null); assert.equal(noAsks.full, 1460, 'with every spot taken is still known');
  assert.equal(profitOf({ ...TUTOR, off: null }).year, null); assert.equal(profitOf({ ...TUTOR, hours: null }).perHour, null);
  const quiet = profitOf({ ...TUTOR, asks: 0 }); // nobody asked this month
  assert.equal(quiet.served, 0); assert.equal(quiet.profit, -100); assert.equal(quiet.keep, -100, 'no tax on a month with no profit');
  assert.equal(profitOf({ ...TUTOR, fixed: 0 }).profit, 520);
});

test('one that costs more than it pays: more of them makes it worse, and no number of them covers a month', () => {
  const P = profitOf({ ...TUTOR, price: 20, cost: 25 });
  assert.equal(P.profit, -120); assert.equal(P.even, null); assert.equal(profitSlack({ ...TUTOR, price: 20, cost: 25 }), null);
  assert.equal(profitUnitsFor({ ...TUTOR, price: 20, cost: 25, month: 500 }), null);
  assert.equal(profitMore({ ...TUTOR, price: 20, cost: 25 }).rows.at(-1).k, 'asks', 'more people would take from it');
});

test('the copy in the game is current (node tools/game_profit_build.mjs)', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('../tools/game_profit_build.mjs', import.meta.url)), '--check'], { stdio: 'pipe' });
});
