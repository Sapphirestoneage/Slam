// SPDX-License-Identifier: AGPL-3.0-only
// Ranked priorities (spec F234): what to fund first and what to remove first, in your own order, from the tags on the
// Budget's lines and the dated goals. Worked by hand on a small month.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rkFund, rkRemove, rkMove, rkKeep, rkCover, rkCoverWords, rkFacts, RK_SLOT } from '../js/math/ranked.js';
import { rankedOf, rankGoalsOf } from '../js/ranked.js';
import { Store, newHousehold } from '../js/records.js';
import { metrics } from '../js/math/metrics.js';
import { money } from '../js/format.js';
import { readFileSync } from 'node:fs';

const REF = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url), 'utf8'));
const NOW = new Date(2026, 11, 15); // December 2026
const line = (id, amt, need = null, serves = null, more = {}) => ({ id, name: id, amt, need, serves, whose: null, decision: null, ...more });
// Needs: 1,500 + 500 = 2,000. Wants: dining 200 for Family, gym 60 for Health, streaming 40 and music 12 with no priority,
// books 30 marked Keep, camp with no amount yet. Not tagged: phone 50. Try to cut: an app at 80 with no tag.
const LINES = [line('Rent', 1500, 'Need', 'Family', { whose: 'Family' }), line('Groceries', 500, 'Need', 'Family'), line('Dining', 200, 'Want', 'Family', { whose: 'Me' }), line('Gym', 60, 'Want', 'Health'),
  line('Music', 12, 'Want'), line('Streaming', 40, 'Want'), line('Books', 30, 'Want', 'Learning', { decision: 'Keep' }), line('Camp', null, 'Want'), line('Phone', 50), line('App', 80, null, null, { decision: 'Cancel' })];
const MATTERS = ['Family', 'Health', 'Learning', 'Giving'];
// The roof is a need: 4,800 over 24 months = 200. The house: 36,000 less 9,000 saved, over 36 months = 750. The wedding is
// already set aside: 750 left over 3 months = 250. The boat has no date, so no number.
const GOALS = [{ id: 'g2', name: 'House', tag: 'Want', date: '2029-12', target: 36000, saved: 9000, monthly: 750 }, { id: 'g3', name: 'Boat', tag: 'Wish', date: null, target: 3000, monthly: null },
  { id: 'g4', name: 'Wedding', tag: null, date: '2027-03', target: 900, saved: 150, monthly: 250, setAside: true }, { id: 'g1', name: 'Roof', tag: 'Need', date: '2028-12', target: 4800, monthly: 200 }];
const ids = rows => rows.map(r => r.name);

test('fund first: needs, goals you need, your priorities in your order, goals you want by date, then wishes', () => {
  const F = rkFund({ lines: LINES, matters: MATTERS, goals: GOALS });
  assert.deepEqual(ids(F.rows), ['Your needs', 'Roof', 'Family', 'Health', 'Learning', 'Giving', 'Wedding', 'House', 'Boat']);
  assert.deepEqual(F.rows.map(r => r.amt), [2000, 200, 200, 60, 30, null, 250, 750, null], 'what each needs a month; none is ever a zero');
  const family = F.rows[2];
  assert.deepEqual([family.n, family.inNeeds, family.nNeeds], [1, 2000, 2], 'rent and groceries serve Family too, and are counted once, in the needs');
  assert.equal(F.own, true);
});

test('a kept order: the priorities keep their places, what is gone drops out and what is new joins at the end', () => {
  const kept = ['g2', RK_SLOT, 'gone', RK_SLOT, 'g1'];
  const F = rkFund({ lines: LINES, matters: MATTERS, goals: GOALS, kept });
  assert.deepEqual(ids(F.rows), ['Your needs', 'House', 'Family', 'Health', 'Learning', 'Giving', 'Roof', 'Wedding', 'Boat'], 'two new words go after the last one, two new goals at the end');
  assert.deepEqual(ids(rkFund({ lines: LINES, matters: ['Health'], goals: GOALS.slice(0, 1), kept }).rows), ['Your needs', 'House', 'Health'], 'a shorter list leaves no hole');
  assert.equal(F.own, false);
});

test('up and down: one step each, never past the ends, and a priority moved past another changes the list itself', () => {
  const F = rkFund({ lines: LINES, matters: MATTERS, goals: GOALS });
  assert.equal(rkMove(F.rows, 'g:g1', -1), null, 'the first row cannot go above the needs');
  assert.equal(rkMove(F.rows, 'g:g3', 1), null);
  assert.deepEqual(ids(rkMove(F.rows, 'g:g2', -1)).slice(-3), ['House', 'Wedding', 'Boat']);
  const swapped = rkKeep(rkMove(F.rows, 'm:Health', -1));
  assert.deepEqual(swapped.matters, ['Health', 'Family', 'Learning', 'Giving']);
  assert.deepEqual(swapped.fund, ['g1', '*', '*', '*', '*', 'g4', 'g2', 'g3']);
  const past = rkKeep(rkMove(F.rows, 'm:Family', -1)); // past a goal: the words keep their own order
  assert.deepEqual([past.matters, past.fund.slice(0, 3)], [MATTERS, ['*', 'g1', '*']]);
  assert.deepEqual(ids(rkFund({ lines: LINES, matters: swapped.matters, goals: GOALS, kept: swapped.fund }).rows).slice(1, 4), ['Roof', 'Health', 'Family'], 'kept, it reads back the same');
});

test('remove first: Try to cut, then wants with no priority, then the lowest priority up; largest first', () => {
  const R = rkRemove({ lines: LINES, matters: MATTERS });
  assert.deepEqual(ids(R.rows), ['App', 'Streaming', 'Music', 'Gym', 'Dining']);
  assert.deepEqual(R.rows.map(r => r.running), [80, 120, 132, 192, 392]);
  assert.equal(R.total, 392);
  assert.deepEqual(R.out, { needs: 2, keep: 1, untagged: 1, untaggedAmt: 50, blank: 1 }, 'a line with no tag is not called a want; one with no amount is counted apart');
  assert.deepEqual([R.rows[0].cutting, R.rows[3].serves, R.rows[3].listed], [true, 'Health', true]);
});

test('remove first in your own order: kept rows stay put, a new one joins at the end, a need never gets on it', () => {
  const kept = ['Dining', 'Rent', 'App', 'Dining'];
  const R = rkRemove({ lines: LINES, matters: MATTERS, kept });
  assert.deepEqual(ids(R.rows), ['Dining', 'App', 'Streaming', 'Music', 'Gym']);
  assert.deepEqual(ids(rkMove(R.rows, 'App', -1)).slice(0, 2), ['App', 'Dining']);
  assert.equal(rkRemove({ lines: [line('Rent', 1500, 'Need', null, { decision: 'Cancel' })] }).rows.length, 0, 'a need marked Try to cut stays off: a lower price is a different question');
});

test('where the money comes from: the dated goals, what is left in the month, and how far down the list to go', () => {
  const fund = rkFund({ lines: LINES, matters: MATTERS, goals: GOALS }).rows, remove = rkRemove({ lines: LINES, matters: MATTERS }).rows, at = surplus => rkCover({ fund, remove, surplus });
  assert.deepEqual(at(1000), { ready: true, goals: 2, need: 950, aside: 250, surplus: 1000, gap: 0, n: 0, freed: 0, still: 0 }, 'roof 200 and house 750; the wedding is already set aside');
  assert.deepEqual(at(800), { ready: true, goals: 2, need: 950, aside: 250, surplus: 800, gap: 150, n: 4, freed: 192, still: 0 });
  assert.deepEqual(at(400), { ready: true, goals: 2, need: 950, aside: 250, surplus: 400, gap: 550, n: 5, freed: 392, still: 158 });
  assert.equal(at(-100).gap, 1050, 'a short month comes first');
  assert.equal(at(null).ready, false, 'with no take-home there is nothing to compare with');
  assert.equal(rkCoverWords(at(1000), money), 'Your goals with a date need $950 a month more than you set aside now. Your month has $1,000 left: that covers it.');
  assert.equal(rkCoverWords(at(800), money), 'Your goals with a date need $950 a month more than you set aside now and your month has $800 left, so $150 a month is still to find. The first 4 on Remove first free $192: that covers it.');
  assert.equal(rkCoverWords(at(400), money), 'Your goals with a date need $950 a month more than you set aside now and your month has $400 left, so $550 a month is still to find. All of Remove first frees $392. The other $158 takes a later date, a smaller amount or more coming in.');
  assert.match(rkCoverWords(rkCover({ fund: fund.filter(r => !r.setAside), remove, surplus: 1000 }), money), /^Your goals with a date need \$950 a month\. /);
  assert.equal(rkCoverWords(rkCover({ fund: [], remove, surplus: -60 }), money), 'Your month is $60 short. The first one on Remove first frees $80: that covers it.');
  assert.equal(rkCoverWords(rkCover({ fund: [], remove, surplus: 500 }), money), null, 'nothing to fund and nothing short: no line');
  assert.match(rkCoverWords(rkCover({ fund, remove: [], surplus: 0 }), money), /nothing is left in your month, so \$950 a month is still to find\. Tag the wants/);
});

test('two facts, no verdict: a priority with nothing on the Budget, and wants with no priority picked', () => {
  assert.deepEqual(rkFacts({ lines: LINES, matters: MATTERS }), { empty: ['Giving'], wants: 3, wantsAmt: 52 });
});

// ---------- the plan itself ----------
function plan() {
  const s = new Store(newHousehold('Test'));
  s.setDoc('profile', { whatMatters: ['Family', 'Health'] });
  s.add('income', { name: 'Job', amount: 4000, per: 'month', values: { takeHome: 1 } }, { type: 'W-2 job' });
  const bill = (name, amount, category, values = {}) => s.add('bill', { name, amount, per: 'month', values: { category, ...values } });
  bill('Rent', 1500, 'Rent', { need: 'Need' }); bill('Dining', 200, 'Dining out', { need: 'Want', serves: 'Family' }); bill('Music', 12, 'Subscriptions', { need: 'Want' });
  const goal = (name, amount, values) => s.add('milestone', { name, amount, values: { mode: 'date', ...values } }, { type: 'Custom' });
  goal('Roof', 4800, { date: '2028-12-01', tag: 'Need' }); goal('Boat', 3000, { date: null, tag: 'Wish' }); goal('Old trip', 500, { date: '2026-06-01' });
  s.add('milestone', { name: 'Coast FI', values: { mode: 'date', date: '2030-01-01' } }, { type: 'Coast FI' });
  s.add('event', { name: 'Wedding', amount: 900, values: { month: '2027-03', saved: 150, sinking: true } }, { type: 'Custom' });
  s.add('event', { name: 'Trip', amount: 700, values: { month: '2027-05' } }, { type: 'Custom' });
  s.add('account', { name: 'Savings', values: { balance: 5000, tags: [{ name: 'Roof', dollars: 1200, target: null, date: null }] } }, { type: 'HYSA' });
  return s;
}

test('the goals come from the plan with the engines\' own months: a purpose tag counts, a goal with no date has no number', () => {
  const G = rankGoalsOf(plan().records, NOW), by = n => G.find(g => g.name === n);
  assert.deepEqual(G.map(g => g.name), ['Roof', 'Boat', 'Old trip', 'Wedding'], 'money milestones follow the FOO; a cost you are not saving for each month is not a goal here');
  assert.equal(by('Roof').monthly, (4800 - 1200) / 24, 'the tag on the account already holds 1,200');
  assert.deepEqual([by('Boat').monthly, by('Boat').date, by('Boat').saved], [null, null, null]);
  assert.deepEqual([by('Old trip').monthly, by('Old trip').past], [null, true]);
  assert.deepEqual([by('Wedding').monthly, by('Wedding').setAside], [250, true]);
});

test('on the plan: two lists, one undo for a move, and the plan\'s own numbers do not change', () => {
  const s = plan(), m = metrics(s.doc, REF, { now: NOW }), R = rankedOf(s.doc, m, s.records, { now: NOW });
  assert.deepEqual(ids(R.fund.rows), ['Your needs', 'Roof', 'Family', 'Health', 'Old trip', 'Wedding', 'Boat'].map(x => x));
  assert.deepEqual(ids(R.remove.rows), ['Music', 'Dining']);
  assert.equal(R.cover.need, 150);
  assert.equal(R.cover.surplus, m.surplus.value);
  const next = rkKeep(rkMove(R.fund.rows, 'm:Health', -1)), before = JSON.stringify(s.doc.profile.whatMatters);
  s.transaction('Move Health', () => { s.setDoc('settings', { ranked: { fund: next.fund, remove: null } }); s.setDoc('profile', { whatMatters: next.matters }); });
  const m2 = metrics(s.doc, REF, { now: NOW });
  assert.deepEqual(ids(rankedOf(s.doc, m2, s.records, { now: NOW }).fund.rows).slice(1, 4), ['Roof', 'Health', 'Family']);
  assert.deepEqual([m2.surplus.value, m2.fiNumber.value, m2.monthsToFi.value], [m.surplus.value, m.fiNumber.value, m.monthsToFi.value]);
  s.undo();
  assert.equal(JSON.stringify(s.doc.profile.whatMatters), before);
  assert.equal(s.doc.settings.ranked ?? null, null, 'one undo puts both back');
});

test('an empty plan has nothing to rank yet', () => {
  const s = new Store(newHousehold('Test'));
  const R = rankedOf(s.doc, metrics(s.doc, REF, { now: NOW }), s.records, { now: NOW });
  assert.equal(R.ready, false);
  assert.equal(R.fund.rows[0].amt, null, 'no line is tagged a need: no number, never a zero');
});
