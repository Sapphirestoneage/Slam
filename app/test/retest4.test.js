// SPDX-License-Identifier: AGPL-3.0-only
// What the re-test of usability sitting 4 found (docs/krug-app-all-1/SITTING-4.md, "Re-test"), one test for each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLIENTS } from './clients.js';
import { calendar } from '../js/math/money/keep.js';
import { placesNow, nextPlace } from '../js/math/whatif/habits.js';
import { keyDates } from '../js/math/plan/outlook.js';
import { forecast } from '../js/math/plan/forecast.js';
import { milestones, lifeMarks } from '../js/math/plan/life.js';
import { candidates } from '../js/math/today/moves.js';
import { onePage } from '../js/math/plan/onepage.js';
import { tasksBy, keepDoing, sized } from '../js/math/today/todo.js';
import { focusAll } from '../js/math/today/focus.js';
import { fourNumbers } from '../js/math/today/today.js';
import { stopAges, needsOf, kinds } from '../js/math/retire/fi.js';
import { retirement } from '../js/math/retire/retire.js';
import { afterWork } from '../js/math/retire/later.js';
import { runSim } from '../js/math/whatif/sims.js';
import { deck } from '../js/math/whatif/decks.js';
import { money } from '../js/math/core/fmt.js';

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))),
  all = read('decks'),
  sims = read('sims').sims,
  HISTORY = read('history'),
  NOW = new Date(2026, 11, 27, 12),
  who = id => structuredClone(CLIENTS.find(c => c.id === id).plan),
  card = (p, id, x) => {
    const d = all.decks.find(y => y.id === id);
    if (x) p.sims = { [`${id}.${d.cards[0].id}`]: x };
    return deck(p, d, { questions: [] }, NOW, all).cards[0];
  },
  off = p => ({
    ...p,
    stretches: [{ id: 's', sim: 'break', title: 'Take a break', x: { months: 6, back: 0 }, start: '2026-12' }],
  }),
  paid = p => Object.assign(p.a, { payday: '2027-01-02', p_payday: '2027-01-08' }) && p,
  text = c => JSON.stringify([c.line, c.rows, c.how]);

test('1: with time off now, no transfer out of a paycheck that does not come', () => {
  const p = paid(who('couple-kids')),
    q = off(p);
  assert.match(text(card(p, 'movedays')), /Jan 3: Set up: move on its own/);
  const c = text(card(q, 'movedays'));
  assert.doesNotMatch(c, /move on its own|Pay lands|pay lands/);
  assert.match(c, /No pay comes in until Jun 2027/);
  assert.deepEqual(placesNow(q, NOW), []);
  assert.match(nextPlace(q, NOW), /savings/);
  // The calendar of the account pay lands in: nothing lands, and what leaves a day is what is spent, no more.
  assert.ok(calendar(p, NOW).rows.some(r => r.items.some(i => i.amt > 0)));
  assert.ok(!calendar(q, NOW).rows.some(r => r.items.some(i => i.amt > 0)));
  assert.ok(calendar(q, NOW).daily > 0);
  // Time off from February: January's paychecks still come and still move.
  q.stretches[0].start = '2027-02';
  assert.match(text(card(q, 'movedays')), /Jan 3: Set up: move on its own/);
  // From January: December's come, January's do not.
  q.stretches[0].start = '2027-01';
  assert.doesNotMatch(text(card(q, 'movedays')), /Jan \d+: (Set up|Pay)/);
  assert.match(text(card(q, 'movedays')), /No pay comes in until Jul 2027/);
});

test('1: with time off now, Tasks and the one-page plan wait for pay to start again', () => {
  const p = off(who('cards')),
    ms = candidates(p, NOW),
    heavy = ms.find(m => m.id === 'heavy');
  assert.equal(ms[0].id, 'timeoff');
  assert.match(ms[0].title, /until pay is back in Jun 2027/);
  assert.ok(!ms.some(m => m.id === 'freeup'));
  assert.ok(heavy.waits);
  assert.doesNotMatch(heavy.why, /574/);
  const soon = tasksBy(p, { items: [], stages: [], wait: [] }, NOW).slice(0, 3);
  assert.ok(!JSON.stringify(soon).includes('Pay off the'));
  for (const id of ['cards', 'couple-kids']) {
    const o = onePage(off(who(id)), NOW);
    assert.match(o.line, /^No pay comes in until Jun 2027/, id);
    assert.equal(o.top[1].label, 'To cover each month', id);
    assert.ok(!/4,227|574/.test(JSON.stringify([o.line, o.top, o.month, o.steps])), id);
  }
});

test('2: a plan that does not get there says so where the age is picked', () => {
  for (const id of ['negative', 'no-income']) {
    const s = stopAges(who(id), NOW);
    assert.ok(!s.list.some(([, l]) => /gets there/.test(l)), id);
    assert.match(s.say, /not in view yet/i, id);
  }
  assert.ok(stopAges(who('cards'), NOW).list.some(([, l]) => /your plan gets there/.test(l)));
  assert.doesNotMatch(readFileSync(new URL('../js/screens/plan/later.js', import.meta.url), 'utf8'), /Past your plan/);
});

test('3: a month that is short closes its gap first, so no debt or goal has a date', () => {
  const p = who('negative'),
    list = milestones(p, NOW),
    heavy = list.find(m => m.id === 'heavy');
  assert.equal(heavy.can, null);
  assert.equal(heavy.canText, 'Once your monthly gap closes');
  assert.deepEqual(list.filter(m => m.can != null), []); // prettier-ignore
  const dates = keyDates(p, NOW);
  assert.ok(dates.length);
  for (const d of dates) assert.deepEqual([d.m, d.waits], [null, 'once your monthly gap closes'], d.id);
  assert.ok(keyDates(who('cards'), NOW).every(d => d.waits == null));
});

test('6: extra on a debt or invest: only a month with money over is told to invest it', () => {
  const sim = sims.find(s => s.id === 'payoff'),
    line = p => {
      p.debts = [];
      return runSim(p, sim, {}, NOW).line;
    };
  assert.match(line(who('no-income')), /\$2,450 more goes out than comes in/);
  assert.match(line(who('retired')), /savings/);
  for (const id of ['no-income', 'retired']) assert.doesNotMatch(line(who(id)), /every spare dollar/, id);
  assert.match(line(who('couple-kids')), /every spare dollar can go to investing/);
});

test('7: the amount to invest and its date are the same number', () => {
  const p = who('cards'),
    fc = forecast(p, NOW),
    r = retirement(p, NOW);
  for (const id of ['quiet', 'coast']) {
    const m = milestones(p, NOW).find(x => x.id === id),
      [then, ...more] = m.label.match(/\$[\d,]+/g).map(s => +s.replace(/\D/g, ''));
    // One amount beside the date. Today's smaller one is in the math (laststeps.test.js has both sums by hand).
    assert.deepEqual(more, [], id);
    assert.ok(then > r[id] && r[`${id}How`].includes(money(r[id])), id);
    // What is invested that month covers the amount named, and the month before it did not.
    assert.ok(fc.inv[m.can] >= then - 1 && fc.inv[m.can - 1] < then, id);
  }
});

// By hand. family-home, 23: 1,350 goes out, 200 of it for home; a place of their own is 1,500, so 1,300 more: 2,650 x 12
// = 31,800, / 4% = 795,000, + 153,867 for health = 948,867. home-buyer, 27: 3,100 + (3,600 - 400) = 6,300 x 12 = 75,600,
// / 4% = 1,890,000, + 195,152 = 2,085,152. Its needs: 400 + 700 + 450 + 350 = 1,900, + 3,200 = 5,100 of 6,300 = 81%.
test('about to move out: After work stops, the floor and Lean FI hold the rent of a place of their own', () => {
  for (const [id, spend, start] of [
    ['family-home', 31800, 948867],
    ['home-buyer', 75600, 2085152],
  ]) {
    const r = afterWork(who(id), HISTORY, {}, NOW);
    assert.deepEqual([r.spend, Math.round(r.start)], [spend, start], id);
    assert.equal(Math.round(retirement(who(id), NOW).fi), start, id);
  }
  const p = who('home-buyer');
  assert.equal(needsOf(p), 5100);
  assert.equal(Math.round(afterWork(p, HISTORY, {}, NOW).floor * 100), 81);
  assert.equal(kinds(p, {}, NOW).find(k => k.id === 'lean').everyday, (5100 * 12) / 0.04);
});

test('minor 8: a row on a call wraps on a phone, so Change stays on the screen', () => {
  assert.match(readFileSync(new URL('../screens.css', import.meta.url), 'utf8'), /\.call \.skill \{\s*flex-wrap: wrap/);
});

test('minor 10: time off paid from investments names tax and the extra 10%', () => {
  const p = who('couple-kids'),
    says = /tax.*extra 10%.*59½/;
  // The Sim asks whose pay stops (one of the two by default, which their cash covers). This test is about both.
  const both = { who: 'both', months: 6, back: 0 };
  assert.match(
    runSim(
      p,
      sims.find(s => s.id === 'break'),
      both,
      NOW
    ).line,
    says
  );
  assert.match(lifeMarks(off(p), NOW)[0].note, says);
  const rich = who('couple-kids');
  rich.accounts.find(a => ['checking', 'savings', 'hysa'].includes(a.kind)).bal = 500000;
  assert.doesNotMatch(lifeMarks(off(rich), NOW)[0].note, /10%/);
});

test('minor 11: retired and living on savings as planned, the month is not called short', () => {
  assert.equal(fourNumbers(who('retired'), NOW)[0].sub, 'Your savings cover $400 a month');
  assert.equal(fourNumbers(who('negative'), NOW)[0].sub, 'The month is short right now');
});

test('minor 12: no income, the savings rate is one whole sentence', () => {
  const t = onePage(who('no-income'), NOW).top.find(x => x.label === 'Savings rate');
  assert.deepEqual([t.value, t.sub], ['not known yet', 'It starts once pay and spending are in']);
});

test('minor 13: debt at a low rate stays on its payments, and the math says so', () => {
  const how = id => fourNumbers(who(id), NOW).find(x => /[Dd]ebt/.test(x.label)).how;
  assert.match(
    how('couple-kids'),
    /None is at 8% or more, so the \$4,227 left over each month goes to your other steps/
  );
  assert.match(how('cards'), /what is left over each month \(\$574\) on the highest-rate one first/);
});

test('minor 14: one choice, retired: the share names what it is a share of', () => {
  const rows = card(who('retired'), 'choice', { amt: 20000, how: 'once' }).rows.map(r => r[0]);
  assert.ok(rows.includes('Taken from your investments a year (cash not counted)'), rows.join(' | '));
});

test('1: with time off now, what keeps going and the monthly questions do not say money is left', () => {
  const p = off(who('cards')),
    left = /574|spend less than comes in/,
    said = JSON.stringify([keepDoing(p, NOW), focusAll(p, NOW), card(p, 'four')]);
  assert.doesNotMatch(said, left);
  assert.match(said, /No pay comes in until Jun 2027, so there is nothing to put away now/);
  // The card's own date stays the one the timeline shows, named for what it is.
  const heavy = sized(
    candidates(p, NOW).find(m => m.id === 'heavy'),
    NOW
  );
  assert.match(heavy.when, /^Paid off by Nov 2030$/);
});
