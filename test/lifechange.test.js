// SPDX-License-Identifier: AGPL-3.0-only
// What the Social Security answer (spec F222) and a pension (F209) change on Plan, Goals, on the lifetime engine, in
// whole years, and the one input every one of those lines is built from (js/lifetime/inputs.js planInputOf).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lcOutcome, lcNeeded, lcSocialSecurity, lcSsWords, lcPension, lcPensionWords, LC_SS } from '../js/math/lifechange.js';
import { pensionBlocks } from '../js/math/pension.js';
import { planInputOf, lifeOf, lifeSettingsOf } from '../js/lifetime/inputs.js';
import { socialSecurityChange, pensionChange, lifeSimChange } from '../js/lifetime/goals.js';
import { lsWords } from '../js/math/lifesim.js';
import { metrics } from '../js/math/metrics.js';
import { importFile } from '../js/records.js';
import { householdFromInputs } from '../js/demo.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ref = JSON.parse(read('data/reference-2026.json')), NOW = new Date('2026-12-26T12:00:00.000Z'), hist = JSON.parse(read('data/history-returns.json')), money = v => `$${Math.round(v).toLocaleString('en-US')}`;
const demo = () => { const d = householdFromInputs(JSON.parse(read('fixtures/demo.json')).inputs, { name: 'Demo client' }); return d.doc ?? d; };
const persona = id => { const d = importFile(read(`fixtures/personas/${id}.json`)); return d.doc ?? d.household ?? d; };
const M = doc => metrics(doc, ref, { now: NOW }), SS = doc => socialSecurityChange(doc, ref, M(doc), { now: NOW }), PEN = doc => pensionChange(doc, ref, M(doc), { now: NOW }), IN = doc => planInputOf(doc, ref, M(doc), { now: NOW });
const withA = (doc, a) => ({ ...doc, assumptions: { ...doc.assumptions, ...a } });
const val = (o, retired) => (retired ? -(o.short ?? 999) : o.age ?? 999); // smaller is better for the person

// BY HAND. Age 60, plan to 69, no growth. $100,000 already taxed, $20,000 a year saved while working, $20,000 a year
// spent after. Stopping at A needs 20,000 x (70 - A) and has 100,000 + 20,000 x (A - 60).
const plain = { age: 60, planAge: 69, retireAge: 60, realReturn: 0, rmdAge: 75, start: { taxable: 100000, basis: 100000, pretax: 0, roth: 0, rothFree: 0 }, work: { income: 60000, saving: { pretax: 0, roth: 0, taxable: 20000 }, wait: { years: 0, pretax: 0 } },
  spendingAfter: 20000, eras: null, ss: { claimAge: 65, yearly: 0 }, partTime: null, blocks: [], strategy: { id: 'fixed', rate: 0.04 }, tax: { filingStatus: 'Single', place: null, fill: 'none', health: 0, aca: true }, partner: null };
const near = (a, b, d = 100) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);

test('Social Security by hand: none, all of it, and 60% of it', () => {
  // None: 62 has 140,000 against 160,000, short; 63 has 160,000 against 140,000. So 63, and the least that works there is 140,000.
  // All of it, 10,000 a year from 65 to 69: 50,000 less to find. 61 has 120,000 against 130,000, short; 62 has 140,000 against 110,000. So 62. At 63: 90,000.
  // 60% of it: 30,000 less. 62 has 140,000 against 130,000. So 62. At 63: 110,000. No tax: 10,000 of benefits is under every line.
  const full = { ...plain, ss: { claimAge: 65, yearly: 10000 } }, C = lcSocialSecurity({ full, cut: { ...full, ssCut: { fromAge: 65, payable: 0.6 } }, none: plain }, ref);
  assert.deepEqual(C.rows.map(r => r.age), [62, 62, 63]); assert.equal(C.at, 63);
  near(C.rows[0].needed, 90000); near(C.rows[1].needed, 110000); near(C.rows[2].needed, 140000);
  const W = lcSsWords(C, money);
  assert.equal(W.lead, 'Benefits as scheduled, about $830 a month from 65: work can be optional at 62 on a steady market, a year sooner than with no Social Security. Stopping at the same age takes about $50,000 less.');
  assert.equal(W.rows[2].text, 'Benefits left out: work can be optional at 63 on a steady market, a year later than with benefits as scheduled. Stopping at the same age takes about $50,000 more.');
  assert.match(W.basis, /to age 69\. This one also counts income tax, your Social Security answer and any pension\./);
});
test('a pension by hand: one that rises and one that does not', () => {
  // $1,000 a month from 65, five years of it: 60,000 when it rises. At 2% prices a flat one buys
  // 12,000 x (1 + 1/1.02 + 1/1.02^2 + 1/1.02^3 + 1/1.02^4) = 12,000 x 4.80773 = 57,693. At 63: 140,000 less each.
  // 61 has 120,000: with the rising one it needs 180,000 - 60,000 = 120,000, just enough, so 61. The flat one needs 122,307, so 62.
  const P = { monthly: 1000, startAge: 65, inflation: 0.02 }, of = rises => ({ ...plain, blocks: pensionBlocks({ ...P, rises }, { age: 60, lastAge: 69 }) });
  assert.equal(of(true).blocks.length, 1); assert.equal(of(false).blocks.length, 5);
  const up = lcPension(plain, of(true), ref), flat = lcPension(plain, of(false), ref);
  near(up.with.needed, 80000); near(flat.with.needed, 82307); assert.equal(up.without.age, 63); assert.equal(up.with.age, 61); assert.equal(flat.with.age, 62);
  assert.equal(lcPensionWords(up, money).text, 'With it, work can be optional at 61 on a steady market, 2 years sooner than without it. Stopping at the same age takes about $60,000 less.');
  // It starts while they still work: 60 now, from 60, stop at 60. Ten years of 12,000 leave 8,000 a year to find: 80,000, and 100,000 is there today.
  const now = lcPension(plain, { ...plain, blocks: pensionBlocks({ ...P, startAge: 58, rises: true }, { age: 60, lastAge: 69 }) }, ref);
  assert.equal(now.with.age, 60);
});
test('someone retired, by hand: how long the money lasts', () => {
  // $120,000, no growth, 20,000 a year: 60 to 65 are paid, 66 is short. 10,000 a year from 65: 60 to 64 take 100,000, then 10,000 a year from the 20,000 left pays 65 and 66, 67 is short.
  const x = { ...plain, start: { ...plain.start, taxable: 120000, basis: 120000 } }, full = { ...x, ss: { claimAge: 65, yearly: 10000 } };
  assert.equal(lcOutcome(x, ref, { retired: true }).short, 66); assert.equal(lcOutcome(full, ref, { retired: true }).short, 67);
  const C = lcSocialSecurity({ full, cut: full, none: x }, ref, { retired: true });
  assert.match(lcSsWords(C, money).lead, /your money runs short at 67, a year later than with no Social Security\. Lasting that long takes about \$50,000 less\.$/);
  near(lcNeeded(x, ref, 60), 200000); // ten years of 20,000
});

// ---------- the person's own file ----------
const HOMES = ['demo', 'couple-joint', 'aca-couple', 'tom', 'maya', 'deficit', 'multimillionaire', 'teacher', 'job-loss'].map(id => [id, id === 'demo' ? demo() : persona(id)]);
const retiree = (balance, extra = {}) => { const doc = demo(); doc.profile = { ...doc.profile, birthYear: 1956, birthMonth: 5, workSituation: 'Retired', ss: { benefit: 2200, level: 'Know it' }, ...extra }; delete doc.profile.age; doc.records = doc.records.filter(r => r.kind !== 'income'); const inv = doc.records.filter(r => r.kind === 'account' && r.values?.group === 'investment'); inv.forEach((r, i) => { r.values = { ...r.values, balance: i ? 0 : balance }; }); return doc; };

test('the three Social Security answers keep their order, in years and in the amount needed', () => {
  for (const [id, doc] of [...HOMES, ['retired', retiree(300000)]]) {
    const C = SS(doc); assert.equal(C.ready, true, id);
    const [full, cut, none] = C.rows, v = r => val(r, C.retired);
    assert.ok(v(full) <= v(cut) && v(cut) <= v(none), `${id}: ${v(full)}, ${v(cut)}, ${v(none)}`);
    if (none.needed != null) assert.ok(full.needed <= cut.needed + 100 && cut.needed <= none.needed + 100, `${id}: ${full.needed}, ${cut.needed}, ${none.needed}`);
    if (C.counted) assert.equal(new Set(lcSsWords(C, money).rows.map(r => r.text)).size, 3, `${id}: three answers, three lines`);
    // the lead is the answer picked
    for (const [choice] of LC_SS) { const P = SS(withA(doc, { socialSecurity: choice })), W = lcSsWords(P, money); if (P.counted) assert.equal(W.lead, W.rows.find(r => r.choice === choice).text); }
  }
});
test('a larger pension never makes the age later or the amount needed higher', () => {
  for (const [id, doc] of [['demo', demo()], ['couple-joint', persona('couple-joint')], ['deficit', persona('deficit')], ['retired', retiree(300000)]]) for (const rises of ['Yes', 'No']) for (const startAge of [55, 65, 70]) {
    let last = Infinity, lastNeed = Infinity;
    for (const p of [null, 250, 1000, 2000, 4000, 9000, 20000]) {
      const { x, retired } = IN(withA(doc, { pensionMonthly: p, pensionStartAge: startAge, pensionRises: rises })), v = val(lcOutcome(x, ref, { retired }), retired), need = lcNeeded(x, ref, Math.max(x.age, 60)) ?? Infinity;
      assert.ok(v <= last, `${id} ${rises} ${startAge} $${p}: ${last} to ${v}`); assert.ok(need <= lastNeed + 100, `${id} ${rises} ${startAge} $${p}: needed ${lastNeed} to ${need}`);
      last = v; lastNeed = need;
    }
  }
});
test('the pension line follows the Social Security answer, and the Social Security lines count the pension', () => {
  const doc = withA(demo(), { pensionMonthly: 1500, pensionStartAge: 62, pensionRises: 'Yes' });
  const E = PEN(doc), full = SS(doc).rows[0]; assert.equal(E.with.age, full.age, 'one plan, one answer: the same age on both lines');
  assert.equal(PEN(withA(doc, { socialSecurity: 'None' })).with.age, SS(doc).rows[2].age);
  assert.equal(PEN(demo()), null, 'no amount typed: no line');
});
test('one input: Plan, Goals starts from the same numbers as the Lifetime plan', () => {
  for (const [id, doc] of HOMES) {
    const m = M(doc), { x } = IN(doc), L = lifeOf({ m, age: x.age, filled: doc, ready: true }, doc, ref, hist, lifeSettingsOf(doc), { now: NOW }); // the test's own day: the tax year is read from it, not from the clock (it failed on Jan 1 2027)
    for (const k of ['age', 'planAge', 'realReturn', 'start', 'work', 'spendingAfter', 'blocks', 'tax', 'ssCut']) assert.deepEqual(L.x[k], x[k], `${id}: ${k}`);
    if (L.smooth) assert.equal(L.smooth.age, lcOutcome(x, ref).age, id);
  }
});
test('a way of taking money out that flexes is not used here: spending is held steady, and the note says so', () => {
  const doc = withA(demo(), { lifeStrategy: 'guardrails' }), I = IN(doc);
  assert.equal(I.x.strategy.id, 'fixed'); assert.ok(I.notes.some(t => /^Spending is held steady here/.test(t))); assert.equal(IN(demo()).notes.some(t => /held steady/.test(t)), false);
});
test('a blank is never a zero: it names what is missing, or says what was not counted', () => {
  const doc = demo(); for (const r of doc.records) if (r.kind === 'account' && r.values?.group === 'investment') r.values = { ...r.values, balance: null };
  assert.deepEqual(SS(doc), { ready: false, needs: ['invested'] });
  assert.deepEqual(lifeSimChange(doc, ref, M(doc), [], { now: NOW }), { ready: false, needs: ['invested'] });
  assert.deepEqual(PEN(withA(doc, { pensionMonthly: 1000 })), { ready: false, needs: ['invested'] });
  const noAge = demo(); delete noAge.profile.age; delete noAge.profile.birthYear; assert.ok(SS(noAge).needs.includes('age'));
  // one of several blank: the rest is counted, and the note names it
  const some = demo(), first = some.records.find(r => r.kind === 'account' && r.values?.group === 'investment'); some.records.push({ ...first, id: 'blank1', name: 'Old 401(k)', values: { ...first.values, balance: null } });
  assert.equal(SS(some).left, 'Old 401(k): no balance yet, so it is not counted.');
  // no pay and no statement: no benefit is made up
  assert.match(lcSsWords(SS(persona('job-loss')), money).lead, /^No benefit is counted: there is no pay on file and no number from your Social Security statement\./);
});
test('never, already there, retired, a couple: an honest sentence for each', () => {
  assert.match(lcSsWords(SS(persona('deficit')), money).lead, /no stopping age up to 80 makes the money last to 90, the same as with no Social Security\.$/);
  assert.match(lcSsWords(SS(persona('multimillionaire')), money).lead, /work can be optional today, the same as with no Social Security/);
  const R = SS(retiree(150000)); assert.equal(R.retired, true); assert.match(lcSsWords(R, money).lead, /your money (runs short at \d+|lasts to \d+)/); assert.doesNotMatch(lcSsWords(R, money).lead, /work can/);
  const two = SS(persona('couple-joint')); assert.match(lcSsWords(two, money).lead, /for the two of you/); assert.ok(two.notes.some(t => /^Planning for two/.test(t)));
  const half = persona('couple-joint'); half.profile = { ...half.profile, partnerBirthYear: null }; assert.ok(SS(half).notes.some(t => /^This plans for one person\. Add both birth years/.test(t)));
});
test('every sentence keeps the house words: whole years, no long dash, no verdict', () => {
  for (const [id, doc] of [...HOMES, ['retired', retiree(300000)], ['rich retired', retiree(3000000)]]) {
    const d = withA(doc, { pensionMonthly: 1500, pensionStartAge: 62, pensionRises: 'No' }), S = lcSsWords(SS(doc), money), P = lcPensionWords(PEN(d), money), L = lsWords(lifeSimChange(doc, ref, M(doc), [{ id: 'a', kind: 'kid', year: 2, monthly: 1500 }, { id: 'b', kind: 'inheritance', year: 10, once: 250000 }], { now: NOW }), money);
    const text = [S.lead, ...S.rows.map(r => r.text), ...S.math, P.text, ...P.math, L.lead, ...L.rows.map(r => r.text), ...L.math, ...L.groups].join(' ');
    assert.doesNotMatch(text, /\u2014|undefined|null|NaN|months (sooner|later)|\b(bad|good|great|fail|wrong|on track|behind)\b/i, id);
  }
});
test('one engine: no Plan file reads the projection, and the switch file is gone', () => {
  for (const f of ['js/ui/plan-ui.js', 'js/ui/lifesim-ui.js', 'js/lifetime/goals.js', 'js/lifetime/inputs.js', 'js/math/lifechange.js', 'js/math/lifesim.js', 'js/math/pension.js']) assert.ok(!/from '[^']*\/projection\.js'/.test(read(f)), f);
  assert.throws(() => read('js/ui/plan-projection.js'));
});
test('the engine, by hand: income past a year\'s cost pays its own tax first, and never empties the account to pay it', () => {
  // $60,000 a year of pension against $20,000 of spending. The tax on it is far under the $40,000 left over, so the
  // $1,000 in the account is not touched: it lasts. $20,000 of pension covers the spending but not its own tax, so $1,000 does not last ten years.
  const x = { ...plain, start: { ...plain.start, taxable: 1000, basis: 1000 } }, of = income => ({ ...x, blocks: [{ fromAge: 60, toAge: 69, income, taxed: true }] });
  assert.equal(lcOutcome(of(60000), ref, { retired: true }).short, null);
  const one = lcOutcome(of(20000), ref, { retired: true }).short; assert.ok(one > 60 && one < 69, String(one));
  // $20,000 less the $16,100 standard deduction of 2026 is $3,900, taxed at 10%: $390 a year. $1,000 pays 60 and 61, and 62 is short.
  assert.equal(one, 62);
});
