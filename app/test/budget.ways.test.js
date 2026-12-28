// SPDX-License-Identifier: AGPL-3.0-only
// Ways to budget (js/math/whatif/budget.js, the deck "budget" in data/decks.json): every dollar a job, needs / wants / saved
// beside a split, the mid-month check, what a repeating bill costs in days of work, and the money dials.
// One made-up person: $5,200 a month comes in; home 1,500, food 500, getting around 300, bills 300, fun 300; a card
// with a $150 minimum; $200 a month to retirement from pay. So $2,900 is spent and 5,200 - 2,900 - 150 = $2,150 is left.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { BUDGET, billDays, spendMore } from '../js/math/whatif/budget.js';
import { deck, choose } from '../js/math/whatif/decks.js';
import { ratios } from '../js/math/plan/ratios.js';
import { needsOf } from '../js/math/retire/fi.js';
import { forecast } from '../js/math/plan/forecast.js';
import { safeToSpend } from '../js/math/today/safe.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url))),
  decks = read('../data/decks.json'),
  data = read('../data/questions.json'),
  MID = new Date(Date.UTC(2026, 11, 15)),
  spend = { spend_home: 1500, spend_food: 500, spend_move: 300, spend_bills: 300, spend_fun: 300 },
  plan = (more = {}, top = {}) => ({
    started: '2026-11-01',
    revealed: true,
    a: {
      ...{ age: 31, couple: 'no', work: 'job', health: 'job', dependents: ['none'], pay_every: 'month', pay_amt: 5200 },
      ...spend,
      ...{ retire_monthly: 200, retire_age: 60, accounts_done: true, debts_done: true },
      ...more,
    },
    st: {},
    accounts: [
      { id: 'c', kind: 'checking', bal: 3000, role: 'hub' },
      { id: 'k', kind: 'k401', bal: 30000 },
    ],
    debts: [{ id: 'v', kind: 'card', bal: 6000, rate: 0.22, min: 150 }],
    ...top,
  }),
  card = (p, id, now = MID) =>
    deck(
      p,
      decks.decks.find(d => d.id === 'budget'),
      data,
      now,
      decks
    ).cards.find(c => c.id === id);

test('every dollar a job: the jobs add up to what comes in, and what has none is named with where the plan sends it', () => {
  const z = BUDGET.zero(plan(), MID);
  assert.equal(z.state, 'open');
  assert.deepEqual(z.rows.at(-2), ['Debt payments', '$150']);
  assert.deepEqual(z.rows.at(-1), ['No job yet', '$2,150']);
  const sum = z.rows.reduce((s, r) => s + Number(r[1].replace(/[$,]/g, '')), 0);
  assert.equal(sum, 5200);
  const c = card(plan(), 'zero');
  assert.match(c.text, /^\$2,150 of your \$5,200 has no job yet\. Your plan gives it one: \S/);
  // More going out than coming in: the last row is what is short, never a negative job.
  const short = BUDGET.zero(plan({ spend_home: 4000 }), MID);
  assert.equal(short.state, 'short');
  assert.deepEqual(short.rows.at(-1), ['Short', '$350']);
  // Nothing left over: every dollar has a job.
  assert.equal(BUDGET.zero(plan({ spend_fun: 2450 }), MID).state, 'zero');
  assert.equal(BUDGET.zero({ a: {}, st: {}, accounts: [], debts: [] }, MID).state, 'none');
});

test('needs, wants, saved: shares of take-home plus retirement money, beside 50/30/20 or your own split', () => {
  // All: 5,200 + 200 = 5,400. Needs: 1,500 + 500 + 300 + 300 + 150 = 2,750 (51%). Wants: 300 (6%).
  // Saved: 2,150 + 200 = 2,350 (44%). The three add to 5,400.
  const s = BUDGET.split(plan());
  assert.deepEqual(s.rows, [
    ['Needs, bills and debt payments', '$2,750, 51%. Your split: 50%, $2,700'],
    ['Wants', '$300, 6%. Your split: 30%, $1,620'],
    ['Saved', '$2,350, 44%. Your split: 20%, $1,080'],
  ]);
  // Your own split, set on the card (kept in p.quotes): 60 / 25 leaves 15 saved.
  const own = BUDGET.split(plan({}, { quotes: { 'budget.split.needs': 0.6, 'budget.split.wants': 0.25 } }));
  assert.equal(own.rows[0][1], '$2,750, 51%. Your split: 60%, $3,240');
  assert.equal(own.rows[2][1], '$2,350, 44%. Your split: 15%, $810');
  const c = card(plan({}, { quotes: { 'budget.split.needs': 0.6 } }), 'split');
  assert.deepEqual(
    c.nums.map(n => [n.k, n.v, n.assumed]),
    [
      ['needs', 0.6, false],
      ['wants', 0.3, true],
    ]
  );
  assert.match(
    c.text,
    /^Needs, bills and debt payments take 51% of \$5,400 \(take-home plus what goes to retirement from pay\), wants 6%, and 44% is saved\./
  );
});

test('the mid-month check: on the 15th of a 31-day month, 48% is gone, and what is left is said by the day', () => {
  // Free to spend: 5,200 - 2,300 needs - 300 bills - 150 debt payments - 2,150 set aside = $300. 17 days to go
  // counting today: 300 / 17 = $18 a day.
  const m = BUDGET.mid(plan(), MID);
  assert.equal(m.state, 'nolog');
  assert.deepEqual(m.rows[0], ['The month', 'day 15 of 31, 48% gone']);
  assert.deepEqual(m.rows[3], ['Left', '$300, $18 a day for today and the 16 days to go']);
  assert.equal(m.left, money(safeToSpend(plan(), MID).left), 'the same number as Safe to spend');
  // $120 logged on fun: 40% used, $180 left, $11 a day.
  const spent = plan({}, { log: [{ id: 'x', amt: 120, from: 'c', to: 'out', at: '2026-12-10', g: 'spend_fun' }] }),
    u = BUDGET.mid(spent, MID);
  if (u.state !== 'nolog') {
    assert.deepEqual(u.rows[2], ['Used so far', '$120, 40%']);
    assert.deepEqual(u.rows[3], ['Left', '$180, $11 a day for today and the 16 days to go']);
  }
});
const money = v => `$${Math.round(v).toLocaleString('en-US')}`;

test('a repeating bill in days of work: the gap between two forecasts, larger for a larger bill', () => {
  const seen = {
      'stream co': { g: 'spend_bills', m: { '2026-10': 20, '2026-11': 20 } },
      gym: { g: 'spend_fun', m: { '2026-10': 80, '2026-11': 80 } },
      'one time': { g: 'spend_fun', m: { '2026-10': 500 } },
    },
    p = plan({}, { seen }),
    less = plan({ spend_home: 1420 }),
    byHand = (forecast(p, MID).fiAge - forecast(less, MID).fiAge) * 365.25;
  assert.ok(byHand > 0);
  assert.equal(billDays(p, 80, MID), byHand);
  assert.ok(billDays(p, 80, MID) > billDays(p, 20, MID));
  assert.equal(billDays(p, 9000, MID), null, 'larger than any group of the spending: no honest answer');
  const s = BUDGET.subs(p, MID);
  assert.equal(s.state, 'ok');
  assert.deepEqual(
    s.rows.map(r => r[0]),
    ['Gym', 'Stream Co']
  );
  assert.match(s.rows[0][1], /^\$80 a month: (about [\d,]+ months?|less than a month)$/);
  assert.equal(s.sum, '$100');
  assert.equal(BUDGET.subs(plan(), MID).state, 'none');
});

test('money dials: the groups rated 4 or 5, with their share of the spending', () => {
  // Fun rated 5: $300 of the $2,900 spent = 10%.
  const d = BUDGET.dials(plan({}, { joy: { spend_fun: 5, spend_home: 2 } }));
  assert.equal(d.state, 'ok');
  assert.deepEqual(d.rows, [['Fun and everything else', '$300 a month, 10% of what you spend. Joy 5 of 5']]);
  assert.equal(BUDGET.dials(plan({}, { joy: { spend_home: 2 } })).state, 'flat');
  assert.equal(BUDGET.dials(plan()).state, 'none');
});

test('the spend-more number: the most extra a month that still has work optional by the age picked', () => {
  // Stopping at 60 is the pick. The answer is checked both ways on the forecast itself: that much more still gets
  // there by 60, and $10 more than that does not (unless all that is left over is already the answer).
  const p = plan(),
    m = spendMore(p, MID),
    age = x => forecast(plan({ spend_home: 1500 + x }), MID)?.fiAge;
  assert.equal(m.stop, 60);
  assert.ok(m.at <= 60 ? m.v > 0 : m.v === 0);
  if (m.v > 0) {
    assert.equal(m.v % 10, 0);
    assert.ok(age(m.v) <= 60);
    assert.ok(m.v + 10 > 2150 || !(age(m.v + 10) <= 60));
  }
  // An age the plan cannot reach: no room, and the card says the plan's own age.
  const late = spendMore(plan({ retire_age: 35 }), MID);
  assert.equal(late.v, 0);
  assert.equal(BUDGET.more(plan({ retire_age: 35 }), MID).state, 'late');
  assert.equal(spendMore({ a: {}, st: {}, accounts: [], debts: [] }, MID), null);
  assert.equal(card(plan({ work: 'retired' }), 'more'), undefined);
});

test('fix round: no room is said for what it is, room that is a goal\u2019s money is named, and months are honest', () => {
  // More goes out than comes in: 5,200 in, 5,400 out with the card minimum.
  assert.equal(BUDGET.more(plan({ spend_home: 4000 }), MID).state, 'short');
  assert.match(card(plan({ spend_home: 4000 }), 'more').text, /^No room: more goes out than comes in/);
  // The couple's tuition: $24,000 a year from now, priced at its date (math/plan/rises.js: college 3.29% a year beside 2.52%
  // for all prices, so 0.751% more): 24,000 x 1.00751 = 24,180. Over 12 months 2,015, up to the next ten: $2,020 a month
  // set aside. The room is more than what is left after it.
  const ck = CLIENTS.find(c => c.id === 'couple-kids').plan,
    m = BUDGET.more(ck, MID);
  assert.equal(m.state, 'goal');
  assert.equal(m.aside, '$2,020');
  assert.match(card(ck, 'more').text, /But \$2,020 of that is money your plan sets aside each month for /);
  assert.equal(card(ck, 'more').to, undefined, 'no button to a slider that can only spend less');
  // Past the age: the plan's own age is never shown as the same number as the age it is later than.
  const late = BUDGET.more(plan({ retire_age: 35 }), MID);
  assert.ok(Number(late.at) > Number(late.stop));
  // A bill's time is said in months, the grain of the forecast: under half a month is "less than a month".
  const seen = { 'tiny app': { g: 'spend_bills', m: { '2026-10': 1, '2026-11': 1 } } },
    s = BUDGET.subs(plan({}, { seen }), MID);
  assert.deepEqual(s.rows, [['Tiny App', '$1 a month: less than a month']]);
  assert.equal(card(plan(), 'mid').to, 'out');
  assert.match(
    card(plan({ spend_home: 4000 }), 'zero').how,
    /More goes out than comes in, so no dollar is left to give a job\.$/
  );
});

test('needs or wants by tap (BL.17): a group moves whole, and every place that splits the two follows', () => {
  // Food (500) called a want: needs 1,500 + 300 + 300 + 150 = 2,250 of 5,400 (42%); wants 300 + 500 = 800 (15%).
  const p = plan();
  assert.equal(needsOf(p), 2600);
  choose(p, 'budget.split', { set: 'needs', k: 'spend_food' }, 'want');
  assert.deepEqual(p.needs, { spend_food: 'want' });
  assert.equal(p.sims, undefined, 'kept as a part of the plan, not as a last choice');
  const s = BUDGET.split(p);
  assert.equal(s.rows[0][1], '$2,250, 42%. Your split: 50%, $2,700');
  assert.equal(s.rows[1][1], '$800, 15%. Your split: 30%, $1,620');
  assert.equal(s.rows[2][1], '$2,350, 44%. Your split: 20%, $1,080', 'what is saved does not move');
  assert.equal(needsOf(p), 2100, 'Lean FI and the floor of the stress test read the same taps');
  const r = id => ratios(p).find(x => x.id === id).v;
  assert.ok(Math.abs(r('needs') - 2250 / 5200) < 1e-9 && Math.abs(r('wants') - 800 / 5200) < 1e-9);
  const c = card(p, 'split');
  assert.deepEqual(
    c.taps.map(t => [t.label, t.on]),
    [
      ['Home, $1,500 a month', 'need'],
      ['Food, $500 a month', 'want'],
      ['Getting around, $300 a month', 'need'],
      ['Bills and subscriptions, $300 a month', 'need'],
      ['Fun and everything else, $300 a month', 'want'],
    ]
  );
  assert.match(c.how, /the groups you tapped as a need \(3 of 5\)/);
  // A group with no amount has nothing to move, so it is not offered.
  assert.equal(BUDGET.split(plan({ spend_food: undefined })).taps?.some(t => t.k === 'spend_food') ?? false, false);
});

test('every client: each card has a sentence for its state, and no broken numbers', () => {
  const d = decks.decks.find(x => x.id === 'budget');
  for (const c of CLIENTS) {
    const cards = deck(c.plan, d, data, MID, decks).cards;
    assert.equal(cards.length, c.plan.a.work === 'retired' ? 5 : 6, c.id);
    for (const k of cards) {
      assert.ok(k.text.length > 20, `${c.id} ${k.id}: no sentence for this state`);
      assert.doesNotMatch(JSON.stringify(k), /NaN|undefined|Infinity|\$\?|\$-/, `${c.id} ${k.id}`);
    }
  }
});
