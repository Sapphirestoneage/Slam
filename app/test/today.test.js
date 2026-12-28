// SPDX-License-Identifier: AGPL-3.0-only
// Today and Path: the one-line answer, and each step with how far along it is and when it is expected.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { standing, pathView, fourNumbers, HAVE } from '../js/math/today/today.js';
import { candidates, numberFor } from '../js/math/today/moves.js';
import { keepDoing, tasksBy, thingsToDo } from '../js/math/today/todo.js';
import { lead } from '../js/math/people/live.js';
import { snapshot, checkin, checkedIn } from '../js/math/plan/outlook.js';
import { focus } from '../js/math/today/focus.js';
import { audit } from '../js/math/today/audit.js';
import { five } from '../js/math/today/five.js';
import { settleIncome } from '../js/math/core/income.js';
import { steps, answered } from '../js/flow.js';
import { CLIENTS } from './clients.js';
import { retirement, coastNeed, quietNeed } from '../js/math/retire/retire.js';
import { forecast } from '../js/math/plan/forecast.js';

const NOW = new Date(2026, 11, 1);
const base = () => ({
  a: {
    age: 30,
    couple: 'no',
    work: 'job',
    dependents: ['none'],
    home: 'rent',
    pay_every: 'month',
    pay_amt: 5000,
    retire_monthly: 300,
    match: 'getting',
    match_amt: 150,
    spend_home: 1500,
    spend_food: 500,
    spend_move: 200,
    spend_bills: 200,
    spend_fun: 400,
    autopay: 'yes',
    health: 'job',
    retire_age: 60,
    accounts_done: true,
    debts_done: true,
  },
  accounts: [
    { id: 'c', kind: 'checking', bal: 3000 },
    { id: 'k', kind: 'k401', bal: 40000 },
  ],
  debts: [{ id: 'v', kind: 'card', bal: 24000, rate: 0.24 }],
  done: {},
});

test('the answer is what the last finished step gave you, and names the step you are on', () => {
  const st = standing(base());
  assert.equal(st.cur.id, 'heavy');
  assert.equal(st.at, 4);
  assert.equal(st.of, 9);
  assert.equal(st.line, HAVE.match);
  assert.equal(st.next, 'Pay off high-interest debt');
});

test('when more goes out than comes in, the answer is that fact, with no verdict', () => {
  const p = base();
  p.a.spend_home = 4800;
  const st = standing(p);
  assert.equal(st.at, 1);
  assert.equal(st.line, '$1,820 more goes out than comes in each month.');
});

test('between jobs, the answer is how long the cash lasts', () => {
  const p = base();
  Object.assign(p.a, { work: 'between', between_in: 800, next_when: 'm3', next_pay: 4800 });
  delete p.a.pay_amt;
  const st = standing(p, NOW);
  assert.equal(st.at, 1);
  // One sentence with both numbers: with what still comes in, and if that stops (Dec 11 audit).
  assert.match(
    st.line,
    /^Without the \$800 coming in, your cash covers about [\d.]+ months\. While it keeps coming, about [\d.]+\.$/
  );
});

test('with nothing left to do, work is a choice', () => {
  const p = base();
  p.debts = [];
  p.accounts = [
    { id: 'c', kind: 'checking', bal: 60000 },
    { id: 'k', kind: 'k401', bal: 4000000 },
  ];
  const st = standing(p);
  assert.equal(st.cur, null);
  assert.equal(st.line, HAVE.fi);
});

test('each step of the path says where it stands: a share filled, a date or an age, in order', () => {
  const p = base(),
    v = pathView(p, NOW),
    by = Object.fromEntries(v.map(s => [s.id, s]));
  assert.equal(v.length, 9);
  assert.equal(by.cover.whenText, 'Done');
  assert.match(by.cover.figure, /left each month/);
  assert.equal(by.heavy.state, 'now');
  assert.match(by.heavy.whenText, /^by \w{3} 20\d\d$/);
  assert.equal(by.heavy.figure, '$24,000 to go');
  assert.ok(by.bige.when > by.heavy.when, 'the big cushion fills after the heavy debt is gone');
  assert.ok(by.bige.share > 0 && by.bige.share < 1);
  assert.match(by.bige.figure, /^\$3,000 of \$/);
  assert.equal(by.littlee.figure, null, 'a filled step just says Done');
  assert.equal(by.quiet.whenText, 'Done', 'with $40,000 at 30, a full Roth IRA each year is already enough');
  for (const id of ['coast', 'fi']) assert.match(by[id].whenText, /^about age \d\d$/, id);
  assert.ok(by.coast.age <= by.fi.age, 'coast, then FI');
  assert.equal(Math.round(by.fi.age), Math.round(forecast(p, NOW).fiAge));
});

test('Quiet Quitting and Coast FI use the same formulas as the retirement math', () => {
  const p = base(),
    r = retirement(p);
  // Coast FI: the number for stopping at 65, and the years to 65. Quiet Quitting FI: the number for the age wanted,
  // and the years to it (Eli, answer to 683).
  assert.equal(r.coastAge, 65);
  assert.equal(coastNeed(p, r.coastFi, 65 - p.a.age), r.coast);
  assert.equal(quietNeed(p, r.fiStop, r.stop - p.a.age), r.quiet);
  assert.ok(quietNeed(p, r.fi, 5) > quietNeed(p, r.fi, 25), 'fewer years to go needs more invested');
});

test('a step that does not apply, or waits for a job, says so and carries no date', () => {
  const p = base();
  p.a.match = 'none';
  assert.equal(pathView(p, NOW).find(s => s.id === 'match').whenText, 'Doesn’t apply');
  p.a.work = 'between';
  const m = pathView(p, NOW).find(s => s.id === 'match');
  assert.equal(m.whenText, 'Once you have a job');
  assert.equal(m.when, null);
});

test('a partner who keeps working lets you stop sooner, and the forecast says at what age', () => {
  const two = base();
  Object.assign(two.a, {
    couple: 'yes',
    p_age: 30,
    p_work: 'job',
    p_pay_every: 'month',
    p_pay_amt: 4000,
    p_stop: 'same',
  });
  assert.equal(forecast(two, NOW).solo, undefined, 'stopping together: one age for both');
  two.a.p_stop = 'y10';
  const fc = forecast(two, NOW),
    r = retirement(two);
  assert.equal(fc.solo.years, 10);
  assert.equal(fc.solo.theirs, 48000);
  // Their take-home covers all of the spending here, so the pile only has to grow to the FI number in ten years.
  assert.ok(Math.abs(fc.solo.target - coastNeed(two, fc.fi, 10)) < 1e-6);
  assert.ok(fc.solo.age < fc.fiAge, 'sooner than stopping together');
  assert.ok(r.fi > 0);
  // Take-home that covers only part of it: the pile covers the rest for those years, so the target is higher.
  two.a.p_pay_amt = 1000;
  assert.ok(forecast(two, NOW).solo.target > fc.solo.target);
});

// The think-aloud test of Today (Dec 26 2026): three made-up households, and what each one could not follow.
const client = id => structuredClone(CLIENTS.find(c => c.id === id).plan);
const questions = JSON.parse(readFileSync(new URL('../data/questions.json', import.meta.url), 'utf8'));

test('caring for someone with no income: every line follows from that', () => {
  const p = client('no-income'),
    view = pathView(p, NOW),
    at = id => view.find(s => s.id === id);
  // The cash is the runway: neither cushion is "done" while the first thing to do is to stretch that same cash.
  assert.equal(at('littlee').state, 'hold');
  assert.equal(at('bige').state, 'hold');
  assert.ok(!keepDoing(p).some(k => /cushion covers/.test(k)));
  // No job was lost: nothing about unemployment, and the match does not wait on "once you have a job".
  assert.equal(at('match').whenText, 'Comes with a job');
  assert.doesNotMatch(candidates(p, NOW).find(m => m.id === 'runway').why, /unemployment/);
  p.a.work = 'between';
  assert.match(candidates(p, NOW).find(m => m.id === 'runway').why, /check unemployment benefits/);
  // Her numbers are in: the tile with no date does not say they are missing.
  const goal = fourNumbers(client('no-income'), NOW).find(t => t.label === 'Time to your next goal');
  if (goal.value === 'Not yet') assert.doesNotMatch(goal.sub, /numbers are in/);
  // More going out than coming in is said in words, never as "-$2,450 left over".
  const gap = five(settleIncome(client('no-income')), NOW)[0];
  assert.deepEqual([gap.value, gap.sub], ['$2,450 short', 'More goes out than comes in']);
});

test('two debt dates: the tile is named for the date it shows, and one next thing leads', () => {
  const p = client('cards'),
    tile = fourNumbers(p, NOW)[2];
  assert.equal(tile.label, 'High-interest debt gone');
  assert.match(tile.sub, /^Debt at 8% and up\. All debt gone by \w+ \d{4}\.$/);
  // The milestone is the step of the road she is on, the same thing the first thing to do is about.
  assert.equal(lead(p, NOW).milestone, 'Next: your full 401(k) match');
  assert.equal(thingsToDo(p, NOW)[0].id, 'match');
  // "I did this" on the match asks the match question again, so the road can move on.
  assert.equal(numberFor(p, 'match'), 'match');
  // One bracket in a title, not two in a row.
  const heavy = candidates(p, NOW).find(m => m.id === 'heavy');
  assert.match(heavy.title, /^Pay off the credit card \(\$2,300, 29%\) first$/);
  // Under Later, a thing says when in the words Today uses for it.
  const later = tasksBy(p, { items: [], stages: [], wait: [] }, NOW)
    .find(g => g.name === 'Later')
    .items.map(t => t.title);
  assert.ok(
    later.some(t => /^Pay off the credit card .* first: paid off by \w+ \d{4}$/.test(t)),
    later.join(' | ')
  );
});

test('one "keep it in" in the cushion move, and one count of sharpening questions', () => {
  for (const c of CLIENTS) {
    const big = candidates(structuredClone(c.plan), NOW).find(m => m.id === 'bige');
    if (big) assert.ok((big.why.match(/Keep it in/g) ?? []).length <= 1, `${c.id}: ${big.why}`);
  }
  // The check-in screen counts the level Today is asking about (Level 2), not every later level added up.
  const p = client('couple-kids'),
    l2 = steps(p, questions, 2).filter(s => !answered(s, p)).length,
    said = audit(p, questions, NOW).todo.find(i => /sharpening/.test(i.label));
  assert.ok(l2 > 0);
  assert.equal(said.label, `${l2} sharpening ${l2 === 1 ? 'question' : 'questions'} still open`);
});

test('the first check-in says what moved, and Today does not name the step twice', () => {
  const p = client('couple-kids'),
    was = snapshot(p, NOW);
  assert.equal(checkin(p, NOW).moved, null);
  p.accounts[0].bal += 1500;
  p.history = checkedIn(p.history, was, snapshot(p, NOW));
  assert.equal(p.history.length, 2);
  assert.equal(checkin(p, NOW).moved.nw, 1500);
  // The next one adds one snapshot, not two.
  assert.equal(checkedIn(p.history, snapshot(p, NOW), snapshot(p, NOW)).length, 3);
  // Under the answer on Today the step row names the step, so "more" leaves the "Next: ..." sentence out.
  const f = focus(client('couple-kids'), NOW);
  assert.match(f.rest, /^Next: /);
  assert.equal(f.more, '');
});

// SLAM-NIGHT-1: one name for each thing. A client reads "starter emergency fund", "full emergency fund", "emergency
// fund" (never "cushion") and "high-interest debt" (never "heavy debt"). The coach's words Little e and Big e sit in a
// `coach` field that a screen shows beside the plain name only in coach view (screens/plan/road.js). Steps 7 and 8 carry
// their FI names, Quiet Quitting FI and Coast FI, for everyone, with the plain phrase under them.
test('with coach view off, no page, data file, skill or quiz uses a coach word or a second name', async () => {
  const { path, beside } = await import('../js/math/today/path.js');
  const { keyDates, safety } = await import('../js/math/plan/outlook.js');
  const { onePage } = await import('../js/math/plan/onepage.js');
  const { focusAll, CAME_FOR } = await import('../js/math/today/focus.js');
  const { ratios } = await import('../js/math/plan/ratios.js');
  const { allMath, have } = await import('../js/math/money/stuff.js');
  const { brief } = await import('../js/math/today/levels.js');
  const { JOBS, BUCKETS } = await import('../js/math/core/rules.js');
  const { runSim } = await import('../js/math/whatif/sims.js');
  const SIMS = JSON.parse(readFileSync(new URL('../data/sims.json', import.meta.url), 'utf8')).sims;
  const COACH = /\blittle e\b|\bbig e\b|cushion|heavy debt|\$[\d,]+ buffer|small surprise/i;
  // Every text a person reads, from any shape of result: the coach's own field is left out, and so is a bare id
  // ("cushion" names a ratio row in code; nobody reads it).
  const words = (x, out = [], seen = new Set()) => {
    if (typeof x === 'string') /^[a-z0-9_:.-]*$/.test(x) || out.push(x);
    else if (x && typeof x === 'object' && !seen.has(x)) {
      seen.add(x);
      for (const [k, v] of Object.entries(x)) if (k !== 'coach') words(v, out, seen);
    }
    return out;
  };
  const said = x => words(x).find(t => COACH.test(t));
  for (const f of ['questions', 'glossary', 'decks', 'sims', 'suggest', 'advice', 'heartbeat'])
    assert.equal(said(JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8'))), undefined, f);
  assert.equal(said([HAVE, JOBS, BUCKETS, CAME_FOR]), undefined);
  // What the app borrows: the skill tree of the game and the quizzes (their code comments are not read by anyone).
  const code = f => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
  const quoted = t => (t.match(/(["'`])(?:\\.|(?!\1).)*\1/g) ?? []).map(q => q.slice(1, -1));
  assert.equal(said(quoted(code('../../game/data/skills.js'))), undefined, 'the skill tree');
  for (const f of readdirSync(new URL('../../js/quiz/skins/', import.meta.url)))
    assert.equal(said(quoted(code(`../../js/quiz/skins/${f}`))), undefined, `quiz ${f}`);
  for (const c of CLIENTS) {
    const p = structuredClone(c.plan);
    const all = [
      path,
      pathView,
      standing,
      fourNumbers,
      focusAll,
      candidates,
      thingsToDo,
      keyDates,
      onePage,
      five,
      lead,
    ];
    const text = [
      ...all.map(fn => fn(p, NOW)),
      keepDoing(p),
      tasksBy(p, null, NOW),
      safety(p),
      ratios(p),
      allMath(p),
      have(p),
      brief(p),
      beside(p, NOW),
      SIMS.map(sim => runSim(p, sim, {}, NOW)),
    ];
    assert.equal(said(text), undefined, c.id);
  }
  // The coach's word is still there for coach view, on the two steps that have one. Steps 7 and 8 are named for
  // everyone, with the plain phrase under the name.
  const steps = path(CLIENTS[0].plan);
  assert.deepEqual(steps.map(s => s.coach).filter(Boolean), ['Little e', 'Big e']);
  assert.deepEqual(
    steps.filter(s => s.sub).map(s => [s.name, s.sub]),
    [
      ['Quiet Quitting FI', 'Any job will do'],
      ['Coast FI', 'Saving can stop'],
      ['Financial independence', 'Work optional'], // KRUG 17: the event has one name, under the step's own
    ]
  );
});
