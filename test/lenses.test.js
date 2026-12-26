// SPDX-License-Identifier: AGPL-3.0-only
// Lenses (SLAM-APP-ALL-1, sitting 3): js/math/lenses.js, with numbers worked by hand, and js/lenses.js on a household.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/math/lenses.js';
import { pyramidOf } from '../js/lenses.js';
import { Store, newHousehold } from '../js/records.js';
import { metrics } from '../js/math/metrics.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const NOW = new Date('2026-12-27T12:00:00Z');
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

test('the Life Pyramid, by hand: a month on each level and its share', () => {
  // Rent 1500 and groceries 500 start on the basics, health insurance 300 on safety, dining out 200 on belonging,
  // courses 100 on growth, giving 150 on purpose; streaming 30 has no starting level and no tap, so it waits.
  const cats = [{ cat: 'Rent or mortgage', key: 'Accommodation', amt: 1500 }, { cat: 'Groceries', key: 'Food', amt: 500 }, { cat: 'Health insurance', key: 'Therapy', amt: 300 },
    { cat: 'Dining out', key: 'Food', amt: 200 }, { cat: 'Education', key: 'Other', amt: 100 }, { cat: 'Giving', key: 'Other', amt: 150 }, { cat: 'Streaming', key: 'Bills', amt: 30 }];
  const P = L.lnPyramid(cats);
  assert.equal(P.ready, true);
  assert.deepEqual(P.levels.map(l => [l.id, l.amt]), [['basics', 2000], ['safety', 300], ['belonging', 200], ['growth', 100], ['purpose', 150]]);
  assert.equal(P.placedTotal, 2750); assert.equal(P.total, 2780); assert.equal(P.unplaced, 30);
  near(P.base, 2000 / 2750); // 72.7% of what is placed is the base
  assert.equal(P.above, 450); // 200 + 100 + 150
  assert.equal(P.widest, 'basics'); assert.equal(P.own, 0); assert.equal(P.placed, 6); assert.equal(P.of, 7);
  // the person's taps win: streaming is a way to be with their people, and dining out is a basic for them
  const Q = L.lnPyramid(cats, { Streaming: 'belonging', 'Dining out': 'basics', Giving: 'not a level' });
  assert.deepEqual(Q.levels.map(l => l.amt), [2200, 300, 30, 100, 150]);
  assert.equal(Q.unplaced, 0); assert.equal(Q.own, 2);
  assert.equal(Q.cats.find(c => c.cat === 'Giving').own, false, 'a tap that is not a level is not a tap');
  near(Q.levels[0].share, 2200 / 2780);
});

test('the Life Pyramid with nothing to read says what it needs and shows no number', () => {
  assert.deepEqual([L.lnPyramid([]).ready, L.lnPyramid([]).need], [false, 'amounts on your Budget lines']);
  const P = L.lnPyramid([{ cat: 'Streaming', key: 'Bills', amt: 30 }, { cat: 'Rent or mortgage', key: 'Accommodation', amt: null }, { cat: 'Travel', key: 'Wants', amt: 0 }]);
  assert.equal(P.ready, false); assert.equal(P.of, 1); assert.equal(P.need, 'a level tapped for at least one category');
  assert.equal(P.levels.every(l => l.share === null && l.amt === 0), true, 'a blank is not a zero share');
});

test('the planner: the pyramid reads the Budget\'s own lines (your share), and a tap is kept in settings.lenses', () => {
  const s = new Store(newHousehold({ name: 'T' }));
  s.add('bill', { name: 'Rent', amount: 1200, per: 'month', values: { draftt: 'Accommodation', category: 'Rent or mortgage' } });
  s.add('bill', { name: 'Electric', amount: 100, per: 'month', values: { draftt: 'Accommodation', category: 'Electric, gas, water' } });
  s.add('bill', { name: 'Dates', amount: 1200, per: 'year', values: { draftt: 'Wants', category: 'Dates' } });
  s.add('bill', { name: 'Card payment', amount: 300, per: 'month', values: { draftt: 'Debt' } });
  let P = pyramidOf(s.doc, metrics(s.doc, ref, { now: NOW }));
  assert.deepEqual(P.levels.map(l => l.amt), [1300, 0, 100, 0, 0], 'a yearly line counts a twelfth; the debt payment is not spending');
  s.setDoc('settings', { lenses: { pyramid: { Dates: 'purpose' } } });
  P = pyramidOf(s.doc, metrics(s.doc, ref, { now: NOW }));
  assert.deepEqual(P.levels.map(l => l.amt), [1300, 0, 0, 0, 100]);
  s.undo();
  assert.equal(pyramidOf(s.doc, metrics(s.doc, ref, { now: NOW })).levels[2].amt, 100, 'undoable like any change');
});

// ---------- the drive to work (commute.html) ----------
test('the drive to work, by hand: 15 miles and 30 minutes each way, 5 days a week', async () => {
  const { lnCommute, LN_COMMUTE } = await import('../js/math/lenses.js');
  assert.equal(LN_COMMUTE.weeks, 48);
  const R = lnCommute({ miles: 15, minutes: 30, days: 5, perMile: 0.725, hourly: 25 });
  assert.equal(R.trips, 480, '2 x 5 days x 48 weeks');
  assert.equal(R.driveHours, 240, '480 trips x 30 minutes / 60');
  assert.equal(R.milesYear, 7200, '480 x 15');
  assert.ok(Math.abs(R.cost - 5220) < 1e-9, '7,200 miles x $0.725');
  assert.ok(Math.abs(R.payHours - 208.8) < 1e-9, '$5,220 / $25 an hour');
  assert.ok(Math.abs(R.hours - 448.8) < 1e-9, '240 driving + 208.8 paying');
  assert.ok(Math.abs(R.workDays - 56.1) < 1e-9, '448.8 / 8');
  assert.ok(Math.abs(R.closer.cost - 348) < 1e-9, 'one mile closer: 480 x $0.725');
  assert.equal(R.closer.hours, 16, '2 minutes a mile x 480 trips / 60');
});
test('the drive to work: empty is not zero', async () => {
  const { lnCommute } = await import('../js/math/lenses.js');
  assert.equal(lnCommute({}).ready, false);
  assert.equal(lnCommute({ miles: 15, minutes: 30 }).ready, false, 'no days a week yet');
  assert.equal(lnCommute({ days: 5 }).ready, false, 'neither miles nor minutes');
  const noPay = lnCommute({ miles: 10, minutes: 20, days: 3, perMile: 0.725 });
  assert.equal(noPay.payHours, null); assert.equal(noPay.hours, null, 'no pay: no total in hours'); assert.equal(noPay.driveHours, 96); assert.ok(Math.abs(noPay.cost - 2088) < 1e-9);
  const noMiles = lnCommute({ minutes: 20, days: 3, perMile: 0.725, hourly: 30 });
  assert.equal(noMiles.cost, null); assert.equal(noMiles.driveHours, 96); assert.equal(noMiles.workDays, 12);
  const noMin = lnCommute({ miles: 10, days: 3, perMile: 0.725, hourly: 30 });
  assert.equal(noMin.driveHours, null); assert.equal(noMin.hours, null); assert.ok(Math.abs(noMin.payHours - 69.6) < 1e-9);
});
test('every lens page is a page drawn by the one renderer, on the hub shelf and in the layout check, with the IRS rate read from the reference data', async () => {
  const { readFileSync, existsSync } = await import('node:fs');
  const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  globalThis.document ??= { documentElement: { dataset: {} } };
  const { LENS_SPECS, LENS_SHELF } = await import('../js/solo/lenses.js');
  assert.deepEqual(LENS_SHELF.map(x => x[0]).sort(), Object.keys(LENS_SPECS).sort());
  const layout = read('tools/e2e/layout.cjs'), view = read('js/solo/lenses.js');
  for (const id of Object.keys(LENS_SPECS)) {
    assert.ok(existsSync(new URL(`../${id}.html`, import.meta.url)), `${id}.html`);
    assert.match(read(`${id}.html`), new RegExp(`data-tool="${id}"`)); assert.ok(layout.includes(`'${id}'`), `${id} in the layout check`);
    const S = LENS_SPECS[id]; assert.ok(S.title && S.why && S.fields.length && S.run && S.answer, id);
  }
  assert.doesNotMatch(view, /0\.725|\*\* |Math\.pow/, 'no rate typed in and no growth worked out in the view');
  const ref = JSON.parse(read('data/reference-2026.json'));
  const R = LENS_SPECS.commute.run({ miles: 15, minutes: 30, days: 5, wage: 25 }, ref, null), A = LENS_SPECS.commute.answer(R);
  assert.equal(A.big, '449 hours'); assert.match(A.line, /7,200 miles at 72\.5 cents a mile is \$5,220 a year/);
});

// ---------- in or out of pocket (pocket.html), the four quadrants (quadrant.html) ----------
test('in or out of pocket, by hand: a rental, a home you live in, and a thing with no numbers', async () => {
  const { lnPocket } = await import('../js/math/lenses.js');
  const rental = lnPocket({ brings: 2000, payment: 1200, costs: 400, value: 300000, owed: 200000 });
  assert.equal(rental.net, 400, '2,000 - 1,200 - 400'); assert.equal(rental.year, 4800); assert.equal(rental.side, 'in'); assert.equal(rental.equity, 100000);
  assert.ok(Math.abs(rental.cashOn - 0.048) < 1e-12, '4,800 / 100,000');
  const home = lnPocket({ payment: 1800, costs: 600, value: 400000, owed: 250000 });
  assert.equal(home.net, -2400); assert.equal(home.side, 'out'); assert.equal(home.year, -28800); assert.equal(home.equity, 150000); assert.ok(Math.abs(home.cashOn + 0.192) < 1e-12);
  assert.equal(lnPocket({}).ready, false); assert.equal(lnPocket({ value: 5000 }).ready, false, 'a price alone says nothing about cash');
  const fund = lnPocket({ brings: 50 }); assert.equal(fund.net, 50); assert.equal(fund.equity, null, 'no value typed: net worth left out'); assert.equal(fund.cashOn, null);
  assert.equal(lnPocket({ brings: 500, payment: 500 }).side, 'even');
  assert.equal(lnPocket({ brings: 100, value: 1000, owed: 1500 }).cashOn, null, 'owing more than it is worth: no rate');
});
test('the four quadrants, by hand: 4,000 from a job, 1,000 self-employed, 0 business, 500 from investments', async () => {
  const { lnQuadrant } = await import('../js/math/lenses.js');
  const R = lnQuadrant({ job: 4000, self: 1000, investing: 500, spending: 4000 });
  assert.equal(R.total, 5500); assert.equal(R.working, 5000); assert.equal(R.without, 500); assert.equal(R.widest, 'job');
  assert.ok(Math.abs(R.withoutShare - 500 / 5500) < 1e-12); assert.equal(R.covered, 0.125, '500 / 4,000');
  assert.deepEqual(R.parts.map(p => p.letter), ['E', 'S', 'B', 'I']); assert.ok(Math.abs(R.parts.reduce((t, p) => t + p.share, 0) - 1) < 1e-12);
  assert.equal(lnQuadrant({}).ready, false); assert.equal(lnQuadrant({ job: 0 }).ready, false, 'no income: no shares');
  assert.equal(lnQuadrant({ job: 3000 }).covered, null, 'no spending typed: no cover');
});

// Dec 27 2026: the answer's chart (js/site/chart.js) had its rules in css/site.css, which the pages that open by address
// never load, so on 49 pages the bars were plain text. The rules live in css/start.css, which every such page loads.
test('every page that draws an answer chart loads the stylesheet that has the chart rules', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
  const start = read('css/start.css');
  for (const c of ['.sc-chart', '.sc-bar', '.sc-track', '.sc-fill', '.sc-line', '.sc-cap']) assert.ok(start.includes(`${c} {`), `${c} in css/start.css`);
  assert.doesNotMatch(read('css/site.css'), /^\.sc-/m, 'one copy of the chart rules');
  const draws = readdirSync(root).filter(f => f.endsWith('.html')).filter(f => /js\/solo\/(canon|cards|retireguide)\.js/.test(read(f)));
  assert.ok(draws.length > 60, `${draws.length} pages`);
  assert.deepEqual(draws.filter(f => !/href="css\/start\.css"/.test(read(f))), []);
});
