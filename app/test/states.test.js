// Three states for every main number (math/plan/states.js): Now, Planned (saved life changes) and Could be (the open Sim).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { threeStates, three, STATE_KEYS } from '../js/math/plan/states.js';
import { five } from '../js/math/today/five.js';

const now = new Date(2026, 11, 15);
const plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
const car = { id: 's1', sim: 'afford', x: { how: 'monthly', amount: 300 }, start: '2027-06', title: 'A car payment' };
const says = (p, key) => {
  const s = threeStates(p, key, now);
  return [s.now?.say, s.planned?.say, s.could?.say];
};

test('cards: a car payment saved for June and Sim 1 spending $200 less, worked by hand', () => {
  const p = plan('cards');
  p.stretches = [car];
  p.scen = [{ w: { spend: 200 }, stretches: [] }];
  // Pay: $2,150 every two weeks x 26 / 12 = $4,658 a month. No state changes it.
  assert.deepEqual(says(p, 'income'), ['$4,658 a month', 'Same', 'Same']);
  // Spending: 1,750 + 650 + 160 + 280 + 700 = 3,540. Planned: + 300 = 3,840. The Sim sits on top of Main with its
  // saved changes: 3,840 - 200 = 3,640.
  assert.deepEqual(says(p, 'spending'), ['$3,540 a month', '$3,840 a month', '$3,640 a month']);
  // Minimums: cards are 1% of the balance plus a month of interest (74 + 160.33, and 23 + 55.58), the student
  // loan 1.1% of $21,000 = 231. Together 543.92. Left: 4,658.33 - 3,540 - 543.92 = 574. Then - 300, then + 200.
  assert.deepEqual(says(p, 'gap'), ['$574', '$274', '$474']);
  const s = threeStates(p, 'gap', now);
  assert.match(s.how, /Planned: with what you saved ahead \(A car payment\), read for Jun 2027/);
  assert.match(s.how, /\+\$0 in and \+\$300 out a month/);
  assert.match(s.how, /Could be: Sim 1 \(Spend \$200 less a month\) on top, read for Jun 2027/);
  assert.equal(s.could.name, 'Sim 1');
  // Net worth: 1,800 + 900 - 7,400 - 2,300 - 21,000 = -28,000 today. Planned is read 12 months after the change
  // begins, and the how sentence gives the same month with nothing changed, so like is compared with like.
  const w = threeStates(p, 'worth', now);
  assert.equal(w.now.say, '-$28,000');
  assert.match(w.planned.say, / by Jun 2028$/);
  assert.match(w.how, /With nothing changed it would be -\$[\d,]+ by Jun 2028/);
});

test('retired: with nothing saved ahead and no Sim, the chips say so and repeat no number', () => {
  const p = plan('retired');
  for (const key of STATE_KEYS) {
    const s = threeStates(p, key, now);
    assert.equal(s.planned.say, 'No life changes saved', key);
    assert.equal(s.could.say, 'No Sim open', key);
    assert.ok(s.planned.none && s.could.none);
  }
  // Now is the number the five numbers show: $2,100 in - $2,500 out = $400 short, and the share taken from savings.
  assert.equal(threeStates(p, 'gap', now).now.say, '$400 short');
  assert.equal(threeStates(p, 'future', now).now.say, five(p, now).find(x => x.id === 'future').value);
});

test('home-buyer: a raise that has begun is read for today; a child is read for the month it starts', () => {
  const p = plan('home-buyer');
  // Pay: $4,100 every two weeks x 26 / 12 = $8,883. A new job paying $500 more a month, begun last month.
  p.stretches = [{ id: 'j', sim: 'job', x: { pay: 500, match: 0 }, start: '2026-11', title: 'A new job' }];
  assert.deepEqual(says(p, 'income'), ['$8,883 a month', '$9,383 a month', 'No Sim open']);
  assert.match(threeStates(p, 'income', now).how, /read for Dec 2026 \(\+\$500 in and \+\$0 out a month\)/);
  // A child from March 2027: care $800 for 5 years and $500 for 18. Spending 3,100 + 1,300 = 4,400, read for March.
  p.stretches.push({ id: 'k', sim: 'kid', x: { care: 800, cost: 500 }, start: '2027-03', title: 'A child' });
  assert.deepEqual(says(p, 'spending').slice(0, 2), ['$3,100 a month', '$4,400 a month']);
  // Left over: 8,883 - 3,100 = 5,783 (no debts). Planned: + 500 - 1,300 = 4,983.
  assert.deepEqual(says(p, 'gap').slice(0, 2), ['$5,783', '$4,983']);
  assert.match(threeStates(p, 'gap', now).how, /A new job, A child\), read for Mar 2027, the month the last change/);
});

test('a number that waits for a balance waits in all three states', () => {
  const p = plan('cards');
  p.stretches = [car];
  p.scen = [{ w: { earn: 300 }, stretches: [] }];
  p.accounts[0].bal = null; // checking has no amount yet: a blank is never zero
  for (const key of ['cushion', 'worth']) {
    const s = threeStates(p, key, now);
    assert.deepEqual([s.wait, s.now, s.planned, s.could], [true, null, null, null], key);
  }
  assert.equal(threeStates(p, 'spending', now).wait, false); // spending does not read a balance
  p.debts[0].bal = null;
  assert.equal(threeStates(p, 'debt', now).wait, true);
  assert.equal(threeStates(p, 'goal:nope', now).wait, true);
});

test('a goal: its monthly amount, and whether it still fits once the saved change is in', () => {
  const p = plan('single-parent');
  p.goals = [{ id: 'g1', kind: 'car', cost: 12000, when: 'y2' }];
  const base = threeStates(p, 'goal:g1', now);
  // The car in two years: 12,000 x 0.98771^2 = 11,706.82 (math/plan/rises.js), so $11,710. Money is free for it from month 3:
  // 11,710 / 21 = 557.62, to the next $10: $560.
  assert.match(base.now.say, /^\$560 a month by Dec 2028, fits$/);
  // Left over is $755. A saved change that takes $700 a month leaves $55 (and what the
  // debts free as they end), so the goal no longer fits and its date moves.
  p.stretches = [{ ...car, x: { how: 'monthly', amount: 700 } }];
  assert.match(threeStates(p, 'goal:g1', now).planned.say, /by [A-Z][a-z]{2} 20\d\d, later than Dec 2028$/);
});

test('every client, every number: with and without a life change and a Sim, nothing breaks or repeats', () => {
  for (const c of CLIENTS) {
    for (const full of [false, true]) {
      const p = structuredClone(c.plan);
      p.goals = [{ id: 'g1', kind: 'travel', cost: 3000, when: 'y1' }];
      if (full) {
        p.stretches = [car, { id: 'b', sim: 'break', x: { months: 6, back: 0 }, start: '2028-01', title: 'A break' }];
        p.scen = [null, { w: { spend: 100, stop: 60 }, stretches: [{ ...car, start: '2029-01', title: 'A move' }] }];
      }
      const t = three(p, now);
      for (const key of [...STATE_KEYS, 'goal:g1']) {
        const s = threeStates(p, key, now, t);
        assert.ok(s.how.length > 10 && !/undefined|NaN|null/.test(s.how), `${c.id} ${key}: ${s.how}`);
        if (s.wait) continue;
        for (const x of [s.now, s.planned, s.could]) assert.ok(x.say && !/undefined|NaN/.test(x.say), `${c.id} ${key}`);
        assert.notEqual(s.planned.say, s.now.say, `${c.id} ${key}: Planned repeats Now`);
        assert.notEqual(s.could.say, s.now.say, `${c.id} ${key}: Could be repeats Now`);
        assert.equal(s.planned.none ?? false, !full);
        if (full) assert.equal(s.could.name, 'Sim 2');
      }
    }
  }
});

// KRUG 1, 6, 9. Couple with kids: $3,300 and $2,200 every two weeks = $7,150 + $4,767 = $11,917 a month in, $7,400
// and $290 of minimums out, $4,227 left. A six-month break from Mar 2027 that stops the first pay only.
test('a break is named with its span on the chip, then the month after it; a one-time Sim spend reads Same', () => {
  const p = plan('couple-kids'),
    x = { months: 6, back: 0, who: 'me' };
  p.stretches = [{ id: 'b1', sim: 'break', title: 'A break from work', x, start: '2027-03' }];
  p.scen = [
    { w: {}, stretches: [{ id: 's9', sim: 'spend', x: { amount: 10000 }, start: '2027-01', title: 'A spend' }] },
  ];
  const span = 'during A break from work, Mar 2027 to Aug 2027',
    back = 'After it: the same as now',
    inc = threeStates(p, 'income', now),
    gap = threeStates(p, 'gap', now);
  // 11,917 - 7,150 = 4,767 comes in while the break lasts. 4,767 - 7,400 - 290 = -2,923.
  assert.deepEqual(inc.planned, { say: '$4,767 a month', when: span, then: back });
  assert.deepEqual(gap.planned, { say: '$2,923 short', when: span, then: back });
  // The break moves no spending, and a $10,000 purchase moves no monthly number: Same, never "$0".
  assert.equal(threeStates(p, 'spending', now).planned.say, 'Same');
  for (const k of ['income', 'spending', 'gap']) assert.equal(threeStates(p, k, now).could.say, 'Same', k);
  // The purchase does move net worth, and its chip carries the month it is read for.
  assert.match(threeStates(p, 'worth', now).could.say, /^\$[\d,]+ by Sep 2027$/);
  // The headline of the retirement number is the plan as saved; every other headline is today's.
  assert.equal(threeStates(p, 'future', now).shown, 'planned');
  assert.equal(inc.shown, 'now');
  assert.equal(threeStates(plan('cards'), 'future', now).shown, 'now'); // nothing saved ahead
});
