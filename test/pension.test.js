// SPDX-License-Identifier: AGPL-3.0-only
// Spec F209 (a pension) and spec F222 (the Social Security answer on Plan), in the web app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pensionYear, pensionOf, pensionWords, pensionOn } from '../js/math/pension.js';
import { project, ssChoices, ssChoiceWords, SS_CHOICES, pensionChange, pensionChangeWords, fiNetNeeded } from '../js/math/projection.js';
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

// Tester's N2 (Dec 27 2026): $1,000 of rising pension gave $804,382 needed, $2,000 gave $926,044 and $4,000 gave
// $1,130,586, above the $1,080,000 with no income at all. The years before the income starts were added back at the
// whole income, even the part past the spending. The test now leans on no more of it than the spending.
test('N2: more pension never raises the amount needed, and it is never above the number with no income at all', () => {
  const doc = demo(), GRID = [0, 250, 500, 1000, 1500, 2000, 3000, 4000, 6000, 9000, 20000];
  for (const ss of SS_CHOICES) for (const rises of ['Yes', 'No']) for (const startAge of [55, 65, 67]) {
    let last = Infinity, lastMonths = Infinity;
    for (const p of GRID) {
      const P = project({ ...doc, assumptions: { ...doc.assumptions, socialSecurity: ss, ssTrustCut: ss === 'Reduced %' ? 1 : 0, pensionMonthly: p || null, pensionStartAge: startAge, pensionRises: rises } }, ref, { now: NOW, fiNet: true });
      const where = `${ss}, rises ${rises}, from ${startAge}, $${p} a month`;
      assert.ok(P.fiTarget <= P.fiNumber + 0.5, `${where}: needed ${P.fiTarget} is above ${P.fiNumber}`);
      assert.ok(P.fiMonths <= lastMonths, `${where}: the date went later`);
      // the amount is read on the day work becomes optional. Same day: it never rises. An earlier day has more months
      // to cover before the income starts, at most a month of spending ($3,600) for each month earlier.
      assert.ok(P.fiTarget <= last + 0.5 + (Number.isFinite(lastMonths) ? (lastMonths - P.fiMonths) * 3600 : 0), `${where}: needed went up, ${last} to ${P.fiTarget}`);
      assert.ok(P.fiTarget >= 0);
      last = P.fiTarget; lastMonths = P.fiMonths;
    }
  }
});
test('N2 by hand: no Social Security, a $9,000 rising pension from 65: needed is only the months of spending before 65', () => {
  const doc = demo(), a = { ...doc.assumptions, socialSecurity: 'None', pensionMonthly: 9000, pensionStartAge: 65, pensionRises: 'Yes' };
  const P = project({ ...doc, assumptions: a }, ref, { now: NOW, fiNet: true });
  // the pension covers all $3,600 a month of spending from 65 (1,080,000 x 4% / 12), so nothing is needed after it
  // starts; before it, each month needs $3,600: months from the FI month to the pension's first month x 3,600
  const months = P.pension.fromMonth - P.fiMonths;
  assert.ok(months > 0); assert.equal(Math.round(P.fiTarget), 3600 * months, `${P.fiTarget} is ${months} months of $3,600`);
  assert.equal(Math.round(P.fiTarget), 763200, '212 months x $3,600');
  // $4,000 covers the spending too: the same amount, where the old rule gave $816,000 and, with benefits, $1,130,586
  assert.equal(Math.round(project({ ...doc, assumptions: { ...a, pensionMonthly: 4000 } }, ref, { now: NOW, fiNet: true }).fiTarget), 763200);
  // $1,000 covers part: 12,000 / 4% = 300,000 off, and the months before 65 add back $1,000 each
  const one = project({ ...doc, assumptions: { ...a, pensionMonthly: 1000 } }, ref, { now: NOW, fiNet: true });
  assert.equal(Math.round(one.fiTarget), 1080000 - 300000 + 1000 * (one.pension.fromMonth - one.fiMonths));
});
test('N12: the Social Security lines count Social Security only, and the pension has its own line for what it changes', () => {
  const doc = demo(), plainC = ssChoices(doc, ref, { now: NOW });
  const withP = { ...doc, assumptions: { ...doc.assumptions, pensionMonthly: 1000, pensionStartAge: 65, pensionRises: 'No' } }, C = ssChoices(withP, ref, { now: NOW });
  assert.deepEqual(C.rows.map(r => [Math.round(r.monthly), Math.round(r.needed), r.fiMonths]), plainC.rows.map(r => [Math.round(r.monthly), Math.round(r.needed), r.fiMonths]), 'a pension moves no Social Security line');
  assert.equal(Math.round(C.rows[0].monthly), 2595, 'the benefit on the statement, with no pension inside it');
  assert.equal(C.rows[2].needed, C.plain, 'left out: nothing comes off');
  assert.equal(pensionChange(doc, ref, { now: NOW }).on, false, 'no amount: no line');
  const E = pensionChange(withP, ref, { now: NOW }), W = pensionChangeWords(E, money);
  assert.equal(E.ss, 'Full scheduled'); assert.equal(Math.round(E.without.needed), Math.round(C.rows[0].needed), 'it starts from the Social Security line');
  assert.ok(E.with.needed < E.without.needed); assert.ok(E.sooner > 0);
  assert.equal(E.rises, false); assert.ok(E.counted < 1000 && E.counted > 500, 'a flat pension is counted at what it buys in the last year');
  assert.match(W.text, /^What your pension changes \(with Social Security as scheduled\): needed goes from \$872,436 to \$821,448, and work is optional 7 months sooner\. It does not rise with prices, so it is counted at what it will buy in the last year of the plan: \$62\d a month\.$/);
  const R = pensionChangeWords(pensionChange({ ...withP, assumptions: { ...withP.assumptions, pensionRises: 'Yes', socialSecurity: 'None' } }, ref, { now: NOW }), money);
  assert.match(R.text, /with Social Security left out\): needed goes from \$1,080,000 to \$963,000/); assert.doesNotMatch(R.text, /does not rise/);
});

test('N2, the rule itself by hand: for the same month, more income never needs more, flat or rising, and never more than the target', () => {
  // target 1,080,000 at 4%: $3,600 a month of spending. Income starts in month 120 of 480.
  const paidOf = (p, flat) => Array.from({ length: 480 }, (_, k) => (k < 120 ? 0 : flat ? p * 1.02 ** -Math.floor((k - 120) / 12) : p));
  const need = (p, flat, from) => fiNetNeeded({ target: 1080000, rate: 0.04, lasting: Math.min(...paidOf(p, flat).slice(120)), paid: paidOf(p, flat), lastClaim: 120, horizon: 480 })(from);
  assert.equal(need(0, false, 0), 1080000);
  assert.equal(need(1000, false, 0), 1080000 - 300000 + 120 * 1000, '12,000 / 4% comes off, 120 months of 1,000 go back');
  assert.equal(need(1000, false, 60), 1080000 - 300000 + 60 * 1000);
  assert.equal(need(3600, false, 0), 120 * 3600, 'all the spending covered from month 120: only the months before');
  assert.equal(need(9000, false, 0), 120 * 3600, 'past the spending, more changes nothing');
  assert.equal(need(9000, false, 120), 0);
  // income that starts 30 years out: leaning on it would add back more than it takes off (360 months against 300), so none is leaned on
  const far = fiNetNeeded({ target: 1080000, rate: 0.04, lasting: 2000, paid: Array.from({ length: 600 }, (_, k) => (k < 360 ? 0 : 2000)), lastClaim: 360, horizon: 600 });
  assert.equal(far(0), 1080000); assert.equal(far(100), 1080000 - 600000 + 260 * 2000);
  for (const flat of [false, true]) for (const from of [0, 30, 119, 120, 300]) { let last = Infinity;
    for (const p of [0, 100, 500, 1000, 2000, 3600, 4000, 9000, 50000]) { const n = need(p, flat, from); assert.ok(n <= last + 1e-6 && n <= 1080000 && n >= 0, `flat ${flat}, from ${from}, $${p}: ${n} after ${last}`); last = n; } }
});

test('the switch is off: no screen file reads the projection, the Plan parts wait for an engine handed in, and the pension line does not say it is counted', async () => {
  const { PLAN_PROJECTION, planEngine } = await import('../js/ui/plan-projection.js');
  assert.equal(PLAN_PROJECTION.on, false); assert.equal(planEngine(), null);
  const { readFileSync } = await import('node:fs'); const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const f of ['js/ui/plan-ui.js', 'js/ui/lifesim-ui.js', 'js/ui/plan-projection.js']) assert.ok(!/^import[^\n]*math\/projection\.js/m.test(read(f)), f);
  assert.match(read('js/ui/plan-ui.js'), /planEngine\(\)/);
  const { pensionWords, pensionOf } = await import('../js/math/pension.js');
  const x = pensionOf({ pensionMonthly: 1000, pensionStartAge: 65 }, 0.03), usd = v => `$${Math.round(v).toLocaleString('en-US')}`;
  assert.match(pensionWords(x, usd, { counted: false }).text, /^Your pension: \$1,000 a month from 65, \$12,000 a year\. It is income for life from that age\.$/);
  assert.match(pensionWords(x, usd).text, /It is counted as income for life from that age\.$/);
});
