// SPDX-License-Identifier: AGPL-3.0-only
// Where two batches meet (SLAM-VISION-1 and beta, Dec 27 2026): one answer for one thing, asked once and counted once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isNeed, needKeys } from '../js/math/rules.js';
import { goalMoves } from '../js/math/goalmoves.js';
import { realLife } from '../js/math/heartbeat.js';
import { freeToSpend } from '../js/math/safe.js';
import { spending } from '../js/math/picture.js';
import { retirement } from '../js/math/retire.js';
import { CLIENTS } from './clients.js';
import { needsOf } from '../js/math/fi.js';
import { lifeMarks } from '../js/math/life.js';
import { runSim } from '../js/math/sims.js';
import { goalMonths, goalPlans } from '../js/math/goalplans.js';
import { afterWork } from '../js/math/later.js';
import { threeStates } from '../js/math/states.js';
import { afterLines } from '../js/math/stopwork.js';

const SIMS = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url), 'utf8')).sims;
const HISTORY = JSON.parse(readFileSync(new URL('../data/history.json', import.meta.url), 'utf8')),
  client = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
const NOW = new Date(2026, 11, 15, 12),
  plan = (a = {}, top = {}) => ({
    a: {
      ...{ age: 45, couple: 'no', work: 'job', works: ['job'], health: 'job', dependents: ['none'], filing: 'single' },
      ...{ pay_every: 'month', pay_amt: 6000, state: 'NY', retire_monthly: 500, match: 'none', retire_age: 65 },
      ...{ spend_home: 1500, spend_food: 600, spend_move: 300, spend_bills: 300, spend_fun: 300 },
      ...{ accounts_done: true, debts_done: true },
      ...a,
    },
    st: {},
    accounts: [
      { id: 'c', kind: 'hysa', bal: 30000 },
      { id: 'k', kind: 'k401', bal: 300000 },
    ],
    debts: [],
    ...top,
  });

test('Fixed or Could drop on What matters is the need or want on the budget card, until a tap there says otherwise', () => {
  const p = plan({}, { values: { groups: { spend_fun: 'fixed', spend_move: 'drop', spend_food: 'trim' } } });
  // Needs: 1,500 home + 600 food (could trim is still a need) + 300 bills + 300 fun = 2,700.
  assert.deepEqual(needKeys(p), ['spend_home', 'spend_food', 'spend_bills', 'spend_fun']);
  assert.equal(needsOf(p), 2700);
  assert.equal(isNeed({ ...p, needs: { spend_fun: 'want' } }, 'spend_fun'), false);
  assert.equal(needsOf(plan()), 2700, 'nothing said: home, food, getting around and bills');
});

test('a break on the timeline costs what the simulator says, with a partner\u2019s pay still coming in', () => {
  const two = { couple: 'yes', p_age: 45, p_work: 'job', p_pay_every: 'month', p_pay_amt: 2000 },
    s = (x, q = plan(two)) => ({
      ...q,
      stretches: [{ id: 's', sim: 'break', title: 'A break', x, start: '2027-03' }],
    });
  // $3,000 goes out. The partner's $2,000 keeps coming: $1,000 a month x 6 = $6,000. Both stopped: $18,000.
  const [mine] = lifeMarks(s({ months: 6, back: 0, who: 'me' }), NOW),
    [both] = lifeMarks(s({ months: 6, back: 0, who: 'both' }), NOW);
  assert.match(mine.note, /costs about \$6,000, with the \$2,000 a month of the other pay still coming in/);
  assert.match(both.note, /costs about \$18,000, with no pay coming in/);
  const sim = runSim(
    plan(two),
    SIMS.find(x => x.id === 'break'),
    { months: 6, back: 0, who: 'me' },
    NOW
  );
  assert.ok(sim.rows.flat().includes('$6,000'), JSON.stringify(sim.rows));
});

test('the goal calendar pays the price with your skills and the way you picked, not the full price', () => {
  const p = plan({}, { goals: [{ id: 'g', kind: 'other', cost: 12000, when: 'y1' }], life: { ways: { g: 'lean' } } }),
    all = goalMonths(p, NOW).pages.flat();
  assert.equal(goalPlans(p, NOW)[0].price, 9000);
  assert.equal(all.reduce((t, r) => t + r.total, 0) + goalPlans(p, NOW)[0].mine, 9000);
  assert.match(all.at(-1).what, /\$9,000 is due/);
});

test('a goal in the first year after work stops is in the tax of that year on both pages', () => {
  const flat = { first: 1900, stocks: Array(140).fill(0.05), bonds: Array(140).fill(0.02) },
    p = plan(
      { age: 60, retire_age: 61 },
      { goals: [{ id: 'g', kind: 'travel', cost: 20000, when: 'age:61', repeat: 5 }] }
    ),
    tax = q => {
      const how = afterLines(q, NOW).find(r => r.id === 'truefi').how,
        m = /first year after work stops, at (\d+), is taxed about \$([\d,]+)/.exec(how);
      return { stop: Number(m[1]), v: Number(m[2].replace(/,/g, '')) };
    };
  for (const q of [p, plan({ age: 60, retire_age: 61 })]) {
    const t = tax(q),
      r = afterWork(q, flat, { stop: t.stop }, NOW);
    assert.ok(Math.abs(r.taxFirst - t.v) <= 1, `${r.taxFirst} and ${t.v} at ${t.stop}`);
  }
});

test('a break that starts after a goal is due leaves that goal as it is; one before the date is named', () => {
  const p = start =>
      plan(
        {},
        {
          goals: [{ id: 'g', kind: 'other', cost: 4000, when: 'y1' }],
          stretches: [{ id: 's', sim: 'break', title: 'A break', x: { months: 3, back: 0, who: 'me' }, start }],
        }
      ),
    say = start => threeStates(p(start), 'goal:g', NOW).planned;
  assert.deepEqual(say('2028-03'), { say: 'Same', same: true });
  assert.equal(say('2027-06').when, 'with A break');
  assert.match(say('2027-06').say, /, fits$|, later than Dec 2027$/);
});

// By hand, from each one's answers (data/clients). family-home, 23: $1,350 a month goes out, $200 of it for home. A
// place of their own is $1,500, so $1,300 more: $2,650 x 12 = $31,800 a year, / 4% = $795,000. Health is $513 a month
// from 65: $6,155 / 4% = $153,867. Together $948,867. home-buyer, 27: $3,100 + ($3,600 - $400) = $6,300 x 12 = $75,600,
// / 4% = $1,890,000, plus $195,152 for health = $2,085,152.
test('someone about to move out: After work stops starts from the retirement number, with their own rent in it', () => {
  for (const [id, spend, start] of [
    ['family-home', 31800, 948867],
    ['home-buyer', 75600, 2085152],
  ]) {
    const p = client(id),
      r = afterWork(p, HISTORY, {}, NOW);
    assert.deepEqual([r.spend, Math.round(r.start)], [spend, start], id);
    assert.equal(Math.round(retirement(p, NOW).fi), start, `${id}: one number on every page`);
  }
  // Social Security is $40,615 a year for home-buyer. It pays all of $37,200 (the rent left out) and only 54% of
  // $75,600, which is why fewer starts last with the rent in. Count none of it and the same plan lasts less often.
  const p = client('home-buyer'),
    lasted = scene => afterWork(p, HISTORY, { scene }, NOW).lasted;
  assert.deepEqual([lasted('full'), lasted('none')], [99, 85]);
});

test('about to move out: the needs that spending never eases below hold the rent too', () => {
  // home-buyer: 400 + 700 + 450 + 350 = 1,900 now, + 3,200 more rent = 5,100 of 6,300 = 81%.
  const p = client('home-buyer');
  assert.equal(needsOf(p), 5100);
  assert.equal(Math.round(afterWork(p, HISTORY, {}, NOW).floor * 100), 81);
});

// retired, 78: $2,100 comes in, $2,500 goes out ($400 of it fun), $260,000 invested. 4% / 12 = $866.67. Spending
// 2,100 needs and bills + 866.67 = 2,966.67, which is what comes in plus that $866.67. retired-couple: $5,550 in,
// $4,500 out ($1,100 fun), $810,000: 1,100 + 2,700 = $3,800; 3,400 + 3,800 = 7,200, under 5,550 + 2,700 = 8,250.
test('retired: spending all of the safe amount stays inside income plus the plan\u2019s rate, and lasts in every stretch', () => {
  for (const [id, safe, comes, pays] of [
    ['retired', 866.67, 2100, 866.67],
    ['retired-couple', 3800, 5550, 2700],
  ]) {
    const p = client(id);
    assert.ok(Math.abs(freeToSpend(p).v - safe) < 0.01, id);
    const other = spending(p).v - p.a.spend_fun;
    p.a.spend_fun = safe;
    assert.ok(other + safe <= comes + pays + 0.01, id);
    const r = afterWork(p, HISTORY, {}, NOW);
    assert.equal(r.lasted, r.runs, id);
  }
});

test('retired: income tax on what comes out, and savings held for a goal ahead, are not safe to spend', () => {
  const p = client('retired');
  assert.match(freeToSpend(p).how, /Income tax on it is not taken off until filing status and state are in/);
  // Single, 78, no state income tax. Of 25,200 a year 1,050 is over the 24,150 of deductions (16,100 + 2,050 + 6,000):
  // $105. With 10,400 from the IRA, 11,450: $1,145. So $1,040 a year, $86.67 a month: 866.67 - 86.67 = $780.
  Object.assign(p.a, { filing: 'single', state: 'FL' });
  assert.ok(Math.abs(freeToSpend(p).v - 780) < 0.5, String(freeToSpend(p).v));
  // A $60,000 trip this year is spoken for: (260,000 - 60,000) x 4% / 12 = $666.67 before tax.
  const q = client('retired');
  q.goals = [{ id: 'g', kind: 'travel', cost: 60000, when: 'age:78' }];
  assert.ok(Math.abs(freeToSpend(q).v - 666.67) < 0.01, `${freeToSpend(q).v}: ${freeToSpend(q).how}`);
});

test('a goal says what it moves in a few words, and the life line can say what leaves on the goal\u2019s own line', () => {
  const p = plan({ retire_monthly: 1500 }, { goals: [{ id: 'g', kind: 'car', cost: 20000, when: 'y3' }] }),
    m = goalMoves(p, 'g', NOW);
  assert.match(m.short, /^(does not fit yet|work optional .+ (later|sooner)|retirement number .+|moves no date)/);
  const b = realLife(p, [], NOW).beats.find(x => x.kind === 'spend');
  // At its date: 20,000 x 0.98771^3 = 19,271.54 (math/rises.js), so $19,270.
  assert.deepEqual([b.id, b.text, b.when], ['g', '$19,270 leaves at once', 'Dec 2029']);
});
