// SPDX-License-Identifier: AGPL-3.0-only
// Lenses (SLAM-APP-ALL-1, sitting 3): js/math/lenses.js, with numbers worked by hand, and js/lenses.js on a household.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/math/lenses.js';
import { pyramidOf } from '../js/lenses.js';
import { Store, newHousehold } from '../js/records.js';
import { metrics } from '../js/math/metrics.js';
import { lnPriceFi } from '../js/math/lenses.js';
import { offer } from '../js/profile.js';
import { applyFastTrack } from '../js/fasttrack.js';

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

// ---------- sitting 3, the second set: the stage, dreamlining, the value equation, a pop-up test, the algebra of wealth, the regret check ----------
import { lnStage, LN_STAGE, lnDreamline, lnValue, lnPopup, lnAlgebra, lnRegret } from '../js/math/lenses.js';

test('the stage, by hand: $500 in and $0 out is building; 60% in stocks of $100,000 is 40 points and $40,000 from all stocks', () => {
  const B = lnStage({ adding: 500, invested: 100000, stockNow: 0.6 });
  assert.equal(B.stage, 'building'); assert.equal(B.net, 500); assert.equal(B.stock, LN_STAGE.building); assert.equal(B.gap, -0.4); assert.equal(B.move, 40000); assert.equal(B.rate, null);
  // living on it: $0 in, $3,000 out of $900,000: 36,000 / 900,000 = 4% a year; 90% in stocks is 15 points over 75%: $135,000 out of stocks
  const L = lnStage({ adding: 0, taking: 3000, invested: 900000, stockNow: 0.9 });
  assert.equal(L.stage, 'living'); assert.equal(L.net, -3000); assert.equal(L.stock, 0.75); assert.equal(L.rest, 0.25); assert.equal(L.gap, 0.15); assert.equal(L.move, -135000); assert.equal(L.rate, 0.04);
  const E = lnStage({ adding: 1000, taking: 1000 }); assert.equal(E.stage, 'between'); assert.equal(E.gap, null); assert.equal(E.move, null);
  assert.equal(lnStage({}).ready, false, 'empty is not zero'); assert.equal(lnStage({ adding: 0, taking: 0 }).stage, 'between');
});

test('dreamlining, by hand: $12,000 and $3,000 over 12 months, $200 a month more, on $4,000 of spending', () => {
  const D = lnDreamline({ dreams: [{ name: 'Having', cost: 12000 }, { name: 'Doing', cost: 3000 }, { name: 'Being', cost: null }], months: 12, monthly: 200, spending: 4000, takeHome: 5000 });
  // 12,000/12 = 1,000; 3,000/12 = 250; + 200 = 1,450. Life: 4,000 x 1.3 = 5,200. 1,450 + 5,200 = 6,650. /30 = 221.67. Gap: 6,650 - 5,000 = 1,650
  assert.deepEqual(D.rows.map(d => d.month), [1000, 250]); assert.equal(D.oneTime, 15000); assert.equal(D.dreamMonth, 1450); assert.equal(D.life, 5200); assert.equal(D.tmi, 6650); assert.equal(D.tdi, 221.67); assert.equal(D.gap, 1650);
  // 6 months doubles the dreams' month: 2,000 + 500 + 200 = 2,700
  assert.equal(lnDreamline({ dreams: [{ cost: 12000 }, { cost: 3000 }], months: 6, monthly: 200, spending: 4000 }).dreamMonth, 2700);
  assert.deepEqual(lnDreamline({ spending: 4000 }).needs, ['a dream with a cost']); assert.deepEqual(lnDreamline({ dreams: [{ cost: 500 }], spending: 4000 }).needs, ['a timeline']);
  assert.deepEqual(lnDreamline({ dreams: [{ cost: 500 }], months: 6 }).needs, ['what you spend in a month']);
  assert.equal(lnDreamline({ monthly: 300, spending: 1000 }).tmi, 1600, 'a monthly dream alone needs no timeline'); assert.equal(lnDreamline({ dreams: [{ cost: 600 }], months: 6, spending: 1000 }).gap, null);
});

test('the value equation, by hand: want 4, sure 2, wait 4, work 2', () => {
  const V = lnValue({ outcome: 4, likely: 2, delay: 4, effort: 2 });
  // (4 x 2) / (4 x 2) = 1. One step: want 5 -> 10/8 = 1.25; sure 3 -> 12/8 = 1.5; wait 3 -> 8/6 = 1.333; work 1 -> 8/4 = 2
  assert.equal(V.top, 8); assert.equal(V.bottom, 8); assert.equal(V.value, 1);
  assert.deepEqual(V.steps.map(s => [s.key, s.to, Math.round(s.value * 1000) / 1000]), [['outcome', 5, 1.25], ['likely', 3, 1.5], ['delay', 3, 1.333], ['effort', 1, 2]]);
  assert.equal(V.best.key, 'effort'); assert.equal(V.best.gain, 1);
  const top = lnValue({ outcome: 5, likely: 5, delay: 1, effort: 1 }); assert.equal(top.value, 25); assert.equal(top.best, null, 'every tap at its end');
  assert.equal(lnValue({ outcome: 1, likely: 1, delay: 5, effort: 5 }).value, 0.04);
  assert.equal(lnValue({ outcome: 4 }).ready, false); assert.equal(lnValue({ outcome: 4 }).left, 3); assert.equal(lnValue({ outcome: 6, likely: 2, delay: 2, effort: 2 }).ready, false);
});

test('a pop-up test, by hand: $600 in, $150 spent, 20 hours, next to $30 an hour', () => {
  const P = lnPopup({ sales: 600, costs: 150, hours: 20, wage: 30 });
  // 600 - 150 = 450; / 20 = 22.50 an hour; 450/600 = 75% kept; 22.5/30 = 75% of the wage; to match: 150 + 30 x 20 = 750
  assert.equal(P.profit, 450); assert.equal(P.perHour, 22.5); assert.equal(P.margin, 0.75); assert.equal(P.vsWage, 0.75); assert.equal(P.salesToMatch, 750);
  const loss = lnPopup({ sales: 0, costs: 80, hours: 8 }); assert.equal(loss.profit, -80); assert.equal(loss.perHour, -10); assert.equal(loss.margin, null); assert.equal(loss.salesToMatch, null);
  assert.deepEqual(lnPopup({ costs: 10 }).needs, ['what came in', 'the hours it took']); assert.deepEqual(lnPopup({ sales: 10, hours: 0 }).needs, ['the hours it took']);
});

test('the algebra of wealth, by hand: focus 3, stoicism 2, time 4, diversification 3', () => {
  const A = lnAlgebra({ focus: 3, stoicism: 2, time: 4, diversification: 3 });
  // 3 + (2 x 4 x 3) = 27. One step up: focus +1; stoicism 3 x 4 x 3 = 36, +12; time 2 x 5 x 3 = 30, +6; diversification 2 x 4 x 4 = 32, +8
  assert.equal(A.product, 24); assert.equal(A.score, 27); assert.deepEqual(A.steps.map(s => s.gain), [1, 12, 6, 8]); assert.equal(A.best.key, 'stoicism');
  assert.equal(A.most, 130); assert.equal(A.least, 2); assert.equal(lnAlgebra({ focus: 1, stoicism: 1, time: 1, diversification: 1 }).score, 2); assert.equal(lnAlgebra({ focus: 5, stoicism: 5, time: 5, diversification: 5 }).score, 130);
  assert.equal(lnAlgebra({ focus: 5, stoicism: 5, time: 5, diversification: 5 }).best, null); assert.equal(lnAlgebra({ focus: 2, stoicism: 5, time: 5, diversification: 5 }).best.key, 'focus', 'only focus has a step left');
  assert.equal(lnAlgebra({ focus: 3 }).ready, false);
});

test('the regret check: the two regrets side by side, nothing else', () => {
  const R = lnRegret({ skip: 'alot', tried: 'some', undo: 'partly' });
  assert.equal(R.lean, 'try'); assert.equal(R.by, 1); assert.equal(R.undo, 'partly');
  assert.equal(lnRegret({ skip: 'none', tried: 'alot' }).lean, 'skip'); assert.equal(lnRegret({ skip: 'none', tried: 'alot' }).by, 2); assert.equal(lnRegret({ skip: 'some', tried: 'some' }).lean, 'even');
  assert.equal(lnRegret({ skip: 'alot' }).ready, false); assert.equal(lnRegret({ skip: 'alot' }).left, 1); assert.equal(lnRegret({ skip: 'alot', tried: 'none', undo: 'maybe' }).undo, null);
});

test('every calculator of the second set draws an answer from sample numbers, with its math, and names whose idea it is', async () => {
  const { LENS_SPECS, LENS_SHELF } = await import('../js/solo/lenses.js');
  const sample = { stage: { adding: 0, taking: 3000, invested: 900000, stockNow: 0.9 }, dreamline: { d1: 12000, d2: 3000, months: 12, monthly: 200, spending: 4000, takeHome: 5000 }, offer: { outcome: 4, likely: 2, delay: 4, effort: 2 },
    popup: { sales: 600, costs: 150, hours: 20, wage: 30 }, algebra: { focus: 3, stoicism: 2, time: 4, diversification: 3 }, regret: { skip: 'alot', tried: 'some', undo: 'no', cost: 20000, invested: 100000 } };
  const api = { store: { doc: { records: [], settings: {} } } }, ref = { mileage: { rate: 0.725 } };
  for (const [id, v] of Object.entries(sample)) {
    const S = LENS_SPECS[id]; assert.ok(S, id); assert.ok(LENS_SHELF.some(([p]) => p === id), `${id} is on the shelf`);
    const R = S.run(v, ref, api); assert.equal(R.ready, true, id);
    const A = S.answer(R), text = JSON.stringify([A, S.chart?.(R) ?? null], (k, x) => (x === null ? '' : x)); // a row's middle cell may be empty
    assert.ok(A.big && A.lead && A.math.length && A.fold[0][0] === 'Whose idea this is', id);
    assert.ok(!/NaN|undefined|null|Infinity|\u2014/.test(text), `${id}: ${text.match(/.{20}(NaN|undefined|null|Infinity)/)?.[0]}`);
    const E = S.run({}, ref, api); assert.equal(E.ready, false, `${id}: empty is not an answer`); assert.equal(typeof (typeof S.waiting === 'function' ? S.waiting({}, E) : S.waiting), 'string');
  }
  assert.match(LENS_SPECS.dreamline.answer(LENS_SPECS.dreamline.run(sample.dreamline)).big, /^\$6,650 a month$/);
  assert.match(LENS_SPECS.popup.answer(LENS_SPECS.popup.run(sample.popup, ref, api)).big, /^\$22\.50 an hour$/);
});

test('the price tag in FI days, by hand: $10,000 off $100,000 growing 7% with nothing added moves the date 569 days', async () => {
  const { lnPriceFi } = await import('../js/math/lenses.js'); const { fiMoveOf } = await import('../js/math/fi.js');
  const from = new Date('2026-12-27T12:00:00Z'), m = { inputs: { invested: 100000, realReturn: 0.07, withdrawalRate: 0.04 }, investing: { monthly: 0 }, fiNumber: { value: 1000000 } };
  // with nothing added the pile only grows: months to the number = ln(number / pile) / ln(1.07) x 12. $90,000 in place of
  // $100,000 adds ln(100/90) / ln(1.07) x 12 = 18.69 months; x 365.25 / 12 = 568.8 days
  const byHand = Math.log(100 / 90) / Math.log(1.07) * 365.25;
  assert.equal(Math.round(byHand), 569);
  const F = lnPriceFi(m, 10000, { from }); assert.equal(F.days, 569); assert.equal(F.later, true);
  assert.equal(F.days, fiMoveOf(m, { once: 10000 }, { from }).fineDays, 'one engine: the plan\'s own date');
  // looking back: the same money put in moves it sooner: ln(110/100) / ln(1.07) x 365.25 = 514.5 days
  const B = lnPriceFi(m, 10000, { from, back: true }); assert.equal(B.later, false); assert.ok(Math.abs(B.days - Math.log(110 / 100) / Math.log(1.07) * 365.25) <= 1, String(B.days));
  assert.equal(lnPriceFi(m, 0, { from }), null); assert.equal(lnPriceFi(null, 500, { from }), null); assert.equal(lnPriceFi({ inputs: {} }, 500, { from }), null);
  const more = { ...m, investing: { monthly: 1500 } }; assert.ok(lnPriceFi(more, 10000, { from }).days < F.days, 'a plan that adds each month is moved less by the same price');
});

test('one sum with the Budget: an amount typed straight onto a Budget group reaches the pyramid, and the two totals agree', () => {
  const s = new Store(newHousehold({ name: 'T' }));
  s.add('bill', { name: 'Rent', amount: 1200, per: 'month', values: { draftt: 'Accommodation', category: 'Rent or mortgage' } });
  const before = metrics(s.doc, ref, { now: NOW }), cats = before.inputs.categories.filter(c => !['Debt', 'Retirement'].includes(c.key));
  assert.equal(pyramidOf(s.doc, before).total, 1200);
  // type $600 a month on a group that has no lines, and $1,500 on the group whose one line is $1,200
  const empty = cats.find(c => c.amount == null), housing = cats.find(c => c.amount === 1200);
  s.add('spending', { amount: 600, per: 'month' }, { type: empty.key }); s.add('spending', { amount: 1500, per: 'month' }, { type: housing.key });
  const m = metrics(s.doc, ref, { now: NOW }), P = pyramidOf(s.doc, m);
  const budget = m.inputs.categories.filter(c => !['Debt', 'Retirement'].includes(c.key)).reduce((t, c) => t + (c.amount ?? 0), 0);
  assert.equal(budget, 2100, 'the Budget: 1,500 + 600'); assert.equal(P.total, 2100, 'the pyramid: the same sum (1,200 of lines + 300 more on its group + 600 typed)');
  assert.ok(P.cats.some(r => r.cat === empty.name && r.amt === 600)); assert.ok(P.cats.some(r => r.cat === housing.name && r.amt === 300));
});

test('a thing with a loan payment and no owed amount: what you own of it is not known, never "less $0 owed"', async () => {
  const { lnPocket } = await import('../js/math/lenses.js'); const { LENS_SPECS } = await import('../js/solo/lenses.js');
  const R = lnPocket({ payment: 1100, costs: 300, value: 240000 });
  assert.equal(R.needOwed, true); assert.equal(R.equity, null); assert.equal(R.owed, null); assert.equal(R.cashOn, null); assert.equal(R.net, -1400);
  const text = JSON.stringify(LENS_SPECS.pocket.answer(R));
  assert.ok(!/owed = |less \$0 owed|you own\./.test(text), text.slice(0, 300)); assert.match(text, /Add what is still owed to see what you own of it/);
  // paid off, said: $0 owed is an answer
  const paid = lnPocket({ costs: 300, value: 240000, owed: 0, payment: 0 }); assert.equal(paid.equity, 240000); assert.equal(paid.needOwed, false);
  assert.equal(lnPocket({ payment: 1100, value: 240000, owed: 150000 }).equity, 90000);
  assert.equal(lnPocket({ brings: 50, value: 10000 }).equity, 10000, 'no loan payment: nothing owed is the plain reading');
  const owed = LENS_SPECS.pocket.fields.find(f => f.key === 'owed'); assert.ok(owed && !owed.when, 'the box for what is owed is always on the page');
});

test('worth it, by hand: the days name what the date is worked out with, so the reader lands on the same number', async () => {
  const { QUICK_SPECS } = await import('../js/solo/quick.js'), { crDays } = await import('../js/math/career.js');
  const s = new Store(newHousehold({ name: 'T' }));
  for (const [k, v] of [['takeHome', 5000], ['gut', 3500], ['invested', 150000]]) offer(s, k, v, { source: 'tool' });
  applyFastTrack(s, { birthYear: 1991 });
  const m = metrics(s.doc, ref, { now: NOW }), F = lnPriceFi(m, 2400, { from: NOW });
  assert.equal(F.rate, 0.07); assert.equal(F.monthly, 1500); assert.ok(F.wait.months > 0); assert.equal(F.wait.fund, true); assert.equal(F.wait.debt, false);
  // by hand: grow at 7% a year, a month at a time; nothing goes in while the emergency fund fills, then $1,500 a month, to $42,000 / 4%
  const g = 1.07 ** (1 / 12), when = (b, wait) => { let n = 0, was = b; while (b < 1050000) { was = b; b = b * g + (n < wait ? 0 : 1500); n += 1; } return n - 1 + (1050000 - was) / (b - was); };
  assert.equal(F.days, crDays(when(150000, F.wait.months), when(147600, F.wait.months)));
  assert.equal(crDays(when(150000, 0), when(147600, 0)), 31, 'the tester\'s 31 to 32 days: the same sum with the $1,500 going in from the first month');
  const answer = QUICK_SPECS.worthit.answer({ ready: true, direction: 'before', price: 2500, uses: 20, wage: 30, resale: 100, kept: 2400, perUse: 120, hours: 80, hoursPerUse: 4, fi: F });
  assert.match(answer.math.join(' '), new RegExp(`grow 7% a year after inflation, a month at a time, with \\$1,500 a month going in, starting after the first ${F.wait.months} months, when what is left over goes to the emergency fund\\.`));
  assert.match(answer.line, /\b4 hours of work a use/, 'over an hour and a half reads in hours');
});

test('stage and dreamline say whose guess it is, in the reader\'s words, and name the gap without telling anyone to close it', async () => {
  const { LENS_SPECS } = await import('../js/solo/lenses.js'), { lnStage } = await import('../js/math/lenses.js');
  const src = readFileSync(new URL('../js/solo/lenses.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /to be checked against|as SLAM recalls/); assert.equal(src.match(/SLAM's own guess at/g).length, 2);
  const A = JSON.stringify(LENS_SPECS.stage.answer(lnStage({ adding: 500, taking: 0, invested: 150000, stockNow: 0.8 })));
  assert.match(A, /The gap between the two, in dollars","less in stocks today","\$30,000/); assert.doesNotMatch(A, /To match it/);
});
