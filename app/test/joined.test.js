// SPDX-License-Identifier: AGPL-3.0-only
// Where two batches meet (SLAM-VISION-1 and beta, Dec 27 2026): one answer for one thing, asked once and counted once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isNeed, needKeys } from '../js/math/core/rules.js';
import { goalMoves } from '../js/math/plan/goalmoves.js';
import { realLife } from '../js/math/plan/heartbeat.js';
import { freeToSpend } from '../js/math/today/safe.js';
import { spending, netWorth } from '../js/math/core/picture.js';
import { retirement } from '../js/math/retire/retire.js';
import { CLIENTS } from './clients.js';
import { needsOf } from '../js/math/retire/fi.js';
import { lifeMarks, milestones } from '../js/math/plan/life.js';
import { sideBySide } from '../js/math/people/live.js';
import { five, partGraph, PARTS } from '../js/math/today/five.js';
import { growth, debtDates, keyDates } from '../js/math/plan/outlook.js';
import { onePage } from '../js/math/plan/onepage.js';
import { comesSay } from '../js/math/core/waits.js';
import { runSim } from '../js/math/whatif/sims.js';
import { goalMonths, goalPlans } from '../js/math/plan/goalplans.js';
import { afterWork } from '../js/math/retire/later.js';
import { threeStates, STATE_KEYS } from '../js/math/plan/states.js';
import { map } from '../js/math/plan/map.js';
import { suggest } from '../js/math/plan/suggest.js';
import { allDone } from '../js/math/today/today.js';
import { money } from '../js/math/core/fmt.js';
import { afterLines } from '../js/math/retire/stopwork.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8')),
  SIMS = read('sims').sims,
  DATA = read('questions'),
  AGENT = read('suggest').rows;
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
  // Single, 78, no state income tax. 25,200 a year is Social Security: half of it and 10,400 from the IRA is 23,000, under
  // the 25,000 where any of it starts to be taxed. 10,400 is under the 24,150 of deductions. No tax: $866.67.
  // A case where tax does come off is in moneyin.test.js.
  Object.assign(p.a, { filing: 'single', state: 'FL' });
  assert.ok(Math.abs(freeToSpend(p).v - 866.67) < 0.01, String(freeToSpend(p).v));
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
  // At its date: 20,000 x 0.98771^3 = 19,271.54 (math/plan/rises.js), so $19,270.
  assert.deepEqual([b.id, b.text, b.when], ['g', '$19,270 leaves at once', 'Dec 2029']);
});

// Fix round 5 (Dec 27 2026) on the screens only this version has. The couple of 68 has $5,550 in and $4,500 out.
test('income covers a retired couple: the map says what Steps says, and a step that does not apply names no amount', () => {
  const p = client('retired-couple'),
    m = map(p, NOW, DATA),
    steps = m.sections.flatMap(s => s.steps);
  assert.equal(m.line, 'Every step is done. What comes in covers what goes out, with $1,050 a month left over.');
  assert.equal(m.line, allDone(p, NOW));
  for (const id of ['match', 'invest', 'quiet', 'coast']) {
    const s = steps.find(x => x.id === id);
    assert.deepEqual([s.state, s.have, s.need, s.share, s.figure, s.how], ['skip', null, null, null, null, ''], id);
    assert.deepEqual(s.numbers, [{ label: 'When', value: 'Doesn\u2019t apply' }], id);
  }
  // The three states and the travel agent: what comes out of savings, never an age to get to.
  assert.equal(threeStates(p, 'future', NOW).now.say, 'Nothing');
  const said = JSON.stringify([m, STATE_KEYS.map(k => threeStates(p, k, NOW).now), suggest(p, AGENT, NOW).list]);
  assert.doesNotMatch(said, /[Ww]ork (is |becomes )?optional (around|at|by)|Work optional: age/);
});

// A renter of 27 who never said what goes to retirement: a blank, so the step says that, and not $0.
test('what goes to retirement was never given: the step on the map says so', () => {
  const p = { v: 1, st: {}, done: {}, log: [], debts: [], accounts: [{ id: 'c', kind: 'checking', bal: 1800 }] };
  p.a = { age: 27, work: 'job', pay_every: 'two_weeks', pay_amt: 1900, spend_total: 2700, debts_done: true };
  const step = q =>
      map(q, NOW, DATA)
        .sections.flatMap(s => s.steps)
        .find(s => s.id === 'invest'),
    need = money(retirement(p, NOW).need);
  assert.equal(step(p).figure, `Not counted yet, of ${need} a month`);
  assert.equal(step(p).share, null);
  assert.equal(
    step({ ...p, a: { ...p.a, retire_monthly: 0 } }).figure,
    `$0 of ${need} a month`,
    'a real nothing is $0'
  );
});

// A card client of 28 with a gig line and no amount on it: what it brings in is not known, so no screen gives a date.
test('an income line with no amount: Goals and life, Charts, What if and the states give no date, and say why', () => {
  const p = client('cards');
  p.sources = [...(p.sources ?? []), { id: 'x1', kind: 'gig' }];
  const said = JSON.stringify([
    milestones(p, NOW),
    STATE_KEYS.map(k => threeStates(p, k, NOW).now),
    sideBySide(p, p, NOW),
    PARTS.map(x => partGraph(p, x, NOW)?.line),
    five(p, NOW).map(x => x.sub),
    debtDates(p, NOW),
  ]);
  assert.doesNotMatch(said, /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) 20|optional around|not known yet/);
  assert.ok(milestones(p, NOW).every(m => m.can == null && m.canText === 'Needs 1 amount'));
  assert.equal(growth(p, NOW).say, 'The age work becomes optional needs 1 amount: 1 income line has no amount yet.');
  assert.equal(threeStates(p, 'debt', NOW).now.say, 'Needs 1 amount');
  assert.match(suggest(p, AGENT, NOW).how, /your place on it needs 1 amount first/);
  // Net worth is known today, and only today. The amount goes in: the dates are back.
  const worth = q => sideBySide(q, q, NOW).filter(r => /^Net worth/.test(r.label));
  assert.deepEqual(
    worth(p).map(r => r.real),
    [money(netWorth(p).v), ...Array(3).fill('Needs 1 amount')]
  );
  p.sources.at(-1).amt = 100;
  assert.ok(milestones(p, NOW).every(m => m.canText !== 'Needs 1 amount'));
  assert.ok(growth(p, NOW).planAge > 28);
});

// The retired couple with one blank line of Social Security. $75,000 of cash over $4,500 a month out is 16.7 months.
test('a blank line of Social Security: no page counts it as nothing coming in, and cash is still measured', () => {
  const p = client('retired-couple');
  p.sources = [{ id: 'x1', kind: 'life' }];
  const page = onePage(p, NOW),
    tile = page.top.find(x => x.label === 'Emergency fund'),
    guard = afterLines(p, NOW).find(x => x.id === 'guard');
  assert.equal(page.line, '1 income line has no amount yet, so what is left and the dates wait for it.');
  assert.equal(tile.value, '16.7 months');
  assert.equal(five(p, NOW).find(x => x.id === 'cushion').value, tile.value, 'the five numbers and the one-page plan');
  // The fund is in place, so it is not a date ahead that waits.
  assert.ok(!keyDates(p, NOW).some(d => ['littlee', 'bige'].includes(d.id)));
  assert.deepEqual([guard.value, guard.how], ['needs 1 amount', '1 income line has no amount yet.']);
  assert.equal(comesSay(p, 0), 'what comes in not counted yet (1 income line has no amount yet)');
  p.sources[0].amt = 5550;
  assert.equal(comesSay(p, 66600), '$66,600 a year coming in');
  assert.equal(afterLines(p, NOW).find(x => x.id === 'guard').value, 'Nothing comes out of savings now');
});
