// SPDX-License-Identifier: AGPL-3.0-only
// The standalone pages' pure part (js/solo.js): the path, the carried link, and "debt free by", checked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, newHousehold, exportFile, importFile } from '../js/records.js';
import { DEBT_BOOK, addRow, setField, setUnsure } from '../js/book.js';
import { SOLO, soloOf, carryUrl, debtFreeOf, EXTRAS, ORDERS } from '../js/solo.js';
import { progressOf } from '../js/journey.js';

const ref = JSON.parse(readFileSync(new URL('../data/reference-2026.json', import.meta.url)));
const now = new Date(2026, 10, 14);
const F = (sec, id) => DEBT_BOOK.sections.find(s => s.id === sec).front.find(f => f.id === id);
const debt = (s, sec, balance, apr, payment) => { const r = addRow(s, DEBT_BOOK, sec); setField(s, r.id, F(sec, 'balance'), balance, { now }); if (apr != null) setField(s, r.id, F(sec, 'apr'), apr, { now }); if (payment != null) setField(s, r.id, F(sec, 'payment'), payment, { now }); return r; };
const fresh = () => new Store(newHousehold({ name: 'My plan' }));

test('the path: each standalone names the next, and the last is the whole plan', () => {
  assert.deepEqual(SOLO.map(x => x.id), ['first', 'end', 'quiz', 'debt', 'runway', 'skills', 'plan']); assert.equal(SOLO.at(-1).id, 'plan'); assert.equal(SOLO.at(-1).next, null);
  for (const s of SOLO.slice(0, -1)) { assert.ok(soloOf(s.next), s.id); assert.ok(s.nextLabel && s.title && s.page.endsWith('.html')); }
  assert.equal(carryUrl('plan', 'abc'), 'start.html#/open/abc'); assert.equal(carryUrl('debt', 'abc'), 'debt.html#/d/abc'); assert.equal(carryUrl('nope', 'abc'), null);
});

test('nothing owed yet: no date, and the page can say so', () => {
  assert.deepEqual(debtFreeOf(fresh().doc, ref, { now }), { ready: false, count: 0, total: 0 });
  // the mortgage is left out unless asked
  const s = fresh(); debt(s, 'home', 300000, 0.06, 2000); debt(s, 'cards', 1200, 0, 100);
  const out = debtFreeOf(s.doc, ref, { now }); assert.equal(out.months, 12); assert.equal(out.total, 1200); assert.deepEqual(out.mortgage, { count: 1, total: 300000, counted: false });
  const withIt = debtFreeOf(s.doc, ref, { withMortgage: true, now }); assert.equal(withIt.total, 301200); assert.ok(withIt.months > 200); assert.equal(withIt.mortgage.counted, true);
  const only = fresh(); debt(only, 'home', 300000, 0.06, 2000); assert.equal(debtFreeOf(only.doc, ref, { now }).ready, false); assert.equal(debtFreeOf(only.doc, ref, { now }).mortgage.count, 1); assert.equal(debtFreeOf(only.doc, ref, { withMortgage: true, now }).ready, true);
});

test('one debt at 0%: $1,200 at $100 a month is 12 months, gone Nov 2027, no interest', () => {
  const s = fresh(); debt(s, 'other', 1200, 0, 100);
  const R = debtFreeOf(s.doc, ref, { now });
  assert.equal(R.months, 12); assert.equal(R.date, 'Nov 2027'); assert.equal(Math.round(R.interest), 0); assert.equal(R.total, 1200); assert.equal(R.payments, 100); assert.equal(R.never, false);
  assert.equal(R.other, null); assert.equal(R.saved, null); assert.deepEqual(R.standIns, []);
});

test('one card at 12%: $1,000 at $100 a month, by hand', () => {
  // month by month at 1% a month: 1000 -> 910 -> 819.10 -> 727.29 -> 634.56 -> 540.91 -> 446.32 -> 350.78 -> 254.29 -> 156.83 -> 58.40 -> 0 (11 payments; the last is 58.98)
  const s = fresh(); debt(s, 'cards', 1000, 0.12, 100);
  const R = debtFreeOf(s.doc, ref, { now });
  assert.equal(R.months, 11); assert.equal(R.date, 'Oct 2027'); assert.ok(Math.abs(R.interest - 58.98) < 0.05, String(R.interest));
});

test('extra money: the same card with $100 more is gone in 6 months, and says what that kept', () => {
  const s = fresh(); debt(s, 'cards', 1000, 0.12, 100);
  const R = debtFreeOf(s.doc, ref, { extra: 100, now }); // 1000 -> 810 -> 618.10 -> 424.28 -> 228.52 -> 30.81 -> 0
  assert.equal(R.months, 6); assert.equal(R.saved.months, 5); assert.ok(R.saved.interest > 25 && R.saved.interest < 30, String(R.saved.interest));
});

test('two debts: highest rate first costs less; smallest first clears one sooner', () => {
  const s = fresh(); debt(s, 'cards', 5000, 0.25, 150); debt(s, 'other', 800, 0.05, 50);
  const A = debtFreeOf(s.doc, ref, { extra: 200, order: 'avalanche', now }), S = debtFreeOf(s.doc, ref, { extra: 200, order: 'snowball', now });
  assert.equal(A.first, 'Card 1'); assert.equal(S.first, 'Debt');
  assert.ok(A.interest < S.interest); assert.ok(S.firstWin < A.firstWin);
  assert.ok(Math.abs(A.other.moreInterest - (S.interest - A.interest)) < 1e-6); assert.equal(A.other.order, 'snowball');
  assert.equal(A.debts.length, 2); assert.ok(A.debts[0].month <= A.debts[1].month); assert.ok(A.debts.every(d => /^[A-Z][a-z]{2} 20\d\d$/.test(d.date)));
});

test('stand-ins are named: a rate marked not sure takes the typical one, a missing payment takes the minimum', () => {
  const s = fresh(); const c = debt(s, 'cards', 3000, null, null); setUnsure(s, c.id, F('cards', 'apr'));
  const R = debtFreeOf(s.doc, ref, { now });
  assert.deepEqual(R.standIns.map(x => x.what), ['rate', 'payment']); assert.equal(R.standIns[0].value, ref.typicalRates['Credit card']);
  assert.ok(R.ready && R.total === 3000);
});

test('payments that never win are said plainly, and extra fixes it', () => {
  const s = fresh(); debt(s, 'cards', 10000, 0.3, 200); // interest alone is 250 a month
  assert.equal(debtFreeOf(s.doc, ref, { now }).never, true);
  assert.equal(debtFreeOf(s.doc, ref, { extra: 250, now }).never, false);
});

test('carried forward: the same file opens in the whole plan with question 5 already answered', () => {
  const s = fresh(); debt(s, 'cards', 5000, 0.25, 150); s.setDoc('settings', { start: { soloExtra: 100 } });
  const there = new Store(importFile(JSON.stringify(exportFile(s.doc))));
  there.setDoc('profile', { birthYear: 1994 });
  const p = progressOf(there.doc, ref, { now });
  assert.equal(p.answered.card, true); assert.equal(p.answered.income, false);
  assert.equal(debtFreeOf(there.doc, ref, { extra: 100, now }).date, debtFreeOf(s.doc, ref, { extra: 100, now }).date);
});

test('the choices on the page', () => { assert.deepEqual(EXTRAS, [0, 50, 100, 250, 500]); assert.deepEqual(ORDERS.map(o => o[0]), ['avalanche', 'snowball']); });

import { runwayOf } from '../js/solo.js';
import { quizOf, pairOf, perceptionOf, groupOf, itemsFor, BANK, ELEMENTS, SCALE } from '../js/quiz.js';
import { MIRRORS } from '../js/mirror.js';
test('how long the money lasts, by hand', () => {
  const R = runwayOf({ cash: 9000, spending: 3000, now }); // 3 months exactly
  assert.equal(R.months, 3); assert.equal(R.whole, 3); assert.equal(R.date, 'Feb 2027'); assert.equal(R.covered, false);
  const S = runwayOf({ cash: 9000, spending: 3000, stillIn: 1000, cut: 0.2, now }); // out 2,400, gap 1,400: 6.43 months, against 4.5 with no cut
  assert.ok(Math.abs(S.months - 9000 / 1400) < 1e-9); assert.equal(S.whole, 6); assert.ok(Math.abs(S.extraMonths - (9000 / 1400 - 4.5)) < 1e-9);
  assert.equal(runwayOf({ cash: 500, spending: 2000, stillIn: 2500, now }).covered, true);
  assert.equal(runwayOf({ cash: 500, spending: 0, now }).ready, false);
  assert.ok(Math.abs(R.perThousand - 1000 / 3000 * 30.44) < 1e-9); // each $1,000 buys about 10 days
});
test('the money chart: the real bank, 10 inside 25 inside 100, half reverse-keyed', () => {
  assert.equal(BANK.length, 100); assert.equal(itemsFor('ten').length, 10); assert.equal(itemsFor('std').length, 25); assert.equal(itemsFor('full').length, 100);
  assert.ok(itemsFor('ten').every(i => i.std), 'the 10 lives inside the 25'); assert.equal(new Set(itemsFor('full').map(i => i.id)).size, 100);
  for (const e of ELEMENTS) { assert.equal(itemsFor('ten').filter(i => i.el === e.id).length, 2); assert.ok(MIRRORS.some(m => m.id === e.mirror), e.id); }
  const rev = BANK.filter(i => i.dir < 0).length; assert.ok(rev >= 40 && rev <= 55, String(rev));
  assert.equal(new Set(BANK.map(i => `${i.el}|${i.trait}`)).size, 25); // 25 scored traits across the five elements
  assert.equal(itemsFor('ten')[0].text, 'I know exactly what my money is for.'); // a gentle open
  assert.deepEqual(itemsFor('full').slice(0, 25).map(i => i.id), itemsFor('std').map(i => i.id)); // going deeper starts from what is answered
  for (const i of BANK) assert.ok(!/[\u2014\u2013]/.test(i.text) && i.text.endsWith('.'), i.text);
});
test('scoring by hand: reverse the minus items, average a trait, average the traits into the element', () => {
  assert.equal(quizOf({}).ready, false); assert.equal(quizOf({}).next, itemsFor('ten')[0].id);
  const all = (v, depth = 'ten') => Object.fromEntries(itemsFor(depth).map(i => [i.id, v]));
  const by = text => BANK.find(i => i.text.startsWith(text)).id;
  // the 10, all "strongly agree": plus items score 100, minus items score 0
  const Q = quizOf(all(5));
  const el = id => Q.scores.find(s => s.id === id).score;
  assert.equal(el('water'), 100); // Anxiety + and Avoidance +
  assert.equal(el('earth'), 100); // Holding on + and Cushion +
  assert.equal(el('air'), 50);    // Risk + (100) and Optimizing - (0)
  assert.equal(el('fire'), 50);   // Freedom + (100) and Status - (0)
  assert.equal(el('spirit'), 50); // Purpose + (100) and Enough - (0)
  assert.equal(quizOf(all(3)).even, true); assert.equal(quizOf(all(3)).scores.every(s => s.score === 50), true);
  // one trait from two statements: "Checking my balance..." (+) at 5 and "Money is one of the last things..." (-) at 4 -> (5 + 2) / 2 = 3.5 -> 63
  const two = quizOf({ ...all(3), [by('Checking my balance')]: 5, [by('Money is one of the last things')]: 4 });
  assert.equal(two.traits.find(t => t.name === 'Anxiety').score, 63); assert.equal(two.traits.find(t => t.name === 'Anxiety').n, 2);
  const R = quizOf({ ...all(3), [by('I always want a cushion')]: 5, [by('Spending money I can easily afford')]: 5, [by('What I want most from money')]: 1, [by("I'd be just as happy being rich")]: 5 });
  assert.equal(R.top.id, 'earth'); assert.equal(R.low.id, 'fire'); assert.equal(R.mirror, 'safe'); assert.equal(R.practice.stage, 'plan'); assert.match(R.words, /Earth \(security\)/);
  assert.equal(R.sun.el, 'earth'); assert.equal(R.complete, true);
  const S = quizOf(all(4, 'std'), 'std'); assert.ok(S.moon && S.moon.el === 'water'); assert.ok(S.rising); assert.equal(S.of, 25);
  assert.equal(quizOf(all(4), 'std').done, 10); assert.equal(quizOf(all(4), 'std').complete, false); // a finished 10 is 10 of the 25
});
test('two people: cover, a doubled habit, an open muscle, and how well one read the other', () => {
  const all = v => Object.fromEntries(itemsFor('ten').map(i => [i.id, v]));
  const by = text => BANK.find(i => i.text.startsWith(text)).id;
  const saver = { ...all(3), [by('I always want a cushion')]: 5, [by('Spending money I can easily afford')]: 5 }, spender = { ...all(3), [by('I always want a cushion')]: 1, [by('Spending money I can easily afford')]: 1 };
  const P = pairOf(saver, spender);
  assert.equal(P.widest.id, 'earth'); assert.equal(P.widest.gap, 100); assert.equal(P.widest.kind, 'cover'); assert.deepEqual(P.covered, ['Earth']); assert.equal(P.closest.gap, 0);
  assert.deepEqual(pairOf(saver, saver).doubled, ['Earth']); assert.deepEqual(pairOf(spender, spender).open, ['Earth']);
  assert.equal(pairOf({}, all(3)), null);
  // three people: covered when anyone has it, shared when everyone leans, open when nobody does
  const T = groupOf([saver, spender, all(3)]); assert.equal(T.size, 3); const earth = T.rows.find(r => r.id === 'earth'); assert.deepEqual(earth.scores, [100, 0, 50]); assert.equal(earth.kind, 'cover'); assert.equal(earth.strongest, 0); assert.equal(T.widest.id, 'earth');
  assert.deepEqual(groupOf([saver, saver, saver]).doubled, ['Earth']); assert.deepEqual(groupOf([spender, spender, spender, spender]).open, ['Earth']); assert.equal(groupOf([saver]), null); assert.equal(groupOf([saver, {}]), null);
  const G = perceptionOf(all(3), saver); // guessed the middle; they are a strong saver
  assert.equal(G.miss.id, 'earth'); assert.equal(G.miss.off, -50); assert.equal(G.close.length, 4); assert.equal(G.average, 10);
});
import { backwardsOf } from '../js/solo.js';
import { fiDate as fiDateForAudit } from '../js/math/fi.js';
test('start at the finish line: each answer unlocks the next step, backwards to today, by hand', () => {
  const wr = ref.presets.withdrawalRate.default, r = ref.presets.realReturn.default, i = (1 + r) ** (1 / 12) - 1; // the plan's own pace a month (M53)
  assert.equal(backwardsOf({ ref, now }).step, 1);
  const a = backwardsOf({ need: 4000, per: 'month', ref, now });
  assert.equal(a.step, 2); assert.ok(Math.abs(a.total - 48000 / wr) < 1e-6); assert.ok(Math.abs(a.aMonth - 4000) < 1e-9);
  assert.ok(Math.abs(backwardsOf({ need: 48000, per: 'year', ref, now }).total - a.total) < 1e-6); assert.equal(backwardsOf({ need: 1000000, per: 'total', ref, now }).total, 1000000);
  const b = backwardsOf({ need: 4000, years: 20, ref, now }); assert.equal(b.step, 3); assert.equal(b.byYear, 2046);
  const c = backwardsOf({ need: 4000, years: 20, have: 50000, ref, now }); assert.equal(c.step, 4);
  const n = 240, grown = 50000 * (1 + i) ** n, pmt = (a.total - grown) * i / ((1 + i) ** n - 1);
  assert.ok(Math.abs(c.needed - pmt) < 1e-6); assert.ok(Math.abs(c.grown - grown) < 1e-6);
  // check the payment the long way: grow what you have and add the payment each month for 240 months
  let v = 50000; for (let k = 0; k < n; k++) v = v * (1 + i) + c.needed; assert.ok(Math.abs(v - a.total) < 0.01, String(v));
  const d = backwardsOf({ need: 4000, years: 20, have: 50000, takeHome: 5000, spending: 3800, ref, now });
  assert.equal(d.step, 5); assert.equal(d.left, 1200); assert.ok(Math.abs(d.gap - (c.needed - 1200)) < 1e-9); assert.equal(d.onTrack, d.gap <= 0);
  let w = 50000, m = 0; while (w < a.total && m < 1200) { w = w * (1 + i) + 1200; m++; } assert.ok(Math.abs(d.months - m) <= 1, `${d.months} vs ${m}`);
  if (d.gap > 0) { assert.ok(Math.abs(d.spendToClose - (3800 - d.gap)) < 1e-9); assert.ok(Math.abs(d.earnToClose - (5000 + d.gap)) < 1e-9); }
  // one answer: the finish line and the whole plan (M53) name the same month for the same money (second engine, Nov 14 2026)
  assert.ok(Math.abs(d.months - fiDateForAudit({ invested: 50000, monthlyInvesting: 1200, realReturn: r, target: a.total }).value) <= 1);
  assert.equal(backwardsOf({ need: 1000, years: 10, have: 2000000, ref, now }).alreadyThere, true);
  assert.equal(backwardsOf({ need: 4000, years: 20, have: 0, takeHome: 3000, spending: 3000, ref, now }).months, null); // nothing left over, nothing invested: no date
});

import { COLLAPSE, collapseOf } from '../js/collapse.js';
test('quantum collapse: every question is path-changing, the meter is honest arithmetic, and early exits skip the rest', () => {
  assert.equal(collapseOf({}).total, 6 * 5 * 5 * 4 * 4); assert.equal(collapseOf({}).left, 6 * 5 * 5); // nothing gated yet counts until its gate opens
  assert.equal(collapseOf({}).next.id, 'work');
  const behind = collapseOf({ work: 'job', press: 'behind' }); // being behind settles it: no cushion, match or goal question
  assert.equal(behind.done, true); assert.equal(behind.shortened, true); assert.equal(behind.left, 1); assert.equal(behind.move.id, 'stabilize'); assert.equal(behind.move.page, 'runway'); assert.equal(behind.mirror, 'guide');
  assert.equal(collapseOf({ work: 'job', press: 'cards' }).next.id, 'cushion');
  const cards = collapseOf({ work: 'job', press: 'cards', cushion: '1', match: 'some' }); assert.equal(cards.move.id, 'match'); assert.match(cards.notes[0], /Then the card debt/); // the plan's order: the full match comes before extra debt payments
  assert.equal(collapseOf({ work: 'job', press: 'cards', cushion: '1', match: 'all' }).move.id, 'debt'); assert.equal(collapseOf({ work: 'job', press: 'cards', cushion: '0', match: 'some' }).move.id, 'cushion');
  assert.equal(collapseOf({ work: 'self', press: 'none', cushion: '3' }).next.id, 'want'); // no match question for the self-employed
  const fin = collapseOf({ work: 'job', press: 'none', cushion: '6', match: 'all', want: 'enjoy' }); assert.equal(fin.move.id, 'finish'); assert.equal(fin.mirror, 'enjoy'); assert.equal(fin.move.page, 'end');
  assert.equal(collapseOf({ work: 'job', press: 'none', cushion: '3', match: 'some', want: 'date' }).move.id, 'match');
  assert.equal(collapseOf({ work: 'job', press: 'none', cushion: '0', match: 'all', want: 'date' }).move.id, 'cushion');
  // SLAM-TOOLS-1: "I'm not sure" about the cushion is never read as a range: the move is to find the number
  const un = collapseOf({ work: 'job', press: 'none', cushion: 'unsure', match: 'all', want: 'date' }); assert.equal(un.move.id, 'know'); assert.equal(un.move.page, 'runway'); assert.equal(un.mirror, 'date');
  assert.equal(collapseOf({ work: 'job', press: 'cards', cushion: 'unsure', match: 'some' }).move.id, 'know', 'before the match and the debt, like a cushion of less than a month');
  assert.match(collapseOf({ work: 'job', press: 'cards', cushion: 'unsure', match: 'all' }).notes[0], /once you know your cushion/);
  assert.equal(collapseOf({ work: 'between', press: 'none', cushion: 'unsure' }).move.id, 'bridge'); assert.equal(collapseOf({ work: 'self', press: 'thin', cushion: 'unsure' }).move.id, 'know');
  const bridge = collapseOf({ work: 'between', press: 'none', cushion: '1' }); assert.equal(bridge.move.id, 'bridge'); assert.equal(bridge.shortened, true);
  const pslf = collapseOf({ work: 'job', press: 'forgive', cushion: '3', match: 'all', want: 'safe' }); assert.match(pslf.notes[0], /forgiveness track/); assert.notEqual(pslf.move.id, 'debt'); // never told to rush forgiven loans
  assert.match(collapseOf({ work: 'both', press: 'cards', cushion: '1', match: 'unsure' }).notes.join(' '), /Ask HR.*tax money aside/s);
  let left = collapseOf({}).left; for (const step of [{ work: 'job' }, { work: 'job', press: 'none' }, { work: 'job', press: 'none', cushion: '3' }, { work: 'job', press: 'none', cushion: '3', match: 'all' }]) { const c = collapseOf(step); assert.ok(c.left <= left, JSON.stringify(step)); left = c.left; }
  for (const q of COLLAPSE) assert.ok(q.options.length >= 4 && q.ask.endsWith('?'));
});

import { soloProgress, USES, SECONDS_EACH } from '../js/solo.js';
import { answer } from '../js/journey.js';
import { newAccount, activeSpace, addShared, switchTo, removeSpace, joinShared, canOpen, rename, nameSpace, memoryAdapter, deviceAdapter } from '../js/accounts.js';
import { cloudOf } from '../js/cloud.js';
test('what is done, and what carrying answers forward saved, counted by hand', () => {
  const s = fresh(); let P = soloProgress(s.doc, ref);
  assert.equal(P.done, 0); assert.equal(P.of, 7); assert.equal(P.next.id, 'first'); assert.equal(P.reused, 0);
  s.setDoc('settings', { start: { collapse: { work: 'job', press: 'behind' }, goal: { need: 4000, per: 'month', years: 20 } } });
  answer(s, 'invested', { invested: 25000 }); answer(s, 'income', { takeHome: 5000 }); answer(s, 'spending', { gut: 3800 });
  P = soloProgress(s.doc, ref);
  assert.deepEqual(P.steps.filter(x => x.done).map(x => x.id), ['first', 'end']); assert.equal(P.next.id, 'quiz');
  // invested: finish line + plan (1 reuse). income: finish line + plan (1). spending: finish line + runway + plan (2). 4 in all.
  assert.equal(P.answers, 3); assert.equal(P.reused, 4); assert.equal(P.minutesSaved, Math.round(4 * SECONDS_EACH / 60));
  assert.equal(P.steps.find(x => x.id === 'runway').ready, 1); assert.equal(P.steps.find(x => x.id === 'runway').started, true);
  debt(s, 'cards', 5000, 0.25, 150); answer(s, 'cash', { checking: 0, savings: 5000 });
  P = soloProgress(s.doc, ref, { planDone: true });
  assert.deepEqual(P.steps.filter(x => !x.done).map(x => x.id), ['quiz', 'skills']); assert.equal(P.reused, 4 + 1 + 1);
  for (const id of Object.keys(USES)) assert.ok(SOLO.some(x => x.id === id), id);
});
test('accounts and spaces: mine is mine, ours is open to both and nobody else', () => {
  let a = newAccount('Eli', now); assert.equal(a.spaces.length, 1); assert.equal(activeSpace(a).kind, 'mine'); assert.equal(a.since, '2026-11-14');
  const mine = activeSpace(a); a = addShared(a, ['Sam']); const ours = activeSpace(a);
  assert.equal(ours.kind, 'shared'); assert.deepEqual(ours.members, ['Eli', 'Sam']);
  assert.equal(canOpen(mine, 'Eli'), true); assert.equal(canOpen(mine, 'Sam'), false); assert.equal(canOpen(ours, 'Sam'), true); assert.equal(canOpen(ours, 'Pat'), false);
  a = switchTo(a, mine.id); assert.equal(activeSpace(a).id, mine.id); assert.equal(switchTo(a, 'nope').active, mine.id);
  assert.equal(removeSpace(a, mine.id).spaces.length, 2); // your own space cannot be removed
  // poly friendly: a shared space holds any number of people, and a person can hold several shared spaces
  const three = addShared(newAccount('Eli', now), ['Sam', 'Pat']), tri = activeSpace(three); assert.deepEqual(tri.members, ['Eli', 'Sam', 'Pat']); for (const who of ['Eli', 'Sam', 'Pat']) assert.equal(canOpen(tri, who), true); assert.equal(canOpen(tri, 'Lee'), false);
  const two = addShared(three, ['Lee']); assert.deepEqual(two.spaces.map(x => x.name), ['Mine', 'Ours', 'Shared plan 2']); assert.equal(nameSpace(two, activeSpace(two).id, 'Household').spaces[2].name, 'Household'); assert.equal(nameSpace(two, two.spaces[0].id, 'X').spaces[0].name, 'Mine');
  assert.equal(removeSpace(a, ours.id).spaces.length, 1);
  let b = joinShared(newAccount('Sam', now), ours); assert.equal(activeSpace(b).id, ours.id); assert.equal(b.spaces.length, 2); assert.equal(joinShared(b, ours).spaces.length, 2);
  assert.deepEqual(activeSpace(rename(a = switchTo(a, ours.id), 'Eli Z')).members, ['Eli Z', 'Sam']);
  const d = memoryAdapter(); d.saveAccount(a); d.saveSpace(ours.id, 'packed'); assert.equal(d.loadAccount().name, 'Eli'); assert.equal(d.loadSpace(ours.id), 'packed'); assert.equal(d.loadSpace('x'), null); d.signOut(); assert.equal(d.loadAccount(), null);
});
import { makeCloud } from '../tools/e2e/mock-cloud.mjs';
import { sessionFromHash, cloudConfig } from '../js/cloud.js';
import { pullAll, defaultMerge, pusher, stampKey } from '../js/sync.js';
const box = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, m }; };
test('the server adapter is off without keys', async () => {
  assert.equal(cloudOf(null), null); assert.equal(cloudOf({ url: 'https://x' }), null);
  assert.equal(await cloudConfig(async () => ({ ok: false }), box()), null);
  assert.deepEqual(await cloudConfig(async () => ({ ok: true, json: async () => ({ url: 'https://p.supabase.co', key: 'k' }) }), box()), { url: 'https://p.supabase.co', key: 'k' });
  const S = sessionFromHash('#access_token=abc&refresh_token=def&expires_in=3600&type=magiclink'); assert.equal(S.access_token, 'abc'); assert.equal(S.refresh_token, 'def'); assert.equal(sessionFromHash('#/d/xyz'), null);
});
test('signing in with the emailed code, then your account and your spaces, against the same rules as the database', async () => {
  const srv = makeCloud(), cfg = { url: 'http://cloud', key: 'pub' };
  const eli = cloudOf(cfg, { fetcher: srv.fetch, ls: box() }), sam = cloudOf(cfg, { fetcher: srv.fetch, ls: box() }), pat = cloudOf(cfg, { fetcher: srv.fetch, ls: box() });
  assert.equal(eli.signedIn(), false); assert.equal(await eli.sendLink('eli@x.co', 'https://site/one.html'), true); assert.equal(srv.db.sent[0].redirect, 'https://site/one.html');
  assert.equal(await eli.verifyCode('eli@x.co', '000000'), false); assert.equal(await eli.verifyCode('eli@x.co', ' 123456 '), true); assert.equal(eli.signedIn(), true); assert.equal(eli.email(), 'eli@x.co');
  assert.equal(await eli.loadAccount(), null); let a = newAccount('Eli', now); await eli.saveAccount(a); assert.equal((await eli.loadAccount()).name, 'Eli');
  const mine = activeSpace(a).id; assert.ok(mine.length >= 24, 'a space id is long enough that it cannot be guessed');
  assert.equal(await eli.loadSpace(mine), null); await eli.saveSpace(mine, 'v1'); assert.equal((await eli.loadSpace(mine)).packed, 'v1'); await eli.saveSpace(mine, 'v2'); assert.equal((await eli.loadSpace(mine)).packed, 'v2');
  for (const [c, e] of [[sam, 'sam@x.co'], [pat, 'pat@x.co']]) { await c.sendLink(e); await c.verifyCode(e, '123456'); }
  assert.equal(await sam.loadAccount(), null, 'another person sees no account of yours'); assert.equal(await sam.loadSpace(mine), null, 'and cannot read your space');
  await assert.rejects(() => sam.saveSpace(mine, 'theirs'), /cloud 409/); assert.equal((await eli.loadSpace(mine)).packed, 'v2', 'nor write it');
  a = addShared(a, ['Sam']); const ours = activeSpace(a).id; await eli.saveSpace(ours, 'ours-1');
  await sam.joinSpace(ours); assert.equal((await sam.loadSpace(ours)).packed, 'ours-1'); await sam.saveSpace(ours, 'ours-2'); assert.equal((await eli.loadSpace(ours)).packed, 'ours-2', 'both members read and write the shared one');
  assert.equal(await pat.loadSpace(ours), null, 'a third person does not');
  await pat.joinSpace(ours); await pat.saveSpace(ours, 'ours-3'); assert.equal((await eli.loadSpace(ours)).packed, 'ours-3'); assert.equal((await sam.loadSpace(ours)).packed, 'ours-3', 'with the invite, a third person joins and all three share it');
  const lee = cloudOf(cfg, { fetcher: srv.fetch, ls: box() }); await lee.sendLink('lee@x.co'); await lee.verifyCode('lee@x.co', '123456'); assert.equal(await lee.loadSpace(ours), null, 'and someone without the invite still cannot');
});
test('a session that has run out is renewed without asking again', async () => {
  let t = 1_000_000; const srv = makeCloud({ now: () => t, ttl: 3600 }), c = cloudOf({ url: 'http://cloud', key: 'pub' }, { fetcher: srv.fetch, ls: box(), now: () => t });
  await c.sendLink('eli@x.co'); await c.verifyCode('eli@x.co', '123456'); await c.saveAccount({ name: 'Eli', spaces: [] });
  t += 2 * 3600 * 1000; assert.equal((await c.loadAccount()).name, 'Eli'); assert.equal(c.signedIn(), true);
});
test('sync: a second phone picks up the plan, the newest save wins, and work done before signing in is kept', async () => {
  const srv = makeCloud(), cfg = { url: 'http://cloud', key: 'pub' };
  const phone = { ls: box() }, laptop = { ls: box() };
  for (const d of [phone, laptop]) { d.device = deviceAdapter(d.ls); d.cloud = cloudOf(cfg, { fetcher: srv.fetch, ls: d.ls }); await d.cloud.sendLink('eli@x.co'); await d.cloud.verifyCode('eli@x.co', '123456'); }
  const a = newAccount('Eli', now), id = activeSpace(a).id; phone.device.saveAccount(a); phone.device.saveSpace(id, 'plan-1');
  let r = await pullAll(phone.device, phone.cloud, { ls: phone.ls }); assert.deepEqual(r.pushed, [id]); // first sign-in sends it up
  r = await pullAll(laptop.device, laptop.cloud, { ls: laptop.ls }); assert.deepEqual(r.pulled, [id]); assert.equal(laptop.device.loadSpace(id), 'plan-1'); assert.equal(laptop.device.loadAccount().name, 'Eli');
  await new Promise(z => setTimeout(z, 5)); laptop.device.saveSpace(id, 'plan-2'); const P = pusher(laptop.device, laptop.cloud, { ls: laptop.ls, wait: 0 }); P.push(id); await P.flush();
  r = await pullAll(phone.device, phone.cloud, { ls: phone.ls }); assert.deepEqual(r.pulled, [id]); assert.equal(phone.device.loadSpace(id), 'plan-2');
  assert.deepEqual((await pullAll(phone.device, phone.cloud, { ls: phone.ls })), { account: false, pulled: [], pushed: [] }); // in step: nothing moves
  // a tablet that already held its own plan before signing in keeps it, beside the account's
  const tab = { ls: box() }; tab.device = deviceAdapter(tab.ls); tab.cloud = cloudOf(cfg, { fetcher: srv.fetch, ls: tab.ls }); await tab.cloud.sendLink('eli@x.co'); await tab.cloud.verifyCode('eli@x.co', '123456');
  const local = newAccount('Me', now), lid = activeSpace(local).id; tab.device.saveAccount(local); tab.device.saveSpace(lid, 'typed-before');
  await pullAll(tab.device, tab.cloud, { ls: tab.ls }); const merged = tab.device.loadAccount();
  assert.deepEqual(merged.spaces.map(s => s.kind), ['mine', 'extra']); assert.equal(merged.spaces[1].name, 'From this device'); assert.equal(tab.device.loadSpace(id), 'plan-2'); assert.equal((await tab.cloud.loadSpace(lid)).packed, 'typed-before');
  assert.equal(defaultMerge(newAccount('Me', now), a).spaces.length, 1); // an empty local plan is not carried
  assert.ok(stampKey(id).includes(id));
});

test('what a trip really costs: the price grown to 65, the same trip by age, and how far it moves the date', async () => {
  const { tripCostOf, TRIP_AGES } = await import('../js/solo.js');
  const r = ref.presets.realReturn.default, wr = ref.presets.withdrawalRate.default;
  assert.equal(tripCostOf({ cost: 3000, ref }).ready, false, 'needs an age');
  assert.equal(tripCostOf({ age: 25, ref }).ready, false, 'needs a price');
  const a = tripCostOf({ cost: 3000, age: 25, ref });
  assert.ok(Math.abs(a.grown - 3000 * (1 + r) ** 40) < 1e-6); assert.ok(Math.abs(a.aYear - a.grown * wr) < 1e-9); assert.equal(a.delay, null);
  assert.deepEqual(a.byAge.map(x => x.age), TRIP_AGES);
  for (let i = 1; i < a.byAge.length; i++) assert.ok(a.byAge[i].grown < a.byAge[i - 1].grown, 'the same trip costs less the older you are');
  assert.equal(tripCostOf({ cost: 3000, age: 70, ref }).grown, 3000, 'past 65 the price is the cost');
  // with the plan's numbers: $20,000 invested, $1,000 a month left over, $3,000 a month of spending
  const b = tripCostOf({ cost: 3000, age: 25, invested: 20000, monthly: 1000, spending: 3000, ref });
  const g = (1 + r) ** (1 / 12), months = B => { let n = 0, v = B; while (v < 3000 * 12 / wr) { v = v * g + 1000; n++; } return n; };
  assert.equal(b.before, months(20000)); assert.equal(b.after, months(17000)); assert.equal(b.delay, b.after - b.before); assert.ok(b.delay >= 1 && b.delay <= 4);
  assert.ok(Math.abs(b.share - 0.15) < 1e-12); assert.equal(b.monthsOfSaving, 3);
  assert.equal(tripCostOf({ cost: 3000, age: 25, invested: 20000, monthly: 0, spending: 3000, ref }).delay, null, 'nothing left over: no date to move');
});

test('what a habit costs: ten years at the plan\'s pace, and what pays for it forever', async () => {
  const { habitCostOf } = await import('../js/solo.js');
  const r = ref.presets.realReturn.default, wr = ref.presets.withdrawalRate.default;
  assert.equal(habitCostOf({ ref }).ready, false);
  const m = habitCostOf({ amount: 100, per: 'month', ref });
  // by hand, a month at a time: grow, then add $100, 120 times
  { const g = (1 + r) ** (1 / 12); let v = 0; for (let i = 0; i < 120; i++) v = v * g + 100; assert.ok(Math.abs(m.grown - v) < 1e-6); }
  assert.equal(m.spent, 12000); assert.ok(Math.abs(m.needs - 1200 / wr) < 1e-9, '$100 a month needs 25 times its year at 4%');
  assert.ok(Math.abs(m.growth - (m.grown - 12000)) < 1e-9);
  const w = habitCostOf({ amount: 1, per: 'week', ref });
  // Mr. Money Mustache's 752 compounds 7% in weekly pieces; at the plan's pace (a year is 7% and no more) it is about 743
  if (r === 0.07) { assert.ok(Math.abs(w.times - 742.8) < 0.1); assert.ok(Math.abs(habitCostOf({ amount: 1, per: 'month', ref }).times - 171.1) < 0.1); }
  assert.deepEqual(m.byYears.map(y => y.years), [5, 10, 20, 30]); assert.ok(Math.abs(m.byYears[1].grown - m.grown) < 1e-9);
});

test('what a loan really costs: the payment, the interest, the same payment invested, and the FI view', async () => {
  const { loanCostOf } = await import('../js/solo.js');
  assert.equal(loanCostOf({ amount: 30000, apr: 0.07, ref }).ready, false, 'needs the years');
  const L = loanCostOf({ amount: 30000, apr: 0.07, years: 5, ref });
  assert.ok(Math.abs(L.payment - 594.04) < 0.005, 'the standard payment on $30,000 at 7% over 60 months');
  // by hand: step 60 months
  { let b = 30000, interest = 0; for (let k = 0; k < 60; k++) { const i = b * 0.07 / 12; interest += i; b += i - L.payment; } assert.ok(Math.abs(b) < 0.01, 'ends at zero'); assert.ok(Math.abs(L.interest - interest) < 0.01); }
  assert.ok(Math.abs(L.paid - (30000 + L.interest)) < 0.01); assert.ok(L.interestToday < L.interest);
  assert.ok(Math.abs(L.fiNumber - L.payment * 12 / ref.presets.withdrawalRate.default) < 1e-9);
  { const g = (1 + ref.presets.realReturn.default) ** (1 / 12); let v = 0; for (let k = 0; k < 60; k++) v = v * g + L.payment; assert.ok(Math.abs(L.invested - v) < 1e-6); }
  const zero = loanCostOf({ amount: 12000, apr: 0, years: 2, ref });
  assert.equal(zero.payment, 500); assert.ok(Math.abs(zero.interest) < 1e-9);
});

test('the surprise bill drill says how its interest is counted', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../js/drills.js', import.meta.url), 'utf8');
  assert.match(src, /Carried for three months before you clear it/); assert.doesNotMatch(src, /Paid back over three months/);
});

test('if the pay stopped: the ladder in order, on a copy, from the person\'s own answers only', async () => {
  const { stoppedPayOf } = await import('../js/solo.js');
  const { answer } = await import('../js/journey.js');
  const s = new Store(newHousehold({ name: 'Me' })); s.setDoc('profile', { birthYear: 1994, state: 'NY' });
  assert.equal(stoppedPayOf(s.doc, ref).ready, false, 'nothing on file');
  answer(s, 'spending', { gut: 3500 }); answer(s, 'income', { takeHome: 4500 });
  assert.equal(stoppedPayOf(s.doc, ref).ready, false, 'needs cash too');
  answer(s, 'cash', { checking: 1500, savings: 6000 });
  const before = JSON.stringify(s.doc), a = stoppedPayOf(s.doc, ref, { now });
  assert.equal(JSON.stringify(s.doc), before, 'the plan itself is untouched: it still has its pay');
  assert.ok(Math.abs(a.runway - 7500 / 3500) < 1e-9, '$7,500 at $3,500 a month');
  assert.deepEqual(a.used.map(r => r.id), ['buffer', 'littleE', 'bigE']); assert.ok(Math.abs(a.used.reduce((t, r) => t + r.amount, 0) - 7500) < 1e-6);
  assert.ok(!a.used.some(r => r.id === 'invest'), 'no investments on file, so that rung is not used');
  answer(s, 'invested', { invested: 40000 });
  const b = stoppedPayOf(s.doc, ref, { now });
  assert.ok(Math.abs(b.runway - 47500 / 3500) < 1e-9); assert.equal(b.used.at(-1).id, 'invest'); assert.equal(Math.floor(b.used.at(-1).month), 2, 'investments are first reached in the third month');
});

// ---------- The canon pack (Run 5): eight small calculators, each checked by hand ----------
test('working years at a savings rate: the ladder, five more points, and the table as printed', async () => {
  const { workYearsOf } = await import('../js/solo.js');
  const { yearsAtRate, MMM } = await import('../js/math/simple.js');
  assert.equal(workYearsOf({ ref }).ready, false);
  const a = workYearsOf({ takeHome: 5000, spending: 2500, ref });
  assert.ok(Math.abs(a.rate - 0.5) < 1e-12); assert.equal(a.kept, 2500);
  // by hand at the printed assumptions (5% real, 4%): months until 2,500 a month grows to 25 x 30,000 = 750,000
  const g = 1.05 ** (1 / 12); let b = 0, m = 0; while (b < 750000) { b = b * g + 2500; m += 1; }
  assert.ok(Math.abs(a.printed - m / 12) <= 1 / 12 + 1e-9, 'within a month of stepping it by hand'); assert.ok(a.printed > 16 && a.printed < 17.5, 'the printed table says 17 at 50%');
  assert.ok(Math.abs(a.up - 0.55) < 1e-12); assert.ok(a.gain > 0 && Math.abs(a.gain - (a.years - a.yearsUp)) < 1e-12); assert.ok(Math.abs(a.moreAMonth - 250) < 1e-9);
  assert.equal(a.ladder.length, 7); assert.ok(a.ladder.every((r, i, l) => i === 0 || r.years < l[i - 1].years), 'more saved, fewer years');
  assert.ok(Math.abs(a.ladder[4].printed - yearsAtRate(0.5, MMM)) < 1e-12);
  const none = workYearsOf({ takeHome: 3000, spending: 3200, ref }); assert.equal(none.none, true); assert.equal(none.kept, -200);
});
test('coast: the amount that grows to the FI number without another dollar', async () => {
  const { coastOf } = await import('../js/solo.js');
  assert.equal(coastOf({ invested: 1000, ref }).ready, false);
  const r = ref.presets.realReturn.default, wr = ref.presets.withdrawalRate.default;
  const a = coastOf({ invested: 100000, spending: 4000, age: 35, retireAge: 65, ref });
  assert.ok(Math.abs(a.fi - 48000 / wr) < 1e-6); assert.ok(Math.abs(a.coast - (48000 / wr) / (1 + r) ** 30) < 1e-6);
  assert.equal(a.there, a.invested >= a.coast); assert.ok(Math.abs(a.grown - 100000 * (1 + r) ** 30) < 1e-6); assert.ok(Math.abs(a.gap - Math.max(0, a.coast - 100000)) < 1e-9);
  assert.equal(coastOf({ invested: 5000000, spending: 4000, age: 35, ref }).there, true);
});
test('a dollar later: the plan\'s return for each year to 65', async () => {
  const { dollarLaterOf } = await import('../js/solo.js');
  const r = ref.presets.realReturn.default, a = dollarLaterOf({ age: 25, amount: 100, ref });
  assert.ok(Math.abs(a.times - (1 + r) ** 40) < 1e-9); assert.ok(Math.abs(a.grown - 100 * (1 + r) ** 40) < 1e-6);
  assert.equal(dollarLaterOf({ age: 70, ref }).times, 1, 'past 65 a dollar is a dollar'); assert.equal(a.byAge.length, 4); assert.ok(a.byAge[0].times > a.byAge[3].times);
});
test('20/3/8: the most car from the pay, and a price checked against it', async () => {
  const { carFitsOf } = await import('../js/solo.js');
  const a = carFitsOf({ grossMonthly: 6000, apr: 0 });
  assert.equal(a.maxPayment, 480); assert.equal(a.maxLoan, 480 * 36); assert.ok(Math.abs(a.maxPrice - 480 * 36 / 0.8) < 1e-9); assert.ok(Math.abs(a.maxDown - a.maxPrice * 0.2) < 1e-9);
  const b = carFitsOf({ grossMonthly: 6000, apr: 0.07, price: 30000 });
  let left = 24000; for (let k = 0; k < 36; k++) left = left * (1 + 0.07 / 12) - b.payment; // its payment clears the loan in 36 months
  assert.ok(Math.abs(left) < 0.01); assert.equal(b.down, 6000); assert.equal(b.fits, b.payment <= 480.005); assert.ok(Math.abs(b.payFor - b.payment / 0.08) < 1e-9);
  assert.equal(carFitsOf({ grossMonthly: 6000, apr: 0.07, price: 15000 }).fits, true); assert.equal(b.fits, false);
});
test('expected net worth: age x pay / 10, and the under-40 version beside it', async () => {
  const { expectedWorthOf } = await import('../js/solo.js');
  const a = expectedWorthOf({ age: 41, grossYear: 155000, netWorth: 700000 });
  assert.equal(a.expected, 635500, 'the book\'s own example'); assert.equal(a.twice, 1271000); assert.equal(a.young, false); assert.equal(a.adjusted, a.expected);
  const b = expectedWorthOf({ age: 30, grossYear: 80000, netWorth: 60000 });
  assert.equal(b.expected, 240000); assert.equal(b.adjusted, 30 * 80000 / 20); assert.equal(b.adjustedTwice, 240000); assert.ok(Math.abs(b.ratio - 0.25) < 1e-12); assert.ok(Math.abs(b.adjustedRatio - 0.5) < 1e-12);
});
test('real hourly wage: take-home less the job\'s costs, over every hour the job takes', async () => {
  const { realWageOf } = await import('../js/solo.js');
  const a = realWageOf({ takeHome: 4000, hoursWeek: 40, commuteWeek: 5, costs: 200 });
  const paid = 40 * 52 / 12, all = 45 * 52 / 12;
  assert.ok(Math.abs(a.stated - 4000 / paid) < 1e-9); assert.ok(Math.abs(a.real - 3800 / all) < 1e-9); assert.ok(Math.abs(a.hoursPer100 - 100 / a.real) < 1e-9); assert.ok(a.share < 1);
  assert.equal(realWageOf({ takeHome: 4000 }).ready, false);
  assert.equal(realWageOf({ takeHome: 4000, hoursWeek: 160, commuteWeek: 10 }).ready, false, 'more hours than a week has (SLAM-HOME-2: the hours are a box now)');
});
test('50/30/20: the shares and the marks', async () => {
  const { splitOf } = await import('../js/solo.js');
  const a = splitOf({ takeHome: 5000, needs: 3000, wants: 1000 });
  assert.equal(a.left, 1000); assert.deepEqual(a.shares, { needs: 0.6, wants: 0.2, left: 0.2 }); assert.deepEqual(a.marks, { needs: 2500, wants: 1500, left: 1000 });
  assert.equal(splitOf({ takeHome: 5000, needs: 3000 }).ready, false);
});
test('how much home: the lower of the 28% and 36% lines', async () => {
  const { homeFitsOf } = await import('../js/solo.js');
  const { loanFromPayment } = await import('../js/math/lender.js');
  const a = homeFitsOf({ grossMonthly: 8000, otherDebt: 300 });
  assert.equal(a.front, 2240); assert.equal(a.back, 2580); assert.equal(a.payment, 2240); assert.equal(a.by, 'front'); assert.ok(Math.abs(a.loan - loanFromPayment(2240)) < 1e-9);
  const b = homeFitsOf({ grossMonthly: 8000, otherDebt: 1200 });
  assert.equal(b.back, 1680); assert.equal(b.payment, 1680); assert.equal(b.by, 'back');
  assert.equal(homeFitsOf({ grossMonthly: 8000, otherDebt: 4000 }).payment, 0);
});

test('what a habit costs, in hours of work (the latte factor in time): by hand', async () => {
  const { habitCostOf } = await import('../js/solo.js');
  assert.equal(habitCostOf({ amount: 25, per: 'week', ref }).hours, null, 'no wage, no hours: a blank is not a zero');
  const H = habitCostOf({ amount: 25, per: 'week', wage: 20, ref }).hours;
  // $25 a week at $20 an hour: 1.25 hours each week, 25 x 52 = 1,300 a year = 65 hours = 8.125 work days of 8 hours
  assert.equal(H.each, 1.25); assert.equal(H.aYear, 65); assert.equal(H.days, 8.125); assert.equal(H.over, 650);
});
