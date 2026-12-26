// SPDX-License-Identifier: AGPL-3.0-only
// Spec F233 (scenario blocks, the life simulator) and F210 (an expected inheritance, a what-if only).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LS_KINDS, lsNeeds, lsWhole, lsEvents, lsOrdered, lsMove, lsStep, lsRun, lsWords, lsSpan, lsDir } from '../js/math/lifesim.js';
import { project } from '../js/math/projection.js';
import { householdFromInputs } from '../js/demo.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url)));
const NOW = new Date('2026-12-26T12:00:00.000Z');
const demo = () => { const d = householdFromInputs(JSON.parse(readFileSync(new URL('../fixtures/demo.json', import.meta.url))).inputs, { name: 'Demo client' }); return d.doc ?? d; };

test('the nine blocks of the spec are all there', () => {
  assert.deepEqual(LS_KINDS.map(k => k.id), ['home', 'car', 'kid', 'job', 'sabbatical', 'move', 'marriage', 'side', 'inheritance']);
});

test('a block with no number counts nothing and says what it needs: a blank is never a zero', () => {
  assert.deepEqual(lsNeeds({ kind: 'car' }), ['when', 'an amount']);
  assert.deepEqual(lsEvents({ kind: 'car', year: 2 }), []);
  assert.deepEqual(lsNeeds({ kind: 'car', year: 2, monthly: 400 }), ['for how long']);
  assert.deepEqual(lsNeeds({ kind: 'job', year: 2, monthly: 500 }), ['which way it goes']);
  assert.equal(lsDir({ kind: 'job', dir: 'payLess' }), 'payLess'); assert.equal(lsDir({ kind: 'job', dir: 'spend' }), null);
  assert.equal(lsWhole({ kind: 'inheritance', year: 10, once: 100000 }), true);
});

test('each block becomes the engine\'s own events, by hand', () => {
  // a car in year 2: $8,000 up front, then $400 a month for 48 months
  assert.deepEqual(lsEvents({ kind: 'car', year: 2, once: 8000, monthly: 400, months: 48 }), [
    { at: 24, kind: 'oneOff', value: 8000, name: 'A car' }, { at: 24, kind: 'spending', value: 400, name: 'A car' }, { at: 72, kind: 'spending', value: -400, name: 'A car ends' }]);
  // six months off in year 3 with $5,000 of take-home stopping
  assert.deepEqual(lsEvents({ kind: 'sabbatical', year: 3, monthly: 5000, months: 6 }), [{ at: 36, kind: 'income', value: -5000, name: 'Time off work' }, { at: 42, kind: 'income', value: 5000, name: 'Time off work ends' }]);
  // an inheritance is money coming in, once
  assert.deepEqual(lsEvents({ kind: 'inheritance', year: 10, once: 100000 }), [{ at: 120, kind: 'oneOff', value: -100000, name: 'An inheritance' }]);
  // a child: 18 years of costs, fixed
  assert.equal(lsEvents({ kind: 'kid', year: 1, monthly: 1000 })[1].at, 12 + 216);
  // a raise from a job change goes on for good
  assert.deepEqual(lsEvents({ kind: 'job', year: 1, monthly: 500, dir: 'pay' }), [{ at: 12, kind: 'income', value: 500, name: 'A job change' }]);
});

// Tester's N14 (Dec 27 2026): Earlier and Later used to trade years with the neighbour, so a car the person had not
// touched went from year 3 to year 10. They now move the tapped event's own year one step along the years offered.
test('order: by year; Earlier and Later move only the tapped event, one step along the years offered', () => {
  const bs = [{ id: 'a', kind: 'car', year: 5 }, { id: 'b', kind: 'home', year: 2 }, { id: 'c', kind: 'kid', year: 5 }];
  assert.deepEqual(lsOrdered(bs).map(b => b.id), ['b', 'a', 'c']);
  const up = lsMove(bs, 'a', -1); // 5 goes to 3, the step before it; b and c stay where they are
  assert.deepEqual(up.map(b => [b.id, b.year]), [['a', 3], ['b', 2], ['c', 5]]);
  assert.deepEqual(lsMove(bs, 'a', 1).map(b => [b.id, b.year]), [['a', 10], ['b', 2], ['c', 5]]);
  // the tester's case: an inheritance in year 10 and a car in year 3. Earlier on the inheritance: 10 to 5. The car stays in 3.
  const two = [{ id: 'car', kind: 'car', year: 3 }, { id: 'gift', kind: 'inheritance', year: 10 }];
  assert.deepEqual(lsMove(two, 'gift', -1), [{ id: 'car', kind: 'car', year: 3 }, { id: 'gift', kind: 'inheritance', year: 5 }]);
  assert.deepEqual(lsMove(two, 'car', 1), [{ id: 'car', kind: 'car', year: 5 }, { id: 'gift', kind: 'inheritance', year: 10 }]);
  for (const by of [-1, 1]) for (const id of ['car', 'gift']) { const out = lsMove(two, id, by); for (const b of two) if (b.id !== id) assert.equal(out.find(x => x.id === b.id), b, 'the other event is the same object, untouched'); }
  // the ends, a year between two steps, and no year yet
  assert.equal(lsStep({ year: 1 }, -1), null); assert.equal(lsStep({ year: 20 }, 1), null); assert.equal(lsStep({ year: 4 }, -1), 3); assert.equal(lsStep({ year: 4 }, 1), 5); assert.equal(lsStep({ year: null }, 1), null);
  const edge = [{ id: 'x', kind: 'car', year: 1 }]; assert.equal(lsMove(edge, 'x', -1), edge, 'year 1 cannot go earlier');
});

test('the Demo client: costs move the date later, money in moves it sooner, and the plan itself is untouched', () => {
  const doc = demo(), before = JSON.stringify(doc);
  const base = project(doc, ref, { now: NOW }).fiMonths;
  const none = lsRun(doc, ref, [], { project, now: NOW });
  assert.equal(none.base, base); assert.equal(none.all, base); assert.equal(none.moved, 0); assert.equal(none.count, 0);
  const car = { id: 'car1', kind: 'car', year: 2, once: 8000, monthly: 400, months: 48 }, gift = { id: 'in1', kind: 'inheritance', year: 10, once: 100000 }, half = { id: 'h', kind: 'home', year: 3 };
  const R = lsRun(doc, ref, [car, gift, half], { project, now: NOW });
  assert.equal(R.base, base, 'the base is the plan with no block');
  assert.equal(R.count, 2, 'the block with no number is left out');
  const byId = Object.fromEntries(R.each.map(e => [e.id, e]));
  assert.ok(byId.car1.moved > 0, `a car costs time: ${byId.car1.moved}`);
  assert.ok(byId.in1.moved < 0, `an inheritance gives time: ${byId.in1.moved}`);
  assert.equal(byId.h.moved, null); assert.deepEqual(byId.h.needs, ['an amount']);
  // the same engine, called straight: all the events in one run
  assert.equal(R.all, project(doc, ref, { now: NOW, events: [...lsEvents(car), ...lsEvents(gift)] }).fiMonths);
  assert.equal(R.moved, R.all - base);
  // order matters to the engine: the car in year 10 instead of year 2 costs less time (the money had longer to grow)
  const late = lsRun(doc, ref, [{ ...car, year: 10 }], { project, now: NOW });
  assert.ok(late.moved < lsRun(doc, ref, [car], { project, now: NOW }).moved, 'later costs less');
  assert.equal(JSON.stringify(doc), before, 'a what-if: nothing is written to the plan');
  assert.equal(project(doc, ref, { now: NOW }).fiMonths, base, 'and the plan\'s own date has not moved');
  const W = lsWords(R);
  assert.match(W.lead, /^With these 2 events, work is optional .+ (later|sooner) than without them\.$/);
  assert.match(W.rows.find(r => r.id === 'car1').text, /later$/); assert.match(W.rows.find(r => r.id === 'in1').text, /sooner$/);
  assert.equal(W.rows.find(r => r.id === 'h').text, 'Needs an amount');
  assert.ok(W.rows.find(r => r.id === 'in1').parts[0].includes('$100,000 comes in in year 10'));
});

test('months as words', () => {
  assert.equal(lsSpan(28), '2 years and 4 months'); assert.equal(lsSpan(12), '1 year'); assert.equal(lsSpan(1), '1 month'); assert.equal(lsSpan(-5), '5 months');
});

// Tester's N15 (Dec 27 2026): the events' own lines were each "all of them, less all but this one", which adds to
// the headline only with one event. Each line is now what the event adds on top of the ones before it, in order.
test('N15: each event\'s months are what it adds on top of the ones before it, and they add up to the headline', () => {
  const doc = demo();
  const car = { id: 'car1', kind: 'car', year: 3, once: 8000, monthly: 400, months: 48 }, gift = { id: 'in1', kind: 'inheritance', year: 10, once: 100000 }, kid = { id: 'k', kind: 'kid', year: 2, monthly: 1000 }, half = { id: 'h', kind: 'home', year: 3 };
  const fi = bs => project(doc, ref, { now: NOW, events: bs.flatMap(lsEvents) }).fiMonths;
  for (const set of [[car], [car, gift], [car, gift, kid], [gift, kid, half, car]]) {
    const R = lsRun(doc, ref, set, { project, now: NOW }), parts = R.each.filter(e => e.whole);
    assert.equal(R.adds, true, `${set.length} events`);
    assert.equal(parts.reduce((t, e) => t + e.moved, 0), R.moved, `${parts.map(e => e.moved).join(' + ')} is ${R.moved}`);
    assert.equal(R.moved, R.all - R.base);
  }
  // by hand on the three: in the order they happen (kid year 2, car year 3, inheritance year 10), each against the run before it
  const R = lsRun(doc, ref, [car, gift, kid], { project, now: NOW }), by = Object.fromEntries(R.each.map(e => [e.id, e.moved]));
  assert.deepEqual(R.each.map(e => e.id), ['k', 'car1', 'in1']);
  assert.equal(by.k, fi([kid]) - fi([])); assert.equal(by.car1, fi([kid, car]) - fi([kid])); assert.equal(by.in1, fi([kid, car, gift]) - fi([kid, car]));
  const W = lsWords(R);
  assert.match(W.sum, /so the lines add up to this/); assert.equal(lsWords(lsRun(doc, ref, [car], { project, now: NOW })).sum, null, 'one event: nothing to add up');
  assert.ok(W.math.some(t => /on top of the events before it/.test(t)));
});
