// SPDX-License-Identifier: AGPL-3.0-only
// Fix round 5: what the test of three made-up people found (a renter with blanks, a couple with a mortgage and one
// rough total, a retired couple). Each amount here was worked out by hand, in the comment above its test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { settle, shareSay } from '../js/math/guess.js';
import { minimums, leftOver, realDebts, isHeavy, minimumOf, rateOf } from '../js/math/picture.js';
import { path, currentStep, beside } from '../js/math/path.js';
import { candidates } from '../js/math/moves.js';
import * as FL from '../js/math/flow.js';
import { focus } from '../js/math/focus.js';
import { pathView, standing, fourNumbers } from '../js/math/today.js';
import { growth } from '../js/math/outlook.js';
import { allMath } from '../js/math/stuff.js';
import { ratios } from '../js/math/ratios.js';
import { onePage } from '../js/math/onepage.js';
import { five } from '../js/math/five.js';
import { CALCS } from '../js/math/depth.js';
import { agenda, recap, sheet } from '../js/math/coach.js';

const NOW = new Date(2026, 11, 27, 12),
  who = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`),
  // The couple of the report: 38, two paychecks (7,150 + 4,766.67 a month), 7,400 going out, one rough total owed.
  rough = (kinds, total) =>
    settle({
      v: 1,
      a: {
        age: 38,
        work: 'job',
        couple: 'yes',
        pay_every: 'two_weeks',
        pay_amt: 3300,
        p_work: 'job',
        p_pay_every: 'two_weeks',
        p_pay_amt: 2200,
        spend_total: 7400,
        have_total: 23500,
        owe_total: total,
        debts_done: true,
        accounts_done: true,
      },
      st: {},
      debts: kinds.map(kind => ({ id: kind, kind, st: {} })),
      accounts: [],
      done: {},
      log: [],
    }),
  owes = p => Object.fromEntries(realDebts(p).map(d => [d.kind, d.bal])),
  heavy = p =>
    realDebts(p)
      .filter(isHeavy)
      .map(d => d.kind);

// Car loan and mortgage, $369,500: a typical car loan is $15,000, so the mortgage is 354,500. The car's payment is 2%
// of its balance, $300. The mortgage's is 30 years at 6.5%: 354,500 x .065/12 / (1 - (1 + .065/12)^-360) = $2,240.68, and it
// is in Home. A month: 11,916.67 - 7,400 - 300 = 4,216.67 left. Interest: 1,920.21 + 89.25 = $2,009.46.
test('1: a rough total takes the kinds picked: car loan and mortgage', () => {
  const p = rough(['car', 'mortgage'], 369500);
  assert.deepEqual(owes(p), { car: 15000, mortgage: 354500 });
  near(minimums(p).v, 300);
  near(minimumOf(realDebts(p).find(d => d.kind === 'mortgage')), 2240.68, 0.01);
  near(leftOver(p).v, 4216.67);
  near(
    realDebts(p).reduce((s, d) => s + (d.bal * rateOf(d)) / 12, 0),
    2009.46
  );
  assert.deepEqual(heavy(p), [], 'nothing is called high-interest debt');
  assert.equal(path(p).find(s => s.id === 'heavy').done, true);
  assert.ok(!candidates(p, NOW).some(m => ['heavy', 'freeup'].includes(m.id)));
  assert.ok(realDebts(p).every(d => d.rough && d.st.bal === 'guess'));
  assert.deepEqual(
    realDebts(p).map(d => d.name),
    ['Car loan (a guess)', 'Mortgage (a guess)']
  );
  assert.match(shareSay(p), /\$15,000 car loan \(from typical balances\) and what is left, \$354,500 mortgage\. A guess/);
  assert.match(minimums(p).how, /^\$300 Car loan = \$300 a month\. Your rough total takes the kinds you picked/);
});

// Card and student loan, $30,000: typical balances 6,000 and 28,000, so the card is 6/34 of it, $5,294, in steps of
// $100: 5,300. The student loan is the rest, 24,700.
test('1: a rough total takes the kinds picked: card and student loan', () => {
  const p = rough(['card', 'student'], 30000);
  assert.deepEqual(owes(p), { card: 5300, student: 24700 });
  assert.deepEqual(heavy(p), ['card'], 'only the card is high-interest debt');
  // 5,300 x 1% + 5,300 x 24% / 12 = 159; 24,700 x 1.1% = 271.70.
  near(minimums(p).v, 430.7, 0.01);
});

test('1: one kind picked takes it all; "other" and nothing picked stay a middle guess', () => {
  assert.deepEqual(owes(rough(['card'], 9000)), { card: 9000 });
  assert.deepEqual(heavy(rough(['card'], 9000)), ['card']);
  assert.deepEqual(owes(rough(['mortgage'], 300000)), { mortgage: 300000 });
  assert.equal(minimums(rough(['mortgage'], 300000)).v, 0);
  for (const p of [rough(['other'], 9000), rough([], 9000)]) {
    assert.deepEqual(owes(p), { other: 9000 });
    near(minimums(p).v, 270); // 3% of 9,000
    assert.ok(shareSay(p));
  }
  assert.equal(shareSay(who('cards')), '');
});

// A total smaller than a typical balance: beside a mortgage the other kinds together take no more than half.
test('1: the parts always add up, and the lines with a balance come off first', () => {
  assert.deepEqual(owes(rough(['car', 'mortgage'], 12000)), { car: 6000, mortgage: 6000 });
  for (const kinds of [
    ['card', 'student', 'car', 'mortgage'],
    ['card', 'medical', 'bnpl', 'family', 'payday', 'personal', 'other'],
  ])
    for (const total of [40, 450, 9999, 61234, 400000]) {
      const p = rough(kinds, total);
      assert.equal(
        realDebts(p).reduce((s, d) => s + d.bal, 0),
        total,
        `${kinds} ${total}`
      );
      assert.ok(realDebts(p).every(d => d.bal > 0));
    }
  // The car's balance is typed: the rest is all mortgage. A rate typed on a line with no balance counts.
  const p = rough(['car', 'mortgage'], 369500);
  Object.assign(
    p.debts.find(d => d.id === 'car'),
    { bal: 14500, rate: 0.06 }
  );
  p.debts.find(d => d.id === 'mortgage').rate = 0.03;
  settle(p);
  assert.deepEqual(owes(p), { car: 14500, mortgage: 355000 });
  assert.equal(realDebts(p).find(d => d.kind === 'mortgage').rate, 0.03);
  assert.equal(settle(p).debts.length, 3, 'settling twice changes nothing');
  // Every line has its balance and the guess was higher: the rest goes with the largest debt, not a new kind.
  p.debts.find(d => d.id === 'mortgage').bal = 352000;
  settle(p);
  assert.deepEqual(
    p.debts.filter(d => d.rough).map(d => [d.kind, d.bal]),
    [['mortgage', 3000]]
  );
  assert.deepEqual(heavy(p), []);
});

// 2. Retired, and what comes in covers what goes out. By hand: 5,550 comes in, 4,500 goes out, nothing is owed, so
// 1,050 is left; 810,000 is invested and none of it is needed for a month of spending.
test('2: income covers a retired couple: every screen says so, and the last step is done', () => {
  const p = who('retired-couple'),
    say = 'What comes in covers what goes out, with $1,050 a month left over.',
    use = /\$810,000 .*health and care.*surprise.*gifts.*leave/,
    c = FL.incomeCovers(p);
  assert.deepEqual([c.left, c.line], [1050, say]);
  assert.match(c.use, use);
  // Today, for each reason that asks about it, and the line of the last step done.
  for (const why of ['work', 'okay']) {
    assert.equal(focus(p, NOW, why).head, say);
    assert.match(focus(p, NOW, why).more, use);
  }
  assert.equal(standing(p, NOW).line, say);
  // The road: the last step is done, in words with no amount, and no step names $0 or an amount to save up.
  const fi = path(p).at(-1);
  assert.deepEqual([fi.state, fi.act], ['done', 'Reach FI: what comes in covers what goes out']);
  assert.match(fi.get, use);
  assert.equal(currentStep(path(p)), null);
  assert.deepEqual([beside(p, NOW).sparks.open, beside(p, NOW).sparks.check], [true, null]);
  assert.ok(!pathView(p, NOW).some(x => /\$0|\$15,000/.test(`${x.act} ${x.figure}`)));
  // The tile, the measures, the five numbers, Show the math, the one-page plan, the chart, the sizes of life.
  const tile = fourNumbers(p, NOW).at(-1);
  assert.deepEqual([tile.label, tile.value, tile.sub], ['Taken from savings each year', 'Nothing', 'What comes in covers it']);
  const draw = ratios(p).find(r => r.id === 'draw');
  assert.deepEqual([draw.show, draw.ok], ['Nothing', true]);
  assert.match(draw.how, use);
  assert.equal(five(p, NOW).find(x => x.id === 'future').value, 'Nothing');
  assert.ok(!allMath(p).some(x => x.label === 'Work optional'));
  assert.match(allMath(p).at(-1).how, use);
  const one = onePage(p, NOW);
  assert.match(one.line, /\$5,550 .* covers the \$4,500 that goes out, with \$1,050 left over\./);
  assert.match(one.line, use);
  assert.equal(one.top.find(x => x.label === 'Taken from savings').value, 'Nothing');
  const g = growth(p, NOW);
  assert.deepEqual([g.fi, g.fiAge, g.planAge], [null, null, null]);
  assert.match(g.say, use);
  assert.match(g.how, use);
  assert.deepEqual(CALCS.fats(p, NOW).state, 'covered');
  // A coach reads the same: no age to reach.
  const data = { questions: [], rounds: [] };
  assert.ok(!agenda(p, data, NOW).some(x => x.id === 'fi'));
  assert.ok(!/Work optional/.test(recap(p, {}, NOW)));
});
test('2: savings that cover the rest, or do not, are said as a share; a blank or a working plan is not "covered"', () => {
  // 78, 2,100 in, 2,500 out: 400 a month from 260,000 is 1.8% a year.
  const p = who('retired');
  assert.equal(FL.incomeCovers(p), null);
  assert.match(focus(p, NOW, 'work').line, /^Your savings cover the \$400 a month that income does not\. That is 1\.8%/);
  // The same with 6,000 going out: 3,900 x 12 / 260,000 = 18% a year.
  p.a.spend_fun = (p.a.spend_fun ?? 0) + 3500;
  assert.match(focus(p, NOW, 'work').line, /\$3,900 a month comes out of savings: 18\.0% of them a year, above the 4\.0%/);
  assert.equal(FL.incomeCovers(who('blanks')), null);
  assert.equal(FL.incomeCovers(who('high-income')), null);
  // Exactly even is covered too, with nothing left over to name.
  const q = who('retired-couple');
  q.a.spend_fun += 1050;
  assert.equal(FL.incomeCovers(q).line, 'What comes in covers what goes out.');
});
