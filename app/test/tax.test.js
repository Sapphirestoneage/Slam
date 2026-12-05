// SPDX-License-Identifier: AGPL-3.0-only
// The tax layer: same answers as the older income math, numbers that match the reference file, and the plan's
// own outputs (gross from take-home, pre-tax or Roth, which account is next).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { REF } from '../js/math/ref.js';
import { taxOn, grossFor, taxes, rothLean, nextDollar, payRows } from '../js/math/tax.js';
import { federalTax, fica, stateTax } from '../../js/math/income.js';
import { ratios } from '../js/math/ratios.js';
import { runSim, mine } from '../js/math/sims.js';
import { steps, laterLevels } from '../js/flow.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const reference = read('../../data/reference-2026.json'),
  data = read('../data/questions.json'),
  { sims } = read('../data/sims.json');
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.01, `${msg}: ${a} vs ${b}`);
const base = (more = {}) => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 300,
    match: 'partly',
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    filing: 'single',
    state: 'NYC',
    ...more,
  },
  accounts: [],
  debts: [],
});

test('ref.js is exactly what the reference file gives', () => {
  const { build } = createRequire(import.meta.url)('../../tools/app_reference.cjs');
  assert.deepEqual(REF, JSON.parse(JSON.stringify(build(reference))));
});

test('taxOn matches the older income math, for each filing status and place', () => {
  const NAME = { single: 'Single', joint: 'Married jointly', head: 'Head of household' };
  const PLACE = { none: null, NY: { state: 'NY' }, NYC: { state: 'NY', nyc: true } };
  for (const filing of ['single', 'joint', 'head'])
    for (const place of ['none', 'NY', 'NYC'])
      for (const gross of [30000, 100000, 260000])
        for (const selfEmployed of [false, true]) {
          const pretax = 6000,
            filingStatus = NAME[filing],
            pay = fica({ gross, filingStatus, selfEmployed }, reference),
            half = selfEmployed ? pay.deductibleHalf : 0,
            fed = federalTax({ gross, pretax, filingStatus, selfEmployedHalf: half }, reference),
            st = stateTax({ gross, pretax, filingStatus, place: PLACE[place] }, reference),
            got = taxOn({ gross, pretax, filing, place, selfEmployed }),
            tag = `${filing} ${place} ${gross} ${selfEmployed}`;
          near(got.federal, fed.value, `federal ${tag}`);
          near(got.payroll, pay.value, `payroll ${tag}`);
          near(got.state, st.state + st.local, `state ${tag}`);
        }
});

test('grossFor finds the pay that leaves this take-home', () => {
  const opts = { pretax: 3600, filing: 'single', place: 'NYC' };
  const gross = grossFor(60000, opts);
  assert.ok(Math.abs(taxOn({ ...opts, gross }).takeHome - 60000) < 2);
});

test('taxes waits for filing status and state, then estimates gross from take-home', () => {
  assert.equal(taxes(base({ filing: undefined })), null);
  const t = taxes(base());
  assert.equal(t.estimated, true);
  // Take-home 60,000 a year plus 3,600 pre-tax retirement: gross is more than both together.
  assert.ok(t.gross > 63600 && t.gross < 100000, String(t.gross));
  assert.ok(Math.abs(t.gross - t.total - t.pretax - 60000) < 2);
  assert.match(t.how, /Estimated gross pay/);
  const told = taxes(base({ gross: 90000 }));
  assert.equal(told.estimated, false);
  assert.equal(told.gross, 90000);
});

test('Roth money is taxed now: the same take-home needs more gross', () => {
  assert.ok(taxes(base({ roth_split: 'roth' })).gross > taxes(base()).gross);
  assert.equal(taxes(base({ roth_split: 'roth' })).pretax, 0);
});

test('pre-tax or Roth leans by the rate now against the rate later', () => {
  const high = rothLean(base({ pay_amt: 15000 }));
  assert.equal(high.lean, 'pretax');
  assert.ok(high.now > high.later);
  const low = rothLean(base({ pay_amt: 2600, retire_monthly: 0, spend_home: 1900, state: 'none' }));
  assert.notEqual(low.lean, 'pretax');
  assert.ok(!(high.line + low.line).includes(String.fromCharCode(8212)));
});

test('the next dollar: match first, HSA only when they can, plan at work only with a job', () => {
  const ids = p => nextDollar(p).steps.map(s => s.id);
  assert.deepEqual(ids(base({ hsa_ok: 'yes' })), ['match', 'hsa', 'ira', 'k401', 'brokerage']);
  assert.deepEqual(ids(base({ match: 'yes', work: 'self' })), ['ira', 'brokerage']);
  const k = nextDollar(base()).steps.find(s => s.id === 'k401');
  assert.equal(k.room, REF.limits.k401.base - 3600);
  const over = nextDollar(base({ gross: 400000 })).steps.find(s => s.id === 'ira');
  assert.match(over.label, /backdoor/);
});

test('pay rows run from pay before tax down to take-home', () => {
  const rows = payRows(base()),
    sum = rows.reduce((n, r) => n + r[1], 0);
  assert.ok(Math.abs(sum - 5000) < 1, String(sum));
  assert.equal(rows.length, 3);
  // With their own gross pay, what tax and retirement do not explain gets its own line.
  const told = payRows(base({ gross: 100000 }));
  assert.equal(told.length, 4);
  assert.ok(Math.abs(told.reduce((n, r) => n + r[1], 0) - 5000) < 1);
  assert.equal(payRows(base({ state: undefined })), null);
});

test('housing ratios use pay before tax once taxes are known', () => {
  const row = (p, id) => ratios(p, 'traditional').find(r => r.id === id);
  const before = row(base({ filing: undefined }), 'housing'),
    after = row(base(), 'housing');
  assert.equal(before.v, 1500 / 5000);
  assert.ok(after.v < before.v);
  assert.match(before.source, /take-home/);
  assert.doesNotMatch(after.source, /take-home/);
  assert.match(after.how, /pay before tax/);
});

test('the pre-tax or Roth simulator starts from the plan, and a tap still wins', () => {
  const sim = sims.find(s => s.id === 'roth'),
    p = base(),
    t = taxes(p);
  assert.deepEqual(mine(p, sim), { now: t.marginal, later: t.laterMarginal });
  assert.equal(runSim(p, sim, {}).x.now, t.marginal);
  assert.equal(runSim(p, sim, { now: 0.12 }).x.now, 0.12);
  assert.equal(runSim(base({ filing: undefined }), sim, {}).x.now, 0.22);
});

test('Level 3 asks pay and taxes, with follow-ups only when they apply', () => {
  assert.ok(laterLevels(data).includes(3));
  const keys = p => steps(p, data, 3).map(s => s.key);
  const plain = keys(base({ filing: undefined, state: undefined }));
  assert.deepEqual(plain.slice(0, 2), ['filing', 'state']);
  assert.ok(plain.includes('gross') && plain.includes('roth_split') && plain.includes('hsa_ok'));
  assert.ok(!plain.includes('state_rate'));
  assert.ok(keys(base({ state: 'other' })).includes('state_rate'));
  assert.ok(!keys(base({ retire_monthly: 0 })).includes('roth_split'));
});
