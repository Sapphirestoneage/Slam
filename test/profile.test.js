// SPDX-License-Identifier: AGPL-3.0-only
// One profile (js/profile.js): a number's source and sureness, "more exact wins, then newer", quiz answers as soft
// signals, and a guest's file moving into an account.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Store, newHousehold, SOURCES, SOURCE_WORDS } from '../js/records.js';
import { CONF, KEYS, FROM, FROM_WORDS, offer, tagOf, tagsOf, beats, gapMatters, setConf, signal, signalsOf, moveIn, confOfStatus, statusOfConf } from '../js/profile.js';
import { fastTrackAnswers } from '../js/fasttrack.js';

const fresh = (t = '2026-12-01T00:00:00.000Z') => { let now = t; const s = new Store(newHousehold({ name: 'Test', now: t }), { now: () => now }); s.at = v => { now = v; }; return s; };

test('sureness has three words and maps onto the statuses already stored', () => {
  assert.deepEqual(CONF, ['Guess', 'Close', 'Exact']);
  for (const c of CONF) assert.equal(confOfStatus(statusOfConf(c)), c);
  assert.equal(confOfStatus(null), 'Exact'); // a typed number with no mark has always counted as known
});
test('every row source belongs to one of the four places a number comes from, and each has words', () => {
  for (const s of SOURCES) { assert.ok(FROM[s], s); assert.ok(SOURCE_WORDS[s], s); }
  assert.deepEqual([...new Set(Object.values(FROM))].sort(), ['coach', 'quiz', 'tool', 'upload']);
  for (const f of new Set(Object.values(FROM))) assert.ok(FROM_WORDS[f]);
});
test('a tool writes a number with its source and sureness on the row every screen reads', () => {
  const s = fresh();
  assert.equal(offer(s, 'takeHome', 5000, { source: 'tool' }).wrote, true);
  assert.equal(fastTrackAnswers(s.doc).takeHome, 5000);
  const t = tagOf(s.doc, 'takeHome');
  assert.deepEqual([t.value, t.source, t.conf], [5000, 'tool', 'Close']);
});
test('more exact wins: a coach marks Exact and a later tool guess does not replace it', () => {
  const s = fresh();
  offer(s, 'gut', 4000, { source: 'tool', conf: 'Guess' });
  s.at('2026-12-02T00:00:00.000Z');
  assert.equal(offer(s, 'gut', 4300, { source: 'coach' }).wrote, true);
  s.at('2026-12-03T00:00:00.000Z');
  const res = offer(s, 'gut', 3000, { source: 'tool' });
  assert.equal(res.wrote, false);
  assert.equal(res.ask, true); // 3,000 against 4,300 would change the plan
  assert.equal(tagOf(s.doc, 'gut').value, 4300);
  assert.equal(tagOf(s.doc, 'gut').source, 'coach');
});
test('then newer: the same sureness, the later answer stands; an older one does not', () => {
  const s = fresh();
  offer(s, 'checking', 1000, { source: 'tool', at: '2026-12-05T00:00:00.000Z' });
  assert.equal(offer(s, 'checking', 900, { source: 'tool', at: '2026-12-01T00:00:00.000Z' }).wrote, false);
  assert.equal(offer(s, 'checking', 1200, { source: 'tool', at: '2026-12-06T00:00:00.000Z' }).wrote, true);
  assert.equal(tagOf(s.doc, 'checking').value, 1200);
  assert.equal(beats({ conf: 'Exact', at: '2020' }, { conf: 'Close', at: '2026' }), true);
});
test('a small gap is not worth a question; a big one is', () => {
  assert.equal(gapMatters(1000, 1050), false);
  assert.equal(gapMatters(1000, 1500), true);
  assert.equal(gapMatters(null, 5), false);
});
test('an upload is exact, and a debt total goes on its own row', () => {
  const s = fresh();
  offer(s, 'debt:Credit card', 2500, { source: 'tool', conf: 'Guess' });
  assert.equal(offer(s, 'debt:Credit card', 2610, { source: 'statement' }).wrote, true);
  const t = tagOf(s.doc, 'debt:Credit card');
  assert.deepEqual([t.value, t.source, t.conf], [2610, 'upload', 'Exact']);
});
test('a quiz answer is never a money number', () => {
  const s = fresh();
  assert.throws(() => offer(s, 'takeHome', 5000, { source: 'quiz' }), /soft signal/);
  signal(s, 'personality', 'water', { at: '2026-12-01' });
  assert.equal(signalsOf(s.doc).personality.result, 'water');
  assert.deepEqual(tagsOf(s.doc), {});
  assert.throws(() => offer(s, 'shoeSize', 9), /no number/);
});
test('the person or the coach can mark a number without changing it', () => {
  const s = fresh();
  offer(s, 'savings', 8000, { source: 'tool' });
  setConf(s, 'savings', 'Exact', { source: 'coach' });
  const t = tagOf(s.doc, 'savings');
  assert.deepEqual([t.value, t.conf, t.source], [8000, 'Exact', 'coach']);
});
test('a guest file moves into an account by the same rule and nothing more exact is lost', () => {
  const guest = fresh('2026-12-10T00:00:00.000Z');
  offer(guest, 'takeHome', 5200, { source: 'tool' });
  offer(guest, 'gut', 3900, { source: 'tool' });
  offer(guest, 'invested', 20000, { source: 'tool' });
  signal(guest, 'fire', 'coast');
  guest.setDoc('settings', { start: { rent_rent: 1800, shared: 'guest' } });
  const acct = fresh('2026-11-01T00:00:00.000Z');
  offer(acct, 'takeHome', 5000, { source: 'coach' }); // exact, older
  offer(acct, 'gut', 4500, { source: 'tool' }); // close, older
  acct.setDoc('settings', { start: { shared: 'account' } });
  const out = moveIn(acct, guest.doc);
  assert.deepEqual(out.wrote.sort(), ['gut', 'invested']);
  assert.deepEqual(out.kept, ['takeHome']);
  assert.equal(tagOf(acct.doc, 'takeHome').value, 5000);
  assert.equal(tagOf(acct.doc, 'gut').value, 3900);
  assert.equal(tagOf(acct.doc, 'invested').value, 20000);
  assert.equal(signalsOf(acct.doc).fire.result, 'coast');
  assert.deepEqual(acct.doc.settings.start, { rent_rent: 1800, shared: 'account' });
  acct.undo?.(); // one undo step takes the whole move back
  assert.equal(tagOf(acct.doc, 'gut').value, 4500);
});
test('rows listed one by one are never flattened by a total', () => {
  const s = fresh();
  s.add('debt', { name: 'Card A', values: { balance: 1000 } }, { type: 'Credit card' });
  s.add('debt', { name: 'Card B', values: { balance: 500 } }, { type: 'Credit card' });
  assert.equal(offer(s, 'debt:Credit card', 9000, { source: 'statement' }).wrote, false);
  assert.equal(tagOf(s.doc, 'debt:Credit card').value, 1500);
  assert.equal(KEYS.includes('debt:Credit card'), true);
});

// ---- the guest's plan at sign-in (js/sync.js foldGuest) and the return visit banner (js/site/welcome.js) ----
import { memoryAdapter, newAccount } from '../js/accounts.js';
import { foldGuest, defaultMerge } from '../js/sync.js';
import { welcomeOf, quiet, WELCOME } from '../js/site/welcome.js';
const jpack = async d => JSON.stringify(d), junpack = async s => JSON.parse(s);
test('signing in on a device with a guest plan: its numbers move into the account plan and the extra plan goes away', async () => {
  const device = memoryAdapter();
  const guestAcct = newAccount('Me'), theirs = newAccount('Dana');
  const guest = fresh('2026-12-10T00:00:00.000Z'); offer(guest, 'checking', 700, { source: 'tool' }); signal(guest, 'era', 'builder');
  const acct = fresh('2026-11-01T00:00:00.000Z'); offer(acct, 'checking', 650, { source: 'statement' }); offer(acct, 'gut', 3000, { source: 'tool' });
  device.saveSpace(guestAcct.spaces[0].id, await jpack(guest.doc));
  device.saveSpace(theirs.spaces[0].id, await jpack(acct.doc));
  const merged = defaultMerge(guestAcct, theirs, id => !!device.loadSpace(id));
  assert.equal(merged.spaces.filter(s => s.kind === 'extra').length, 1);
  device.saveAccount(merged);
  const out = await foldGuest(device, null, { pack: jpack, unpack: junpack, ls: null });
  assert.deepEqual(out.kept, ['checking']); // the statement was exact
  const after = device.loadAccount();
  assert.equal(after.spaces.some(s => s.kind === 'extra'), false);
  assert.equal(after.active, theirs.spaces[0].id);
  const doc = await junpack(device.loadSpace(theirs.spaces[0].id));
  assert.equal(tagOf(doc, 'checking').value, 650);
  assert.equal(signalsOf(doc).era.result, 'builder');
  assert.equal(await foldGuest(device, null, { pack: jpack, unpack: junpack, ls: null }), null); // nothing left to move
});
test('the welcome back banner: a guest with answers, on a later visit, and quiet after Not now', () => {
  const H = 3600000, t0 = 1e12;
  const first = welcomeOf({ visits: null, hasData: true, now: t0 });
  assert.equal(first.show, false); // the first visit
  assert.equal(welcomeOf({ visits: first.visits, hasData: true, now: t0 + H }).show, false); // the same sitting
  const back = welcomeOf({ visits: first.visits, hasData: true, now: t0 + 30 * H });
  assert.equal(back.show, true);
  assert.equal(welcomeOf({ visits: first.visits, hasData: false, now: t0 + 30 * H }).show, false);
  assert.equal(welcomeOf({ visits: first.visits, hasData: true, signedIn: true, now: t0 + 30 * H }).show, false);
  const hushed = quiet(back.visits, t0 + 30 * H);
  assert.equal(welcomeOf({ visits: hushed, hasData: true, now: t0 + 60 * H }).show, false);
  assert.equal(welcomeOf({ visits: hushed, hasData: true, now: t0 + (WELCOME.quietDays * 24 + 40) * H }).show, true);
  assert.equal(WELCOME.line, 'Welcome back. Want this saved on every device?');
});
