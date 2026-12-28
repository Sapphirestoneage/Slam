// SPDX-License-Identifier: AGPL-3.0-only
// Time off from work stops pay for work. What does not come from work goes on. Worked by hand (Dec 27 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { timeOff, lifeChanges, forecast } from '../js/math/plan/forecast.js';
import { breakMonth, breakWho, forWork } from '../js/math/whatif/timeoff.js';
import { runSim } from '../js/math/whatif/sims.js';
import { lifeMarks } from '../js/math/plan/life.js';
import { onePage } from '../js/math/plan/onepage.js';
import { outlook } from '../js/math/plan/outlook.js';
import { takeHome, leftOver } from '../js/math/core/picture.js';

const NOW = new Date(2026, 11, 27, 12),
  SIM = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url), 'utf8')).sims.find(
    s => s.id === 'break'
  ),
  who = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  off = (p, x = {}, start = '2026-12') => ({
    ...p,
    stretches: [{ id: 's', sim: 'break', title: 'Time off', x: { months: 6, back: 0, ...x }, start }],
  }),
  // What the changes of a plan add up to in one month.
  inMonth = (p, m) =>
    lifeChanges(p, NOW)
      .filter(e => e.from <= m && m < e.to)
      .reduce((t, e) => t + (e.income ?? 0), 0);

// The student: $1,100 a month from family. 450 + 300 + 60 + 60 + 150 = $1,020 goes out and the loans are paused, so $80 is
// left. None of it is pay for work, so time off changes nothing. It used to say no pay comes in for six months.
test('a student with money from family: time off stops nothing, on every page', () => {
  const p = who('student'),
    q = off(p, { who: 'me' });
  assert.deepEqual([takeHome(q).v, Math.round(leftOver(q).v)], [1100, 80]);
  assert.equal(breakMonth(q, { who: 'me' }).pay, 0);
  assert.equal(timeOff(q, NOW), null);
  assert.equal(inMonth(q, 0), 0);
  assert.equal(forecast(q, NOW).littleAt, forecast(p, NOW).littleAt);
  assert.equal(onePage(q, NOW).line, onePage(p, NOW).line);
  assert.deepEqual(
    lifeMarks(q, NOW).map(m => m.note),
    ['No pay from work is coming in, so it has none to stop.']
  );
  const r = runSim(q, SIM, { months: 6, back: 0 }, NOW);
  assert.match(r.line, /^No pay from work is coming in/);
  assert.equal(r.to, 'q/sources?from=plan'); // one tap to say there is some
  // With a job beside it, only the job stops: 900 a month of the 2,000.
  q.sources.push({ id: 'j', kind: 'job', amt: 900, per: 'month' });
  assert.deepEqual([timeOff(q, NOW).lost, timeOff(q, NOW).say], [900, 'Only $1,100 a month comes in until Jun 2027']);
});

// Three adults: 2,500 x 26 / 12 = $5,416.67 is yours, 1,900 x 26 / 12 = $4,116.67 your partner's, and a brother gives $700.
// 2,900 + 1,300 + 600 + 500 + 600 = $5,900 goes out (the mortgage is in it).
test('a home of three: your pay stops, or both, and the brother\u2019s share goes on', () => {
  const p = who('three-adults'),
    one = breakMonth(p, { who: 'me' }),
    two = breakMonth(p, { who: 'both' });
  assert.deepEqual([one.pay, one.stays, one.out].map(Math.round), [5417, 4817, 1083]);
  assert.equal(one.from, 'the other pay and other money');
  assert.deepEqual([two.pay, two.stays, two.out].map(Math.round), [9533, 700, 5200]);
  assert.equal(two.from, 'other money');
  assert.equal(timeOff(off(p, { who: 'both' }), NOW).say, 'Only $700 a month comes in until Jun 2027');
  // 1,083.33 x 6 = $6,500, and 5,200 x 6 = $31,200.
  assert.match(
    lifeMarks(off(p, { who: 'me' }), NOW)[0].note,
    /about \$6,500, with the \$4,817 a month of the other pay/
  );
  assert.match(
    lifeMarks(off(p, { who: 'both' }), NOW)[0].note,
    /about \$31,200, with the \$700 a month of other money/
  );
  assert.match(runSim(p, SIM, { months: 6, back: 0, who: 'both' }, NOW).how, /with pay from work stopped/);
});

test('which money is pay for work', () => {
  const stops = ['job', 'gig', 'biz', 'unemp'].map(kind => ({ kind })),
    school = sub => ({ kind: 'school', sub });
  assert.ok([...stops, school('workstudy'), school('assist'), { kind: 'job', who: 'partner' }].every(forWork));
  const goes = [{ kind: 'family' }, { kind: 'life' }, { kind: 'other' }, school('stipend'), school('grant')];
  assert.ok(![...goes, { kind: 'job', who: 'p1' }].some(forWork), 'nor the job of someone else on the plan');
});

test('whose pay stops is asked only where two are paid for their work', () => {
  assert.equal(breakWho(who('couple-kids')).length, 3);
  assert.deepEqual(breakWho(who('one-income')), []);
  // Whatever was saved before, the one pay is the one that stops: 2,900 twice a month.
  for (const x of [{ who: 'me' }, { who: 'partner' }, {}]) assert.equal(breakMonth(who('one-income'), x).pay, 5800);
});

// A gig of $300 a month for three more months, beside a job of $4,658.33. Six months off stop both. The gig was over after
// March anyway: it is taken off once in April and May, and still gone when the job is back.
test('a gig that ends during the time off is not taken off twice', () => {
  const p = who('cards');
  p.sources = [{ id: 'g', kind: 'gig', amt: 300, per: 'month', ends: 'm3' }];
  const q = off(p),
    at = m => Math.round(inMonth(q, m));
  assert.deepEqual([at(0), at(2), at(4), at(5), at(6), at(20)], [-4958, -4958, -4958, -4958, -300, -300]);
  // Time off a year from now: the gig is over by then, and the job's $4,658 is what stops.
  const later = off(p, {}, '2027-12');
  assert.deepEqual(
    [2, 5, 12, 18].map(m => Math.round(inMonth(later, m))),
    [0, -300, -4958, -300]
  );
});

// Card debt and six months off with all pay stopped, back in Jun 2027. What the plan leaves over is a usual month, so the
// Sims table and the debt card's sentence both say from when.
test('a usual month shown during time off says once pay is back, and in which month', () => {
  const p = who('cards'),
    read = f => readFileSync(new URL(`../js/screens/${f}`, import.meta.url), 'utf8');
  assert.equal(outlook(p, NOW).back, null);
  assert.equal(outlook(off(p, { who: 'me' }), NOW).back, 'Jun 2027');
  assert.match(
    read('whatif/outlook.js'),
    /`Left over each month\$\{base\.back \? `, once pay is back in \$\{base\.back\}` : ''\}`/
  );
  assert.match(read('plan/plan-cards.js'), /, once pay is back in \$\{off\.back\}/);
});
