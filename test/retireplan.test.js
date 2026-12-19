// The guided retirement calculator's math (js/math/retireplan.js, SLAM-TOOLS-1 Part B): the fill around one starting
// tap, the three solves, the gap, the leak split that adds back to the whole gap, the levers and the two-choice cards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RP_RULES, RP_STARTS, RP_CAUSES, rpLimits, rpStartMonthly, rpTypicalInvested, rpRoth, rpSaving, rpSpending, rpAge, rpRun, rpFill, rpLeak, rpLevers, rpChoice } from '../js/math/retireplan.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
const P0 = { age: 35, retireAge: 65, invested: 50000, monthly: 500, spendYear: 80000, r: 0.07, wr: 0.04, fee: 0 };

test('the 2027 limits come from the reference file, with their source', () => {
  const L = rpLimits(ref);
  assert.deepEqual(L, { year: 2027, ira: 7500, k401: 25500, both: 33000, rothFrom: 158000, rothTo: 173000 });
  assert.match(ref.limits2027.source, /IR-2026-136/);
  assert.match(ref.limits2027.source, /Notice 2026-66/);
  assert.equal(rpStartMonthly('roth', ref), 625);
  assert.equal(rpStartMonthly('k401', ref), 2125);
  assert.equal(rpStartMonthly('both', ref), 2750);
  assert.equal(rpStartMonthly('own', ref), null);
});

test('a direct Roth IRA contribution by income: full, partial inside the phase-out, none at its top', () => {
  assert.equal(rpRoth(90000, ref).status, 'full');
  assert.equal(rpRoth(157999, ref).status, 'full');
  assert.equal(rpRoth(158000, ref).status, 'partial');
  assert.equal(rpRoth(172999, ref).status, 'partial');
  assert.equal(rpRoth(173000, ref).status, 'none');
  assert.equal(rpRoth(250000, ref).status, 'none');
  assert.equal(rpRoth(null, ref).status, null);
  assert.deepEqual([rpRoth(1, ref).from, rpRoth(1, ref).to, rpRoth(1, ref).year], [158000, 173000, 2027]);
});

test('typical invested follows the age rows of the reference file', () => {
  assert.equal(rpTypicalInvested(24, ref), 21000);
  assert.equal(rpTypicalInvested(35, ref), 61200);
  assert.equal(rpTypicalInvested(50, ref), 133000);
});

test('rpRun: the balance, the target, what it supports and the gap, checked by hand', () => {
  const R = rpRun(P0);
  // 7% a year as twelve monthly steps: 50,000 grows by 1.07^30; 500 a month is an annuity at the monthly rate
  const rm = 1.07 ** (1 / 12) - 1, g = 1.07 ** 30, at = 50000 * g + 500 * (g - 1) / rm;
  near(R.at, at, 0.01);
  assert.equal(R.need, 2000000);
  near(R.supports, at * 0.04, 0.01);
  near(R.gapYear, 80000 - at * 0.04, 0.01);
  assert.equal(R.years, 30);
  assert.equal(R.path.length, 31);
  assert.equal(R.path[0], 50000);
  near(R.path[30], at, 0.01);
  assert.equal(R.closed, false);
  assert.equal(rpRun({ ...P0, wr: 0 }).ready, false);
  assert.equal(rpRun({ ...P0, age: null }).ready, false);
});

test('solve for saving: that monthly amount closes the gap to the dollar', () => {
  const m = rpSaving(P0), R = rpRun({ ...P0, monthly: m });
  assert.ok(m > 500);
  near(R.gapYear, 0, 0.01);
  assert.equal(R.closed, true);
  assert.equal(rpSaving({ ...P0, invested: 5e6 }), 0, 'already there: nothing more is needed');
  assert.equal(rpSaving({ ...P0, age: 65 }), null, 'no years left and not there: no monthly amount does it');
  assert.equal(rpSaving({ ...P0, age: 65, invested: 2e6 }), 0);
  near(rpSaving({ ...P0, r: 0 }), (2000000 - 50000) / 360, 0.01);
});

test('solve for spending: the balance at the retirement age times the withdrawal rate', () => {
  near(rpSpending(P0), rpRun(P0).at * 0.04, 0.001);
  near(rpRun({ ...P0, spendYear: rpSpending(P0) }).gapYear, 0, 0.001);
});

test('solve for age: the first whole age that covers the spending', () => {
  const a = rpAge(P0);
  assert.ok(a > 65);
  assert.ok(rpRun({ ...P0, retireAge: a }).gapYear <= 0.5);
  assert.ok(rpRun({ ...P0, retireAge: a - 1 }).gapYear > 0);
  assert.equal(rpAge({ ...P0, invested: 5e6 }), 35, 'there today');
  assert.equal(rpAge({ ...P0, invested: 0, monthly: 0 }), null, 'never');
  assert.equal(rpRun(P0).gapYears, a - 65);
});

test('a fee comes off the return', () => {
  near(rpRun({ ...P0, fee: 0.01 }).at, rpRun({ ...P0, r: 0.06 }).at, 0.01);
  assert.ok(rpRun({ ...P0, fee: 0.01 }).gapYear > rpRun(P0).gapYear);
});

test('the fill from a contribution holds to the dollar, and says which values are guesses', () => {
  for (const start of ['roth', 'k401', 'both']) {
    const F = rpFill(start, null, ref), R = rpRun(F.plan);
    near(R.gapYear, 0, 0.01);
    assert.equal(F.plan.monthly, rpStartMonthly(start, ref));
    assert.equal(F.plan.age, RP_RULES.ageGuess);
    assert.equal(F.plan.invested, 21000);
    assert.ok(F.plan.retireAge >= RP_RULES.retireAgeMin && F.plan.retireAge <= RP_RULES.retireAgeMax);
    assert.ok(F.plan.spendYear >= RP_RULES.spendGuess, `${start}: the first age that covers the typical spending, then what it pays`);
    assert.deepEqual(F.guess, { age: true, invested: true, retireAge: true, r: true, wr: true, spendYear: true, monthly: false });
    assert.equal(F.plan.r, 0.07);
    assert.equal(F.plan.wr, 0.04);
  }
  const own = rpFill('own', 300, ref);
  assert.equal(own.plan.monthly, 300);
  near(rpRun(own.plan).gapYear, 0, 0.01);
  const none = rpFill('own', 0, ref); // nothing going in: the latest age, and what the savings so far pay
  assert.equal(none.plan.retireAge, RP_RULES.retireAgeMax);
  near(rpRun(none.plan).gapYear, 0, 0.01);
  assert.equal(rpFill('own', null, ref), null);
  assert.equal(rpFill('other', 1, ref), null);
});

test('the fill from the goal solves the monthly saving, and numbers on file replace the guesses', () => {
  const F = rpFill('goal', 80000, ref), R = rpRun(F.plan);
  assert.equal(F.plan.spendYear, 80000);
  assert.equal(F.plan.retireAge, 65);
  near(R.gapYear, 0, 0.01);
  near(F.plan.monthly, rpSaving(F.plan), 0.001);
  assert.equal(F.guess.monthly, true);
  assert.equal(F.guess.spendYear, false);
  const K = rpFill('goal', 80000, ref, { age: 42, invested: 90000 });
  assert.deepEqual([K.plan.age, K.plan.invested, K.guess.age, K.guess.invested], [42, 90000, false, false]);
  assert.ok(K.plan.monthly > F.plan.monthly);
  assert.equal(rpFill('goal', 0, ref), null);
  const old = rpFill('goal', 40000, ref, { age: 70 });
  assert.equal(old.plan.retireAge, 70, 'never a retirement age behind the person');
});

test('the leak split adds back to the whole gap within $1, for many plans', () => {
  const base = rpFill('goal', 80000, ref).plan;
  const changes = [{ age: 35 }, { age: 45, invested: 0 }, { spendYear: 100000 }, { monthly: 300, age: 24 }, { r: 0.06 }, { wr: 0.035, fee: 0.01 }, { retireAge: 60 },
    { age: 52, invested: 250000, monthly: 900, spendYear: 95000, r: 0.05, wr: 0.047, fee: 0.0075, retireAge: 62 }, { invested: 400000 }, {}];
  for (const c of changes) {
    const P = { ...base, ...c }, L = rpLeak(P, base);
    near(L.sum, L.gap, 1);
    near(L.causes.reduce((s, x) => s + x.amount, 0), L.gap, 1);
    near(L.gap, rpRun(P).gapYear, 0.001);
    for (const x of L.causes) assert.ok(RP_CAUSES[x.id].includes(x.label), `${x.id} has a label`);
    for (let i = 1; i < L.causes.length; i += 1) assert.ok(L.causes[i - 1].amount >= L.causes[i].amount, 'largest first');
    assert.deepEqual(L.causes.map(x => x.id).sort(), Object.keys(c).map(k => (k === 'r' || k === 'wr' ? 'assume' : k)).filter((k, i, a) => a.indexOf(k) === i).sort(), 'one cause for each thing that changed');
  }
  for (const start of ['roth', 'k401', 'own']) {
    const b = rpFill(start, 450, ref).plan, P = { ...b, age: 41, spendYear: Math.round(b.spendYear) + 12000, fee: 0.005 };
    near(rpLeak(P, b).sum, rpRun(P).gapYear, 1);
  }
});

test('the leak names each cause by the way it pushes', () => {
  const base = rpFill('goal', 80000, ref).plan, L = rpLeak({ ...base, age: 40, invested: 200000 }, base);
  const by = Object.fromEntries(L.causes.map(c => [c.id, c]));
  assert.ok(by.age.amount > 0);
  assert.equal(by.age.label, 'Starting later');
  assert.ok(by.invested.amount < 0);
  assert.equal(by.invested.label, 'More saved so far');
  assert.equal(L.causes[0].id, 'age');
});

test('a starting plan that did not hold is its own line, and the split still adds up', () => {
  const base = { ...P0 }, P = { ...P0, age: 40 }, L = rpLeak(P, base);
  assert.ok(L.causes.some(c => c.id === 'base'));
  near(L.causes.reduce((s, x) => s + x.amount, 0), L.gap, 1);
});

test('the levers: largest first, each with the one change that closes the gap', () => {
  const L = rpLevers(P0, ref);
  assert.deepEqual(L.map(l => l.id).sort(), ['save', 'spend', 'work']);
  for (let i = 1; i < L.length; i += 1) assert.ok(L[i - 1].closes >= L[i].closes);
  for (const l of L) { assert.ok(l.fix, `${l.id} can close it`); assert.equal(l.fix.closes, true); assert.ok(rpRun({ ...P0, ...l.fix.patch }).gapYear <= 0.5); }
  const save = L.find(l => l.id === 'save').fix, spend = L.find(l => l.id === 'spend').fix, work = L.find(l => l.id === 'work').fix;
  assert.equal(save.by % RP_RULES.roundMonthly, 0);
  assert.ok(save.by - (rpSaving(P0) - 500) < RP_RULES.roundMonthly + 0.01, 'rounded up, by less than one step');
  assert.equal(spend.by % RP_RULES.roundSpend, 0);
  assert.equal(work.to, rpAge(P0));
  near(L.find(l => l.id === 'spend').closes, RP_RULES.nudgeSpend, 0.01);
  assert.deepEqual(rpLevers({ ...P0, invested: 5e6 }, ref), [], 'no gap, no levers');
  assert.ok(!rpLevers({ ...P0, age: 65 }, ref).some(l => l.id === 'save'), 'no years left: saving more is not a lever');
});

test('this or that: two different choices each card, and picking either one always ends with the gap closed', () => {
  for (const pick of ['a', 'b']) for (const start of [P0, { ...P0, age: 52, invested: 120000, monthly: 200 }, { ...rpFill('roth', null, ref).plan, age: 45 }, { ...P0, age: 64, monthly: 0 }]) {
    let P = { ...start }, round = 0;
    for (; round < 12; round += 1) {
      const C = rpChoice(P, round, ref);
      if (!C) break;
      assert.ok(C.a, 'a first choice');
      if (C.b) assert.notDeepEqual(C.a.patch, C.b.patch);
      const move = C[pick] ?? C.a;
      assert.ok(move.gapAfter < C.gap, 'every choice closes part of the gap');
      near(move.gapAfter, rpRun({ ...P, ...move.patch }).gapYear, 0.001);
      P = { ...P, ...move.patch };
    }
    assert.ok(rpRun(P).closed, `closed after ${round} cards`);
    assert.ok(round <= 6, 'a short run');
  }
  assert.equal(rpChoice({ ...P0, invested: 5e6 }, 0, ref), null);
});

test('this or that: the second card offers the 401(k) limit next to a smaller added amount', () => {
  const P = { ...rpFill('roth', null, ref).plan, age: 40 }, C = rpChoice(P, 1, ref);
  assert.equal(C.a.id, 'max401k');
  assert.equal(C.a.to, 2125);
  assert.equal(C.b.id, 'save');
  assert.ok(C.b.to > P.monthly);
  assert.notEqual(rpChoice({ ...P, monthly: 2125, spendYear: 400000 }, 1, ref).a.id, 'max401k', 'not when the limit is already reached');
});

test('the starts and the causes are the ones the page shows', () => {
  assert.deepEqual(RP_STARTS, ['roth', 'k401', 'both', 'own', 'goal']);
  for (const [, pair] of Object.entries(RP_CAUSES)) assert.equal(pair.length, 2);
});

test('the page of question 6 is the guided calculator, and eras 6 and 7 open it', () => {
  const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const tools = JSON.parse(read('data/site/tools.json')).tools, t = tools.find(x => x.id === 'retire');
  assert.equal(t.module, 'retireguide');
  assert.match(read(t.page), /<script type="module" src="js\/solo\/retireguide\.js"><\/script>/);
  const era = JSON.parse(read('data/site/era.json')).tools;
  assert.deepEqual([era['6'], era['7']], ['retire', 'retire']);
  const view = read('js/solo/retireguide.js');
  assert.doesNotMatch(view, /\u2014/);
  assert.match(view, /track\('tool_opened', ID\)/, 'so Most used can count it');
  assert.match(view, /Trinity Study/);
  assert.match(view, /Personal Finance Club/);
  assert.match(view, /TRUST_LINE/);
  for (const fn of ['rpRun', 'rpFill', 'rpLeak', 'rpLevers', 'rpChoice', 'rpRoth']) assert.match(view, new RegExp(`\\b${fn}\\(`), `the page shows what ${fn} returns`);
  assert.doesNotMatch(view, /\*\*|Math\.pow|qcGrow/, 'no growth math in the view');
});
