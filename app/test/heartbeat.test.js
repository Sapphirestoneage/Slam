// SPDX-License-Identifier: AGPL-3.0-only
// Life as a heartbeat (SLAM-VISION-1, part 5): the Real life view, temporary money and the goal tag.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { realLife, BUMPS } from '../js/math/plan/heartbeat.js';
import { isExtra, withoutExtra, tempLeft, GOES } from '../js/math/core/income.js';
import { typicalFill } from '../js/math/core/rough.js';
import { spending, takeHome } from '../js/math/core/picture.js';
import { basics } from '../js/math/retire/retire.js';
import { forecast, timeline } from '../js/math/plan/forecast.js';
import { goalPlans, TAGS } from '../js/math/plan/goalplans.js';
import { map } from '../js/math/plan/map.js';

const NOW = new Date(2026, 11, 15);
const DATA = JSON.parse(readFileSync(new URL('../data/heartbeat.json', import.meta.url), 'utf8'));
const base = (a = {}, more = {}) => ({
  v: 1,
  a: {
    age: 30,
    couple: 'no',
    works: ['job'],
    work: 'job',
    pay_every: 'month',
    pay_amt: 5000,
    retire_age: 65,
    retire_monthly: 500,
    match: 'none',
    home: 'rent',
    health: 'job',
    dependents: ['none'],
    debts_done: true,
    accounts_done: true,
    sources_done: true,
    ...a,
  },
  st: {},
  debts: [],
  accounts: [{ id: 'c', kind: 'checking', bal: 5000 }],
  sources: [],
  done: {},
  log: [],
  ...more,
});
const SPENT = { spend_home: 1500, spend_food: 600, spend_move: 300, spend_bills: 300, spend_fun: 300 };
const gig = { id: 'g', kind: 'gig', amt: 1000, per: 'month', ends: 'm6', until: '2027-06', goes: 'debt' };

test('every typical bump is marked a guess and names the public table to check it against', () => {
  assert.ok(DATA.bumps.length >= 3);
  for (const b of DATA.bumps) {
    assert.equal(b.guess, true, b.id);
    assert.match(b.source, /^SLAM's own guess/, b.id);
    assert.match(b.source, /Bureau of Labor Statistics|Census Bureau/, b.id);
    assert.ok(b.cost > 0 && b.every >= 1 && b.from < b.to, b.id);
  }
});

test('real life at 30: the bumps of the next ten years, by hand', () => {
  const r = realLife(base(SPENT), DATA.bumps, NOW);
  // Ages 30 to 39. Car repair on even ages: 30, 32, 34, 36, 38 = 5 x $1,200 = $6,000.
  // Medical bill every 3 years: 30, 33, 36, 39 = 4 x $1,000 = $4,000.
  // A move every 4 years to 34: 32. Every 10 from 35: none. 1 x $2,000.
  // $12,000 in all. / 10 / 12 = $100 a month.
  const bumps = r.beats.filter(b => b.kind === 'bump');
  assert.equal(bumps.length, 10);
  assert.equal(r.total, 12000);
  assert.equal(r.month, 100);
  assert.equal(r.ask, 'Count these bumps in my plan: $100 a month');
  assert.deepEqual(
    bumps.filter(b => b.age === 32).map(b => [b.label, b.text, b.year]),
    [
      ['A car repair', 'About $1,200', 2028],
      ['A move', 'About $2,000', 2028],
    ]
  );
  assert.match(r.say, /10 typical bumps, about \$12,000 in all\. That is \$100 a month/);
  assert.match(r.how, /SLAM's own guess/);
  assert.equal(r.counted, false);
});

test('real life also shows saved life changes, one-time spends and incomes that stop', () => {
  const p = base(SPENT, {
    sources: [gig],
    goals: [{ id: 'g1', kind: 'travel', cost: 8000, when: 'y2' }],
    stretches: [{ id: 's1', sim: 'event', title: 'A move across town', x: { once: 3000 }, start: '2027-03' }],
  });
  const rows = realLife(p, DATA.bumps, NOW)
    .beats.filter(b => b.kind !== 'bump')
    .map(b => [b.m, b.kind, b.label, b.text]);
  assert.deepEqual(rows, [
    [3, 'change', 'A move across town', 'About $3,000 in its first year'],
    [6, 'stop', 'Gig or freelance stops', '$1,000 a month less coming in'],
    // At its date: 8,000 x 0.98927 x 0.98927 = 7,829.25 (math/plan/rises.js), so $7,830.
    [24, 'spend', 'The trip', '$7,830 leaves at once'],
  ]);
});

test('the Real life view is a picture: it changes nothing until the bumps are counted, as one life change', () => {
  const p = base(SPENT),
    before = JSON.stringify(p),
    fc = forecast(p, NOW);
  const r = realLife(p, DATA.bumps, NOW);
  assert.equal(JSON.stringify(p), before);
  const q = {
    ...p,
    stretches: [
      { id: BUMPS, sim: 'event', title: 'Typical bumps by age', x: { once: 0, monthly: r.month }, start: '2026-12' },
    ],
  };
  assert.equal(realLife(q, DATA.bumps, NOW).counted, true);
  assert.ok(!realLife(q, DATA.bumps, NOW).beats.some(b => b.kind === 'change'), 'the bumps are not shown twice');
  // $100 a month more going out: after a year, $1,200 less (before growth on it).
  const less = fc.liquid[12] - forecast(q, NOW).liquid[12];
  assert.ok(less >= 1200 && less < 1300, String(less));
});

test('a temporary income never raises planned spending, or the spending the retirement number is built on', () => {
  // Spending not answered yet: the plan guesses it as a share of pay. $1,000 a month for 6 months must not raise it.
  const plain = base(),
    temp = base({}, { sources: [gig] });
  assert.ok(isExtra(gig));
  assert.equal(takeHome(temp).v, 6000, 'it still counts as money coming in today');
  const a = typicalFill(plain).q,
    b = typicalFill(temp).q;
  assert.equal(spending(b).v, spending(a).v);
  assert.ok(basics(a).s > 0);
  assert.equal(basics(b).s, basics(a).s, 'the monthly spending the retirement number covers');
  // The same money with no end and no place to go is ordinary income: the guess follows it, as before.
  const lasting = typicalFill(base({}, { sources: [{ ...gig, ends: 'on', until: undefined, goes: undefined }] })).q;
  assert.ok(spending(lasting).v > spending(a).v);
  // With spending answered, it is the answer, whatever comes in.
  assert.equal(spending(base(SPENT, { sources: [gig] })).v, 3000);
  for (const [k] of GOES)
    assert.equal(spending(typicalFill(base({}, { sources: [{ ...gig, goes: k }] })).q).v, spending(a).v, k);
});

test('temporary money stops the month it ends; spent while it lasts, it never reaches the plan', () => {
  assert.equal(tempLeft(gig, NOW), 6);
  assert.equal(tempLeft({ ends: 'm3' }, NOW), 3);
  assert.equal(tempLeft({ ends: 'on' }, NOW), null);
  const ev = s => timeline(base(SPENT, { sources: [s] }), NOW).map(e => [e.from, e.income]);
  assert.deepEqual(ev(gig), [[6, -1000]]);
  assert.deepEqual(ev({ ...gig, goes: 'spend' }), [[0, -1000]]);
  // No answer to where it goes (every plan saved before the question): it still stops the month it ends.
  assert.deepEqual(ev({ ...gig, goes: undefined }), [[6, -1000]]);
  assert.deepEqual(ev({ id: 't', kind: 'gig', amt: 1000, per: 'month', until: '2027-03' }), [[3, -1000]]);
  assert.deepEqual(withoutExtra(base({}, { sources: [gig] })).sources, []);
  // Six months of $1,000 reach the plan, then no more: about $6,000 more than without it, a year on.
  const more = forecast(base(SPENT, { sources: [gig] }), NOW).liquid[12] - forecast(base(SPENT), NOW).liquid[12];
  assert.ok(more >= 6000 && more < 6400, String(more));
});

test('a goal carries its tag to its card and to the map', () => {
  const p = base(SPENT, {
    goals: [{ id: 'g1', kind: 'travel', cost: 8000, when: 'y2' }],
    life: { tags: { g1: 'frees' } },
  });
  assert.deepEqual(
    TAGS.map(t => t[0]),
    ['adds', 'frees']
  );
  assert.equal(goalPlans(p, NOW)[0].tag, 'Takes something off your plate');
  const stop = map(p, NOW)
    .sections.flatMap(s => s.steps)
    .flatMap(s => s.before)[0];
  assert.equal(stop.tag, 'Takes something off your plate');
  assert.equal(goalPlans({ ...p, life: {} }, NOW)[0].tag, null);
});

test('every made-up client: real life runs, and marking a source temporary never raises spending', () => {
  for (const c of CLIENTS) {
    const p = structuredClone(c.plan),
      r = realLife(p, DATA.bumps, NOW);
    assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(r)), c.id);
    assert.ok(
      r.beats.every(b => b.m >= 0 && b.m < 120),
      c.id
    );
    const was = spending(typicalFill(p).q).v;
    p.sources = [...(p.sources ?? []), gig];
    assert.equal(spending(typicalFill(p).q).v, was, c.id);
    assert.ok(forecast(p, NOW) !== undefined, c.id);
  }
});
