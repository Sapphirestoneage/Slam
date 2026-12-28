// SPDX-License-Identifier: AGPL-3.0-only
// The Dec 13 2026 run-through: made-up people whose plans read wrong, and what each now says. One test a person.
import test from 'node:test';
import assert from 'node:assert/strict';
import { takeHome, minimumOf, cashInterest } from '../js/math/core/picture.js';
import { nextMoves, candidates, debtPlan } from '../js/math/today/moves.js';
import { fourNumbers, pathView } from '../js/math/today/today.js';
import { focus } from '../js/math/today/focus.js';
import { retirement } from '../js/math/retire/retire.js';
import { forecast } from '../js/math/plan/forecast.js';
import { kinds } from '../js/math/retire/later.js';
import { milestones } from '../js/math/plan/life.js';
import { ratios } from '../js/math/plan/ratios.js';
import { ladder, retiredDraw } from '../js/math/core/flow.js';
import { lifeIncome, healthPile } from '../js/math/retire/after.js';
import { taxes } from '../js/math/tax/tax.js';

const NOW = new Date(2026, 11, 13);
const std = { debts_done: true, accounts_done: true, sources_done: true, couple: 'no', filing: 'single', state: 'NYC' };
const P = (a, accounts = [], debts = [], more = {}) => ({
  v: 1,
  a: { ...std, ...a },
  st: {},
  accounts,
  debts,
  ...more,
});
const spend = (home, food, move, bills, fun) => ({
  spend_home: home,
  spend_food: food,
  spend_move: move,
  spend_bills: bills,
  spend_fun: fun,
});
const job = (pay, more) => ({
  work: 'job',
  pay_every: 'month',
  pay_amt: pay,
  match: 'none',
  retire_monthly: 0,
  ...more,
});
const step = (p, id) => pathView(p, NOW).find(s => s.id === id);
const tile = (p, label) => fourNumbers(p, NOW).find(t => t.label === label);

// 68, $2,400 a month of Social Security, $380,000 invested, the home paid for.
const retired = fun =>
  P(
    { age: 68, work: 'none', works: ['retired'], home: 'own', retire_age: 68, ...spend(900, 500, 200, 400, fun) },
    [
      { id: 'c', kind: 'checking', bal: 12000, role: 'hub' },
      { id: 'i', kind: 'ira', bal: 380000 },
    ],
    [],
    { sources: [{ id: 'ss', kind: 'life', amt: 2400, per: 'month' }] }
  );

test('retired: what comes in is counted, the gap comes from savings, and work is already optional', () => {
  const p = retired(500); // $2,500 goes out: $100 a month more than comes in
  assert.equal(takeHome(p).v, 2400);
  // $100 x 12 / $380,000 = 0.3% a year, well inside the 4% the plan takes: not a runway.
  assert.deepEqual([retiredDraw(p).ok, Math.round(retiredDraw(p).share * 1e4)], [true, 32]);
  assert.equal(ladder(p).hold, false);
  assert.ok(!candidates(p, NOW).some(m => ['runway', 'freeup'].includes(m.id)));
  assert.deepEqual([step(p, 'cover').state, step(p, 'cover').figure], ['done', '$100 a month from savings']);
  for (const id of ['match', 'invest', 'quiet', 'coast']) assert.equal(step(p, id).state, 'skip');
  assert.match(focus(p, NOW, 'okay').line, /^Your savings cover the \$100 a month that income does not\./);
  // The FI number: $30,000 a year / 4% = $750,000. Nothing is added for health: at 65 or older, retired, Medicare
  // costs are in the spending they gave (fix round 3, one rule everywhere). Less what comes in for life, $28,800 a
  // year / 4% = $720,000, so $30,000 is the number, and $380,000 is past it.
  const r = retirement(p, NOW);
  assert.deepEqual([Math.round(r.fiIncome), Math.round(r.fi)], [720000, 30000]);
  assert.equal(step(p, 'fi').state, 'done');
  // Taking more than the share that lasts is said plainly, not as "until income is back".
  const q = retired(500);
  q.accounts[1].bal = 20000; // $1,200 a year from $20,000 is 6%
  assert.equal(retiredDraw(q).ok, false);
  assert.equal(step(q, 'cover').act, 'Bring what goes out closer to what comes in');
});

test('no paycheck question for a retired person, a carer or a student: a typed amount still counts', () => {
  const p = retired(300);
  p.sources = [];
  assert.equal(takeHome(p).v, 0);
  Object.assign(p.a, { pay_every: 'month', pay_amt: 2400 }); // typed before this change: kept
  assert.equal(takeHome(p).v, 2400);
  const s = P({ age: 26, work: 'student', ...spend(1100, 400, 100, 150, 250) }, [], [], {
    sources: [{ id: 'f', kind: 'school', sub: 'stipend', amt: 2400, per: 'month', taxed: 'yes' }],
  });
  assert.equal(takeHome(s).v, 2400); // a fellowship alone is a plan, with no $0 to type first
});

test('Social Security the person typed in comes off the FI number, marked down for the years until 67', () => {
  const a = { age: 58, retire_age: 62, ...job(6800, { retire_monthly: 1500 }), ...spend(1400, 600, 300, 500, 900) };
  const acc = [
    { id: 'c', kind: 'checking', bal: 48000, role: 'hub' },
    { id: 'k', kind: 'k401', bal: 650000 },
  ];
  const before = retirement(P(a, acc), NOW),
    p = P({ ...a, ss_pia: 2800 }, acc),
    r = retirement(p, NOW);
  assert.equal(before.fiIncome, 0);
  // $2,800 x 12 / 4% = $840,000 at 67. Stopping at age x, that is $840,000 / 1.07 ^ (67 - x).
  assert.deepEqual(lifeIncome(p), [{ year: 33600, from: 67, name: 'Social Security', full: 33600 }]);
  const at60 = healthPile(p, { draw: 0.04, grow: 0.07, at: 60 });
  assert.equal(Math.round(at60.income), Math.round(840000 / 1.07 ** 7));
  assert.equal(Math.round(at60.v), Math.round(at60.health - at60.income));
  assert.ok(r.fi < before.fi && r.planAge < before.planAge);
  assert.match(r.fiSay, /^\$1\.1M for everyday life, plus \$\d+k for health, less \$\d+k covered by Social Security$/);
  // Never more than a year of spending plus Medicare, so the number cannot go under zero.
  const big = P({ ...a, ss_pia: 9000 }, acc);
  assert.equal(Math.round(lifeIncome(big)[0].year), 3700 * 12 + Math.round(512.89 * 12));
});

test('living with family and about to move out: the place of their own is in the FI number and the dates', () => {
  const a = { age: 24, home: 'free', retire_age: 60, ...job(2600), ...spend(300, 400, 150, 100, 200) };
  const acc = [{ id: 'c', kind: 'checking', bal: 900, role: 'hub' }];
  const stay = P({ ...a, move_out: 'no' }, acc),
    go = P({ ...a, move_out: 'y1', own_place: 1400 }, acc);
  // Staying: $1,150 a month, $13,800 a year / 4% = $345,000. Moving: $1,100 more a month, so $675,000.
  assert.equal(retirement(stay, NOW).fiEveryday, 345000);
  assert.equal(retirement(go, NOW).fiEveryday, 675000);
  assert.ok(forecast(go, NOW).fiAge > forecast(stay, NOW).fiAge + 5);
  assert.equal(kinds(go, {}, NOW).find(k => k.id === 'fi').everyday, 675000);
  // School money that ends stops counting when it ends.
  const paid = { id: 'f', kind: 'school', sub: 'stipend', amt: 800, per: 'month', taxed: 'no' };
  const ends = P({ ...a, move_out: 'no' }, acc, [], { sources: [{ ...paid, ends: 'm12' }] }),
    lasts = P({ ...a, move_out: 'no' }, acc, [], { sources: [paid] });
  assert.ok(forecast(ends, NOW).fiAge > forecast(lasts, NOW).fiAge);
});

test('more goes out than comes in: no debt date until the gap closes, and no "keep a month in checking"', () => {
  const p = P(
    { age: 33, retire_age: 65, ...job(3200), ...spend(1700, 600, 400, 300, 500) },
    [{ id: 'c', kind: 'checking', bal: 300, role: 'hub' }],
    [
      { id: 'c1', kind: 'card', bal: 9000, rate: 0.27 },
      { id: 'c2', kind: 'card', bal: 4000, rate: 0.22 },
    ]
  );
  // Changed Dec 27 2026: the tile showed a date with "That counts on closing the gap first" under it. A payoff date counts
  // on every payment being made, and this month cannot make them, so no screen shows one (waits.js gapFirst).
  assert.equal(tile(p, 'Debt-free date').value, 'Not yet');
  assert.match(tile(p, 'Debt-free date').sub, /^The date comes once the \$[\d,]+ monthly gap closes$/);
  assert.match(
    focus(p, NOW, 'debt').line,
    /^Your debt-free date comes once the \$[\d,]+ monthly gap closes: for now more goes out/
  );
  assert.ok(!candidates(p, NOW).some(m => m.id === 'buffer'));
});

test('a business debt you pay yourself has its place in the payoff order', () => {
  const p = P(
    { age: 44, work: 'self', pay_every: 'month', pay_amt: 6000, slow_month: 2500, ...spend(2000, 700, 350, 400, 500) },
    [
      { id: 'c', kind: 'checking', bal: 4000, role: 'hub' },
      { id: 's', kind: 'savings', bal: 6000 },
      { id: 'i', kind: 'ira', bal: 55000 },
    ],
    [
      { id: 'bz', kind: 'card', bal: 12000, rate: 0.21, biz: true, payer: 'me' },
      { id: 'car', kind: 'car', bal: 9000, rate: 0.09 },
    ]
  );
  const heavy = candidates(p, NOW).find(m => m.id === 'heavy');
  assert.equal(heavy.title, 'Pay off the credit card ($12,000, 21%) first');
  const plan = debtPlan(p, NOW);
  assert.ok(plan.debts.find(d => d.id === 'bz').doneAt < plan.debts.find(d => d.id === 'car').doneAt);
  // A slow month: $2,500 comes in, $4,460 goes out. That is a thing to do, not only a line on the page.
  const slow = candidates(p, NOW).find(m => m.id === 'slow');
  assert.equal(slow.title, 'Keep $1,960 ready for a slow month');
  // The buffer stays in checking, which has it: all $6,000 of plain savings can move.
  assert.match(candidates(p, NOW).find(m => m.id === 'hysa').title, /^Move \$6,000 into/);
  // A high-yield account with no rate typed is not "paying under 1%".
  p.accounts[1].kind = 'hysa';
  assert.equal(cashInterest(p).low, 0);
  assert.ok(!candidates(p, NOW).some(m => m.id === 'hysa'));
});

test('the invest move never asks for more than is left over', () => {
  const p = P({ age: 58, retire_age: 62, ...job(6800, { retire_monthly: 1500 }), ...spend(1400, 600, 300, 500, 900) }, [
    { id: 'c', kind: 'checking', bal: 48000, role: 'hub' },
    { id: 'k', kind: 'k401', bal: 650000 },
  ]);
  const r = retirement(p, NOW),
    m = candidates(p, NOW).find(x => x.id === 'invest');
  assert.ok(r.gap > 3100); // by 62 would take more than the $3,100 left over
  assert.equal(m.title, 'Invest $3,100 more a month');
  assert.match(
    m.why,
    /^That is what is left over each month, and it gets you to your retirement number around age \d+\./
  );
});

test('the road stays in order, and one FI age on every screen', () => {
  // 22, nothing invested: Quiet Quitting FI is not done on a number that works out to nothing.
  const young = P({ age: 22, home: 'rent', retire_age: 65, ...job(3250), ...spend(600, 300, 150, 100, 500) }, [
    { id: 'c', kind: 'checking', bal: 500, role: 'hub' },
  ]);
  const r = retirement(young, NOW);
  assert.deepEqual([r.quiet, r.quietDone], [7500, false]);
  assert.match(r.how, /a full Roth IRA each year \(\$7,500\)/);
  assert.match(retirement(P({ ...young.a, match_amt: 100 }, young.accounts), NOW).how, /plus your match \(\$8,700\)/);
  // No step is dated after FI itself, and FI is the same age on the road, in the kinds and in the life view.
  const p = P({ age: 44, retire_age: 67, ...job(6000), ...spend(2000, 700, 350, 400, 500) }, [
    { id: 'c', kind: 'checking', bal: 10000, role: 'hub' },
    { id: 'i', kind: 'ira', bal: 55000 },
  ]);
  const fi = step(p, 'fi').age;
  for (const id of ['quiet', 'coast']) assert.ok(step(p, id).age <= fi);
  const rows = kinds(p, {}, NOW),
    age = id => rows.find(k => k.id === id).age;
  assert.equal(age('fi'), Math.round(fi));
  assert.equal(milestones(p, NOW).find(m => m.id === 'fi').age, Math.round(fi));
  assert.ok(age('lean') <= age('fi') && age('fi') <= age('fat'));
});

test('for-your-age ratios are on pay before tax, and a mortgage runs 30 years', () => {
  const p = P({ age: 29, retire_age: 60, ...job(4000), ...spend(1500, 450, 120, 200, 350) }, [
    { id: 'c', kind: 'checking', bal: 2000, role: 'hub' },
    { id: 'k', kind: 'k401', bal: 40000 },
  ]);
  const gross = taxes(p).gross,
    nw = ratios(p).find(x => x.id === 'nw'),
    ret = ratios(p).find(x => x.id === 'retire');
  assert.ok(gross > 48000);
  assert.match(nw.target, new RegExp(`^100% = \\$${Math.round((29 * gross) / 10).toLocaleString('en-US')} `));
  assert.ok(Math.abs(ret.v - 40000 / gross) < 1e-9);
  assert.ok(!/take-home/.test(nw.source + ret.source));
  // $320,000 at 6.5% over 360 months: $2,022.62 a month.
  assert.equal(Math.round(minimumOf({ kind: 'mortgage', bal: 320000, rate: 0.065 }) * 100), 202262);
  assert.equal(nextMoves(p, NOW).length > 0, true);
});
