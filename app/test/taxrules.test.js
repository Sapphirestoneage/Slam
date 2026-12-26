// SPDX-License-Identifier: AGPL-3.0-only
// Next year's tax rules (js/math/taxrules.js): the published 2027 figures laid over the 2026 rules, and the tax view
// that says, row by row, which is which. The figures are Eli's, with their sources, in data/reference-2026.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { REF } from '../js/math/ref.js';
import { NEXT } from '../js/math/ref2027.js';
import { rulesOf, nextRules } from '../js/math/taxrules.js';
import { taxOn } from '../js/math/tax.js';
import { taxView, taxYears, taxInputs } from '../js/math/taxview.js';
import { byBrackets } from '../js/math/shared/taxcore.js';
import { CLIENTS } from './clients.js';

const reference = JSON.parse(readFileSync(new URL('../../data/reference-2026.json', import.meta.url), 'utf8'));
const { build, next } = createRequire(import.meta.url)('../../tools/app_reference.cjs');
const plan = (id, a = {}, more = {}) => {
  const c = structuredClone(CLIENTS.find(x => x.id === id).plan);
  return { ...c, a: { ...c.a, ...a }, ...more };
};
const stub = { gross: 3000, every: 'two_weeks', place: 'none', pretax: { health: 60 } };
const two = { state: 'none', dependents: ['kids'], kids_n: 2 };
const rowOf = (v, line) => v.rows.find(r => r.line === line);
const ruleOf = (v, name) => v.rules.find(r => r.name.startsWith(name));
const STARTS = {
  single: [12800, 52025, 109125, 208325, 264550, 661375],
  joint: [25600, 104050, 218250, 416650, 529100, 793650],
};

test('ref2027.js is exactly what the reference file gives, and this year’s rules are untouched', () => {
  assert.deepEqual(NEXT, JSON.parse(JSON.stringify(next(reference))));
  assert.deepEqual(rulesOf(REF.year), REF);
  assert.deepEqual(rulesOf(undefined), REF);
  assert.deepEqual(REF, JSON.parse(JSON.stringify(build(reference))));
  assert.equal(rulesOf(2027).year, 2027);
});

test('the 2027 figures are the ones given, with their sources', () => {
  const r = reference.rules2027,
    l = reference.limits2027;
  assert.deepEqual(r.standardDeduction, { single: 16600, joint: 33200, head: 24925 });
  for (const f of ['single', 'joint'])
    assert.deepEqual(
      r.brackets[f].map(b => b[0]),
      [0, ...STARTS[f]]
    );
  assert.equal(r.brackets.head, undefined);
  assert.deepEqual(r.ctc, { perChild: 2300, refundableMax: 1800 });
  assert.deepEqual(r.saversCreditTop, { single: 41500, head: 62250, joint: 83000 });
  assert.deepEqual([r.socialSecurityWageBase, r.earningsTestExempt], [192300, 25560]);
  assert.match(r.taxSource, /IR-2026-133.*Rev\. Proc\. 2026-35/);
  assert.match(r.saversSource, /IR-2026-136.*Notice 2026-66/);
  assert.match(r.socialSecuritySource, /SSA 2027 fact sheet/);
  assert.deepEqual([l.k401, l.k401CatchUp, l.k401CatchUpHigher, l.ira, l.iraCatchUp], [25500, 8500, 11750, 7500, 1100]);
  const R = rulesOf(2027);
  assert.deepEqual(R.limits.k401, { base: 25500, catchUp50: 8500, catchUp60to63: 11750 });
  assert.deepEqual(NEXT.limits.rothIncome, { single: [158000, 173000], joint: [250000, 260000] });
  assert.equal(R.socialSecurity.earningsTest.exempt, 25560);
  assert.equal(REF.socialSecurity.earningsTest.exempt, 24480);
});

test('next year for a single and a joint filer: the 2027 deduction, brackets, Child Tax Credit and pay limit', () => {
  for (const filing of ['single', 'joint']) {
    const y = taxYears(plan('cards', { ...two, filing }, { pay: { ...stub, filing } })),
      v = y.then,
      std = { single: 16600, joint: 33200 }[filing];
    assert.equal(v.year, 2027);
    assert.equal(v.rulesYear, 2027);
    assert.equal(rowOf(v, '12').v, -std);
    assert.equal(rowOf(v, '15').v, rowOf(v, '11').v - std);
    // The tax is the 2027 table's, to the cent, and the room left runs to a 2027 bracket start.
    const table = [[0, 0.1], ...STARTS[filing].map((s, i) => [s, [0.12, 0.22, 0.24, 0.32, 0.35, 0.37][i]])],
      taxable = rowOf(v, '15').v;
    assert.ok(Math.abs(rowOf(v, '16').v - byBrackets(taxable, table).tax) < 0.005);
    assert.match(rowOf(v, '16').how, /through the 2027 brackets/);
    assert.equal(v.marginal.v, byBrackets(taxable, table).marginal);
    assert.equal(v.room.v, table.find(([from]) => from > taxable)[0] - taxable);
    assert.ok(Math.abs(v.effective.v - Math.max(0, v.t.federal) / rowOf(v, '11').v) < 1e-12);
    // Two children: 2,300 each.
    assert.equal(rowOf(v, '19').v, -4600);
    assert.match(rowOf(v, '19').how, /\$2,300/);
    for (const name of ['Standard deduction', 'Bracket starts', 'Child Tax Credit', 'Social Security pay limit'])
      assert.equal(ruleOf(v, name).mark, '2027', name);
    assert.equal(ruleOf(v, 'Standard deduction').v, `$${std.toLocaleString('en-US')}`);
    assert.match(
      ruleOf(v, 'Bracket starts').v,
      new RegExp(`^12% from \\$${STARTS[filing][0].toLocaleString('en-US')},`)
    );
    assert.equal(ruleOf(v, 'Social Security pay limit').v, '$192,300');
    // This year is still the 2026 rules.
    assert.equal(rowOf(y.now, '12').v, -REF.tax.standardDeduction[filing]);
    assert.equal(rowOf(y.now, '19').v, -4400);
    assert.equal(y.now.rules, null);
    assert.match(rowOf(y.now, '16').how, /through the 2026 brackets/);
    assert.match(y.note, /uses the 2027 numbers that are published.*"2026 rule"/);
  }
});

test('the Social Security pay limit next year is 192,300, for each person', () => {
  const rate = REF.tax.socialSecurityRate;
  assert.equal(taxOn({ gross: 300000 }).parts.socialSecurity, 184500 * rate);
  assert.equal(taxOn({ gross: 300000, rulesYear: 2027 }).parts.socialSecurity, 192300 * rate);
  assert.equal(
    taxOn({ gross: 500000, filing: 'joint', second: 0.5, rulesYear: 2027 }).parts.socialSecurity,
    2 * 192300 * rate
  );
  // In the view: a single and a joint filer whose paycheck is over the limit.
  for (const filing of ['single', 'joint']) {
    const pay = { gross: 20000, every: 'month', filing, place: 'none' },
      y = taxYears(plan('cards', { filing, state: 'none' }, { pay }));
    assert.equal(y.now.t.parts.socialSecurity, 184500 * rate);
    assert.equal(y.then.t.parts.socialSecurity, 192300 * rate);
  }
});

test('the saver’s credit next year ends at the 2027 top income; its 50% and 20% lines are a 2026 rule', () => {
  // Taxed pay of 41,000 after nothing else: over the 2026 line (40,250), under the 2027 one (41,500).
  const a = { gross: 41000, saved: 2000 };
  assert.equal(taxOn(a).parts.agi, 41000);
  assert.equal(taxOn(a).credits.saver, 0);
  assert.equal(taxOn({ ...a, rulesYear: 2027 }).credits.saver, 200);
  assert.equal(taxOn({ ...a, gross: 41501, rulesYear: 2027 }).credits.saver, 0);
  // Under the 50% line, which is still the 2026 one: half of 2,000, held to the income tax there is.
  assert.equal(
    taxOn({ ...a, gross: 24250, rulesYear: 2027 }).credits.saver,
    taxOn({ ...a, gross: 24250, rulesYear: 2027 }).federalBefore
  );
  const v = taxView(plan('cards', { filing: 'head', state: 'none' }, { pay: stub }), true);
  assert.equal(ruleOf(v, 'Saver’s credit, the top income').v, '$62,250');
  assert.equal(ruleOf(v, 'Saver’s credit, the 50%').mark, '2026 rule');
  assert.equal(ruleOf(v, 'Saver’s credit, the 50%').v, '$36,375 and $39,375');
});

test('head of household next year: the 2027 standard deduction, and brackets marked "2026 rule"', () => {
  const v = taxView(plan('cards', { ...two, filing: 'head' }, { pay: { ...stub, filing: 'head' } }), true),
    taxable = rowOf(v, '15').v;
  assert.equal(rowOf(v, '12').v, -24925);
  assert.equal(ruleOf(v, 'Standard deduction').mark, '2027');
  assert.equal(ruleOf(v, 'Bracket starts').mark, '2026 rule');
  assert.equal(ruleOf(v, 'Bracket starts').year, 2026);
  assert.match(ruleOf(v, 'Bracket starts').v, /^12% from \$17,700,/);
  assert.ok(Math.abs(rowOf(v, '16').v - byBrackets(taxable, REF.tax.brackets.head).tax) < 0.005);
  assert.match(rowOf(v, '16').how, /through the 2026 brackets for Head of household\. A 2026 rule/);
  assert.equal(rowOf(v, '19').v, -4600);
});

test('every row of next year’s rules says 2027 or "2026 rule", and what was not given stays a 2026 rule', () => {
  for (const filing of ['single', 'joint', 'head']) {
    const rows = nextRules(filing);
    for (const r of rows) {
      assert.ok(r.mark === '2027' || r.mark === '2026 rule', r.name);
      assert.ok(!/\u2014/.test(r.name + r.v));
    }
    for (const name of [
      'Extra deduction at 65',
      'Limit on state',
      'Earned income credit',
      'State and city',
      'Every other',
    ])
      assert.equal(rows.find(r => r.name.startsWith(name)).mark, '2026 rule', name);
    for (const name of ['IRA limit', '401(k) limit', 'Roth IRA income range', 'Earnings limit'])
      assert.equal(rows.find(r => r.name.startsWith(name)).mark, '2027', name);
  }
  assert.equal(nextRules('joint').find(r => r.name.startsWith('Roth')).v, '$250,000 to $260,000');
  assert.equal(
    nextRules('single').find(r => r.name.startsWith('401')).v,
    '$25,500, and $8,500 more from 50 ($11,750 at 60 to 63)'
  );
  // Not given for 2027: the earned income credit, the care credit and state tax work out the same under both years.
  const a = { gross: 30000, kids: 0, care: 4000, careKids: 1, place: 'NYC', age: 30 },
    now = taxOn(a),
    then = taxOn({ ...a, rulesYear: 2027 });
  assert.equal(then.credits.earnedFederal, now.credits.earnedFederal);
  assert.equal(then.stateBefore, now.stateBefore);
  assert.deepEqual(rulesOf(2027).tax.care, REF.tax.care);
  assert.deepEqual(rulesOf(2027).tax.eitc, REF.tax.eitc);
  assert.deepEqual(rulesOf(2027).tax.brackets.head, REF.tax.brackets.head);
});

test('this year is worked out by the 2026 rules for every household, and only next year moves', () => {
  for (const c of CLIENTS)
    for (const filing of ['single', 'joint', 'head']) {
      const p = plan(c.id, { filing, state: 'NY' }),
        v = taxView(p);
      if (!v) continue;
      assert.equal(v.rulesYear, REF.year, c.id);
      // The same tax as taxOn gives with no rules year named, to the cent.
      const { rulesYear, ...args } = taxInputs(p).args;
      assert.equal(rulesYear, REF.year);
      assert.deepEqual(taxOn(args), v.t, `${c.id} ${filing}`);
      const then = taxView(p, true);
      for (const r of then.rows) assert.ok(Number.isFinite(r.v), `${c.id} ${r.name}`);
      assert.equal(then.rules.length, nextRules(filing).length);
    }
});
