// SPDX-License-Identifier: AGPL-3.0-only
// What usability sitting 4 found (docs/krug-app-all-1/SITTING-4.md), one test for each blocker and major of this app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { logMove, unlog, moneyLog, calendar, payers } from '../js/math/money/keep.js';
import { bucket } from '../js/math/core/picture.js';
import { placesNow } from '../js/math/whatif/habits.js';
import { elsewhere } from '../js/math/whatif/scen.js';
import { debtDates } from '../js/math/plan/outlook.js';
import { debtPlan } from '../js/math/core/debt.js';
import { goalPlans, goalMonths } from '../js/math/plan/goalplans.js';
import { forecast } from '../js/math/plan/forecast.js';
import { milestones, lifeMarks, noDates } from '../js/math/plan/life.js';
import { candidates } from '../js/math/today/moves.js';
import { hsaMove } from '../js/math/today/gaps.js';
import { laterList } from '../js/math/today/todo.js';
import { shareCards } from '../js/math/people/together.js';
import { path, currentStep } from '../js/math/today/path.js';
import { runSim } from '../js/math/whatif/sims.js';
import { deck } from '../js/math/whatif/decks.js';
import { money } from '../js/math/core/fmt.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))),
  all = read('decks'),
  sims = read('sims').sims,
  NOW = new Date(2026, 11, 27, 12),
  who = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  card = (p, id, x) => {
    const d = all.decks.find(y => y.id === id);
    if (x) p.sims = { [`${id}.${d.cards[0].id}`]: x };
    return deck(p, d, { questions: [] }, NOW, all).cards[0];
  },
  off = (p, x = { months: 6, back: 0 }) => ({
    ...p,
    stretches: [{ id: 's', sim: 'break', title: 'Take a break', x, start: '2026-12' }],
  });

test('B1: a spend from an account with no amount leaves it not known, and the plan where it was', () => {
  const p = who('blanks'),
    open = p.accounts.find(a => a.bal == null),
    step = currentStep(path(p))?.id,
    cash = bucket(p, 'cash');
  logMove(p, { at: '2026-12-27', amt: 65, from: open.id, to: 'out', g: 'spend_fun' });
  assert.equal(open.bal ?? null, null);
  assert.equal(bucket(p, 'cash'), cash);
  assert.equal(currentStep(path(p))?.id, step);
  assert.match(moneyLog(p, NOW).rows[0].note, /had no amount yet, so no balance changed/);
  // The amount typed later is what is there; taking the move back does not touch it.
  open.bal = 500;
  unlog(p, p.flows[0].id);
  assert.equal(open.bal, 500);
});

test('B2: what is missing is borrowed or found, and every date pays it back first', () => {
  const p = who('cards'),
    e = elsewhere(p, { amt: 20000, how: 'once' }, NOW);
  assert.equal(e.short, 17300);
  // $17,300 at the $574 left over a month is 31 months, so no debt, fund or goal date can come sooner than that.
  assert.equal(e.wait, 31);
  assert.ok(e.moved.find(m => /high-interest/.test(m.label)).gap >= 20);
  assert.ok(e.fi > 12, `work optional ${e.fi} months later`);
  const c = card(p, 'choice', { amt: 20000, how: 'once' });
  assert.match(c.text, /^\$20,000 once is \$17,300 more than your cash.*borrowed or found/);
  assert.match(c.rows[0].join(' '), /^To borrow or find \$17,300/);
});

test('B3: saved time off moves the debt dates, the goal dates and work optional together', () => {
  const p = who('couple-kids'),
    can = q => milestones(q, NOW).find(m => /tuition/.test(m.label)).can;
  assert.equal(can(p), 12);
  // Six months with no pay: the $24,000 waits until work starts again, and past June 2027.
  assert.ok(can(off(p)) > 12);
  assert.ok(goalPlans(off(p), NOW)[0].starts >= 6);
  assert.ok(forecast(off(p), NOW).fiAge > forecast(p, NOW).fiAge);
  const c = who('cards'),
    heavy = q => debtDates(q, NOW, debtPlan(q, NOW)).heavy;
  assert.equal(heavy(c), 13);
  assert.ok(heavy(off(c)) > 13 + 6);
  // The simulator's "still to find" and the line's own note are one number, $21,804.
  const sim = runSim(
    c,
    sims.find(s => s.id === 'break'),
    { months: 6, back: 0 },
    NOW
  );
  assert.match(sim.rows[1][1], /\$21,804 still to find/);
  assert.equal(Math.round(forecast(off(c), NOW).missing), 21804);
  assert.match(lifeMarks(off(c), NOW)[0].note, /\$21,800 of that is more than your cash and investments/);
});

test('M1: a short month is never told to keep or invest', () => {
  for (const id of ['negative', 'retired', 'no-income']) {
    const p = who(id),
      c = card(p, 'four');
    assert.equal(c.taps.length, 1, `${id}: only what to do differently`);
    p.reflect = { '2026-12': { save: 200, better: 'eat' } };
    assert.doesNotMatch([card(p, 'four').text, card(p, 'careful').text].join(' '), /want to keep|invest/, id);
  }
  assert.match(card(who('negative'), 'four').text, /\$1,518 more goes out than comes in/);
  assert.match(card(who('retired'), 'four').text, /savings cover \$400 a month/);
});

test('M2, M3, M4: the days money moves follow the plan, carry both paychecks, and are no dead end', () => {
  const p = who('couple-kids');
  // Tuition in a year: 24,000 x 1.00751 = 24,180.26 (math/plan/rises.js), so 24,180 / 12 = 2,015, to the next $10: $2,020.
  // $4,227 left over: $2,020 to tuition as the plan asks, the rest, $2,207, to the full emergency fund.
  assert.deepEqual(
    placesNow(p, NOW).map(x => [x.to, Math.round(x.amt)]),
    [
      ['the kids\u2019 tuition', 2020],
      ['your full emergency fund', 2207],
    ]
  );
  assert.deepEqual(
    payers(p).map(x => x.key),
    ['payday', 'p_payday']
  );
  Object.assign(p.a, { payday: '2027-01-01', p_payday: '2027-01-08' });
  const c = card(p, 'movedays');
  assert.ok(c.rows.some(r => /Your partner\u2019s pay lands/.test(r[0]) && /\$2,200/.test(r[1])));
  assert.ok(c.rows.some(r => / to the kids\u2019 tuition/.test(r[1])));
  assert.match(c.how, /x 60% .* x 40% /);
  assert.ok(calendar(p, NOW).rows.some(r => r.items.some(i => i.amt === 2200)));
  for (const id of ['retired', 'freelancer', 'variable']) {
    const d = card(who(id), 'movedays');
    assert.equal(d.to, null, `${id}: no button to a calendar with no payday`);
    assert.doesNotMatch(d.text, /payday/);
    assert.ok(d.rows.length);
  }
  assert.match(card(who('freelancer'), 'movedays').text, /when an amount lands.*move 11%/);
});

test('M5, M6: the goal line and the calendar give one date, after high-interest debt', () => {
  const p = who('cards');
  Object.assign(p.a, { goal_kind: 'travel', goal_amt: 6000, goal_when: 'y2' });
  const [g] = goalPlans(p, NOW),
    pages = goalMonths(p, NOW),
    months = pages.pages.flat(),
    line = milestones(p, NOW).find(m => m.id === g.id);
  assert.equal(g.starts, 13);
  assert.equal(line.can, g.at);
  assert.equal(line.canText, g.by);
  assert.equal(months[0].month, 'Jan 2028');
  assert.equal(months.find(m => m.due).month, line.canText);
  assert.match(pages.note, /high-interest debt/);
  // With blanks and a card at 25%, nothing starts before the amounts are known.
  const b = who('blanks');
  Object.assign(b.a, { goal_kind: 'car', goal_amt: 6000, goal_when: 'y1' });
  const [w] = goalPlans(b, NOW);
  assert.deepEqual([w.starts, w.at], [null, null]);
  assert.match(w.say, /needs \d+ amounts? first, and high-interest debt is paid before it/);
  assert.equal(goalMonths(b, NOW).pages.length, 0);
});

test('M7, M8: which plans count for an HSA from 2026, when putting money in stops, and a move under Later can be read', () => {
  const q = read('questions').questions.find(x => x.id === 'hsa_ok');
  assert.match(q.i, /January 1, 2026.*bronze and catastrophic/);
  assert.doesNotMatch(q.i, /Only high-deductible/);
  const p = who('high-income');
  p.a.hsa_ok = 'yes';
  assert.match(hsaMove(p, false, NOW).why, /stops with the first month you are on Medicare/);
  for (const t of laterList(p, NOW)) assert.ok(t.title && t.why, t.title);
});

test('M9, M10: dates that can be true together, and one who cannot pay is told so', () => {
  const c = card(who('cards'), 'choice', { amt: 200, how: 'monthly' }),
    row = re => c.rows.find(r => re.test(r[0]))?.[1];
  assert.match(row(/any job will do/), /only once work is optional/);
  assert.match(row(/Work optional/), /^about age 66, was about age 62$/);
  for (const [id, x] of [
    ['negative', { amt: 200, how: 'monthly' }],
    ['negative', { amt: 20000, how: 'once' }],
    ['couple-kids', { amt: 5000, how: 'monthly' }],
  ]) {
    const d = card(who(id), 'choice', x);
    assert.match(d.text, /cannot be paid for as things are/, id);
    assert.ok(!d.rows.some(r => /Work optional|emergency fund/.test(r[0])), 'no dates');
  }
  // Retired, $400 a month from savings: $200 more makes it $600.
  const r = card(who('retired'), 'choice', { amt: 200, how: 'monthly' });
  assert.match(r.text, /comes out of your savings/);
  assert.deepEqual(r.rows[0], ['From your savings each month', '$600, was $400']);
});

test('M11: a move with a tax not known yet shows no after, and a button to the answer', () => {
  const sim = sims.find(s => s.id === 'city'),
    p = who('couple-kids');
  delete p.a.filing;
  const r = runSim(p, sim, { tax: 'TX' }, NOW);
  assert.equal(r.q, undefined);
  assert.match(r.to, /^q\/filing/);
  assert.deepEqual(r.rows.slice(2, 4), [
    ['Income tax change', 'Not known yet'],
    ['All of it, each month', 'Not known yet'],
  ]);
  Object.assign(p.a, { filing: 'joint', state: 'NY' });
  assert.ok(runSim(p, sim, { tax: 'TX' }, NOW).q);
});

test('M12: a retired person living on savings is offered what is true', () => {
  const words = shareCards(who('retired'), NOW).map(c => c.words);
  assert.ok(!words.includes('My money in covers my money out'));
  assert.ok(words.includes('What I take from my savings is small enough to last'));
  assert.ok(
    shareCards(who('couple-kids'), NOW)
      .map(c => c.words)
      .includes('My money in covers my money out')
  );
});

test('The small ones: no "-$0", what is missing by its name, and why there is no time off to place', () => {
  assert.equal(money(-0.3), '$0');
  assert.match(card(who('blanks'), 'budget').text, /./);
  const split = deck(
    who('blanks'),
    all.decks.find(d => d.id === 'budget'),
    { questions: [] },
    NOW,
    all
  ).cards.find(c => c.id === 'split' || /Needs, wants/.test(c.title));
  assert.match(split.text, /Your debts are what is missing here: this needs \d amounts?/);
  assert.match(noDates(who('retired')), /You have stopped work/);
  assert.ok(candidates(who('negative'), NOW).length);
});
