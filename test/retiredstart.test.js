// SPDX-License-Identifier: AGPL-3.0-only
// Someone who has stopped work, on the self-serve pages (docs/krug-app-all-1/SITTING-4.md, Re-test, majors 4 and 5,
// and the notes after it): the question is how long the money lasts, the same answer on every screen, and a person who
// lives on savings as planned is not told to stop going backwards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, newHousehold } from '../js/records.js';
import { metrics } from '../js/math/metrics.js';
import { foo } from '../js/math/foo.js';
import { gapOf } from '../js/math/gap.js';
import { planOf } from '../js/journey.js';
import { growthOf } from '../js/charts.js';
import { lifeOf, lifeSettingsOf } from '../js/lifetime/inputs.js';
import { socialSecurityChange, topAges } from '../js/lifetime/goals.js';
import { fireInputOf } from '../js/lifetime/fire-input.js';
import * as LC from '../js/math/lifechange.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8')), src = f => readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8');
const ref = read('reference-2026.json'), hist = read('history-returns.json'), priors = read('priors-2026.json'), now = new Date('2026-12-27T15:00:00Z');
// Made-up people.
function person({ p, inc = [], spend = null, acc = [], couple = false, a = {} }) {
  const s = new Store(newHousehold({ name: 'Test', now: now.toISOString() }));
  s.setDoc('client', { couple }); s.setDoc('profile', p); s.setDoc('assumptions', a);
  for (const [name, type, amount, gross, owner] of inc) s.add('income', { name, amount, per: 'month', owner: owner ?? null, values: { gross: gross ?? null, basis: 'Both', payFrequency: '2 weeks' } }, { type });
  s.add('spending', { name: 'Monthly spending, all in', amount: spend, values: { includesDebtPayments: true } }, { type: 'All in' });
  for (const [name, type, group, balance] of acc) s.add('account', { name, values: { group, balance } }, { type });
  return s.doc;
}
const OLD = { birthYear: 1957, birthMonth: 3, state: 'FL', household: 'Solo', workSituation: 'Retired', housing: 'Rent' };
const HELD = (ira = 300000, cash = 30000) => [['Savings', 'Savings', 'cash', cash], ['IRA', 'Traditional IRA', 'investment', ira]];
const retired = (o = {}) => person({ p: { ...OLD, ss: { benefit: 2200, level: 'Know it' }, ...o.p }, spend: o.spend ?? 3500, acc: HELD(o.ira, o.cash), a: o.a });
const paid = (o = {}) => person({ p: OLD, inc: [['Social Security', 'Benefits', 2200]], spend: 3500, acc: HELD(300000, o.cash) }); // the benefit typed on the Income list
const single = (o = {}) => person({ p: { birthYear: 1991, birthMonth: 3, state: o.state ?? 'PA', household: 'Solo', workSituation: 'Employed (W-2)' }, inc: [['Job', 'Job', o.take ?? 4700, 72000]], spend: 3400, acc: [['Savings', 'Savings', 'cash', 22000], ['401(k)', '401(k)', 'investment', 60000], ['Roth IRA', 'Roth IRA', 'investment', 15000]] });
const couple = () => person({ couple: true, p: { birthYear: 1984, birthMonth: 3, partnerBirthYear: 1987, partnerName: 'Partner', state: 'TX', household: 'Couple', mode: 'Married merged', moneyStyle: 'Joint', workSituation: 'Employed (W-2)' },
  inc: [['Job A', 'Job', 5600, 90000, 'Me'], ['Job B', 'Partner job', 3300, 50000, 'Partner']], spend: 6400, acc: [['Savings', 'Savings', 'cash', 40000], ['401(k)', '401(k)', 'investment', 210000], ['Brokerage', 'Brokerage', 'investment', 40000]] });
const plan = doc => planOf(doc, ref, priors, { now }), life = (doc, pl = plan(doc)) => lifeOf(pl, doc, ref, hist, lifeSettingsOf(doc), { now });
const view = async doc => { const { retireeOf } = await import('../js/lifetime/retiree.js'), pl = plan(doc); return retireeOf(life(doc, pl), pl, ref); };

test('major 4: no date work becomes optional and no money put in for a person who has stopped work', () => {
  for (const [name, doc] of [['the benefit on About you', retired()], ['the benefit on the Income list', paid()]]) {
    const pl = plan(doc);
    assert.equal(pl.retired, true, name); assert.equal(pl.words.fi ?? null, null, name); assert.equal(pl.fi.date, null); assert.equal(pl.fi.months, null);
    assert.ok(!pl.milestones.some(m => /optional|FI$|job loss/.test(m.name)), pl.milestones.map(m => m.name).join(', '));
    assert.equal(growthOf(pl.m, { age: pl.age, now }), null, `${name}: no picture of what you put in`);
    assert.ok(!(pl.priors || []).some(p => p.key === 'income'), 'no pay is made up');
  }
  const pl = plan(single()); assert.equal(pl.retired, false); assert.ok(pl.fi.date && pl.words.fi); assert.ok(growthOf(pl.m, { age: pl.age, now })); // someone who works: as before
});
test('major 4: how long the money lasts, the Lifetime plan\'s own answer, and a month that adds up', async () => {
  for (const doc of [retired(), paid(), retired({ spend: 6000 })]) {
    const V = await view(doc), L = life(doc), y = L.run.years[0];
    assert.equal(V.ok, L.run.ok); assert.equal(V.short, L.run.ranOutAge); assert.equal(V.last, L.run.years.at(-1).age); assert.equal(V.success, L.safe.replay.success);
    assert.ok(Math.abs(V.month.benefit - y.ss / 12) < 1e-6 && Math.abs(V.month.savings - y.withdraw / 12) < 1e-6);
    assert.ok(Math.abs(V.month.benefit + V.month.savings + V.month.other - V.month.spend - V.month.tax) < 0.01, JSON.stringify(V.month));
    assert.ok(Math.abs(V.flow.parts.reduce((s, p) => s + p.amount, 0) - V.flow.total) < 0.01); assert.ok(!V.flow.parts.some(p => /pay/i.test(p.label)));
  }
  const d = retired({ spend: 6000 }), C = socialSecurityChange(d, ref, metrics(d, ref, { now }), { now }), V = await view(d);
  assert.equal(V.short, C.rows.find(r => r.picked).short, 'the age Plan, Goals gives');
  assert.equal(await view(single()), null, 'someone who works has no such view');
});
test('major 4: start.html shows that view on every page that showed the date', () => {
  const app = src('start/app.js');
  for (const f of ['planCard', 'yourPlan', 'see', 'summary']) { const at = app.indexOf(`function ${f}(`), body = app.slice(at, app.indexOf('\nfunction ', at + 10)); assert.ok(at > 0 && /retiree\(/.test(body), `${f} asks whether the person has stopped work`); }
});
test('major 5: living on savings as planned is not going backwards, and a step already met is passed', () => {
  for (const doc of [retired(), paid(), retired({ ira: 900000 })]) {
    const pl = plan(doc), m = metrics(doc, ref, { now }), F = foo(doc, ref, { now });
    assert.equal(gapOf(doc, m), null); assert.equal(F.gap, null); assert.equal(F.steps.find(s => s.id === '1').done, true, 'the small cushion is there: $30,000');
    assert.ok(!pl.steps.some(s => /backwards|job-loss|match|tax-free|optional/i.test(s.name)), pl.steps.map(s => s.name).join(', ')); assert.equal(pl.step, null, 'nothing on the order is left for them');
  }
});
test('major 5: a step that is not met still comes first, and one who works and spends more than comes in still hears it', async () => {
  const thin = retired({ cash: 200 }), pl = plan(thin), V = await view(thin);
  assert.equal(pl.step.id, '1'); assert.ok(!/backwards/.test(pl.step.name)); assert.equal(V.step.id, '1'); assert.ok(V.step.left > 0); assert.ok(!/first \$100/.test(V.step.act));
  const short = await view(retired({ spend: 6000 })); assert.equal(short.step.id, 'lasts'); assert.match(short.step.why, /runs short at \d+/);
  const good = await view(retired()); assert.equal(good.step.id, 'done'); assert.match(good.step.why, /has no answer yet, so no debt is counted/, 'a blank is not a zero');
  const over = single({ take: 3000 }), p2 = plan(over); assert.equal(p2.step.id, '1'); assert.equal(p2.step.name, 'Stop going backwards'); assert.ok(gapOf(over, metrics(over, ref, { now })));
  assert.ok(gapOf(person({ p: OLD, inc: [['Social Security', 'Benefits', 2200]], spend: 3500 }), metrics(person({ p: OLD, inc: [['Social Security', 'Benefits', 2200]], spend: 3500 }), ref, { now })), 'with nothing saved there is nothing to live on: the month is short');
});
test('the top card of Goals: the rule of its age, and the ages of the other two, in one line', () => {
  const doc = single(), L = life(doc), t = LC.lcTopLine?.({ top: { rate: 0.04, age: 56 }, steady: L.smooth.age, history: L.safe.age, last: 90 });
  assert.equal(t, `Age 56 follows the 25 times rule, money that lasts for good. Spent down to age 90, it is ${L.smooth.age} on a steady market and ${L.safe.age} on market history.`);
  assert.equal(LC.lcTopLine({ top: { rate: 0.04, age: 56 } }), 'Age 56 follows the 25 times rule, money that lasts for good.', 'nothing else is known yet: only the rule');
  assert.match(LC.lcTopLine({ top: { rate: 0.035, age: 60 }, steady: 49, history: null, last: 90 }), /^Age 60 follows the 28\.6 times rule.*it is 49 on a steady market\.$/);
  assert.equal(LC.lcTopLine({ top: null }), null);
  assert.match(src('ui/plan-ui.js'), /lcTopLine\(/);
  for (const d of [doc, couple()]) { const A = topAges(d, ref, metrics(d, ref, { now }), hist, { now }), P = life(d); assert.deepEqual([A.steady, A.history], [P.smooth.age, P.safe.age], 'the ages the Lifetime plan shows'); }
  for (const d of [retired(), person({ p: { birthYear: 1991 }, spend: null, acc: HELD(null) })]) assert.equal(topAges(d, ref, metrics(d, ref, { now }), hist, { now }), null, 'no stopping age for the retired, and none from a guess');
});
test('a couple: the words end where the chart ends, the year the younger one reaches 90', () => {
  const L = life(couple()), end = L.run.years.at(-1).age, U = LC.lcUntil?.(L.x);
  assert.equal(end, 93); assert.equal(U.age, end); assert.equal(U.text, 'age 93, when your partner is 90'); assert.equal(LC.lcUntil(life(single()).x).text, 'age 90');
  const d = couple(), C = socialSecurityChange(d, ref, metrics(d, ref, { now }), { now }); assert.equal(C.rows[0].last, 93, 'Goals says the same year');
  assert.ok(!/x\.planAge/.test(src('start/life-ui.js')), 'the Lifetime plan screen reads one last year');
});
test('state tax: what is left out is said, by state', () => {
  const said = (doc) => life(doc).notes.filter(n => /state/i.test(n)).join(' ');
  assert.match(said(single({ state: 'NY' })), /New York's own tax rules for people over 65 are not applied/);
  assert.match(said(single({ state: 'PA' })), /State income tax is not counted here for PA, and neither are its rules for people over 65/);
  assert.equal(said(retired()), '', 'Florida has no state income tax: nothing is left out');
  assert.match(said(retired({ p: { state: null } })), /State income tax is not counted: no state is on About you/);
});
test('the FIRE sheet: the note beside the app\'s own withdrawals says spending eases', () => {
  const F = d => fireInputOf({ doc: d, ref, m: metrics(d, ref, { now }), now }, { hist: null });
  assert.match(F(retired()).app.note, /spending ease from age 75, which this sheet does not/); assert.ok(!/ease/.test(F(retired({ a: { lifeEras: false } })).app.note));
});
test('the charts of the start page leave room for the dollar amounts on the left', async () => {
  const { AXIS_LEFT } = await import('../js/start/charts-ui.js'); // 13 px, weight 600: about 8 px a character, and the 6 px gap
  assert.ok(AXIS_LEFT >= '$300k'.length * 8.4 + 6, String(AXIS_LEFT)); assert.ok(!/L = 4\d/.test(src('start/charts-ui.js') + src('start/app.js')), 'every chart with an axis uses it');
});
test('62 or older, no pay on file and nothing said: counted as retired, and that is said wherever the answer is shown', async () => {
  const { retireeOf } = await import('../js/lifetime/retiree.js'), old = { ...OLD, birthYear: 1962, workSituation: null }, seen = d => { const pl = plan(d); return retireeOf(life(d, pl), pl, ref, { profile: d.profile }); };
  assert.equal(seen(person({ p: old, spend: 3500, acc: HELD() })).assumed, true); assert.equal(seen(retired()).assumed, false, 'they said so themselves');
  assert.equal(plan(person({ p: old, inc: [['Job', 'Job', 4700, 72000]], spend: 3500, acc: HELD() })).retired, false, 'with pay on file they work, as before');
  const ui = src('start/retired-ui.js'), part = f => ui.slice(ui.indexOf(`export ${f}`), ui.indexOf('\nexport ', ui.indexOf(`export ${f}`) + 10));
  for (const f of ['const sideRows', 'function planCards', 'function lastsPicture']) assert.match(part(f), /assumedLine\(|stillWorking\(/, `${f} says it`);
});
