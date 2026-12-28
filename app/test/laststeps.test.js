// SPDX-License-Identifier: AGPL-3.0-only
// The last steps of the road. "Any job will do" and "Saving can stop" are amounts that go up each year, so every screen
// shows the amount as it stands on its own day, with that day. The two stand in the order this plan reaches them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIENTS } from './clients.js';
import { retirement } from '../js/math/retire/retire.js';
import { forecast } from '../js/math/plan/forecast.js';
import { path, beside } from '../js/math/today/path.js';
import { pathView } from '../js/math/today/today.js';
import { milestones } from '../js/math/plan/life.js';
import { map, topLayer } from '../js/math/plan/map.js';
import { shareView } from '../js/math/people/together.js';
import { ratios } from '../js/math/plan/ratios.js';
import { notCounted, gapFirst } from '../js/math/core/waits.js';
import { isRetired, settleIncome } from '../js/math/core/income.js';
import { stopAges } from '../js/math/retire/fi.js';
import { onePage } from '../js/math/plan/onepage.js';
import { money } from '../js/math/core/fmt.js';

const NOW = new Date('2026-12-27T12:00:00'),
  near = (a, b, d = 0.5) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`),
  by = (list, id) => list.find(s => s.id === id),
  onMap = p => map(p, NOW).sections.flatMap(s => s.steps);

// 27, one job, $1,900 every two weeks, $2,700 a month out, a card and a student loan, $1,800 in savings, a $3,094 trip in
// two years, and work optional at 60.
const starter = () => ({
  v: 1,
  a: {
    ...{ age: 27, works: ['job'], work: 'job', couple: 'no', pay_every: 'two_weeks', pay_amt: 1900, spend_total: 2700 },
    ...{ accounts_done: true, match: 'unsure', retire_age: 60, health: 'job', behind: 'no', cover: 'm1' },
  },
  st: {},
  debts: [
    { id: 'card', kind: 'card', bal: 5000, rate: 0.25, promo: false, st: {} },
    { id: 'loan', kind: 'student', bal: 25000, rate: 0.06, promo: false, st: {} },
  ],
  accounts: [{ id: 'save', kind: 'savings', bal: 1800, st: {} }],
  sources: [],
  goals: [{ id: 'trip', kind: 'travel', cost: 3094, when: 'y2' }],
  done: {},
  log: [],
});

test('client by hand, month by month: the amount on the day the plan has it, beside that day', () => {
  // $1,900 x 26 / 12 = $4,116.67 a month comes in. $2,700 goes out, the card takes $154.17 and the loan $275, so
  // $987.50 is left.
  //   Months 0 to 4: the card is paid off. Its $154.17 then joins in: $1,141.67 a month.
  //   The trip costs $3,094 today and 3,094 x (1.0142 / 1.0252)^2 = $3,030 in two years (math/plan/rises.js): 19 months, so $160.
  //   Months 5 to 20: $160 a month to the trip and $981.67 to the emergency fund. $1,800 + 16 x $981.67 = $17,506.67,
  //   past the $16,897.50 it needs.
  //   From month 21 the rest is invested: $981.67 twice, $991.67 the month the trip is done (its last $150), then $1,141.67 a month,
  //   growing 7% a year, 1.07^(1/12) = 1.005654 a month.
  const G = 1.07 ** (1 / 12),
    have = [0];
  for (let m = 0; m < 121; m += 1) {
    const put = m < 21 ? 0 : m < 23 ? 11850 / 12 + 1850 / 12 - 160 : m === 23 ? 13700 / 12 - 150 : 13700 / 12;
    have.push((have[m] + put) * G);
  }
  const p = starter(),
    fc = forecast(p, NOW),
    r = retirement(p, NOW);
  have.forEach((v, m) => near(fc.inv[m], v, 0.01));
  assert.deepEqual(
    [22, 24, 60, 81, 115].map(m => Math.round(have[m])),
    [987, 2988, 49358, 81086, 141127]
  );

  // Any job will do, by 60: the number for stopping at 60 is $1,003,406. Today, 33 years to go: 1.07^33 = 9.32534, and
  // $7,500 a year grows to $7,500 x 8.32534 / 0.07 = $892,001. ($1,003,406 - $892,001) / 9.32534 = $11,947.
  // Month 80 (33.67, 26.33 years to go): 1.07^26.33 = 5.93984, $7,500 a year is $529,268, so it takes $79,823. The plan
  // has $79,488: not yet. Month 81 (33.75, 26.25 years): 1.07^26.25 = 5.90643, $525,689, so $80,881. It has $81,086.
  near(r.fiStop, 1003406);
  near(r.quiet, 11947);
  near(have[80], 79488);
  assert.ok(have[80] < 79823);
  assert.equal(r.quietBy.m, 81);
  near(r.quietBy.v, 80881);
  near(r.quietBy.have, 81086);
  // Saving can stop, at 65: $963,867. Today, 38 years to go: / 1.07^38 (13.07927) = $73,694. Month 114 (28.5 years):
  // / 6.87761 = $140,146, and the plan has $139,192: not yet. Month 115 (36.58, 28.42 years): / 6.83894 = $140,938. It
  // has $141,127.
  near(r.coastFi, 963867);
  near(r.coast, 73694);
  near(have[114], 139192);
  assert.equal(r.coastBy.m, 115);
  near(r.coastBy.v, 140938);

  // One pair, on every screen that shows one. 81 months from December 2026 is September 2033; 115 is July 2036.
  const pairs = [
    ['quiet', '$80,881', 'about age 34', 'Sep 2033'],
    ['coast', '$140,938', 'about age 37', 'Jul 2036'],
  ];
  const sure = { ...p, st: Object.fromEntries(Object.keys(p.a).map(k => [k, 'exact'])) },
    exact = { bal: 'exact', rate: 'exact', min: 'exact' };
  for (const list of [sure.debts, sure.accounts]) for (const x of list) x.st = exact;
  for (const [id, amount, age, month] of pairs) {
    const step = by(pathView(p, NOW), id),
      m = by(milestones(sure, NOW), id),
      row = by(onMap(p), id);
    assert.match(step.act, new RegExp(`^Invest \\${amount}, so `));
    assert.deepEqual([step.figure, step.whenText], [`$0 of ${amount}`, age]);
    assert.equal(m.label, step.act);
    assert.equal(m.canText, month);
    assert.deepEqual(row.numbers, [
      { label: 'So far', value: '$0' },
      { label: 'Target', value: amount },
      { label: 'When', value: age },
    ]);
    assert.deepEqual([shareView(p, { amounts: true }, NOW).road.find(s => s.act === step.act)?.whenText], [age]);
    // In a sentence with no date beside it, the age is in the sentence.
    assert.match(by(path(p, NOW), id).said, new RegExp(`^Invest \\${amount} by ${age}, so `));
    // Its own sum is first in its fold: today's amount, and how it goes from there to the amount shown.
    assert.match(row.how, id === 'quiet' ? /^Any job will do: with \$11,947 invested today/ : /^Saving can stop: /);
    assert.match(
      row.how,
      new RegExp(`The amount goes up each year, .* it is \\${amount}\\. Your plan has \\$[\\d,]+ by then`)
    );
  }
  assert.match(by(onMap(p), 'coast').how, /Today that is \$963,867 \/ \(1 \+ 7%\) .* = \$73,694\./);
  assert.match(beside(p, NOW).sparks.line, /^Opens once saving can stop: \$140,938 invested, about age 37\./);
  assert.match(by(ratios(p, 'fire'), 'coast').target, /^100% = \$73,694 invested today$/);
});

test('every made-up client: the amount shown is what that day takes, and no amount stands beside no day', () => {
  let dated = 0;
  for (const { id, plan: p } of CLIENTS) {
    if (isRetired(p) || notCounted(p).n) continue;
    const r = retirement(p, NOW),
      fc = forecast(p, NOW),
      years = (end, m) => Math.max(0, end - p.a.age - m / 12),
      yearly = 7500 * (p.a.couple === 'yes' ? 2 : 1) + ((p.a.match_amt ?? 0) + (p.a.p_match_amt ?? 0)) * 12,
      // The two sums, written out again here.
      needs = {
        coast: m => r.coastFi / 1.07 ** years(65, m),
        quiet: m => {
          const g = 1.07 ** years(r.stop, m);
          return Math.max(yearly, (r.fiStop - (yearly * (g - 1)) / 0.07) / g);
        },
      };
    for (const k of ['quiet', 'coast']) {
      const step = by(pathView(p, NOW), k),
        day = r[`${k}By`];
      if (!day) {
        assert.doesNotMatch(step.act, /\$/, `${id} ${k}`);
        if (step.state !== 'done') assert.equal(by(onMap(p), k).numbers[1].label, 'Enough today', `${id} ${k}`);
        continue;
      }
      dated += 1;
      assert.ok(day.fi ? day.v === fc.fi : Math.abs(needs[k](day.m) - day.v) < 1e-6, `${id} ${k}`);
      if (day.m && !day.fi)
        assert.ok(fc.inv[day.m - 1] < needs[k](day.m - 1), `${id} ${k}: a month sooner is too soon`);
      assert.ok(day.have >= day.v && (fc.fiAt == null || day.m <= fc.fiAt), `${id} ${k}`);
      assert.ok(step.act.includes(money(day.v)), `${id} ${k}`);
      if (step.state !== 'done')
        assert.equal(step.whenText, `about age ${Math.round(p.a.age + day.m / 12)}`, `${id} ${k}`);
    }
    if (gapFirst(p, NOW)) assert.deepEqual([r.quietBy, r.coastBy], [null, null], id);
  }
  assert.ok(dated > 25, `${dated} dated`);
});

test('steps 7 and 8 stand in the order this plan reaches them, each with what it needs', () => {
  // Single, 31, $2,900 a month out, $15,000 invested. Saving can stop: the number for 65 is $870,000 + $153,867 =
  // $1,023,867, / 1.07^34 = $102,611 today, whatever age is wanted.
  // Wanting 65, any job will do is ($1,023,867 - $7,500 x 8.97811 / 0.07) / 9.97811 = $6,206, so one full year of the
  // Roth IRA, $7,500: already there. Step 7, then 8.
  // Wanting 45, the number is $1,051,366, with your own cover from 45. 1.07^14 = 2.57853: ($1,051,366 - $7,500 x
  // 1.57853 / 0.07) / 2.57853 = $342,147 today. Saving can stop comes first, so it is step 7.
  const at = age => ({
    ...starter(),
    a: {
      ...{ age: 31, works: ['job'], work: 'job', couple: 'no', pay_every: 'month', pay_amt: 5000, spend_total: 2900 },
      ...{ accounts_done: true, match: 'none', retire_age: age, health: 'job', state: 'NY' },
    },
    debts: [],
    goals: [],
    accounts: [
      { id: 'save', kind: 'savings', bal: 20000, st: {} },
      { id: 'k', kind: 'k401', bal: 15000, st: {} },
    ],
  });
  const two = p => onMap(p).slice(6, 8);
  near(retirement(at(65), NOW).coast, 102611);
  near(retirement(at(65), NOW).quiet, 7500);
  near(retirement(at(45), NOW).fiStop, 1051366);
  near(retirement(at(45), NOW).quiet, 342147);
  assert.deepEqual(
    two(at(65)).map(s => [s.no, s.id, s.name, s.sub, s.needs]),
    [
      [7, 'quiet', 'Quiet Quitting FI', 'Any job will do', 'by 65, with a job that covers the bills and a Roth IRA'],
      [8, 'coast', 'Coast FI', 'Saving can stop', 'by 65, with no more saving'],
    ]
  );
  assert.deepEqual(
    two(at(45)).map(s => [s.no, s.id, s.needs]),
    [
      [7, 'coast', 'by 65, with no more saving'],
      [8, 'quiet', 'by 45, with a job that covers the bills and a Roth IRA'],
    ]
  );
  // Goals and life says it too, on the line of each.
  assert.equal(by(milestones(at(45), NOW), 'coast').note, 'You get there by 65, with no more saving.');
});

test('every made-up client, whatever age they want: no date on the road goes back as you read down', () => {
  let turned = 0;
  for (const { id, plan } of CLIENTS)
    for (const age of [plan.a.retire_age, plan.a.age + 5, plan.a.age + 12, 65]) {
      const p = structuredClone(plan);
      p.a.retire_age = age;
      const road = pathView(p, NOW),
        two = road.slice(6, 8),
        when = s => (s.state === 'done' ? -1 : (s.age ?? Infinity));
      assert.deepEqual(two.map(s => s.id).sort(), ['coast', 'quiet'], id);
      assert.ok(when(two[0]) <= when(two[1]), `${id}, wants ${age}: ${two.map(when)}`);
      if (two[1].age != null && road[8].age != null) assert.ok(two[1].age <= road[8].age, `${id}, wants ${age}`);
      // On the same day the usual order stands: step 7 is any job will do.
      if (when(two[0]) === when(two[1])) assert.equal(two[0].id, 'quiet', `${id}, wants ${age}`);
      else turned += two[0].id === 'coast';
      // The section that holds them, the numbers on the map and "you are here" follow.
      assert.deepEqual(
        topLayer(road).map(s => s.span),
        [3, 2, 3, 1]
      );
      assert.deepEqual(
        onMap(p).map(s => s.id),
        road.map(s => s.id),
        id
      );
    }
  assert.ok(turned > 10, `${turned} turned round`);
});

test('when work is optional is one answer: Goals and life, After work stops, the one-page plan and the road say one age', () => {
  const ages = p => ({
    life: by(milestones(p, NOW), 'fi').wantText,
    tests: stopAges(p, NOW).said,
    page: onePage(p, NOW).retire.find(r => /^You asked|^To stop/.test(r[0]))[0],
    road: by(onMap(p), 'quiet').needs.slice(0, 5),
  });
  // 27 in Dec 2026, so 60 is 33 years on: Dec 2059. This plan gets there at 54, sooner than asked.
  const p = starter();
  assert.deepEqual(ages(p), { life: 'At 60, Dec 2059', tests: 60, page: 'You asked for 60.', road: 'by 60' });
  // Changed on any of them it is the same answer. 45 is 18 years on, sooner than the plan's 54: the gap is said.
  p.a.retire_age = 45;
  assert.deepEqual(ages(p), { life: 'At 45, Dec 2044', tests: 45, page: 'To stop at 45', road: 'by 45' });
  assert.match(by(milestones(p, NOW), 'fi').gapLine, /^You want this 9 years/);
  // Never said: no Want is made up.
  delete p.a.retire_age;
  assert.equal(by(milestones(p, NOW), 'fi').wantText, null);

  // A date kept apart on Goals and life before this rule: an age already said stands, and with none said the date
  // becomes the age (27 + 5 = 32). Either way there is one left, and the Want of a goal is not touched.
  const old = (fi, said) => {
    const q = starter();
    q.a.retire_age = said;
    q.life = { wants: { fi, trip: 'y1' } };
    return settleIncome(q);
  };
  assert.equal(old('y5', 60).a.retire_age, 60);
  assert.equal(old('y5').a.retire_age, 32);
  assert.equal(old('age:50').a.retire_age, 50);
  assert.equal(old(`${new Date().getFullYear() + 10}-06`).a.retire_age, 37);
  assert.equal(old('asap').a.retire_age, undefined);
  assert.deepEqual(old('y5').life.wants, { trip: 'y1' });
  assert.equal(old('y5').st.retire_age, 'guess');
});
