// SPDX-License-Identifier: AGPL-3.0-only
// The recurring steps (monthly check-in) and the twelve simulators.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { snapshot, checkin, likelyNow, keyDates, outlook, agesSay, fiMoved } from '../js/math/plan/outlook.js';
import { CLIENTS } from './clients.js';
import { runSim, RUN, EFFECTS } from '../js/math/whatif/sims.js';
import { taxes } from '../js/math/tax/tax.js';
import { retirement } from '../js/math/retire/retire.js';
import { forecast } from '../js/math/plan/forecast.js';
import { leftOver, usableCash, hasPay } from '../js/math/core/picture.js';

const { sims } = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url)));
const NOW = new Date(2026, 11, 4),
  sim = id => sims.find(s => s.id === id);
const base = () => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 400,
    match: 'yes',
    match_amt: 150,
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    autopay: 'yes',
    health: 'job',
    retire_age: 62,
    accounts_done: true,
    debts_done: true,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 9000 },
    { id: 'k', kind: 'k401', bal: 60000 },
  ],
  debts: [{ id: 'v', kind: 'card', bal: 6000, rate: 0.24 }],
  done: {},
});

test('check-in: a snapshot each time, due after 30 days, and what moved since the last one', () => {
  const p = base();
  assert.equal(checkin(p, NOW).due, true);
  p.history = [snapshot(p, new Date(2026, 10, 1))];
  // The snapshot also keeps what came in and went out that month, as the plan had it (math/today/progress.js reads them).
  const { in: cameIn, out: wentOut, ...rest } = p.history[0];
  assert.deepEqual(rest, { at: '2026-11-01', nw: 63000, cash: 9000, inv: 60000, owe: 6000 });
  assert.ok((cameIn == null || cameIn > 0) && (wentOut == null || wentOut > 0));
  assert.equal(checkin(p, NOW).due, true);
  assert.equal(checkin(p, new Date(2026, 10, 20)).due, false);
  p.debts[0].bal = 5200;
  p.accounts[1].bal = 61500;
  p.history.push(snapshot(p, NOW));
  const m = checkin(p, NOW).moved;
  assert.deepEqual([m.nw, m.owe, m.inv, m.cash], [2300, -800, 1500, 0]);
});

test('every simulator in the list has math, runs on its defaults, and leaves the saved plan alone', () => {
  const p = base(),
    before = JSON.stringify(p);
  assert.deepEqual(sims.map(s => s.id).sort(), Object.keys(RUN).sort());
  for (const s of sims) {
    const r = runSim(p, s, {}, NOW);
    assert.ok(r.line.length > 10 && Array.isArray(r.rows), s.id);
    for (const row of r.rows) assert.ok(!/NaN|undefined/.test(row.join(' ')), `${s.id}: ${row}`);
  }
  assert.equal(JSON.stringify(p), before);
});

test('lose my job: the gap is months times what drains, minus cash', () => {
  const r = runSim(base(), sim('joblost'), { months: 6, benefit: 0, trim: 0 }, NOW); // out 2,800 + 180 minimum = 2,980 a month
  assert.equal(r.rows[2][1], '3 months');
  assert.match(r.rows[3][1], /^\$8,880 more$/);
});

test('a one-time spend comes out of cash first, then investments', () => {
  const p = base(),
    r = runSim(p, sim('spend'), { amount: 10000 }, NOW);
  assert.equal(usableCash(r.q), 0);
  assert.equal(retirement(r.q).invested, 59000);
  assert.ok(retirement(r.q).fiAge >= retirement(p).fiAge);
});

test('a car on a loan adds a payment; a cheaper city lowers the FI number', () => {
  const p = base(),
    car = runSim(p, sim('car'), { price: 24000, how: 'l48', rate: 0.07 }, NOW);
  assert.match(car.rows[0][1], /^\$575 a month for 4 years$/);
  assert.equal(leftOver(car.q).v, leftOver(p).v - 575);
  const city = runSim(p, sim('city'), { rent: -400, other: 0, pay: 0, move: 5000 }, NOW);
  // The everyday part of the FI number comes down by a year of the lower rent over the 4% taken each year.
  const everyday = q => Math.round(forecast(q, NOW).fi - forecast(q, NOW).hp.v);
  assert.equal(everyday(city.q), everyday(p) - (400 * 12) / 0.04);
  assert.ok(outlook(city.q, NOW).fi < outlook(p, NOW).fi);
});

test('another state: the same pay taxed there less taxed here, and health cover, both every month', () => {
  // $100,000 before tax in a state at 5% of what is over the standard deduction. A state with none gives it all back.
  const p = base();
  Object.assign(p.a, { filing: 'single', couple: 'no', state: 'other', state_rate: 0.05, gross: 100000 });
  const back = Math.round(taxes(p).state / 12),
    x = { rent: 0, other: 0, pay: 0, move: 0, tax: 'none', health: 200 },
    r = runSim(p, sim('city'), x, NOW),
    row = k => r.rows.find(z => z[0] === k)[1];
  assert.ok(back > 250);
  assert.equal(row('Income tax change'), `-$${back} a month`);
  assert.equal(row('Spending change'), '$200 a month');
  assert.equal(row('All of it, each month'), `$${back - 200} more left over`);
  assert.deepEqual(EFFECTS.city(p, x)[1], { months: null, income: back, spend: 200 });
  // A move saved before these two questions were asked counts as it did.
  const old = { rent: -400, other: 0, pay: 0, move: 5000 };
  assert.deepEqual(EFFECTS.city(p, old)[1], { months: null, income: 0, spend: -400 });
  const unknown = { ...p, a: { ...p.a, state: undefined } };
  assert.match(runSim(unknown, sim('city'), x, NOW).rows[2][1], /^Not known yet$/);
});

test('pre-tax and Roth tie when the rate later equals the rate now; the payoff choice names a winner', () => {
  assert.match(runSim(base(), sim('roth'), { amount: 7500, now: 0.22, later: 0.22 }, NOW).line, /^They tie/);
  assert.match(runSim(base(), sim('roth'), { amount: 7500, now: 0.22, later: 0.12 }, NOW).line, /^Pre-tax comes out/);
  assert.match(
    runSim(base(), sim('payoff'), { extra: 250 }, NOW).line,
    /^Paying the .* first comes out \$[\d,]+ ahead/
  );
});

// The reference case of tests/golden/reference.js (Eli, Dec 26 2026): at $3,000 of rent buying pulls ahead in year 5, at
// $2,300 it never does, so a longer stay helps buying only where the rent is high enough.
test('rent or buy: a longer stay favors buying when the rent is high enough, and not when it is low', () => {
  const at = (rent, stay) => {
    const p = base();
    p.a.spend_home = rent;
    return runSim(p, sim('rentbuy'), { stay, price: 400000 }, NOW);
  };
  assert.match(at(3000, 3).line, /renting comes out/);
  assert.match(at(3000, 10).line, /buying comes out/);
  assert.equal(at(3000, 10).rows[4][1], 'after year 5');
  assert.match(at(2300, 10).line, /renting comes out/);
  assert.equal(at(2300, 10).rows[4][1], 'not within 30 years');
  assert.equal(at(3000, 3).rows[0][1], '$2,275 a month'); // 360,000 at 6.5% for 30 years
});

// ---- From the usability test of What if (the three households are in clients.js) ----
const who = id => structuredClone(CLIENTS.find(c => c.id === id).plan);

test('rent or buy starts from the plan: a place of her own and the family gift, not what home costs her today', () => {
  const p = who('home-buyer'), // lives rent-free, told the plan her own place will be $3,600, $100,000 from family
    r = runSim(p, sim('rentbuy'), { price: 600000 }, NOW),
    row = name => r.rows.find(x => x[0] === name)?.[1];
  assert.equal(row('A place of your own, from your plan'), '$3,600 a month');
  assert.equal(row('Your home spending now'), undefined);
  assert.match(row('Cash to get in'), /you have \$47,000, and \$100,000 from others for your home goal/);
  assert.match(row('Price-to-rent ratio'), /^13\.9 /); // 600,000 / (3,600 x 12)
  // Someone who rents is measured against their rent, as before, with no gift line.
  const renter = runSim(base(), sim('rentbuy'), { price: 400000 }, NOW);
  assert.equal(renter.rows[2].join(': '), 'Your home spending now: $1,500 a month');
  assert.doesNotMatch(renter.rows[3][1], /from others/);
});

// Worked out apart from the app, month by month with each side investing only what it pays less: $750,000, 20% down at
// 6.5%, against $3,600 of rent, 9% on what is invested, ends $187,690 ahead for the renter after 7 years. Until Jan 1
// 2027 the app said $93,573 and "after year 15": what each side invests did not grow.
test('rent or buy gives the answer of the web tool and the game: what each side invests keeps growing', () => {
  const r = runSim(who('home-buyer'), sim('rentbuy'), { price: 750000, down: 0.2, rate: 0.065, stay: 7 }, NOW);
  assert.match(r.line, /renting comes out about \$187,690 ahead/);
  assert.equal(r.rows[4][1], 'not within 30 years');
  assert.match(r.how, /Changed in January 2027/); // the page says that its number changed, and why
});

test('side income: the same pay is not "more", and with no job there is no hourly pay to set it beside', () => {
  const p = base();
  p.a.pay_amt = 26 * (2080 / 12); // an hour of take-home is $26
  const same = runSim(p, sim('side'), { hours: 10, rate: 35 }, NOW); // $35 less 25% tax is $26.25
  assert.match(same.line, /about the same as an hour of your job/);
  assert.match(runSim(p, sim('side'), { hours: 10, rate: 75 }, NOW).line, /pays more than/);
  assert.match(runSim(p, sim('side'), { hours: 10, rate: 20 }, NOW).line, /pays less than/);
  const st = runSim(who('student'), sim('side'), { hours: 10, rate: 35 }, NOW);
  assert.match(st.line, /^No pay from work is in your plan today/);
  assert.equal(st.rows[1][1], '$26');
  assert.equal(hasPay(who('student')), false);
  assert.equal(hasPay(base()), true);
});

test('take a break: what cash does not cover comes from investments only as far as there are any', () => {
  // The student's $1,100 is from family, so time off stops none of it (timeoff.test.js). Here a job pays her the $1,100:
  // $1,020 goes out x 6 = $6,120, less $1,200 of cash = $4,920.
  const p = who('student');
  p.sources[0].kind = 'job';
  const st = runSim(p, sim('break'), { months: 6, back: 0 }, NOW),
    row = st.rows.find(x => x[0] === 'Where it comes from')[1];
  assert.doesNotMatch(row, /from investments/); // she has none
  assert.equal(row, '$1,200 from cash, $4,920 still to find');
  const some = runSim(base(), sim('break'), { months: 6, back: 0 }, NOW).rows[1][1];
  assert.match(some, /^\$9,000 from cash, \$[\d,]+ from investments$/);
});

test('refinance opens on a rate under the debt it opens on, and says why a new loan costs more', () => {
  const p = who('student'), // one loan at 5.5%
    r = runSim(p, sim('refi'), {}, NOW);
  assert.equal(r.x.rate, 0.05);
  const up = runSim(p, sim('refi'), { rate: 0.06, years: 10 }, NOW);
  assert.doesNotMatch(up.line, /lower payment/); // the payment goes up
  assert.match(up.line, /more in interest: its rate is higher than the one you have\./);
});

test('stop earlier or later names its three ages: the one picked, the one the plan reaches, the pace of today', () => {
  const r = runSim(who('home-buyer'), sim('stop'), {}, NOW);
  assert.match(r.line, /^Following your whole plan, work is optional around age \d+\. /);
  assert.ok(r.rows.some(x => /\(the age you picked\)$/.test(x[0])));
  assert.ok(!r.rows.some(x => /your plan/.test(x[0])));
});

test('two ages that round the same still show the months between them; the FI number says why it moved', () => {
  assert.equal(agesSay(46.1, 46.4), 'age 46, 4 months later');
  assert.equal(agesSay(46.4, 46.1), 'age 46, 4 months sooner');
  assert.equal(agesSay(46.2, 46.2), 'age 46');
  assert.equal(agesSay(46, 49), 'age 46 \u2192 age 49');
  assert.equal(agesSay(null, null), 'not in view');
  assert.equal(agesSay(null, 60), 'not in view \u2192 age 60');
  assert.match(fiMoved({ fi: 2085152, fiEveryday: 1900000 }, { fi: 2086487, fiEveryday: 1900000 }), /age work stops/);
  assert.equal(fiMoved({ fi: 2000000, fiEveryday: 1900000 }, { fi: 2100000, fiEveryday: 2000000 }), null);
  assert.equal(fiMoved({ fi: 2000000, fiEveryday: 1900000 }, { fi: 2000000, fiEveryday: 1900000 }), null);
});

test('what a fee costs with nothing invested says so, with no row of zeros read as a result', () => {
  const r = runSim(who('student'), sim('fees'), { fee: 0.01 }, NOW);
  assert.match(r.line, /^Nothing is invested yet/);
});

test('check-in: what a debt is likely at now, after its interest and minimums', () => {
  const now = new Date('2026-12-25T12:00:00'),
    d = { id: 'c1', kind: 'card', bal: 1000, rate: 0.24, min: 50, at: '2026-11-25' },
    p = { a: {}, st: {}, debts: [d], accounts: [] };
  assert.equal(likelyNow(p, d, now), 970); // 1000 + 20 of interest - 50
  assert.equal(likelyNow(p, { ...d }, now), null, 'only a debt of this plan');
  d.pif = true;
  assert.equal(likelyNow(p, d, now), null, 'paid in full each month: nothing to guess');
  delete d.pif;
  d.at = '2026-12-24';
  assert.equal(likelyNow(p, d, now), null, 'looked at yesterday: nothing has moved');
});

test('a mortgage with no payment typed says its date is assumed; a typed payment drops the note', () => {
  const p = structuredClone(CLIENTS.find(c => c.plan.debts.some(d => d.kind === 'mortgage')).plan),
    m = p.debts.find(d => d.kind === 'mortgage'),
    note = () => keyDates(p, new Date('2026-12-25T12:00:00')).find(d => d.id === m.id).note;
  delete m.min;
  assert.match(note(), /Assumes 30 years/);
  m.min = 2400;
  assert.equal(note(), null);
});
