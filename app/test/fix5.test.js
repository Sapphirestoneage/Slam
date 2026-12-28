// SPDX-License-Identifier: AGPL-3.0-only
// Fix round 5: what the test of three made-up people found (a renter with blanks, a couple with a mortgage and one
// rough total, a retired couple). Each amount here was worked out by hand, in the comment above its test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { readFileSync } from 'node:fs';
import { settle, shareSay, leftOut } from '../js/math/core/guess.js';
import { minimums, leftOver, spending, realDebts, isHeavy, minimumOf, rateOf } from '../js/math/core/picture.js';
import { path, currentStep, beside } from '../js/math/today/path.js';
import { candidates } from '../js/math/today/moves.js';
import { goalPlans } from '../js/math/plan/goalplans.js';
import { forecast } from '../js/math/plan/forecast.js';
import * as FL from '../js/math/core/flow.js';
import { focus } from '../js/math/today/focus.js';
import { pathView, standing, fourNumbers } from '../js/math/today/today.js';
import { growth } from '../js/math/plan/outlook.js';
import { allMath } from '../js/math/money/stuff.js';
import { ratios } from '../js/math/plan/ratios.js';
import { onePage } from '../js/math/plan/onepage.js';
import { five } from '../js/math/today/five.js';
import { CALCS } from '../js/math/plan/depth.js';
import { deck } from '../js/math/whatif/decks.js';
import { kinds } from '../js/math/retire/fi.js';
import { notCounted } from '../js/math/core/waits.js';
import { drawTile } from '../js/math/retire/retired.js';
import { agenda, recap } from '../js/math/people/coach.js';
import { steps, answered, because, shortOf } from '../js/flow.js';
import { lifeMove } from '../js/math/today/gaps.js';
import { safety } from '../js/math/plan/outlook.js';
import { askNext } from '../js/math/people/coach.js';
import { shared } from '../js/auth.js';
import { money, months } from '../js/math/core/fmt.js';
import { milestones } from '../js/math/plan/life.js';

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
  assert.match(
    shareSay(p),
    /\$15,000 car loan \(from typical balances\) and what is left, \$354,500 mortgage\. A guess/
  );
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
  // The joined version says these steps in plain words ("Reach your retirement number", "Work is optional: your savings
  // cover the gap"), so this one is said the same way. The fact is the one this test was written for.
  assert.deepEqual([fi.state, fi.act], ['done', 'Work is optional: what comes in covers what goes out']);
  assert.match(fi.get, use);
  assert.equal(currentStep(path(p)), null);
  assert.deepEqual([beside(p, NOW).sparks.open, beside(p, NOW).sparks.check], [true, null]);
  assert.ok(!pathView(p, NOW).some(x => /\$0|\$15,000/.test(`${x.act} ${x.figure}`)));
  // The tile, the measures, the five numbers, Show the math, the one-page plan, the chart, the sizes of life.
  const tile = fourNumbers(p, NOW).at(-1);
  assert.deepEqual(
    [tile.label, tile.value, tile.sub],
    ['Taken from savings each year', 'Nothing', 'What comes in covers it']
  );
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
  assert.match(
    focus(p, NOW, 'work').line,
    /^Your savings cover the \$400 a month that income does not\. That is 1\.8%/
  );
  // The same with 6,000 going out: 3,900 x 12 / 260,000 = 18% a year.
  p.a.spend_fun = (p.a.spend_fun ?? 0) + 3500;
  assert.match(
    focus(p, NOW, 'work').line,
    /\$3,900 a month comes out of savings: 18\.0% of them a year, above the 4\.0%/
  );
  assert.equal(FL.incomeCovers(who('blanks')), null);
  assert.equal(FL.incomeCovers(who('high-income')), null);
  // Exactly even is covered too, with nothing left over to name.
  const q = who('retired-couple');
  q.a.spend_fun += 1050;
  assert.equal(FL.incomeCovers(q).line, 'What comes in covers what goes out.');
});

// 3. A mortgage payment belongs in Home, like rent. By hand, $355,000 over 30 years: at 5.75% $2,071.68 a month; at
// 2.65%, the lowest rate on record, $1,430.52, the least it can be. The couple: 3,400 for Home, so it is in there.
const DATA = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8')),
  asks = p => steps(p, DATA).filter(s => s.key === 'home_loan_in');
test('3: a mortgage payment left out of Home is asked about once, and a "No" puts it in Home', () => {
  const p = who('couple-kids'),
    was = { out: spending(p).v, left: leftOver(p).v, mins: minimums(p).v };
  assert.deepEqual([leftOut(p), asks(p).length], [null, 0], 'Home can hold it: nothing to ask');
  // Home typed as 900: less than 1,430.52, so it cannot have the payment in it.
  p.a.spend_home = 900;
  assert.deepEqual(leftOut(p), { home: 900, all: null, bal: 355000, pay: 2072 });
  assert.equal(asks(p)[0].round, 'debt');
  assert.equal(
    because(asks(p)[0], p, DATA),
    'You gave $900 a month for Home. A mortgage of $355,000 is about $2,072 a month.'
  );
  assert.equal(answered(asks(p)[0], p), false);
  // "Yes, it is in there": nothing changes, and it is not asked again.
  const yes = settle({ ...structuredClone(p), a: { ...p.a, home_loan_in: 'yes' } });
  assert.equal(yes.a.spend_home, 900);
  assert.equal(answered(asks(yes)[0], yes), true);
  // "No, I left it out": Home is 900 + 2,072 = 2,972, a guess, and the month follows. Debt minimums stay as they were.
  p.a.home_loan_in = 'no';
  settle(p);
  assert.deepEqual([p.a.spend_home, p.st.spend_home, asks(p).length], [2972, 'guess', 0]);
  near(spending(p).v, was.out - 3400 + 2972, 0.01);
  near(leftOver(p).v, was.left + 3400 - 2972, 0.01);
  assert.equal(minimums(p).v, was.mins);
  settle(p);
  assert.equal(p.a.spend_home, 2972, 'settled again, it is not added twice');
});
test('3: the same with one rough total, and with a payment that was typed', () => {
  // $2,700 in all is about 40% Home, 1,080. $300,000 is at least $1,208.89 a month, and about $1,896 at 6.5%.
  const p = rough(['mortgage'], 300000);
  assert.equal(leftOut(p), null, '7,400 in all is about 2,960 for Home');
  p.a.spend_total = 2700;
  assert.deepEqual(leftOut(p), { home: 1080, all: 2700, bal: 300000, pay: 1896 });
  assert.match(
    because(asks(p)[0], p, DATA),
    /^You gave \$2,700 a month for everything\. A mortgage of \$300,000 is about/
  );
  p.a.home_loan_in = 'no';
  settle(p);
  // Only Home grows: 1,080 + 1,896 = 2,976, and the other groups still share 1,620.
  assert.deepEqual([p.a.spend_total, p.a.spend_home, spending(p).v], [4596, 2976, 4596]);
  assert.equal(p.a.home_loan_in, undefined);
  const q = who('couple-kids');
  q.debts.find(d => d.kind === 'mortgage').min = 1400;
  q.a.spend_home = 1500;
  assert.equal(leftOut(q), null);
  q.a.spend_home = 1300;
  assert.equal(leftOut(q).pay, 1400);
  // Nothing to compare: no Home number, or no mortgage.
  delete q.a.spend_home;
  assert.equal(leftOut(q), null);
  assert.equal(leftOut(who('cards')), null);
});
test('3: every spending question and the mortgage line say one rule', () => {
  const q = id => DATA.questions.find(x => x.id === id),
    words = id => `${q(id).sub ?? ''} ${q(id).i}`;
  for (const id of ['spend_total', 'spend_split', 'spend_home']) assert.match(words(id), /rent or mortgage/i, id);
  for (const id of ['spend_total', 'spend_split', 'spend_home', 'spend_move', 'spend_bills', 'spend_fun'])
    assert.match(words(id), /[Cc]ard and loan payments/, id);
  for (const x of DATA.questions)
    assert.doesNotMatch(JSON.stringify(x), /Leave out debt payments|Not debt payments|"Car payment/);
  const line = readFileSync(new URL('../js/screens/money/ledger-line.js', import.meta.url), 'utf8');
  assert.match(line, /part of Home spending/);
  // Put every minimum on autopay: the amount says that the mortgage is in it. 2,071.68 + car loan and cards.
  const p = who('couple-kids');
  p.a.autopay = 'no';
  const m = candidates(p, NOW).find(x => x.id === 'autopay');
  assert.match(m.why, new RegExp(`^\\${money(minimums(p).v + 2071.68)} a month, \\$2,072 of it your mortgage\\.`));
});

// 6. The same dollar is never given out twice. The couple keeps $4,226.67 a month; tuition takes 2,020 of it for 12
// months, a car of $15,120 is $14,570 in three years (x (1.0125 / 1.0251)^3, math/plan/rises.js) and takes 404.72, so 410, for 36.
// The full fund is there before month 36, so from then 4,226.67 - 410 = 3,816.67
// is free to invest, in steps of $25: 3,800.
test('6: what goals still take comes off before "then invest"', () => {
  const p = who('couple-kids');
  p.goals = [{ id: 'car2', kind: 'car', cost: 15120, when: 'y3', at: '' }];
  const m = candidates(p, NOW).find(x => x.id === 'invest'),
    at = forecast(p, NOW).bigAt,
    takes = g => g.runs.find(([from, to]) => at >= from && at < to)?.[2] ?? 0;
  assert.deepEqual(goalPlans(p, NOW).map(takes), [0, 410], `the fund is full in month ${at}`);
  assert.equal(m.title, 'Then invest $3,800 a month');
  assert.match(m.why, /that much is free each month, after the \$410 a month your goals still take\./);
  // For every made-up person: what is invested and what goals take that month fit in what is free.
  for (const c of CLIENTS) {
    const q = settle(structuredClone(c.plan)),
      inv = candidates(q, NOW).find(x => x.id === 'invest'),
      when = inv?.waits ? forecast(q, NOW)?.bigAt : 0;
    if (!inv || when == null) continue;
    const taken = goalPlans(q, NOW).reduce((s, g) => s + (g.runs.find(([a, b]) => when >= a && when < b)?.[2] ?? 0), 0),
      freed = inv.waits
        ? realDebts(q)
            .filter(isHeavy)
            .reduce((s, d) => s + minimumOf(d), 0)
        : 0;
    assert.ok(+inv.title.replace(/\D/g, '') + taken <= leftOver(q).v + freed + 0.01, c.id);
  }
});

// 7. Both numbers carry their unit. Wanted in 5 years (60 months): the gap is the month the plan gets there less 60, and
// $500 more a month takes off the difference between the same plan with and without it.
test('7: how much sooner more a month brings a date is said in years and months', () => {
  const p = who('cards');
  p.a.retire_age = p.a.age + 5; // one answer for when work is optional since joined-a-1 (was life.wants.fi)
  const fi = q => milestones(q, NOW).find(x => x.id === 'fi'),
    m = fi(p),
    more = structuredClone(p);
  more.a.adj_out = -500;
  const back = m.can - fi(more).can;
  assert.ok(back > 12 && back < m.gap, 'part of the gap, more than a year');
  assert.equal(m.gap, m.can - 60);
  assert.equal(m.fix, `Putting $500 more a month toward it gets you ${months(back)} of those ${months(m.gap)} back.`);
  assert.match(m.fix, /gets you \d+ years?( \d+ months?)? of those \d+ years?( \d+ months?)? back\./);
  assert.equal(m.gapLine, `You want this ${months(m.gap)} sooner than your current pace.`);
});

// 12. A blank is not zero and not a fact. A renter of 27 with one spending total and nothing said about retirement:
// "not counted yet", with the question that answers it.
test('12: a blank reads "not counted yet", with one tap to answer it', async () => {
  const p = settle({
      ...{ v: 1, st: {}, debts: [], done: {}, log: [], accounts: [{ id: 'c', kind: 'checking', bal: 1800 }] },
      a: { age: 27, work: 'job', pay_every: 'two_weeks', pay_amt: 1900, spend_total: 2700, debts_done: true },
    }),
    blank = r => [r.show, r.ok, r.to];
  // Lean FI is the needs alone, and they were never given.
  const lean = kinds(p, {}, NOW).find(k => k.id === 'lean');
  assert.deepEqual([lean.show, lean.age, lean.to], ['not counted yet', null, 'q/spend_split']);
  assert.doesNotMatch(lean.note, /\$0/);
  assert.deepEqual(blank(ratios(p).find(r => r.id === 'retrate')), ['Not counted yet', null, 'q/retire_monthly']);
  assert.ok(!onePage(p, NOW).health.some(r => r.id === 'retrate' && /0%/.test(r.show)));
  assert.deepEqual(
    onePage(p, NOW).retire.find(r => r[0] === 'Going in each month now'),
    ['Going in each month now', 'not counted yet']
  );
  // The four buckets wait for the split, then for what goes to retirement.
  const all = JSON.parse(readFileSync(new URL('../data/decks.json', import.meta.url), 'utf8')),
    csp = q =>
      deck(
        q,
        all.decks.find(d => d.id === 'csp'),
        DATA,
        NOW,
        all
      ).cards[0];
  assert.equal(csp(p).text, 'This needs your spending split into its groups. A part with no name yet is not zero.');
  assert.deepEqual([csp(p).rows, csp(p).to], [[], 'q/spend_split?from=plan']);
  Object.assign(p.a, { spend_home: 1000, spend_food: 500, spend_move: 300, spend_bills: 300, spend_fun: 600 });
  // 1,900 x 26 / 12 = 4,116.67 a month: fixed 2,100 is 51%, fun 600 is 15%.
  assert.deepEqual(csp(p).rows[0], ['Fixed costs', '$2,100, 51%. The guide: 50 to 60%']);
  assert.deepEqual(csp(p).rows[1], ['Investing', 'Not counted yet. The guide: 10%']);
  assert.equal(csp(p).to, 'q/retire_monthly?from=plan');
  assert.ok(kinds(p, {}, NOW).find(k => k.id === 'lean').number > 0);
  // Answered with a real nothing: that is a zero, and it may say so.
  p.a.retire_monthly = 0;
  assert.equal(ratios(p).find(r => r.id === 'retrate').show, '0%');
  assert.equal(csp(p).rows[1][1], '$0, 0%. The guide: 10%');
  // Five amounts blank: no measure says that a goal is already reached.
  for (const r of ratios(who('blanks'), 'fire'))
    assert.doesNotMatch(`${r.show} ${r.target}`, /already gets you there|not known yet inv/);
});

// 13. One income line with no amount, for a retired couple whose other lines (5,550) already cover the 4,500 that goes out.
test('13: a blank income line is named, and no advice to spend less is given before it is in', () => {
  for (const [id, kind, name] of [
    ['retired-couple', 'life', 'Social Security or a pension'],
    ['cards', 'gig', 'gig or freelance'],
  ]) {
    const p = who(id);
    p.sources = [...(p.sources ?? []), { id: 'x1', kind }];
    const nc = notCounted(p);
    assert.equal(nc.say, '1 income line has no amount yet');
    assert.deepEqual([nc.lines[0].list, nc.lines[0].label.toLowerCase()], ['sources', name.toLowerCase()]);
    assert.equal(nc.why('nw'), '', 'net worth does not wait for it');
    assert.equal(nc.needs('left'), 'needs 1 amount');
    assert.equal(leftOver(p).v, null);
    const first = path(p)[0];
    assert.deepEqual([first.state, first.act], ['unknown', `Add an amount for ${name}`]);
    for (const why of ['okay', 'work'])
      assert.doesNotMatch(focus(p, NOW, why).line, /closer to what comes in|spend less than/, `${id} ${why}`);
    assert.ok(!candidates(p, NOW).some(m => ['freeup', 'runway'].includes(m.id)));
  }
  const p = who('retired-couple');
  p.sources.push({ id: 'x1', kind: 'life' });
  assert.equal(FL.ladder(p).hold, false, 'the cash is not called a runway while the income is not known');
  assert.equal(fourNumbers(p, NOW).find(x => x.label === 'Debt-free date').value, 'No debt');
  assert.deepEqual([drawTile(p).label, drawTile(p).value], ['Taken from savings each year', 'needs 1 amount']);
  p.debts.push({ id: 'd1', kind: 'card' });
  p.accounts.push({ id: 'a1', kind: 'savings' }, { id: 'a2', kind: 'checking' });
  assert.equal(notCounted(p).say, '1 debt, 2 accounts and 1 income line have no amount yet');
  p.debts.pop();
  p.accounts.splice(-2);
  // The amount goes in: the step is done and the line is gone.
  p.sources.at(-1).amt = 100;
  assert.equal(notCounted(p).n, 0);
  assert.equal(FL.incomeCovers(p).left, 1150);
});

// 14. Short every month (minimums of $1,578.02 on $140 of checking, a gap of $1,518.02): no screen gives a debt date, and
// nothing puts more on autopay than checking holds.
test('14: short each month: no date on any screen, and no autopay checking cannot hold', () => {
  const p = who('negative'),
    tile = fourNumbers(p, NOW).find(x => /debt/i.test(x.label)),
    debt = focus(p, NOW, 'debt').line,
    waits = 'once the $1,518 monthly gap closes';
  assert.deepEqual([tile.value, tile.sub], ['Not yet', `The date comes ${waits}`]);
  assert.equal(debt, `Your debt-free date comes ${waits}: for now more goes out than comes in.`);
  assert.ok(milestones(p, NOW).every(m => m.can == null && m.canText === 'Once your monthly gap closes'));
  assert.ok(pathView(p, NOW).every(s => !(s.when instanceof Date)));
  assert.deepEqual(onePage(p, NOW).dates, []);
  const list = candidates(p, NOW);
  assert.ok(!list.some(m => m.id === 'autopay'));
  const hand = list.find(m => m.id === 'autopay-wait');
  assert.match(hand.why, /^They come to \$1,578 a month and checking holds \$140, so autopay could bounce/);
  // With enough in checking the task is autopay again. By hand: 1,578.02 fits in 1,600.
  p.accounts.find(a => a.kind === 'checking').bal = 1600;
  assert.ok(candidates(p, NOW).some(m => m.id === 'autopay'));
});

// 15. The couple keeps $4,226.67 a month: the tuition, 24,000 today and 24,180 in a year
// (x 1.0329 / 1.0252, math/plan/rises.js), takes 2,015, so 2,020 from today, and 2,206.67 is what fills the fund.
test('15: the one-page plan says where the left-over money goes, goals and fund in their real shares', () => {
  const p = who('couple-kids'),
    line = onePage(p, NOW).line;
  assert.match(
    line,
    /\$2,020 a month of that goes to the kids’ tuition, and the other \$2,207 fills your emergency fund: /
  );
  assert.doesNotMatch(line, /emergency fund first|is set aside for/);
  // Three goals at once read as a list: 2,020 + 400 (4,750 / 12) + 500 (5,930 / 12) = 2,920 of the 4,226.67, and
  // 1,307 for the fund.
  p.goals = [
    { id: 'g1', kind: 'travel', cost: 4800, when: 'y1' },
    { id: 'g2', kind: 'car', cost: 6000, when: 'y1' },
  ];
  assert.match(
    onePage(p, NOW).line,
    /\$2,920 a month of that goes to the kids’ tuition, the trip and a car, and the other \$1,307 /
  );
  // No goal takes anything: all of it goes to the fund, and the sentence says so.
  const q = who('three-adults');
  assert.match(onePage(q, NOW).line, /It fills your emergency fund first: /);
});

// The minors.
test('minors: a ratio is compared as it is shown: 14.86% reads 15%, and 15% is the target', () => {
  const p = who('home-buyer'),
    r = ratios(p).find(x => x.id === 'retrate');
  assert.deepEqual([r.show, r.target.slice(0, 3), r.ok], ['15%', '15%', true]);
  // Below the line it still has room: 1,320 less of a month is a lower share.
  p.a.retire_monthly = Math.round(p.a.retire_monthly / 2);
  assert.equal(ratios(p).find(x => x.id === 'retrate').ok, false);
});

// Take-home 11,916.67 a month x 12 x 10 = 1,430,000, about 1,450,000. Pay before tax told as 190,000: about 1,900,000.
test('minors: life insurance is ten times pay before tax, and says "take-home" while only that is known', () => {
  const p = who('couple-kids');
  for (const k of ['gross', 'filing', 'state']) delete p.a[k];
  Object.assign(p.a, { life: 'yes', life_amt: 100000 });
  const line = q => [].concat(...safety(q).items.map(x => x.label ?? x[0])).find(x => /^Life insurance of/.test(x));
  assert.match(lifeMove(p, NOW).why, /10 times a year of take-home pay: about \$1,450,000/);
  assert.equal(line(p), 'Life insurance of 10 times your take-home pay ($1,430,000)');
  Object.assign(p.a, { gross: 190000, filing: 'joint', state: 'TX' });
  assert.match(lifeMove(p, NOW).why, /10 times a year of pay: about \$1,900,000/);
  assert.equal(line(p), 'Life insurance of 10 times your pay ($1,900,000)');
});

test('minors: a homeowner is asked about the home and utilities, never about rent', () => {
  for (const c of CLIENTS.filter(x => x.plan.a.home === 'own')) {
    const p = who(c.id);
    delete p.a.spend_home;
    assert.ok(!askNext(p, DATA, NOW, 99).some(x => x.label === 'Rent and utilities'), c.id);
  }
  const home = DATA.questions.find(q => q.id === 'spend_home');
  assert.deepEqual(
    [shortOf(home, who('couple-kids')), shortOf(home, who('cards'))],
    ['Home and utilities', 'Rent and utilities']
  );
});

test('minors: every screen opened from a list has Back to where it was opened from', () => {
  const src = f => readFileSync(new URL(`../js/screens/${f}.js`, import.meta.url), 'utf8');
  for (const f of ['plan/onepage', 'money/statements']) assert.match(src(f), /bar\('[\w -]+', back\)/, f);
  for (const f of ['people/call', 'me/skills']) assert.match(src(f), /up: backBtn\(\)/, f);
  assert.match(src('money/sections'), /btn\('\\u2190 Back', back, 'ghost small'\)/);
});

test('extra: the list of clients with nobody signed in is empty, not an error', async () => {
  assert.deepEqual(await shared(), []);
});
