// SPDX-License-Identifier: AGPL-3.0-only
// The quizzes, quick games and checkups of the public site (SLAM-LADDER-1, Run 5): the list, each definition, the
// result card, the pair match, and the math of the games.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { qzFlow, qzTaps } from '../js/math/quizcore.js';
import { buildDef, siteCard, sharedCard, wantGap, twinPack, twinRead, twinStyle } from '../js/site/quizdef.js';
import { askMatters, askZombie, askScore, askLever, askHiLo, askTwins, askGrow } from '../js/math/ask.js';
import { mailBody, okEmail } from '../js/site/mail.js';
import { ADDRESS } from '../js/quiz/skins/address.js';
import { ENNEAGRAM } from '../js/quiz/skins/enneagram.js';
import { COLLAPSE_SKIN } from '../js/quiz/skins/collapse.js';
import { bigEMonthsOf } from '../js/registry/assumptions.js';

const json = f => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const ALL = json('data/site/quizzes.json'), TOOLS = json('data/site/tools.json').tools, ref = json('data/reference-2026.json');
const SKINS = { address: ADDRESS, enneagram: ENNEAGRAM, collapse: COLLAPSE_SKIN };
const defOf = e => { const raw = e.def ? json(`data/site/quiz/${e.def}.json`) : null; return raw ? buildDef(raw, raw.extends ? SKINS[raw.extends] : null) : SKINS[e.skin]; };
// taps the first answer (or the answer at `at`) of every question the path asks
const tapAll = (def, at = 0) => { let a = {}; for (let i = 0; i < 40; i++) { const F = qzFlow(def, a); if (F.done) break; a = { ...a, [F.next.id]: F.next.options[Math.min(at, F.next.options.length - 1)].id }; } return a; };
const DASH = String.fromCharCode(0x2014);

test('the list: every entry has a page, a title, a description for a search result, and a real tool to try next', () => {
  const ids = new Set();
  for (const e of ALL.quizzes) {
    assert.ok(!ids.has(e.id), `${e.id} twice`); ids.add(e.id);
    assert.ok(['quiz', 'hilo', 'link'].includes(e.kind), `${e.id}: kind`);
    assert.ok(e.title && e.group && e.page, `${e.id}: title, group, page`);
    assert.ok(e.description.length >= 40 && e.description.length <= 200, `${e.id}: description of 40 to 200 characters`);
    if (e.kind !== 'link') { assert.ok(TOOLS.some(t => t.id === e.tool), `${e.id}: tool ${e.tool}`); assert.ok(existsSync(new URL(`../${e.page}`, import.meta.url)), `${e.id}: ${e.page} is written (node tools/site_pages.mjs)`); }
    for (const k of ['deeper', 'follow']) if (e[k]) assert.ok(ALL.quizzes.some(q => q.id === e[k]), `${e.id}: ${k} ${e[k]}`);
    assert.ok(!JSON.stringify(e).includes(DASH), `${e.id}: no long dash`);
  }
  assert.ok(ALL.coach, 'a coaching line for a result that names none');
  const page = readFileSync(new URL('../js/site/quiz.js', import.meta.url), 'utf8');
  for (const e of ALL.quizzes.filter(q => q.def)) assert.ok(page.includes(`fetch('data/site/quiz/${e.def}.json')`), `js/site/quiz.js DEFS names ${e.def} (a new data file needs its line there)`);
});

test('every quiz: twelve taps at most (under two minutes), and every path ends on a card with a coaching line and a next tool', () => {
  for (const e of ALL.quizzes.filter(q => q.kind === 'quiz')) {
    const def = defOf(e);
    assert.ok(!JSON.stringify(def).includes(DASH), `${e.id}: no long dash`);
    assert.ok(qzTaps(def).max <= 12, `${e.id}: ${qzTaps(def).max} taps`);
    if (def.pair) continue;
    for (const at of [0, 1, 2, 3, 4]) {
      const card = siteCard(def, tapAll(def, at), e, ALL);
      assert.ok(card && card.title && card.lines.length, `${e.id}: a card for answer ${at}`);
      assert.ok(card.coach, `${e.id}: ${card.id} names what coaching fixes`);
      assert.ok(TOOLS.some(t => t.id === card.tool), `${e.id}: ${card.id} tool ${card.tool}`);
      assert.ok(card.strength, `${e.id}: ${card.id} has a strength`);
    }
  }
});

test('the data files of the site: each card has a strength, a blind spot, and a coaching line that names it', () => {
  for (const f of ['personality', 'firetype', 'city-nyc']) {
    const d = json(`data/site/quiz/${f}.json`);
    for (const [id, c] of Object.entries(d.cards)) {
      assert.ok(c.title && c.lines.length >= 2 && c.lines.length <= 3 && c.strength && c.blind, `${f}: ${id}`);
      assert.ok(c.coach.includes(c.blind), `${f}: ${id} coaching line names the blind spot`);
    }
    for (const t of d.traits) assert.ok(d.cards[t.id], `${f}: a card for ${t.id}`);
  }
  const p = json('data/site/quiz/personality.json');
  assert.equal(p.questions.length, 8);
  for (const c of Object.values(p.cards)) assert.ok(c.strong.length && c.weak.length, 'strong against and weak against');
  // each element can win
  for (const el of p.traits.map(t => t.id)) { const a = Object.fromEntries(p.questions.map(q => [q.id, (q.options.find(o => o.add[el] === 2) ?? q.options[0]).id])); assert.equal(siteCard(p, a).id, el); }
});

test('what kind of FIRE: three taps pick the type, seven make the four characters, each one explained', () => {
  const e = ALL.quizzes.find(q => q.id === 'firetype'), def = defOf(e);
  assert.equal(def.questions.length, 10);
  const now = siteCard(def, { life: 'ease', trade: 'early', monday: 'job', work: 'job', invested: 'some', goal: 'fi', numbers: 'building', feel: 'calm', earn: 'yes', spend: 'no' }, e, ALL);
  assert.equal(now.id, 'coast'); assert.equal(now.code, 'LWK↑'); assert.equal(now.chars.length, 4);
  for (const c of now.chars) assert.ok(c.axis && c.word, 'each character has its words');
  const want = siteCard(def, { life: 'build', trade: 'bet', monday: 'launch', work: 'own', invested: 'year', goal: 'fi', numbers: 'ahead', feel: 'calm', earn: 'yes', spend: 'no' }, e, ALL);
  assert.equal(want.id, 'sparks');
  const gap = wantGap(now, want);
  assert.ok(gap.some(g => g.axis === 'FIRE type') && gap.some(g => g.axis === 'Familiarity') && !gap.some(g => g.axis === 'The ceiling'), 'only what differs');
  assert.deepEqual(wantGap(now, now), []);
  assert.equal(sharedCard(def, 'coast').title, 'Coast FIRE'); assert.equal(sharedCard(def, 'nope'), null);
});

test('money twins: the link holds one digit a question; the match is 100 for the same taps and 0 for opposite ends', () => {
  const def = json('data/site/quiz/twins.json'), same = Object.fromEntries(def.questions.map(q => [q.id, 0])), far = Object.fromEntries(def.questions.map(q => [q.id, 3]));
  assert.equal(twinPack(def, same), '00000000'); assert.equal(twinPack(def, far, true), '33333333s');
  assert.deepEqual(twinRead(def, '33333333s'), { answers: far, show: true });
  for (const bad of ['', '0000000', '000000004', '00000000x', null, '<script>']) assert.equal(twinRead(def, bad), null);
  assert.equal(askTwins(def, same, same).percent, 100); assert.equal(askTwins(def, same, same).starter, def.sameStarter); assert.equal(askTwins(def, same, same).clash.length, 0);
  assert.equal(askTwins(def, same, far).percent, 0);
  const mixed = { ...same, t4: 3, t8: 3 }, M = askTwins(def, same, mixed);
  assert.equal(M.percent, 75); assert.equal(M.band.name, 'Close cousins'); assert.deepEqual(M.clash.map(r => r.id), ['t4', 't8']); assert.equal(M.starter, def.questions[3].starter);
  assert.equal(askTwins(def, same, { t1: 0 }).ready, false);
  assert.deepEqual(twinStyle(def, same).map(s => s.word), def.questions.map(q => q.left));
  assert.equal(def.bands.at(-1).from, 0);
});

test('what matters most: three changes to one plan, the largest named', () => {
  const R = askMatters({ age: 30, monthly: 250 }, ref);
  assert.equal(R.years, 35); assert.equal(R.options.length, 3);
  assert.ok(Math.abs(R.options[2].total - askGrow({ monthly: 350, years: 35 }, ref).total) < 1);
  assert.ok(Math.abs(R.options[0].total - askGrow({ monthly: 250, years: 38 }, ref).total) < 1);
  assert.equal(R.winner.id, 'rate');
  assert.equal(askMatters({ age: 55, monthly: 100 }, ref).winner.id, 'more', 'late on, the amount counts for more');
  assert.equal(askMatters({ age: 70, monthly: 100 }, ref).ready, false);
});

test('zombie apocalypse: cash over spending, next to the Rule of 5 and the survey', () => {
  const R = askZombie({ cash: 10000, spending: 4000, age: 30 });
  assert.equal(R.months, 2.5); assert.equal(R.target, bigEMonthsOf(30)); assert.equal(R.gap, 14000); assert.equal(R.withPeers, false); assert.equal(R.past, false);
  assert.equal(askZombie({ cash: 40000, spending: 4000, age: 30 }).past, true);
  assert.equal(askZombie({ cash: 0, spending: 4000, age: 30 }).months, 0);
  assert.equal(askZombie({ cash: 1, spending: 0, age: 30 }).ready, false);
});

test('money score: five parts of 2 points, and the part with the most room is the one to raise', () => {
  const full = askScore({ takeHome: 5000, spending: 4000, housing: 1750, cash: 24000, debt: 0, investing: 750, age: 30 });
  assert.equal(full.score, 10); assert.equal(full.raise, null);
  const R = askScore({ takeHome: 5000, spending: 4000, housing: 1750, cash: 24000, debt: 15000, investing: 750, age: 30 });
  assert.equal(R.score, 9); assert.equal(R.raise.id, 'debt'); assert.equal(R.raise.need, 15000);
  const low = askScore({ takeHome: 5000, spending: 5500, housing: 2600, cash: 0, debt: 40000, investing: 0, age: 30 });
  assert.equal(low.score, 0);
  assert.equal(askScore({ takeHome: 5000 }).ready, false);
});

test('biggest lever: spending less counts twice, so it takes off the most years', () => {
  const R = askLever({ takeHome: 5000, spending: 4000, invested: 20000 }, ref);
  assert.equal(R.top.id, 'spend'); assert.ok(R.levers.every(l => l.saved > 0)); assert.ok(R.base > 20);
  const S = askLever({ takeHome: 4000, spending: 4200, invested: 0 }, ref);
  assert.equal(S.short, true); assert.equal(S.gap, 200);
});

test('higher or lower: every answer is worked out, and no guess sits near it', () => {
  const d = json('data/site/quiz/hilo.json'); let higher = 0;
  for (const r of d.rounds) { const R = askHiLo(r, ref); assert.ok(Math.abs(R.total - r.guess) / R.total > 0.2, `${r.id}: the guess is not a coin flip`); if (R.answer === 'higher') higher += 1; }
  assert.ok(higher >= 2 && higher <= d.rounds.length - 2, 'both answers come up');
  assert.equal(d.ends.at(-1).from, 0);
});

test('email me my result: nothing goes without a real address and the tick', () => {
  assert.equal(mailBody({ email: 'a@b.co', consent: false }), null); assert.equal(mailBody({ email: 'nope', consent: true }), null);
  assert.deepEqual(mailBody({ email: ' A@B.co ', consent: true, item: 'personality', result: 'water', anon: 'x', ref: 'moishehouse' }), { kind: 'result', email: 'a@b.co', consent: true, item: 'personality', result: 'water', anonymous_id: 'x', ref: 'moishehouse' });
  assert.ok(okEmail('eli@example.com')); assert.ok(!okEmail('a b@c.d'));
});
