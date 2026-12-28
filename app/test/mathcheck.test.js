// SPDX-License-Identifier: AGPL-3.0-only
// The defects of the independent math check (docs/vision-1/MATH-CHECK.md), each with the checker's own repro and
// the answer worked by hand. M1 to M11 are its majors; "minor n" its minors. Every test here failed before its fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CLIENTS } from './clients.js';
import { threeStates } from '../js/math/plan/states.js';
import { typicalFill, typicalPay } from '../js/math/core/rough.js';
import { forecast, timeline } from '../js/math/plan/forecast.js';
import { spending, val } from '../js/math/core/picture.js';
import { lifeEvents, eventCost, map } from '../js/math/plan/map.js';
import { everyGoal, afterGoals, goalPlans } from '../js/math/plan/goalplans.js';
import { GOAL_SKILLS } from '../js/math/core/rules.js';
import { readings } from '../js/math/whatif/advice.js';
import { realFloor, trimRate } from '../js/math/plan/values.js';
import { retirement } from '../js/math/retire/retire.js';
import { afterWork } from '../js/math/retire/later.js';
import { factsOf } from '../js/math/retire/retireways.js';
import { requiredWithdrawal } from '../js/math/tax/taxview.js';
import { rmdAge } from '../js/math/tax/taxrules.js';
import { deck } from '../js/math/whatif/decks.js';
import { suggest } from '../js/math/plan/suggest.js';
import { realLife } from '../js/math/plan/heartbeat.js';
import { practice, meter } from '../js/math/retire/spendlearn.js';
import { money } from '../js/math/core/fmt.js';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8'),
  data = f => JSON.parse(read(`../data/${f}.json`)),
  NOW = new Date(2026, 11, 26, 12),
  plan = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  dollars = s => Number(s.replace(/[^\d-]/g, '').replace(/-$/, '')),
  HIST = data('history');

test('M1: a break from work is read while it is in force, and the sentence says the month', () => {
  // two-states: $2,950 x 26 / 12 = $6,391.67 in, $3,980 out, a $350 car payment. A 12-month break from Jan 2027.
  const p = plan('two-states');
  p.stretches = [{ id: 'b1', sim: 'break', title: 'A break', x: { months: 12, back: 0 }, start: '2027-01' }];
  const say = k => threeStates(p, k, NOW).planned.say;
  assert.equal(threeStates(p, 'income', NOW).now.say, '$6,392 a month');
  assert.equal(say('income'), '$0 a month');
  // 0 - 3,980 - 350 = 4,330 short a month.
  assert.equal(say('gap'), '$4,330 short');
  assert.equal(say('spending'), 'Same');
  assert.match(threeStates(p, 'gap', NOW).how, /\(A break\), read for Jan 2027, the month the last change has begun/);
  assert.match(threeStates(p, 'gap', NOW).how, /-\$6,392 in and \+\$0 out a month/);
  // A change that is over by the month the last one begins is no longer Planned, and the sentence says so.
  p.stretches.unshift({
    id: 'e1',
    sim: 'event',
    title: 'Help for a friend',
    x: { monthly: 500, months: 6 },
    start: '2026-06',
  });
  assert.equal(say('spending'), 'Same');
  assert.match(threeStates(p, 'spending', NOW).how, /Help for a friend, over by then, A break/);
});

test('M2: net worth is the same future month with and without the change, and Same when nothing differs', () => {
  const worth = x => {
    const p = plan('two-states');
    p.stretches = [{ id: 'e', sim: 'event', x, start: '2026-12', title: 'A change' }];
    return threeStates(p, 'worth', NOW);
  };
  // A change that does nothing: Same, where it used to show a later month's figure as if the change had made it.
  const none = worth({ once: 0, monthly: 0 });
  assert.equal(none.now.say, '$51,300');
  assert.equal(none.planned.say, 'Same');
  // $10,000 spent this month, read 12 months on (Dec 2027) beside the same month with nothing changed. By hand:
  // cash of $16,800 fills by $2,061.67 a month to the full emergency fund of $31,176 (36 / 5 = 7.2 months of
  // $4,330): 7 months without the change, 12 with it. Without it the last 5 months are invested and grow at
  // 1.07^(1/12): 2,061.67 x 5.0855 = 10,485, on top of 31,232 cash = 41,716. With it: 6,800 + 12 x 2,061.67 =
  // 31,540. So the change costs 41,716 - 31,540 = $10,176 a year on, not $0.
  const w = worth({ once: 10000 }),
    like = /With nothing changed it would be (-?\$[\d,]+) by Dec 2027/.exec(w.how);
  assert.match(w.planned.say, / by Dec 2027$/);
  const cost = dollars(like[1]) - dollars(w.planned.say.replace(/ by .*/, ''));
  assert.ok(Math.abs(cost - 10176) <= 30, String(cost));
  // A break that ends is read at its end: Jan 2028 for 12 months from Jan 2027.
  const p = plan('two-states');
  p.stretches = [{ id: 'b1', sim: 'break', title: 'A break', x: { months: 12, back: 0 }, start: '2027-01' }];
  assert.match(threeStates(p, 'worth', NOW).planned.say, / by Jan 2028$/);
});

const gig = { id: 't', kind: 'gig', amt: 1000, per: 'month', ends: 'm6' };
test('M3: income that ends never raises typical spending or the number, and stops in the forecast', () => {
  // cards, spending blank: take-home $4,658.33. Home 32% = 1,490.67, to the nearest $25 = 1,500; in all
  // 1,500 + 600 + 475 + 375 + 800 = $3,750. A $1,000 gig that ends in 6 months, with no answer to where it goes,
  // used to make it $4,500 and the retirement number $1,514,334.
  const bare = plan('cards');
  for (const k of ['spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun']) delete bare.a[k];
  const with1 = { ...structuredClone(bare), sources: [gig] },
    until = { ...structuredClone(bare), sources: [{ ...gig, ends: undefined, until: '2027-06' }] };
  assert.equal(spending(typicalFill(bare).q).v, 3750);
  assert.equal(spending(typicalFill(with1).q).v, 3750);
  assert.equal(spending(typicalFill(until).q).v, 3750, 'an end date alone makes it temporary');
  assert.equal(forecast(typicalFill(with1).q, NOW).fi, forecast(typicalFill(bare).q, NOW).fi);
  // In the forecast it comes in for 6 months and stops: work optional a month sooner (54.42 against 54.5), where
  // counting it for ever said 51.75.
  const p = plan('two-states'),
    q = { ...plan('two-states'), sources: [gig] };
  assert.deepEqual(
    timeline(q, NOW)
      .filter(e => e.income)
      .map(e => [e.from, e.income]),
    [[6, -1000]]
  );
  assert.equal(forecast(p, NOW).fiAge, 54.5);
  assert.ok(Math.abs(forecast(q, NOW).fiAge - 54.4167) < 0.001, String(forecast(q, NOW).fiAge));
});

test('M3 and minor 10: when temporary money is the only income, typical spending is not $0 and not the benefit', () => {
  // 30, gigs, no lasting pay, a $2,300 gig that ends. Typical take-home at 30 is $4,250 (BLS median for the age,
  // after tax): home 32% = 1,360 to the nearest $25 = 1,350; food 13% = 550; getting around 10% = 425; bills 8% =
  // 350; fun 17% = 725. $3,400 in all, the same whatever the gig pays.
  const p = {
    v: 1,
    a: { age: 30, work: 'gigs', works: ['gigs'], pay_every: 'month', pay_amt: 0, couple: 'no', sources_done: true },
    sources: [{ ...gig, amt: 2300, goes: 'debt' }],
  };
  assert.equal(typicalPay(30), 4250);
  const a = typicalFill(p).q.a;
  assert.deepEqual([a.spend_home, a.spend_food, a.spend_move, a.spend_bills, a.spend_fun], [1350, 550, 425, 350, 725]);
  p.sources[0].amt = 9000;
  assert.equal(spending(typicalFill(p).q).v, 3400);
  // Between jobs on unemployment that ends in 3 months (saved before the question existed): the same rule.
  assert.equal(spending(typicalFill(plan('between')).q).v, 2650);
});

test('M4 and minor 17: a goal after work stops leaves savings at its age, in the forecast and on the map', () => {
  // Retired, 78: $54,000 cash and $260,000 invested. $3,000 a month more from Jan 2027, and a $150,000 car in a
  // year (age 79). The car used to change nothing: the money lasted to Nov 2037 with it and without it.
  const p = plan('retired');
  p.stretches = [{ id: 'r1', sim: 'event', x: { once: 0, monthly: 3000 }, start: '2027-01' }];
  const q = structuredClone(p);
  q.goals = [{ id: 'big', kind: 'car', cost: 150000, when: 'y1' }];
  assert.equal(lifeEvents(p, NOW)[0].say, 'Your money lasts to about Nov 2037 (without it: past the years in view).');
  // The car at its date: 150,000 x 0.98771 = 148,156 (math/plan/rises.js), so $148,160.
  // By hand: after the car about 314,000 - 148,160 - 12 x 3,400 + growth = 137,000 is left at 79, and $3,400 a
  // month comes out: about 4 more years, so early 2032.
  assert.match(lifeEvents(q, NOW)[0].say, /^Your money lasts to about \w+ 203[12] /);
  // Two years on the two runs are apart by the car and a year of what it would have earned: between 148,160 (all
  // from cash) and 148,160 x 1.07 = 158,531 (all from investments).
  const apart = forecast(p, NOW).liquid[24] - forecast(q, NOW).liquid[24];
  assert.ok(apart >= 148160 && apart <= 158531.2, String(apart));
  // Minor 17. Still working: the freelancer (34) gets there at 73. A $30,000 trip at 70 (36 years on, of which 20 are
  // counted: 30,000 x 0.98927^20 = 30,000 x 0.80594 = 24,178, so $24,180) is paid at 70, from
  // savings, and the number for stopping at 73 no longer holds it (it used to hold it in full and never pay it).
  const f = plan('freelancer'),
    g = { ...plan('freelancer'), goals: [{ id: 'x', kind: 'travel', cost: 30000, when: 'age:70' }] },
    at71 = (71 - 34) * 12,
    [a, b] = [forecast(f, NOW), forecast(g, NOW)];
  assert.ok(a.fiAge > 70 && b.fiAge >= a.fiAge);
  assert.ok(a.liquid[at71] - b.liquid[at71] >= 24180, String(a.liquid[at71] - b.liquid[at71]));
  assert.equal(b.goals, 0);
  assert.equal(b.fi, a.fi);
});

test('M5: no skill lowers a goal that is not a purchase', () => {
  // A $2,000 health deductible in a year: 2,000 / 12 = 166.67, to the next $10 = $170. Two buying skills used to
  // make it $1,568 and $140 a month.
  const p = plan('two-states');
  p.skills = { 'deals-smart-buying:5': '2026-12-01', 'deals-smart-buying:7': '2026-12-01' };
  p.goals = [{ id: 'd', kind: 'other', cost: 2000, when: 'y1', name: 'your health deductible set aside' }];
  const g = everyGoal(p, NOW)[0];
  assert.deepEqual([g.price, g.monthly], [2000, 170]);
});

const game = vm.createContext({});
vm.runInContext(read('../../game/core/frameworks.js'), game);
const [RULES, order, heads] = JSON.parse(vm.runInContext('JSON.stringify([FW_UNLEARN, FW_ORDER, FW_STEP_HEAD])', game)),
  fw = { order, heads, translate: vm.runInContext('fwTranslate', game) },
  WHO = data('advice').rules,
  read4 = p => readings(p, RULES, WHO, fw, NOW, HIST),
  kindOf = (t, id) => t.rows.find(r => r.id === id).kind;

test('M6: a retired plan is read at "Make work optional" only when its money lasts on After work stops', () => {
  // Retired with nothing saved and nothing coming in: step 1 of its path, not the last stage.
  const none = plan('retired');
  Object.assign(none, { accounts: [], sources: [] });
  const t = read4(none);
  assert.equal(t.step, '1');
  assert.notEqual(kindOf(t, 'die-with-zero'), 'now');
  assert.notEqual(kindOf(t, 'frugal-is-freedom'), 'unlearn');
  // The same person with $20,000 invested and $400 a month coming out: 4,800 / 20,000 = 24% a year, which does not
  // last in every stretch of history. Read at the step the numbers give, with the reason in the sentence.
  const thin = plan('retired');
  thin.accounts = thin.accounts.map(x => (x.kind === 'checking' || x.kind === 'savings' ? x : { ...x, bal: 20000 }));
  const r = afterWork(thin, HIST, {}, NOW);
  assert.ok(r.lasted < r.runs);
  assert.notEqual(read4(thin).step, '9');
  assert.match(read4(thin).how, /does not last in every stretch of history/);
  // The retired client as saved lasts in all 136 stretches: the last stage.
  assert.equal(read4(plan('retired')).step, '9');
});

test('M7: every reason line is about the stage the rule was written for, never a fact the plan does not hold', () => {
  // no-income owes nothing: it was told "while you carry debt at 8% or more".
  const t = read4(plan('no-income')),
    why = id => t.rows.find(r => r.id === id).why;
  assert.equal(kindOf(t, 'give-when-rich'), 'now');
  assert.equal(
    why('give-when-rich'),
    'Your plan is at the stage this rule was written for: the steps up to paying off debt at 8% or more.'
  );
  assert.doesNotMatch(why('one-thousand-is-enough'), /debt is still there/);
  for (const c of CLIENTS)
    for (const r of read4(c.plan).rows)
      if (['now', 'passed', 'later'].includes(r.kind))
        assert.doesNotMatch(r.why, /you carry|runs short|still there|more saved than you/, `${c.id}: ${r.id}`);
  for (const [id, w] of Object.entries(WHO)) assert.ok(w.at && !/\byou\b|\byour\b/.test(w.at), id);
});

test('M8 and minor 9: the real floor waits for the spending by group, and the trim share stays in 0 to 100%', () => {
  // part-time gave one total ($1,000) and no groups: marking every group Could drop cannot say what would go.
  const p = plan('part-time');
  p.values = { groups: Object.fromEntries(['home', 'food', 'move', 'bills', 'fun'].map(k => [`spend_${k}`, 'drop'])) };
  const f = realFloor(p);
  assert.deepEqual([f.v, f.said, f.how], [null, true, 'Needs your spending by group first.']);
  // high-spender: a total of $9,000 and groups that add to $7,100. The $1,900 in no group is named.
  const h = plan('high-spender');
  h.values = { groups: { spend_fun: 'drop' } };
  assert.match(realFloor(h).how, /\$1,900 of it is in no group, so it stays as it is\./);
  // Minor 9: a hand-edited share of 5 is 100%, of -1 is 0%: the floor is never above spending.
  const t = plan('two-states');
  t.values = { trim: 5, groups: { spend_food: 'trim' } };
  assert.equal(trimRate(t), 1);
  assert.equal(realFloor(t).v, 3980 - 650);
  t.values.trim = -1;
  assert.deepEqual([trimRate(t), realFloor(t).v], [0, 3980]);
});

test('M9: the retirement number, the stress test and the engine use one year of spending', () => {
  // home-buyer: $3,100 a month now, plus $3,200 for the place of their own = 6,300 x 12 = $75,600 a year. The
  // stress test used $37,200 and started from $1,125,152 beside a retirement number of $2,085,152.
  // family-home: 31,800 a year, and $948,867 on both.
  for (const [id, year] of [
    ['home-buyer', 75600],
    ['family-home', 31800],
  ]) {
    const p = plan(id),
      r = afterWork(p, HIST, {}, NOW);
    assert.equal(r.spend, year, id);
    assert.equal(factsOf(p, {}, NOW).spend, year, id);
    assert.equal(r.start, retirement(p, NOW).fi, id);
  }
  assert.equal(Math.round(retirement(plan('home-buyer'), NOW).fi), 2085152);
});

test('M10 and minor 18: required withdrawals start by birth year, in the math and on the card', () => {
  // IRS Notice 2023-54 (SECURE 2.0): 73 for people born 1951 to 1959, 75 for 1960 or later.
  assert.deepEqual([1950, 1951, 1959, 1960, 1965].map(rmdAge), [72, 73, 73, 75, 75]);
  // Born 1953, 73 in 2026: $100,000 / 26.5 = $3,773.58. Born 1960, 73 in 2033: nothing yet. 75 in 2035: / 24.6.
  assert.ok(Math.abs(requiredWithdrawal(100000, 73, 2026).v - 3773.58) < 0.01);
  assert.equal(requiredWithdrawal(100000, 73, 2033).v, 0);
  assert.match(requiredWithdrawal(100000, 73, 2033).how, /before age 75, for someone born in 1960/);
  assert.ok(Math.abs(requiredWithdrawal(100000, 75, 2035).v - 100000 / 24.6) < 0.01);
  // The card: by birth year, with the person's own age (born 1965: 75), and both IRS topics.
  const p = plan('near-retired');
  p.a.age = new Date().getFullYear() - 1965;
  const d = data('decks').decks.find(x => x.id === 'spend'),
    card = deck(p, d, { questions: [] }).cards.find(c => c.id === 'ages');
  assert.match(
    card.text,
    /72 for people born before 1951, 73 for people born 1951 to 1959, 75 for people born 1960 or later\. For you that is age 75\./
  );
  assert.match(card.text, /Topic 557 \(IRAs\) and Topic 558/);
  assert.doesNotMatch(card.text, /From 73/);
});

test('M11: a plan that is short each month is offered the lowest costs, with what each needs a month', () => {
  // negative is $1,518 short a month. It was offered $3,000, $1,000 and $5,000, each "moves nothing".
  const s = suggest(plan('negative'), data('suggest').rows, NOW);
  assert.deepEqual(
    s.list.map(r => [r.id, r.cost]),
    [
      ['weekend', 800],
      ['papers', 1000],
      ['visit', 2000],
    ]
  );
  // 800 / 12 = 66.67, to the next $10: $70 a month.
  assert.equal(
    s.list[0].moves.say,
    'This would not fit yet: it needs $70 a month until Dec 2027. Nothing is free for it yet, so it has no date.'
  );
  for (const c of CLIENTS)
    for (const r of suggest(c.plan, data('suggest').rows, NOW).list) {
      const trial = { ...c.plan, goals: [...(c.plan.goals ?? []), { id: 'trial', ...r.goal }] },
        g = goalPlans(trial, NOW).find(x => x.id === 'trial');
      if (g && !g.fits) assert.doesNotMatch(r.moves.say, /Moves nothing/, `${c.id}: ${r.id}`);
    }
  // The $5,000 fund to help a parent waits for step 5, like every other big cost in the file.
  assert.deepEqual(data('suggest').rows.find(r => r.id === 'parent').if.step, [5, 10]);
});

test('minors 1 to 3: an empty plan, a Sim that takes pay away, and the rough mark', () => {
  assert.equal(threeStates({}, 'gap', NOW).wait, true);
  const p = plan('two-states');
  p.scen = [{ w: { earn: -6391.67 }, stretches: [] }];
  const s = threeStates(p, 'income', NOW);
  assert.equal(s.could.say, '$0 a month');
  assert.match(s.how, /Earn \$6,392 less a month/);
  assert.equal(money(-0.004), '$0');
  // Debts not answered yet: 6,391.67 - 3,980 = $2,412 stands before debt payments, and says so in every state.
  const q = plan('two-states');
  q.debts = [];
  delete q.a.debts_done;
  assert.equal(threeStates(q, 'gap', NOW).now.say, '$2,412 (rough, before debt payments)');
});

test('minors 4 to 8: answers that are not numbers, months and dates that are not real', () => {
  const p = plan('two-states');
  // A change that ends before it starts costs its one-time amount only: $3,000, not 3,000 - 6 x 400.
  assert.equal(eventCost(p, { sim: 'event', x: { once: 3000, monthly: 400, months: -6 } }), 3000);
  // A repeat that is no number is once; a repeat of 1,000 years stops at the age the plan runs to (95).
  p.goals = [
    { id: 'a', kind: 'travel', cost: 5000, when: 'age:80', repeat: 'x' },
    { id: 'b', kind: 'travel', cost: 5000, when: 'age:80', repeat: 1000 },
  ];
  assert.deepEqual(
    afterGoals(p).map(g => g.years),
    [1, 15]
  );
  // A start that is no month counts as now.
  p.stretches = [{ id: 's', sim: 'event', x: { once: 1000 }, start: 'soon' }];
  assert.equal(lifeEvents(p, NOW)[0].m, 0);
  assert.doesNotMatch(JSON.stringify(map(p, NOW)), /NaN/);
  // NaN typed as an answer is a blank, and a withdrawal rate of 0 falls back to the plan's 4%.
  assert.equal(val({ a: { age: NaN } }, 'age'), null);
  const z = plan('two-states');
  z.assume = { withdrawal: 0 };
  assert.equal(retirement(z, NOW).fi, retirement(plan('two-states'), NOW).fi);
  // A goal dated at an age already passed says so where its date shows.
  const late = plan('two-states');
  late.goals = [{ id: 'g', kind: 'car', cost: 9000, when: 'age:20' }];
  assert.equal(goalPlans(late, NOW)[0].by, 'Dec 2027 (the age you picked has passed: counted within a year)');
});

test('minors 11, 14 and 16, and the two sources that were not the source', () => {
  // home-buyer: a $150,000 home, in a year 150,000 x 1.01638 = 152,456.86 (math/plan/rises.js), so $152,460, with $100,000
  // from family: $52,460 leaves the plan.
  const beat = realLife(plan('home-buyer'), data('heartbeat').bumps, NOW).beats.find(b => b.kind === 'spend');
  assert.equal(beat.text, '$52,460 leaves at once');
  // A refund larger than the month's spending, and a log line that is no number: 0%, never -36% or NaN%.
  for (const amt of [-250, NaN]) {
    const p = plan('near-retired');
    p.flows = [{ id: 'f', from: 'a1', to: 'out', amt, at: '2026-12-10', g: 'spend_fun' }];
    const m = meter(p, NOW);
    assert.deepEqual([m.share, m.spent], ['0%', '$0'], String(amt));
  }
  // 9% of $400,000 is $36,000.
  const first = data('suggest').rows.find(r => r.id === 'firsthome');
  assert.equal(first.cost, 0.09 * 400000);
  assert.match(first.source, /median of 9%, here on a home of about \$400,000/);
  // The practice cap is SLAM's own guess: Guyton and Klinger's 10% is about a year of withdrawals.
  assert.match(practice(plan('near-retired')).math, /That cap is SLAM\u2019s own guess\./);
  const by = data('decks')
    .decks.find(x => x.id === 'spend')
    .cards.find(c => c.id === 'practice').by;
  assert.doesNotMatch(by, /Guyton/);
  // Comparing mortgage offers: SLAM's own guess, with no source named for a share of the price.
  for (const r of GOAL_SKILLS.home) assert.equal(r.source, 'SLAM\u2019s own guess');
});
