// SPDX-License-Identifier: AGPL-3.0-only
// One person, one age (docs/krug-app-all-1/SITTING-4.md, majors 13 to 17): Plan, Goals, the Lifetime plan and the FIRE
// sheet read one engine on one input, so for the same assumptions they give the same age and the same amount. Where a
// screen uses other assumptions (market history, an age the person picked) it says so beside the number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, newHousehold } from '../js/records.js';
import { metrics } from '../js/math/metrics.js';
import { planOf } from '../js/journey.js';
import { lifeOf, leastOf, lifeSettingsOf, strategiesOf, claimsOf } from '../js/lifetime/inputs.js';
import { socialSecurityChange, lifeSimChange } from '../js/lifetime/goals.js';
import { fireInputOf } from '../js/lifetime/fire-input.js';
import { fireSheet } from '../js/sheet/fire.js';
import { fireSheetRows } from '../js/math/firesheet.js';
import { lcSsWords, lcBasis } from '../js/math/lifechange.js';
import { lsWords } from '../js/math/lifesim.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const ref = read('reference-2026.json'), hist = read('history-returns.json'), priors = read('priors-2026.json'), now = new Date('2026-12-27T15:00:00Z'), money = v => `$${Math.round(v).toLocaleString('en-US')}`;
// The people of the tester's sitting, made up: names, pay and balances belong to nobody.
function person({ p, inc = [], spend = null, acc = [], couple = false, a = {} }) {
  const s = new Store(newHousehold({ name: 'Test', now: now.toISOString() }));
  s.setDoc('client', { couple }); s.setDoc('profile', p); s.setDoc('assumptions', a);
  for (const [name, type, amount, gross, owner] of inc) s.add('income', { name, amount, per: 'month', owner: owner ?? null, values: { gross: gross ?? null, basis: 'Both', payFrequency: '2 weeks' } }, { type });
  s.add('spending', { name: 'Monthly spending, all in', amount: spend, values: { includesDebtPayments: true } }, { type: 'All in' });
  for (const [name, type, group, balance] of acc) s.add('account', { name, values: { group, balance } }, { type });
  return s.doc;
}
const solo = { birthYear: 1991, birthMonth: 3, state: 'PA', household: 'Solo', workSituation: 'Employed (W-2)', housing: 'Rent' };
const single = (o = {}) => person({ p: solo, inc: [['Job', 'Job', 4700, 72000]], spend: 'spend' in o ? o.spend : 3400, a: o.a, acc: [['Savings', 'Savings', 'cash', 22000], ['401(k)', '401(k)', 'investment', 'k' in o ? o.k : 60000], ['Roth IRA', 'Roth IRA', 'investment', 'roth' in o ? o.roth : 15000]] });
const couple = (a = {}) => person({ couple: true, a, p: { birthYear: 1984, birthMonth: 3, partnerBirthYear: 1987, partnerName: 'Partner', state: 'TX', household: 'Couple', mode: 'Married merged', moneyStyle: 'Joint', workSituation: 'Employed (W-2)', housing: 'Rent' },
  inc: [['Job A', 'Job', 5600, 90000, 'Me'], ['Job B', 'Partner job', 3300, 50000, 'Partner']], spend: 6400, acc: [['Savings', 'Savings', 'cash', 40000], ['401(k)', '401(k)', 'investment', 210000], ['Brokerage', 'Brokerage', 'investment', 40000]] });
const retired = (spend = 3500) => person({ p: { birthYear: 1957, birthMonth: 3, state: 'FL', household: 'Solo', workSituation: 'Retired', housing: 'Rent', ss: { benefit: 2200, level: 'Know it' } }, spend, acc: [['Savings', 'Savings', 'cash', 30000], ['IRA', 'Traditional IRA', 'investment', 300000]] });
const M = doc => metrics(doc, ref, { now }), goals = doc => socialSecurityChange(doc, ref, M(doc), { now }), life = (doc, s = {}) => lifeOf(planOf(doc, ref, priors, { now }), doc, ref, hist, { ...lifeSettingsOf(doc), ...s }, { now }), fire = (doc, h = hist) => fireInputOf({ doc, ref, m: M(doc), now }, { hist: h });
const picked = C => C.rows.find(r => r.picked);

test('one person, one age: Goals, the Lifetime plan and the FIRE sheet agree on a steady market, and on market history', () => {
  for (const [name, doc] of [['single', single()], ['couple', couple()]]) {
    const G = picked(goals(doc)), L = life(doc), F = fire(doc), bare = fire(doc, null);
    assert.equal(L.smooth.age, G.age, `${name}: a steady market`); assert.equal(bare.stopAge, G.age, `${name}: the sheet with no history`);
    assert.equal(F.stopAge, L.age, `${name}: the sheet's stop age is the Lifetime plan's`); assert.equal(L.age, L.safe.age);
    // the sheet names the market of the age it uses, and gives the other one
    assert.match(F.stopNote, new RegExp(`Your Lifetime plan's age: it held in \\d+% of market history\\. On a steady market it is ${G.age}, the age Plan, Goals shows`)); assert.match(bare.stopNote, /on a steady market, the age Plan, Goals shows/);
  }
});
test('the FIRE sheet: a picked age is said to be picked, and 65 is only ever a starting guess', () => {
  const chosen = fire(single({ a: { lifeRetireAge: 58 } }));
  assert.equal(lifeSettingsOf(single({ a: { lifeRetireAge: 58 } })).retireAge, 58); assert.equal(chosen.stopAge, 58); assert.match(chosen.stopNote, /^The age you picked on your Lifetime plan\. The plan's own answer: on market history it is \d+, and on a steady market \d+\./);
  assert.ok(!/Goals/.test(fire(single({ a: { lifeStrategy: 'percent' } })).stopNote), 'another way to take money out: not the age Goals shows');
  const typed = fire(single({ a: { fiAge: 60 } })); assert.equal(typed.stopAge, 60); assert.match(typed.stopNote, /^The age you typed in the app\. Your Lifetime plan's own answer: on market history/);
  const never = fire(single({ spend: 30000 })); assert.equal(never.stopAge, 65); assert.match(never.stopNote, /^A starting guess, not worked out/);
  const notes = fireSheet(chosen).sheet.rows.flat().map(c => c?.v).filter(v => typeof v === 'string'); assert.ok(notes.some(t => t.startsWith('The age you picked on your Lifetime plan.') && t.endsWith('The row of this age is marked "Stop work".')), 'the note is beside the number');
  assert.deepEqual(fire(single({ k: null, roth: null })), { needs: ['what you have invested'] }, 'a blank is never a zero');
});
test('the FIRE sheet, a couple: the partner\'s Social Security is there, from the age it starts, and the total is the one Goals counts', () => {
  const doc = couple(), F = fire(doc), P = F.more.find(m => /^Your partner's Social Security/.test(m.label));
  assert.ok(P && P.amount > 0); assert.equal(P.age, 70, '67 for the partner, who is 3 years younger');
  const rows = fireSheetRows({ ...F, kind: 'steady' }), at = age => rows.find(r => r.age === age).income;
  assert.equal(at(66), 0); assert.equal(at(69), F.other); assert.equal(at(70), F.other + P.amount);
  // Goals says it at the stopping age of a steady market; the sheet at the same age gives the same dollars
  const S = fire(couple({ lifeRetireAge: picked(goals(doc)).age })), both = (S.other + S.more[0].amount) / 12;
  assert.ok(Math.abs(both - picked(goals(doc)).monthly) < 1, `${both} a month`);
  // on the sheet each one is an input of its own, and the income cell adds it from its own age
  const T = fireSheet(F), names = T.names.map(n => n.name), f = T.sheet.rows[T.first - 1].map(c => c.f).find(t => /FIRE_Other2/.test(t ?? ''));
  assert.ok(names.includes('FIRE_Other2') && names.includes('FIRE_Other2Age')); assert.match(f, /IF\([A-Z]+\d+>=FIRE_Other2Age,FIRE_Other2,0\)/);
  // the reduced answer is used, and said
  const cut = fire(couple({ socialSecurity: 'Reduced %' })); assert.ok(cut.other < F.other && cut.more[0].amount < P.amount); assert.match(cut.otherLabel, /at \d+%/);
});
test('a pension and rent come in on the FIRE sheet too, each from its own age', () => {
  const F = fire(single({ a: { pensionMonthly: 1000, pensionStartAge: 62, pensionRises: 'Yes' } })), pen = F.more.find(m => /pension/.test(m.label));
  assert.ok(pen); assert.equal(pen.age, 62); assert.ok(pen.amount > 0 && pen.amount <= 12000);
});
test('retired: one amount, what lasts and not what is there; how long the money lasts, with no stopping age', () => {
  const doc = retired(), C = goals(doc), L = life(doc);
  assert.equal(L.retired, true); assert.equal(L.age, 69); assert.equal(L.need, 300000, 'what they have'); assert.equal(L.run.ok, true);
  assert.equal(leastOf(L, ref), picked(C).needed, 'the Lifetime plan and Goals give one number'); assert.ok(Math.abs(leastOf(L, ref) - 122447) < 1000, `${leastOf(L, ref)}, by hand 122,447`);
  assert.ok(!L.guesses.some(g => g.key === 'income'), 'no pay is made up for someone retired'); assert.equal(L.x.work.income || 0, 0);
  // an age picked before is not used: the question is how long it lasts from today
  assert.equal(life(doc, { retireAge: 72 }).age, 69);
  // money that runs short still has an answer, in years
  const short = life(retired(6000)); assert.equal(short.age, 69); assert.equal(short.run.ok, false); assert.equal(short.run.ranOutAge, picked(goals(retired(6000))).short); assert.equal(short.safe.age, null);
  assert.ok(strategiesOf(L, ref, hist).every(s => s.age === 69 || s.age == null)); assert.ok(claimsOf(planOf(doc, ref, priors, { now }), doc, ref, hist, lifeSettingsOf(doc)).length > 0);
  assert.ok(!/date at the top/.test(lcSsWords(C, money, { top: { rate: 0.04, age: 70 } }).basis), 'the date at the top is not theirs');
});
test('from 65 by hand: with no Social Security the money lasts to 77 and runs short at 78', () => {
  const none = goals(retired()).rows.find(r => r.key === 'none'); assert.equal(none.short, 78);
});
test('blank answers: every guess is named with its amount, and none is named when nothing was guessed', () => {
  const inv = life(single({ k: null, roth: null })); assert.deepEqual(inv.guesses.map(g => [g.key, g.label]), [['invested', 'what you have invested']]); assert.ok(inv.guesses[0].amount > 0);
  const spend = life(single({ spend: null })); assert.deepEqual(spend.guesses.map(g => [g.label, g.per]), [['what you spend', 'a month']]);
  assert.deepEqual(life(single()).guesses, []);
  // one blank account of several is not guessed: it is left out, and that is said on all three
  const one = single({ k: null }), said = '401(k): no balance yet, so it is not counted.';
  assert.equal(life(one).left, said); assert.equal(goals(one).left, said); assert.match(fire(one).stopNote, /401\(k\): no balance yet, so not counted/);
});
test('why the date at the top is another one: the rule, in plain words, with the two ages', () => {
  const doc = single(), W = lcSsWords(goals(doc), money, { top: { rate: 0.04, age: 56 } });
  assert.match(W.lead, /work can be optional at 49 on a steady market, a year sooner than with no Social Security/);
  assert.match(W.basis, /^This spends your money down to age 90\. The date at the top \(age 56\) follows a different rule: 25 times a year of spending, enough to last for good\. That is why the two ages can differ\./);
  assert.match(W.basis, /spending that eases from age 75/); assert.match(W.basis, /market history/);
  assert.match(lcBasis(90, { top: { rate: 0.035, age: 60 } }), /28\.6 times a year of spending/); assert.ok(!/date at the top/.test(lcBasis(90)), 'no date shown there: none is spoken of');
  assert.ok(!/\u2014/.test(W.basis));
});
test('the life simulator: when no whole year moves, the dollars are said; retired, the year count adds up', () => {
  const cost = [{ id: 'a', kind: 'marriage', year: 1, once: 10000 }], R = lifeSimChange(single(), ref, M(single()), cost, { now }), W = lsWords(R, money);
  if (R.ready && R.each[0].whole && R.each[0].moved === 0) assert.match(W.rows[0].text, /^No change in whole years\. About \$[\d,]+ less would be left at 90$/);
  else assert.fail(`the case must be one that moves no whole year: ${JSON.stringify(R.each?.[0])}`);
});
