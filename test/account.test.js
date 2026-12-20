// The account of the public site (SLAM-LADDER-1, Run 6): js/math/account.js works out what its screens show from the
// one plan. These tests hold the promises of the run: a locked ratio says what it needs and opens when the answer is
// in, the path follows the order with skips, a stalled goal is offered a human, Wrapped has 6 to 10 cards and no
// dollar amount in what is shared, and moving a bucket-list item says what it costs in days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, newHousehold } from '../js/records.js';
import { offer, signal, setConf } from '../js/profile.js';
import { applyFastTrack } from '../js/fasttrack.js';
import * as A from '../js/math/account.js';
import { RULES } from '../js/registry/assumptions.js';
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ref = JSON.parse(read('data/reference-2026.json')), NOW = new Date('2026-12-19T12:00:00Z');
const empty = () => new Store(newHousehold({ name: 'My plan' }));
const filled = () => { const s = empty(); for (const [k, v] of [['takeHome', 5000], ['gut', 4000], ['savings', 6000], ['invested', 20000], ['debt:Credit card', 3000]]) offer(s, k, v, { source: 'tool' }); applyFastTrack(s, { birthYear: 1996 }); return s; };
const R = s => Object.fromEntries(A.ratiosOf(s.doc, ref, { now: NOW }).map(r => [r.id, r]));

test('My numbers: every ratio of the run is there, locked with the answers it needs, and never a verdict', () => {
  const r = R(empty());
  assert.deepEqual(Object.keys(r), A.RATIOS);
  for (const x of Object.values(r)) { assert.equal(x.value, null, x.id); assert.ok(x.needs.length > 0, x.id); assert.ok(x.range.length > 10, x.id); assert.match(A.lockLine(x), /more answers? to unlock this/); for (const n of x.needs) assert.ok(A.ASKS[n], `${x.id} needs ${n}, which the account can ask for`); }
  assert.equal(A.lockLine(r.savingsRate), '2 more answers to unlock this');
  assert.doesNotMatch(JSON.stringify(A.ratiosOf(filled().doc, ref, { now: NOW })), /\b(bad|poor|fail|behind|danger|wrong)\b/i);
});
test('My numbers: a ratio opens when its numbers are in, with the line that shows the work', () => {
  const s = empty(); offer(s, 'takeHome', 5000, { source: 'tool' });
  assert.deepEqual(R(s).savingsRate.needs, ['spending']);
  offer(s, 'gut', 4000, { source: 'tool' });
  const r = R(s).savingsRate; assert.ok(Math.abs(r.value - 0.2) < 1e-9); assert.equal(r.where, 'in'); assert.ok(r.math.length > 10); assert.equal(r.conf, 'Close', 'a tool\'s answer is Close until someone says otherwise');
  assert.deepEqual(A.newlyOpen(Object.values(R(s)), []).includes('savingsRate'), true);
  assert.deepEqual(A.newlyOpen(Object.values(R(s)), ['savingsRate']).includes('savingsRate'), false);
  const f = R(filled());
  assert.ok(Math.abs(f.cushion.value - 1.5) < 1e-9);
  assert.ok(Math.abs(f.ruleOf5.value - 1.5 / (30 / 5)) < 1e-9, 'age 30: six months is the target');
  assert.equal(f.netWorth.value, 23000);
  assert.ok(f.dti.value > 0 && f.dti.value < RULES.lenderBack);
  assert.equal(f.savingsRateMatch.value, null); assert.match(A.lockLine(f.savingsRateMatch), /match check/);
});
test('My numbers: the two ratios a tool fills read the answers that tool kept', () => {
  const s = filled(); s.setDoc('settings', { start: { rent_rent: 1500, freespend_bills: 2500, freespend_saving: 1000 } });
  const r = R(s);
  assert.ok(Math.abs(r.housing.value - 0.3) < 1e-9); assert.equal(r.freeSpend.value, 1500); assert.match(r.freeSpend.math, /\$5,000 take-home minus \$2,500/);
});
test('a ratio is as sure as its least sure number', () => {
  const s = filled(); setConf(s, 'takeHome', 'Exact'); assert.equal(R(s).savingsRate.conf, 'Close');
  setConf(s, 'gut', 'Exact'); assert.equal(R(s).savingsRate.conf, 'Exact');
});
test('My path: the steps in order, one goal of now, a skip opens the next, a pinned goal wins', () => {
  const s = filled(), P = A.pathOf(s.doc, ref, { now: NOW });
  assert.equal(P.goals.length, A.PATH.length); assert.equal(P.goals.filter(g => g.status === 'Now').length, 1);
  assert.equal(P.current.id, '3'); assert.ok(P.current.progress > 0 && P.current.progress < 1); assert.equal(P.current.left, 3000);
  s.setDoc('settings', { site: { skip: { 3: true } } });
  const Q = A.pathOf(s.doc, ref, { now: NOW }); assert.equal(Q.goals.find(g => g.id === '3').status, 'Skipped'); assert.notEqual(Q.current.id, '3'); assert.equal(Q.done, P.done + 1);
  const open = Q.goals.filter(g => g.status === 'Next'); s.setDoc('settings', { site: { skip: { 3: true }, goal: open.at(-1).id } });
  assert.equal(A.pathOf(s.doc, ref, { now: NOW }).current.id, open.at(-1).id);
  assert.equal(A.pathOf(empty().doc, ref, { now: NOW }).current.id, '1', 'with no numbers the path starts at its first step');
  for (const [, tool] of A.PATH) assert.ok(JSON.parse(read('data/site/tools.json')).tools.some(t => t.id === tool), `${tool} is a tool of the site`);
  for (const t of JSON.parse(read('data/site/tools.json')).tools) if (t.goal) assert.ok(A.GOAL_STEP[t.goal], `${t.id}: its goal is a step of the path`);
});
test('a goal with no progress for 60 days, or a milestone, is a moment to offer a human; otherwise nothing', () => {
  const P = A.pathOf(filled().doc, ref, { now: NOW }), g = P.current, days = n => new Date(NOW - n * 86400000).toISOString();
  assert.equal(RULES.stallDays, 60);
  assert.equal(A.inviteOf(P, [{ at: days(61), id: g.id, progress: g.progress }], { now: NOW }).kind, 'stalled');
  assert.equal(A.inviteOf(P, [{ at: days(30), id: g.id, progress: g.progress }], { now: NOW }), null);
  assert.equal(A.inviteOf(P, [{ at: days(61), id: g.id, progress: g.progress - 0.2 }, { at: days(5), id: g.id, progress: g.progress }], { now: NOW }), null, 'it moved 5 days ago');
  assert.equal(A.inviteOf(P, [], { now: NOW }), null);
  assert.equal(A.inviteOf(P, [{ at: days(9), id: '2', progress: 0.5 }], { now: NOW }).kind, 'milestone', 'step 2 was open last time and is done now');
});
test('Home: the next step is a missing number, then the goal; the week-one win is three numbers in seven days', () => {
  const s = empty(); assert.deepEqual(A.nextStepOf(s.doc, ref).ask, 'takeHome');
  const w = A.quickWinOf(s.doc, ref, { since: '2026-12-18', now: NOW }); assert.equal(w.done, false); assert.equal(w.of, 3); assert.deepEqual(w.asks, ['takeHome', 'spending', 'cash']);
  const f = filled(); assert.equal(A.nextStepOf(f.doc, ref, { now: NOW }).kind, 'goal');
  const d = A.quickWinOf(f.doc, ref, { since: '2026-12-18', now: NOW }); assert.equal(d.done, true); assert.match(d.line, /1\.5 months/);
  assert.equal(A.quickWinOf(f.doc, ref, { since: '2026-12-01', now: NOW }), null, 'after the first week it is gone');
  assert.equal(A.numbersOf(f.doc).length, 5); for (const n of A.numbersOf(f.doc)) assert.ok(A.NUMBER_NAMES[n.key] && n.conf && n.source);
});
test('what changed since last time: only what moved, in plain words', () => {
  const s = filled(), after = A.snapshotOf(s.doc, ref, { now: NOW });
  assert.deepEqual(A.changesOf(null, after), []); assert.deepEqual(A.changesOf(after, after), []);
  const lines = A.changesOf({ ...after, at: '2026-11-01T00:00:00Z', netWorth: after.netWorth - 3000, numbers: 3 }, after);
  assert.deepEqual(lines, ['Since 2026-11-01:', 'Net worth is up $3,000.', '2 more numbers on file.']);
});
test('Wrapped: 6 to 10 cards, and the summary that is shared holds no dollar amount', () => {
  for (const s of [empty(), filled()]) { const W = A.wrappedOf(s.doc, ref, { now: NOW });
    assert.ok(W.cards.length >= 6 || s.doc.records.length === 0, `${W.cards.length} cards`); assert.ok(W.cards.length <= 10);
    assert.doesNotMatch(W.summary.join(' '), /\$|\d,\d{3}/); assert.equal(W.cards.at(-1).human, true, 'the last card offers a human'); }
  const s = filled(); signal(s, 'personality', 'water', { title: 'Water' }); signal(s, 'firetype', 'coast', { title: 'Coast FIRE', code: 'C3' });
  const W = A.wrappedOf(s.doc, ref, { now: NOW }); assert.equal(W.cards.length, 10); assert.ok(W.summary.includes('Money type: Water'));
  assert.equal(W.cards.find(c => c.id === 'worth').share, null, 'net worth is never in the summary');
});
test('the life plan: goals and the bucket list in chapters, and moving an item says what it costs in days', () => {
  assert.deepEqual(A.lifePlanOf(empty().doc, ref, { now: NOW }), { ready: false, needs: ['age'] });
  const s = filled(); s.setDoc('settings', { site: { bucket: [{ id: 'home', atAge: 36 }] } });
  const L = A.lifePlanOf(s.doc, ref, { now: NOW }), items = L.chapters.flatMap(c => c.items), home = items.find(i => i.id === 'home');
  assert.equal(L.chapters[0].from, 30); assert.equal(L.chapters[0].to, 40);
  assert.ok(items.some(i => i.kind === 'goal')); assert.equal(home.cost, 60000); assert.ok(home.days > 0); assert.equal(L.totalDays, home.days);
  const later = A.moveOf(home, 2, L.base), sooner = A.moveOf(home, -2, L.base);
  assert.ok(later.days < 0, 'later costs fewer days: the money grows first'); assert.ok(sooner.days > 0); assert.equal(later.atAge, 38);
  assert.equal(A.costInDays({ cost: 0, atAge: 40 }, L.base), null);
  for (const [id, name, cost] of A.BUCKET) assert.ok(id && name && cost > 0);
});
test('the payday check-in and the money date', () => {
  const s = filled(), P = A.paydayOf(s.doc, ref, { share: 0.1, now: NOW });
  assert.equal(P.amount, 250, 'a tenth of half a month of take-home'); assert.match(P.line, /^Move \$250 to: /); assert.equal(P.at, '2026-12-19');
  assert.equal(A.paydayOf(s.doc, ref, { now: NOW }).amount, null);
  const ics = A.moneyDateIcs({ day: 1, start: NOW }); assert.match(ics, /DTSTART;VALUE=DATE:20270101/); assert.match(ics, /RRULE:FREQ=MONTHLY;BYMONTHDAY=1/); assert.ok(ics.startsWith('BEGIN:VCALENDAR') && ics.endsWith('END:VCALENDAR'));
});
test('the page: four tabs, sign-in with no password and an 18 or older tick, and the views do no math', () => {
  const page = read('js/site/account.js'), html = read('account.html');
  assert.match(page, /\['home', 'Home'\], \['path', 'My path'\], \['numbers', 'My numbers'\], \['me', 'Me'\]/);
  assert.match(page, /I am 18 or older/); assert.doesNotMatch(page, /type: 'password'/); assert.match(page, /Continue with Google/); assert.match(page, /delete_my_account/); assert.match(page, /Download my data/);
  assert.match(html, /noindex/); assert.match(html, /href="library\.html#/, "the menu leads to the tools"); assert.doesNotMatch(read('sitemap.xml'), /account\.html/);
  for (const f of ['js/site/account.js', 'js/math/account.js']) assert.doesNotMatch(read(f), /\u2014/, `${f}: no em dash`);
  for (const word of ['Want a human to look at this?', 'Doesn\\\'t apply to me', 'Make this my goal', 'Game mode', 'What changed since last time']) assert.ok(page.includes(word), word);
});

test('My numbers: the match tool unlocks the savings rate with the match', () => {
  const s = filled();
  assert.equal(R(s).savingsRateMatch.value, null);
  assert.match(A.lockLine(R(s).savingsRateMatch), /401\(k\) match check/);
  s.setDoc('settings', { start: { ...(s.doc.settings?.start || {}), match_grossYear: 80000, match_mine: 0.06, match_plan: '0.5x0.06' } }); // 50% of the first 6% of $80,000 is $2,400 a year
  const r = R(s).savingsRateMatch;
  assert.ok(Math.abs(r.value - (1000 + 200) / (5000 + 200)) < 0.001, String(r.value));
  assert.match(r.math, /\$200 match/);
});
