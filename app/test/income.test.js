// SPDX-License-Identifier: AGPL-3.0-only
// Income as a list of sources (ticket 18): each source is complete on its own, unemployment is one kind, and a plan
// saved with the old between-jobs answers moves to a source with nothing lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { steps } from '../js/flow.js';
import {
  sources,
  monthly,
  sourceIncome,
  stops,
  settleIncome,
  mainWork,
  sourceChecks,
  SCHOOL_PER,
  schoolPer,
} from '../js/math/core/income.js';
import { takeHome } from '../js/math/core/picture.js';
import { runway } from '../js/math/core/flow.js';

const plan = (a = {}, src = []) => ({
  v: 1,
  a: { ...a },
  st: {},
  debts: [],
  accounts: [],
  sources: src,
  done: {},
  log: [],
});
const NOW = new Date(2026, 11, 12);

test('what you do is pick-all; the pick that brings in pay is the main state', () => {
  assert.equal(mainWork(['student', 'job']), 'job');
  assert.equal(mainWork(['between', 'gigs']), 'gigs');
  assert.equal(mainWork(['student']), 'student');
  assert.equal(mainWork(['caring', 'retired']), 'none');
  const p = settleIncome(plan({ works: ['student', 'gigs'] }));
  assert.equal(p.a.work, 'gigs');
  assert.deepEqual(settleIncome(plan({ work: 'job' })).a.works, ['job'], 'a plan saved with one pick keeps it');
  // More than one pick: the person is asked "Which brings in the most money?", and their answer is the main state.
  const data = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));
  const ask = q => steps(q, data).some(s => s.key === 'work_main');
  assert.equal(ask(p), true, 'two kinds picked: asked');
  assert.equal(ask(settleIncome(plan({ works: ['job'] }))), false, 'one kind: not asked');
  assert.equal(ask(settleIncome(plan({ works: ['job', 'caring'] }))), false, 'caring is not a source of pay');
  const said = settleIncome(plan({ works: ['job', 'gigs', 'student'], work_main: 'gigs' }));
  assert.equal(said.a.work, 'gigs', 'the answer wins over any fixed order');
  assert.equal(mainWork(['job', 'student'], 'student'), 'student');
  // The pick is dropped: the answer goes with it, and the question is asked again while two picks remain.
  said.a.works = ['job', 'student'];
  settleIncome(said);
  assert.equal(said.a.work_main, undefined);
  assert.equal(said.a.work, 'job');
  assert.equal(ask(said), true);
});

test('each source counts by the month, whatever its rhythm', () => {
  assert.equal(Math.round(monthly({ amt: 300, per: 'week' })), 1300);
  assert.equal(monthly({ amt: 12000, per: 'year' }), 1000);
  assert.equal(monthly({ amt: 900 }), 900);
  // School money: monthly, each semester (two a year), once a year, or it varies (a typical month).
  assert.equal(monthly({ kind: 'school', amt: 6000, per: 'semester' }), 1000);
  assert.deepEqual(
    SCHOOL_PER.map(x => x[1]),
    ['Monthly', 'Each semester', 'Once a year', 'It varies']
  );
  assert.equal(schoolPer({ kind: 'school', amt: 900, per: 'month', varies: true }), 'varies');
  assert.equal(schoolPer({ kind: 'school', amt: 900, per: 'two_weeks' }), 'month', 'an older rhythm reads as monthly');
  assert.equal(monthly({ kind: 'school', amt: 2000, direct: true }), 0, 'money that pays tuition directly is not cash');
  assert.equal(monthly({ kind: 'gig' }), null);
});

test("take-home is the paycheck plus every source, yours and a partner's", () => {
  const p = plan({ work: 'job', pay_every: 'month', pay_amt: 3000 }, [
    { id: 'a', kind: 'gig', amt: 400 },
    { id: 'b', kind: 'family', amt: 100, per: 'week' },
  ]);
  assert.equal(Math.round(takeHome(p).v), 3000 + 400 + 433);
  assert.match(takeHome(p).how, /Gig or freelance \$400/);
  p.sources.push({ id: 'c', kind: 'other' });
  assert.equal(takeHome(p).v, null, 'a source with no amount yet: not known');
  p.sources.pop();
  Object.assign(p.a, { couple: 'yes', p_work: 'job', p_pay_every: 'month', p_pay_amt: 2000 });
  p.sources.push({ id: 'd', kind: 'job', amt: 500, who: 'partner' });
  assert.equal(sourceIncome(p, 'partner').v, 500);
  assert.equal(Math.round(takeHome(p).v), 3000 + 400 + 433 + 2000 + 500);
});

test('a student with a stipend and no paycheck: the stipend is the income', () => {
  const p = plan({ work: 'none', works: ['caring'] }, [
    { id: 's', kind: 'school', sub: 'stipend', amt: 2400, taxed: 'no' },
  ]);
  assert.equal(takeHome(p).v, 2400);
  assert.match(sourceChecks(p)[0].label, /No tax is taken out of your fellowship or stipend/);
});

test('a plan saved with between_in moves to an unemployment source, and gives the same answers', () => {
  const old = plan({ work: 'between', between_in: 3000, between_for: 'm3' });
  old.st = { between_in: 'close' };
  const before = takeHome(old).v,
    rBefore = runway(old, 2000, 3500, NOW);
  assert.deepEqual(sources(old)[0], { id: 'between', kind: 'unemp', amt: 3000, per: 'month', ends: 'm3', old: true });
  const p = settleIncome(structuredClone(old));
  assert.equal(p.a.between_in, undefined);
  assert.equal(p.a.between_for, undefined);
  assert.deepEqual(p.sources, [
    { id: 'between', kind: 'unemp', amt: 3000, per: 'month', ends: 'm3', st: { amt: 'close' } },
  ]);
  assert.equal(takeHome(p).v, before);
  assert.deepEqual(runway(p, 2000, 3500, NOW), rBefore);
  assert.equal(settleIncome(p).sources.length, 1, 'settling twice changes nothing');
});

test('unemployment with no "how long" is the first thing to check; with it, the runway knows when it stops', () => {
  const p = plan({ work: 'between', sources_done: true }, [{ id: 'u', kind: 'unemp', amt: 3000 }]);
  assert.equal(sourceChecks(p)[0].first, true);
  assert.match(runway(p, 2000, 3500, NOW).title, /Without that money/);
  p.sources[0].ends = 'm3';
  assert.equal(sourceChecks(p).length, 0);
  assert.deepEqual(stops(p).ends, [[3000, 3]]);
});

test('two sources that stop at different months: the drain steps up at each stop', () => {
  // 3,000 going out. 2,000 of unemployment for 3 months and 500 of family help for 6. Cash 6,000.
  // Months 0 to 3 drain 500 (1,500), months 3 to 6 drain 2,500 (7,500 needed, 4,500 left): 3 + 4,500 / 2,500 = 4.8.
  const p = plan({ work: 'between', sources_done: true }, [
    { id: 'u', kind: 'unemp', amt: 2000, ends: 'm3' },
    { id: 'f', kind: 'family', amt: 500, ends: 'm6' },
  ]);
  assert.match(runway(p, 6000, 3000, NOW).say ?? runway(p, 6000, 3000, NOW).title, /4\.8/);
});
