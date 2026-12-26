// SPDX-License-Identifier: AGPL-3.0-only
// Spec F209 (a pension) and spec F222 (the Social Security answer on Plan), in the web app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pensionYear, pensionOf, pensionWords, pensionOn } from '../js/math/pension.js';
import { project, ssChoices, ssChoiceWords, SS_CHOICES } from '../js/math/projection.js';
import { householdFromInputs } from '../js/demo.js';
import { pensionAt } from '../app/js/math/after.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url)));
const NOW = new Date('2026-12-26T12:00:00.000Z');
const demo = () => { const d = householdFromInputs(JSON.parse(readFileSync(new URL('../fixtures/demo.json', import.meta.url))).inputs, { name: 'Demo client' }); return d.doc ?? d; };
const money = v => `$${Math.round(v).toLocaleString('en-US')}`;

test('a pension: a year of it by hand, nothing before its start age, and one that does not rise buys less', () => {
  const rises = { monthly: 1500, startAge: 62, rises: true, inflation: 0.02 }, flat = { ...rises, rises: false };
  assert.equal(pensionYear(rises, 61), 0);
  assert.equal(pensionYear(rises, 62), 18000); // 1,500 x 12
  assert.equal(pensionYear(rises, 90), 18000);
  assert.equal(pensionYear(flat, 62), 18000);
  // ten whole years in: 18,000 / 1.02^10 = 14,766.27
  assert.ok(Math.abs(pensionYear(flat, 72) - 14766.27) < 0.01, String(pensionYear(flat, 72)));
  assert.equal(pensionYear(flat, 62.9), 18000, 'the first year is whole');
  assert.equal(pensionYear({ monthly: null, startAge: 62 }, 70), 0, 'no amount: no pension, never a guess');
  assert.equal(pensionYear({ monthly: 1000 }, 65), 12000, 'no start age: 65');
  assert.equal(pensionOn(pensionOf({})), false);
  const W = pensionWords(flat, money, { toAge: 72 });
  assert.match(W.text, /\$1,500 a month from 62, \$18,000 a year/); assert.ok(W.math.some(t => /\$14,766/.test(t)));
});

test('one rule: the web app and the SLAM app give the same year of pension for the same answers', () => {
  for (const cola of ['yes', 'no']) for (const [amt, from] of [[1500, 62], [2200, 55], [900, 67]]) {
    const plan = { a: { age: 40, pension: 'yes', pension_amt: amt, pension_age: from, pension_cola: cola } };
    const web = { monthly: amt, startAge: from, rises: cola === 'yes', inflation: 0.02 }; // 2% is both apps' planning number for prices
    for (const age of [50, from - 1, from, from + 1, from + 10, 95]) assert.ok(Math.abs(pensionYear(web, age) - pensionAt(plan, age)) < 1e-6, `${amt} from ${from}, rises ${cola}, at ${age}: ${pensionYear(web, age)} and ${pensionAt(plan, age)}`);
  }
  assert.equal(ref.presets.inflation.default, 0.02);
});

test('the projection counts a typed pension from its start age, and less has to be invested', () => {
  const doc = demo(), base = project(doc, ref, { now: NOW, fiNet: true, socialSecurity: false });
  assert.equal(base.pension.on, false); assert.equal(base.fiTarget, base.fiNumber, 'nothing comes in for life: nothing comes off');
  const withP = { ...doc, assumptions: { ...doc.assumptions, pensionMonthly: 1500, pensionStartAge: 62, pensionRises: 'Yes' } };
  const P = project(withP, ref, { now: NOW, fiNet: true, socialSecurity: false });
  assert.equal(P.pension.on, true); assert.equal(Math.round(P.pension.firstYear), 18000);
  // the client is 29: the year they turn 62 has the pension in it, the year before has none
  const at = age => P.years.find(y => y.ages.Me === age);
  assert.equal(Math.round(at(61).pension), 0); assert.ok(at(63).pension > 17999 && at(63).pension < 18001, String(at(63).pension));
  assert.ok(P.fiTarget < base.fiTarget - 100000, `${P.fiTarget} is under ${base.fiTarget}`);
  assert.ok(P.fiMonths < base.fiMonths, 'work is optional sooner');
  // 18,000 a year at 4% is 450,000 off; the years from the FI month to 62 are added back
  assert.ok(P.fiTarget > base.fiNumber - 450000, 'the years before it starts are added back');
});

test('spec F222: the three Social Security answers give three different lines on Plan for the Demo client', () => {
  const doc = demo(), C = ssChoices(doc, ref, { now: NOW });
  assert.deepEqual(C.rows.map(r => r.choice), SS_CHOICES);
  assert.equal(C.plain, 1080000, 'the FI number the FI card shows');
  const [full, cut, none] = C.rows;
  assert.equal(none.needed, C.plain); assert.equal(none.monthly, 0);
  assert.ok(full.needed < cut.needed && cut.needed < none.needed, 'more benefit, less needed');
  assert.ok(full.fiMonths < cut.fiMonths && cut.fiMonths < none.fiMonths, 'more benefit, sooner');
  const W = ssChoiceWords(C, money), texts = W.rows.map(r => r.text);
  assert.equal(new Set(texts).size, 3, 'the three choices never read the same on the screen');
  assert.match(texts[0], /Needed goes from \$1,080,000 to \$\d{3},\d{3}/); assert.match(texts[0], /sooner than with them left out/);
  assert.match(texts[2], /Benefits left out: needed stays \$1,080,000\./);
  // the row leads with the answer that is picked, and each answer moves the lead
  const leads = SS_CHOICES.map(c => ssChoiceWords(ssChoices({ ...doc, assumptions: { ...doc.assumptions, socialSecurity: c } }, ref, { now: NOW }), money).lead);
  assert.equal(new Set(leads).size, 3); assert.equal(leads[2], texts[2]);
  // the comparison is the registered engine itself: the same run gives the same months
  assert.equal(project({ ...doc, assumptions: { ...doc.assumptions, socialSecurity: 'None', ssTrustCut: 0 } }, ref, { now: NOW, fiNet: true }).fiMonths, none.fiMonths);
});
