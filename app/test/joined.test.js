// SPDX-License-Identifier: AGPL-3.0-only
// Where two batches meet (SLAM-VISION-1 and beta, Dec 27 2026): one answer for one thing, asked once and counted once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isNeed, needKeys } from '../js/math/rules.js';
import { needsOf } from '../js/math/fi.js';
import { lifeMarks } from '../js/math/life.js';
import { runSim } from '../js/math/sims.js';
import { goalMonths, goalPlans } from '../js/math/goalplans.js';
import { afterWork } from '../js/math/later.js';
import { threeStates } from '../js/math/states.js';
import { afterLines } from '../js/math/stopwork.js';

const SIMS = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url), 'utf8')).sims;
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
  assert.match(say('2027-06').when, /^during A break, Jun 2027/);
});
