// SPDX-License-Identifier: AGPL-3.0-only
// The kinds of FI, part-time pay in the stress test, two simulators (which debt first, what a fee costs), and the
// protection questions that feed the safety net.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kinds, afterWork } from '../js/math/retire/later.js';
import { forecast } from '../js/math/plan/forecast.js';
import { healthPile } from '../js/math/retire/after.js';
import { runSim } from '../js/math/whatif/sims.js';
import { payoff } from '../js/math/core/debt.js';
import { safety } from '../js/math/plan/outlook.js';
import { RULES } from '../js/math/core/rules.js';
import { steps, laterLevels } from '../js/flow.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const history = read('../data/history.json'),
  data = read('../data/questions.json'),
  { sims } = read('../data/sims.json');
const NOW = new Date(2026, 11, 1);
const base = (more = {}, debts = []) => ({
  a: {
    age: 31,
    couple: 'no',
    work: 'job',
    health: 'job',
    dependents: ['kids'],
    pay_every: 'month',
    pay_amt: 5200,
    retire_monthly: 300,
    match_amt: 100,
    spend_home: 1600,
    spend_food: 500,
    spend_move: 150,
    spend_bills: 250,
    spend_fun: 400,
    retire_age: 60,
    debts_done: true,
    accounts_done: true,
    ...more,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 9000 },
    { id: 'r', kind: 'roth', bal: 15000 },
  ],
  debts,
});
const TWO = [
  { id: 'big', kind: 'card', bal: 9000, rate: 0.27, min: 220 },
  { id: 'small', kind: 'personal', bal: 1500, rate: 0.11, min: 60 },
];

test('the kinds of FI: Lean is the needs, Barista takes off part-time pay, Fat is half again or more', () => {
  const p = base(),
    fc = forecast(p, NOW),
    k = Object.fromEntries(kinds(p, { part: 1000 }, NOW).map(x => [x.id, x]));
  // The everyday part of each. Lean is the needs (home, food, getting around, bills): 2,500 a month.
  assert.equal(k.lean.everyday, (2500 * 12) / 0.04);
  assert.equal(k.barista.everyday, ((2900 - 1000) * 12) / 0.04);
  assert.equal(k.fi.everyday, (2900 * 12) / 0.04);
  assert.equal(k.fat.everyday, (2900 * 12 * RULES.fatFi) / 0.04);
  // FI is the plan's one total: the health part for the age the plan really gets there.
  assert.equal(k.fi.health, fc.hp.v);
  assert.equal(k.fi.number, fc.fi);
  // Lean and Fat (and Barista) each carry the health part for the age that kind gets there (Eli, answer to 683).
  // Year by year: the first year what is invested covers the kind's everyday part plus the health part for
  // stopping that year. The year before, it did not.
  const age = p.a.age,
    at = years => healthPile(p, { draw: 0.04, grow: 0.07, at: age + years }).v;
  for (const id of ['lean', 'barista', 'fat']) {
    const i = fc.vals.findIndex((v, n) => v >= k[id].everyday + at(n));
    assert.ok(i > 0, id);
    assert.ok(Math.abs(k[id].health - at(i)) < 1e-6, id);
    assert.equal(k[id].age, Math.round(fc.ages[i]), id);
    assert.ok(fc.vals[i - 1] < k[id].everyday + at(i - 1), id);
    assert.equal(k[id].number, k[id].everyday + k[id].health);
  }
  // Lean is reached sooner than FI and Fat later, so each has its own health part: more years of cover and more
  // markdown for the one reached sooner. (Which is bigger depends on what cover costs at each age.)
  assert.ok(k.lean.age < k.fi.age && k.fi.age < k.fat.age);
  assert.ok(k.lean.health !== k.fi.health && k.fat.health !== k.fi.health);
  assert.ok(k.barista.age <= k.fi.age);
  assert.match(
    k.lean.note,
    /^Your needs only: home, food, getting around, bills\. \$750k for everyday life, plus \$\d+k/
  );
  // Fat FI is theirs to set, never under 150%.
  const fat = v => kinds(base(), { fat: v }, NOW).find(x => x.id === 'fat');
  assert.equal(fat(2).everyday, (2900 * 12 * 2) / 0.04);
  assert.equal(fat(1.2).number, fat(RULES.fatFi).number);
  // One tap on Barista FI: part-time work that covers health insurance leaves out your own cover before 65. What
  // is left is the from-65 part, marked down from the age Barista FI is reached. Lean, FI and Fat do not change.
  const c = Object.fromEntries(kinds(base(), { part: 1000, covered: true }, NOW).map(x => [x.id, x]));
  const j = fc.vals.findIndex(
    (v, n) => v >= c.barista.everyday + healthPile(p, { draw: 0.04, grow: 0.07, at: age + n, cover: false }).v
  );
  assert.ok(Math.abs(c.barista.health - 153867 / 1.07 ** (65 - age - j)) < 1);
  assert.ok(c.barista.number < k.barista.number && c.barista.age <= k.barista.age);
  assert.match(c.barista.note, /that covers your health insurance/);
  assert.doesNotMatch(k.barista.note, /that covers your health insurance/);
  for (const id of ['lean', 'fi', 'fat']) assert.equal(c[id].number, k[id].number);
  // A kind the plan does not reach is counted as stopping at 65 or later: no cover of your own.
  const far = fat(40);
  assert.equal(far.age, null);
  assert.ok(Math.abs(far.health - 153867) < 1);
  assert.equal(kinds({ a: {} }), null);
});

test('part-time pay for the first years makes the money last in more stretches', () => {
  const p = base({ filing: 'single', state: 'NYC' }),
    none = afterWork(p, history, {}, NOW),
    some = afterWork(p, history, { part: 2000 }, NOW);
  assert.ok(some.lasted > none.lasted);
  assert.match(some.how, /part-time pay for 10 years/);
  assert.doesNotMatch(none.how, /part-time/);
});

test('smallest first clears a debt sooner; highest rate first costs less', () => {
  const rate = payoff(TWO, { extra: 250 }),
    small = payoff(TWO, { extra: 250, smallestFirst: true });
  assert.ok(rate.interest < small.interest);
  assert.ok(small.debts.find(d => d.id === 'small').doneAt < rate.debts.find(d => d.id === 'small').doneAt);
  const sim = sims.find(s => s.id === 'order'),
    r = runSim(base({}, TWO), sim, {}, NOW);
  assert.equal(r.rows.length, 6);
  assert.match(r.line, /Highest rate first costs \$[\d,]+ less/);
  assert.match(runSim(base({}, [TWO[0]]), sim, {}, NOW).line, /no order to pick/);
});

test('a 1% fee takes a real share by the time work stops; the index fund fee takes nothing extra', () => {
  const sim = sims.find(s => s.id === 'fees'),
    r = runSim(base(), sim, {}, NOW);
  assert.equal(r.x.fee, 0.01);
  assert.match(r.line, /A 1\.00% fee takes \$[\d,]+ by 60: \d+% of what you would have/);
  assert.match(runSim(base(), sim, { fee: RULES.indexFee }, NOW).line, /keep all of it/);
});

test('Level 4 asks about protection and papers, and the answers show in the safety net', () => {
  assert.deepEqual(laterLevels(data), [2, 3, 4, 5]); // 5: the three taps of the real hourly wage, asked from Money in
  const keys = p => steps(p, data, 4).map(s => s.key);
  assert.deepEqual(keys(base()), ['will', 'proxy', 'disability']);
  assert.ok(keys(base({ life: 'work' })).includes('life_amt'));
  assert.ok(!keys(base({ work: 'none' })).includes('disability'));
  const before = safety(base({ life: 'work' })),
    after = safety(base({ life: 'work', will: 'old', proxy: 'yes', disability: 'no', life_amt: 250000 }));
  assert.equal(after.of, before.of + 4);
  const item = t => after.items.find(i => i.label.startsWith(t));
  assert.equal(item('A will').ok, false);
  assert.equal(item('Health care proxy').ok, true);
  assert.equal(item('Income covered').ok, false);
  // No tax answers: a year of take-home, 62,400, times 10.
  assert.match(item('Life insurance of').label, /10 times your take-home pay \(\$624,000\)/);
  assert.equal(item('Life insurance of').ok, false);
  assert.equal(safety(base({ life: 'yes', life_amt: 1000000 })).items.find(i => /10 times/.test(i.label)).ok, true);
});
