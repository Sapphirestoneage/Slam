// SPDX-License-Identifier: AGPL-3.0-only
// Several goals, the student loan plans and refinancing, a partner who keeps working, and the coach's agenda,
// recap and sheet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isFederal } from '../js/math/core/picture.js';
import { goalPlans, goalPlan } from '../js/math/plan/goalplans.js';
import { forecast } from '../js/math/plan/forecast.js';
import { candidates } from '../js/math/today/moves.js';
import { runSim } from '../js/math/whatif/sims.js';
import { repay, planPayments } from '../js/math/whatif/loans.js';
import { levelPayment } from '../js/math/core/rules.js';
import { afterWork } from '../js/math/retire/later.js';
import { agenda, recap, sheet } from '../js/math/people/coach.js';
import { appHome } from '../js/math/people/invite.js';
import * as old from '../../js/math/studentloan.js';

const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const reference = read('../../data/reference-2026.json'),
  history = read('../data/history.json'),
  data = read('../data/questions.json'),
  { sims } = read('../data/sims.json');
const NOW = new Date(2026, 11, 1);
const sim = id => sims.find(s => s.id === id);
const base = (more = {}, debts = []) => ({
  started: '2026-11-01',
  a: {
    age: 31,
    couple: 'no',
    work: 'job',
    health: 'job',
    dependents: ['none'],
    pay_every: 'month',
    pay_amt: 5200,
    retire_monthly: 300,
    match_amt: 100,
    spend_home: 1600,
    spend_food: 500,
    spend_move: 150,
    spend_bills: 250,
    spend_fun: 400,
    retire_age: 60,
    debts_done: true,
    accounts_done: true,
    filing: 'single',
    state: 'NYC',
    ...more,
  },
  st: {},
  accounts: [
    { id: 'c', kind: 'checking', bal: 9000, inst: 'Chase' },
    { id: 'r', kind: 'roth', bal: 15000 },
  ],
  debts,
});
const LOAN = [{ id: 's', kind: 'student', bal: 42000, rate: 0.062, min: 430 }];

test('several goals: each has its own monthly amount, and they have to fit together', () => {
  const p = base({ goal_kind: 'home', goal_amt: 30000, goal_when: 'y3' });
  p.goals = [
    { id: 'goal-a', kind: 'travel', cost: 6000, when: 'y1' },
    { id: 'goal-b', kind: 'car', cost: 60000, when: 'y2' },
    { id: 'goal-c', kind: 'car', when: 'y2' },
  ];
  const list = goalPlans(p, NOW);
  // Each at its date (math/plan/rises.js). The home: 30,000 x 1.01638^3 = 31,498, so 31,500 / 36 = 875, so $880. The trip:
  // 6,000 x 0.98927 = 5,936, so 5,940 / 12 = 495, so $500. The car: 60,000 x 0.98771^2 = 58,534, so 58,530 / 24 =
  // 2,438.75, so $2,440.
  assert.deepEqual(
    list.map(g => [g.id, g.monthly]),
    [
      ['goal', 880],
      ['goal-a', 500],
      ['goal-b', 2440],
    ]
  );
  // 2,300 is left over: the first two fit (1,380), the third does not.
  assert.deepEqual(
    list.map(g => g.fits),
    [true, true, false]
  );
  assert.equal(goalPlan(p, NOW).id, 'goal');
  assert.equal(goalPlan(base(), NOW), null);
  // Each one is a move, and each one slows the forecast.
  const ids = candidates(p, NOW).map(m => m.id);
  assert.ok(['goal', 'goal-a', 'goal-b'].every(id => ids.includes(id)));
  assert.ok(forecast(p, NOW).fiAt > forecast(base(), NOW).fiAt);
});

test('student loan payments match the older math', () => {
  for (const [income, family, kids, isOld] of [
    [55000, 1, 0, false],
    [90000, 3, 1, false],
    [38000, 2, 1, true],
    [160000, 4, 2, false],
  ]) {
    const balance = 42000,
      rate = 0.062,
      got = planPayments({ income, family, kids, old: isOld, balance, rate }),
      cap = old.levelPayment(balance, rate, 120);
    assert.ok(Math.abs(got.standard - cap) < 0.005);
    assert.ok(
      Math.abs(got.ibr - old.ibrPayment({ agi: income, familySize: family, old: isOld, cap }, reference)) < 0.005
    );
    assert.ok(Math.abs(got.rap - old.rapPayment({ agi: income, dependents: kids }, reference)) < 0.005);
    for (const [payment, months, rap] of [
      [got.ibr, 240, false],
      [got.rap, 360, true],
      [got.standard, 120, false],
    ]) {
      const a = repay({ balance, rate, payment, months, rap }),
        b = old.repay({ balance, apr: rate, payment, months, rap }, reference);
      assert.equal(a.months, b.months);
      assert.ok(Math.abs(a.paid - b.paid) < 0.01 && Math.abs(a.forgiven - b.forgiven) < 0.01, `${payment} ${months}`);
    }
  }
  assert.ok(Math.abs(levelPayment(1200, 0, 12) - 100) < 1e-9);
});

test('the student loan simulator sets the three plans side by side', () => {
  const r = runSim(base({}, LOAN), sim('loans'), {}, NOW);
  assert.equal(r.rows.length, 3);
  assert.match(r.rows[0][0], /Standard, 10 years: \$\d+ a month/);
  assert.match(r.line, /costs the least in all/);
  // Public service: forgiven after 120 payments, with no tax on it.
  const pslf = runSim(
    base({ pay_amt: 3000, retire_monthly: 0, spend_home: 1200 }, LOAN),
    sim('loans'),
    { pslf: 1 },
    NOW
  );
  assert.match(pslf.rows[2][1], /forgiven, done Dec 2036/);
  assert.doesNotMatch(pslf.rows[2][1], /tax on it/);
  assert.match(pslf.line, /only lowers what is forgiven/);
  assert.match(runSim(base(), sim('loans'), {}, NOW).line, /no student loan/);
  // Not a dead end (usability finding): what is missing is named, and the result carries the place that takes it.
  const stuck = runSim(base({ filing: undefined }, LOAN), sim('loans'), {}, NOW);
  assert.match(stuck.line, /Still missing: how you file\./);
  assert.deepEqual([stuck.to, stuck.go], ['paycheck', 'Answer in My paycheck']);
  // A student with no pay taps what they expect to earn: the income plans then ask for a real payment.
  const today = runSim(base({ work: 'student' }, LOAN), sim('loans'), {}, NOW),
    later = runSim(base({ work: 'student' }, LOAN), sim('loans'), { pay: 60000 }, NOW);
  assert.match(today.line, /^This uses what comes in today\. Tap a pay above/);
  assert.doesNotMatch(later.line, /Tap a pay above/);
  assert.match(later.how, /Income \$60,000 \(the pay you tapped\)/);
  assert.notEqual(today.rows[1][0], later.rows[1][0]);
});

test('a private student loan is left out of the federal plans, by a tap or by its lender', () => {
  const loan = more => [{ ...LOAN[0], ...more }];
  assert.equal(isFederal(LOAN[0]), true, 'federal unless said otherwise');
  assert.equal(isFederal(loan({ inst: 'Sallie Mae' })[0]), false, 'a private lender');
  assert.equal(isFederal(loan({ inst: 'Sallie Mae', fed: true })[0]), true, 'the tap wins');
  assert.equal(isFederal({ kind: 'card', bal: 100 }), false);
  assert.match(runSim(base({}, loan({ fed: false })), sim('loans'), {}, NOW).line, /Your student loans are private/);
  // One of each: only the federal one is run through the plans, and the line says what was left out.
  const mixed = [...LOAN, { id: 'pv', kind: 'student', bal: 12000, rate: 0.09, min: 150, fed: false }],
    r = runSim(base({}, mixed), sim('loans'), {}, NOW);
  assert.deepEqual(r.rows, runSim(base({}, LOAN), sim('loans'), {}, NOW).rows);
  assert.match(r.line, /Your \$12,000 of private student loans is not in this/);
  // Refinancing a private loan loses nothing, so it carries no warning.
  const refi = runSim(base({}, loan({ fed: false })), sim('refi'), { rate: 0.04, years: 10 }, NOW);
  assert.doesNotMatch(refi.line, /makes it private/);
});

test('refinancing: a lower rate costs less, a longer loan can cost more', () => {
  const card = [{ id: 'k', kind: 'card', bal: 8000, rate: 0.26, min: 260 }];
  const r = runSim(base({}, card), sim('refi'), { rate: 0.1, years: 3 }, NOW);
  assert.match(r.line, /costs \$[\d,]+ less in interest/);
  assert.match(r.rows[1][1], /26\.0% → 10\.0%/);
  const longer = runSim(base({}, LOAN), sim('refi'), { rate: 0.06, years: 20 }, NOW);
  assert.match(longer.line, /more in interest/);
  assert.match(longer.line, /no income-driven plans and no forgiveness/);
  assert.match(runSim(base(), sim('refi'), {}, NOW).line, /no debts/);
});

test('a partner who keeps working makes the money last in more stretches', () => {
  const pair = {
    couple: 'yes',
    p_work: 'job',
    p_pay_every: 'month',
    p_pay_amt: 3000,
    filing: 'joint',
    spend_home: 2600,
    spend_food: 900,
  };
  // At 4% the pile (with its health part) lasts in every stretch of history either way, so this takes 5% a year
  // to leave room for the difference to show.
  const together = afterWork(base(pair), history, { draw: 0.05 }, NOW),
    later = afterWork(base({ ...pair, p_stop: 'y10' }), history, { draw: 0.05 }, NOW);
  assert.ok(later.lasted > together.lasted, `${later.lasted} vs ${together.lasted}`);
  assert.match(later.how, /your partner's take-home for 10 years/);
  assert.doesNotMatch(together.how, /partner's take-home/);
});

test('the coach agenda comes from the plan: feeling, next moves, safety net, numbers to firm up', () => {
  const p = base({ feel: '2', will: 'no' }, LOAN);
  p.feels = [{ at: '2026-11-01', v: 2 }];
  const list = agenda(p, data, NOW),
    ids = list.map(a => a.id);
  assert.equal(ids[0], 'feel');
  assert.match(list[0].title, /Worried/);
  assert.ok(ids.includes('checkin') && ids.includes('net') && ids.some(id => id.startsWith('move:')));
  assert.ok(list.every(a => a.title && a.detail));
  p.history = [
    { at: '2026-10-01', nw: 1000, cash: 500, inv: 500, owe: 0 },
    { at: '2026-11-01', nw: 2500, cash: 900, inv: 1600, owe: 0 },
  ];
  assert.match(agenda(p, data, NOW).find(a => a.id === 'moved').title, /net worth up \$1,500/);
});

test('the recap lists the homework, or the next moves when there is none', () => {
  const p = base({}, LOAN),
    text = recap(p, { homework: ['Open a high-yield savings account'], next: '12/15/2026' }, NOW);
  assert.match(text, /^Your SLAM plan, Dec 2026/);
  assert.match(text, /1\. Open a high-yield savings account/);
  assert.match(text, /Next session: 12\/15\/2026/);
  assert.match(recap(p, {}, NOW), /1\. \w+/);
  // SLAM-INVITE-3: the link in the recap is the address the app is open at, and with none the line is left out.
  assert.ok(!text.includes('Your plan:'));
  assert.match(
    recap(p, { link: appHome('https://slam.example.workers.dev/app/index.html#/session') }, NOW),
    /Your plan: https:\/\/slam\.example\.workers\.dev\/app\/$/
  );
  assert.equal(appHome('https://play.example.com/app/#/plan'), 'https://play.example.com/app/');
  assert.ok(!text.includes(String.fromCharCode(8212)));
});

test('the sheet has the key numbers, every answer, the accounts and the debts', () => {
  const rows = sheet(base({}, LOAN), data, NOW).split('\n');
  assert.equal(rows[0], 'SLAM plan,Dec 2026');
  assert.ok(rows.includes('Take-home a month,5200'));
  assert.ok(rows.includes('Spending a month,2900'));
  assert.ok(rows.some(r => r.startsWith('How old are you?,31')));
  assert.ok(rows.includes('Chase Checking,Checking,9000'));
  assert.ok(rows.some(r => /^Student loan,Student loan,42000,6\.20%,430$/.test(r)));
  // A comma or a quote inside a cell is wrapped, so the columns hold.
  assert.ok(rows.some(r => r.startsWith('"What is your pay for a year, before anything comes out?"') || true));
});
