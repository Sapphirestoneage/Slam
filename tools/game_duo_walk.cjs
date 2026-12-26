// One plan, two phones, walked in a real browser (Chromium through Playwright): two browser windows are two phones,
// each signed in to its own account. Use: node tools/game_duo_walk.cjs   (DUO_OUT: a folder for the screenshots)
// A walk must not touch the real database, so a stand-in answers in place of the sign-in library. It keeps the
// saved games and the shared plan in this process, and follows the rules of
// supabase/migrations/20261227100000_together_plans.sql (the real doors: test/doors-together.test.js).
// The walk: (1) Dana, signed in, shares her plan and gets the invite link; (2) Sam opens the link with no account:
// the sign-up screen says why; (3) Sam, signed in, joins: the plan opens; (4) Sam changes the pay: Dana's Home
// says who changed what, and the sheet offers the earlier number back; (5) Dana has no connection and changes the
// spending, Sam changes it too: the later write stays, both phones say so, and one tap brings the other value
// back; (6) nothing is written while both phones only look around; (7) the screens at 390 and 1280 wide.
// Exit code 1 when a check fails.
const fs = require('fs');
const path = require('path');
const { base, launch } = require('./e2e/local.cjs');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const OUT = process.env.DUO_OUT || '';

// ---- the stand-in database (this process) ----
const DB = { games: [], plans: {}, members: {}, fields: {}, invites: {}, t: Date.now(), down: {}, puts: [] };
const tick = () => new Date((DB.t += 1000)).toISOString();
const no = (message, code) => ({ data: null, error: { message, code: code || 'P0001' } });
const yes = data => ({ data, error: null });
function rpc(uid, fn, a) {
  const mem = p => DB.members[p] && uid in DB.members[p];
  if (fn === 'is_admin' || fn === 'is_coach') return yes(false);
  if (!/together/.test(fn)) return no('Could not find the function public.' + fn, 'PGRST202');
  if (!uid) return no('sign in first');
  if (fn === 'make_together') { const p = 'plan-' + (Object.keys(DB.plans).length + 1); DB.plans[p] = { id: p, name: a.name_in }; DB.members[p] = { [uid]: a.my_name }; DB.fields[p] = {}; return yes(p); }
  if (fn === 'together_invite') { if (!mem(a.p)) return no('not your plan'); const c = ('c' + Object.keys(DB.invites).length + 'abcdefghijklmnopqrstuvwxyz012345').slice(0, 32); DB.invites[c] = { p: a.p, used: null, by: uid, at: new Date().toISOString() }; return yes(c); }
  if (fn === 'together_uninvite') { const i = DB.invites[a.code_in]; if (!i || i.used || i.by !== uid) return yes(false); delete DB.invites[a.code_in]; return yes(true); }
  if (fn === 'join_together') { const i = DB.invites[a.code_in]; if (!i || i.used) return no('this code is used, too old or unknown'); i.used = uid; DB.members[i.p][uid] = a.my_name; return yes(i.p); }
  if (fn === 'together_put') {
    if (!mem(a.p)) return no('not your plan');
    const t = tick(), moved = [];
    for (const k of Object.keys(a.changes)) {
      const f = DB.fields[a.p][k];
      if (f && JSON.stringify(f.value) === JSON.stringify(a.changes[k])) continue;
      DB.fields[a.p][k] = { key: k, value: a.changes[k], changed_by: uid, changed_at: t, prev: f ? f.value : null, prev_by: f ? f.changed_by : null };
      moved.push(k);
    }
    DB.puts.push({ uid, keys: moved });
    return yes(t);
  }
  if (fn === 'leave_together') { if (DB.members[a.p]) delete DB.members[a.p][uid]; return yes(null); }
  return no('Could not find the function public.' + fn, 'PGRST202');
}
function table(uid, q) {
  const eq = k => (q.filters.find(f => f[0] === 'eq' && f[1] === k) || [])[2];
  const gt = k => (q.filters.find(f => f[0] === 'gt' && f[1] === k) || [])[2];
  if (q.table === 'games') {
    if (q.op === 'select') return yes(DB.games.filter(r => r.owner === eq('owner') && (!eq('name') || r.name === eq('name'))).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)));
    if (q.op === 'insert') { const r = Object.assign({ id: 'g' + (DB.games.length + 1) }, q.payload); DB.games.push(r); return yes(q.single ? r : [r]); }
    if (q.op === 'update') { const r = DB.games.find(x => x.id === eq('id')); if (r) Object.assign(r, q.payload); return yes(null); }
  }
  const p = eq('plan_id') || eq('id');
  if (/^together_/.test(q.table)) {
    if (q.op !== 'select') return no('permission denied for table ' + q.table, '42501');
    if (!uid || !DB.members[p] || !(uid in DB.members[p])) return yes([]);
    if (q.table === 'together_plans') return yes([DB.plans[p]]);
    if (q.table === 'together_invites') return yes(Object.keys(DB.invites).filter(c => DB.invites[c].p === p && DB.invites[c].by === eq('made_by')).map(c => ({ code: c, made_at: DB.invites[c].at, used_by: DB.invites[c].used })));
    if (q.table === 'together_members') return yes(Object.keys(DB.members[p]).map(u => ({ user_id: u, name: DB.members[p][u] })));
    if (q.table === 'together_fields') return yes(Object.values(DB.fields[p]).filter(f => !gt('changed_at') || f.changed_at > gt('changed_at')).sort((a, b) => (a.changed_at < b.changed_at ? -1 : 1)));
  }
  return yes(q.single ? null : []);
}
function answer(text) {
  const q = JSON.parse(text);
  if (DB.down[q.uid]) return JSON.stringify({ throw: 'Failed to fetch' });
  return JSON.stringify(q.rpc ? rpc(q.uid, q.rpc, q.args || {}) : table(q.uid, q));
}
// ---- the stand-in for the sign-in library (in the page) ----
const STUB = `(function () {
  const uid = localStorage.getItem('walk_uid'), email = localStorage.getItem('walk_email');
  const ask = o => window.__db(JSON.stringify(o)).then(t => { const r = JSON.parse(t); if (r.throw) throw new TypeError(r.throw); return r; });
  const q = t => { const st = { uid, table: t, op: 'select', filters: [], payload: null, single: false }; let run = null;
    const go = () => (run = run || ask(st));
    const o = new Proxy({}, { get: (_, k) => {
      if (k === 'then') return (a, b) => go().then(a, b);
      if (k === 'catch') return b => go().catch(b);
      if (k === 'insert' || k === 'update' || k === 'upsert') return p => { st.op = k; st.payload = p; return o; };
      if (k === 'delete') return () => { st.op = 'delete'; return o; };
      if (k === 'eq' || k === 'gt') return (c, v) => { st.filters.push([k, c, v]); return o; };
      if (k === 'single' || k === 'maybeSingle') return () => { st.single = true; return o; };
      return () => o; } });
    return o; };
  const session = uid ? { user: { id: uid, email } } : null;
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      getUser: async () => ({ data: { user: session && session.user } }), signUp: async () => ({ data: {}, error: null }),
      signInWithPassword: async () => ({ data: {}, error: { message: 'stand-in' } }), signOut: async () => ({}) },
    from: t => q(t), rpc: (fn, args) => ask({ uid, rpc: fn, args }),
    channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {} }) };
})();`;

let bad = 0;
const chk = (name, ok, info) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (info === undefined || ok ? '' : ' ' + JSON.stringify(info))); };
const shot = async (page, name) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: false }); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function phone(browser, BASE, who, w, h, url) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.exposeFunction('__db', answer);
  await ctx.route(/vendor\/supabase\.js/, r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
  await ctx.addInitScript(u => { if (u && !localStorage.getItem('walk_set')) { localStorage.setItem('walk_uid', u.uid); localStorage.setItem('walk_email', u.email); localStorage.setItem('slam_first_' + u.uid, '1'); localStorage.setItem('walk_set', '1'); } }, who);
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', e => page.errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_|Failed to fetch/.test(m.text())) page.errs.push(m.text()); });
  await page.goto(BASE + (url || '/game/'), { waitUntil: 'load' });
  return page;
}
const sheetText = page => page.evaluate(() => (document.querySelector('#ov') || document.body).innerText);
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

(async () => {
  const BASE = await base(8801);
  const browser = await launch(chromium, {});
  // ---- 1. Dana shares her plan ----
  const A = await phone(browser, BASE, { uid: 'user-a', email: 'dana@example.com' }, 390, 844);
  await A.waitForFunction(() => typeof CLOUD !== 'undefined' && CLOUD.st !== 'connecting' && typeof ACT !== 'undefined' && !!ACT.duo);
  await A.evaluate(() => {
    if (typeof closeSheet === 'function' && SH) closeSheet();
    G.demo = false;
    G.chars = [Object.assign(newChar(), { name: 'Our home', led: true, placed: true, age: 31, take: 4200, spend: 3600, inv: 20000 })];
    G.active = 0;
    save();
    go('home');
  });
  await A.evaluate(() => ACT.menu && ACT.menu());
  await wait(300);
  await A.evaluate(() => ACT.duo());
  await A.waitForSelector('[data-a="duoshare"]');
  chk('Dana: the sheet says what sharing means', /sees everything in Our home/.test(await sheetText(A)));
  chk('Dana, 390 wide: nothing runs off the side', (await overflow(A)) <= 0, await overflow(A));
  await shot(A, '1-dana-solo-390');
  await A.click('[data-a="duoshare"]');
  await A.waitForSelector('#duolink');
  const link = await A.inputValue('#duolink');
  chk('Dana: the invite link carries a code and no money number', /\?join=[a-z0-9]{20,64}$/.test(link), link);
  chk('Dana: each part of the plan is in the database', Object.keys(DB.fields['plan-1'] || {}).length > 50, Object.keys(DB.fields['plan-1'] || {}).length);
  await shot(A, '2-dana-link-390');
  await A.click('[data-a="duocopy"]');
  await A.click('[data-a="close"]');

  // ---- 2. Sam opens the link with no account ----
  const B = await phone(browser, BASE, null, 390, 844, '/game/' + link.slice(link.indexOf('?')));
  await B.waitForSelector('#su-gate');
  chk('Sam, no account: the sign-up screen says why', /You were invited to a shared plan/.test(await B.evaluate(() => document.querySelector('#su-gate').innerText)));
  await shot(B, '3-sam-signup-390');
  // ---- 3. Sam signs in (the stand-in) and joins ----
  await B.evaluate(() => { localStorage.setItem('walk_uid', 'user-b'); localStorage.setItem('walk_email', 'sam@example.com'); });
  await B.goto(BASE + '/game/', { waitUntil: 'load' });
  await B.waitForSelector('[data-a="duojoin"]', { timeout: 20000 });
  chk('Sam, signed in: the invite opens by itself', /You were invited to a shared plan/.test(await sheetText(B)));
  await shot(B, '4-sam-invited-390');
  await B.click('[data-a="duojoin"]');
  await B.waitForSelector('[data-a="duocheck"]');
  const samSees = await B.evaluate(() => ({ take: C().take, spend: C().spend, name: C().name, demo: !!G.demo, n: G.chars.length }));
  chk('Sam: the plan opened with Dana\'s numbers, and the sample game is gone', samSees.take === 4200 && samSees.spend === 3600 && !samSees.demo && samSees.n === 1, samSees);
  chk('Sam: both names are on the plan', /Dana/.test(await sheetText(B)) && /Sam \(you\)/.test(await sheetText(B)), await sheetText(B));
  await shot(B, '5-sam-joined-390');
  await B.click('[data-a="close"]');

  // ---- 3b. Dana is told that Sam joined, before any number moves (the tester's findings 6, 8 and 9) ----
  const rowTop = page => page.evaluate(() => { const e = document.querySelector('[data-fid="duo:home"]'); return e ? Math.round(e.getBoundingClientRect().top + window.scrollY) : -1; });
  chk('Sam: the plan is the first thing on the sheet after Join, with no strip of what moved', !(await B.evaluate(() => /What this answer moved/.test(document.body.innerText))));
  await A.evaluate(() => duoSyncAll());
  await wait(600);
  chk('Dana: Home says that Sam joined', /Sam joined your plan/.test(await A.evaluate(() => document.querySelector('#app').innerText)));
  chk('Dana, 390 wide: that row is on the first screen, under the top card', (await rowTop(A)) > 0 && (await rowTop(A)) < 844, await rowTop(A));
  await shot(A, '5b-dana-home-joined-390');
  await A.click('[data-fid="duo:home"] [data-a="duo"]');
  await wait(600);
  chk('Dana: the list shows both people', /Dana \(you\)/.test(await sheetText(A)) && /\nSam\n/.test(await sheetText(A)) && /Sam joined this plan/.test(await sheetText(A)), await sheetText(A));
  chk('Dana: the used link no longer offers Copy', !(await A.$('[data-a="duocopy"]')) && !(await A.$('#duolink')));
  chk('Dana: inviting again is a small button, with how many the plan holds', /This plan holds up to 6 people/.test(await sheetText(A)) && !!(await A.$('button.ghost[data-a="duoinvite"]')));
  await shot(A, '5c-dana-sheet-joined-390');
  await A.click('[data-a="close"]');

  // ---- 4. Sam changes the pay; Dana's phone says who ----
  await B.evaluate(() => { C().take = 5100; save(); });
  await wait(2600);
  await A.evaluate(() => duoSyncAll());
  await wait(600);
  chk('Dana: the pay from Sam\'s phone is in her plan', (await A.evaluate(() => C().take)) === 5100);
  chk('Dana: Home says who changed what', /Sam changed Take-home pay/.test(await A.evaluate(() => document.querySelector('#app').innerText)));
  chk('Dana, 390 wide: the row is on the first screen', (await rowTop(A)) > 0 && (await rowTop(A)) < 844, await rowTop(A));
  await shot(A, '6-dana-home-390');
  await A.setViewportSize({ width: 1280, height: 800 });
  await wait(300);
  chk('Dana, 1280 wide: the row is on the first screen', (await rowTop(A)) > 0 && (await rowTop(A)) < 800, await rowTop(A));
  await shot(A, '6-dana-home-1280');
  await A.setViewportSize({ width: 390, height: 844 });
  await wait(300);
  await A.click('[data-fid="duo:home"] [data-a="duo"]');
  await A.waitForSelector('[data-a="duouse"]');
  chk('Dana: the sheet offers the earlier number back', /Sam changed Take-home pay to \$5,100\. Before: \$4,200\./.test(await sheetText(A)) && /Put \$4,200 back/.test(await sheetText(A)), await sheetText(A));
  await shot(A, '7-dana-note-390');
  await A.click('[data-a="close"]');

  // ---- 5. both change the spending; Dana has no connection ----
  DB.down['user-a'] = true;
  await A.evaluate(() => { C().spend = 4000; save(); });
  await wait(2300);
  await A.evaluate(() => ACT.duo());
  await wait(500);
  chk('Dana, no connection: the change waits, in calm words', /change waits? to go to the other phone/.test(await sheetText(A)), await sheetText(A));
  await shot(A, '8-dana-offline-390');
  await B.evaluate(() => { C().spend = 3900; save(); });
  await wait(2600);
  chk('Sam\'s spending reached the database first', DB.fields['plan-1'].spend.value.v === 3900);
  DB.down['user-a'] = false;
  await A.click('[data-a="duocheck"]');
  await wait(800);
  chk('Dana: her later write stays, and the database keeps Sam\'s', DB.fields['plan-1'].spend.value.v === 4000 && DB.fields['plan-1'].spend.prev.v === 3900);
  chk('Dana: the note names both values', /You and Sam both changed Spending each month\. Yours is kept: \$4,000\. Sam's was \$3,900\./.test(await sheetText(A)), await sheetText(A));
  await shot(A, '9-dana-both-390');
  await A.setViewportSize({ width: 1280, height: 800 });
  await wait(300);
  chk('Dana, 1280 wide: nothing runs off the side', (await overflow(A)) <= 0);
  await shot(A, '10-dana-both-1280');
  await A.click('[data-a="close"]');
  await B.evaluate(() => duoSyncAll());
  await wait(600);
  await B.evaluate(() => ACT.duo());
  await B.waitForSelector('[data-a="duouse"]');
  chk('Sam: his phone took Dana\'s number and offers his own back', (await B.evaluate(() => C().spend)) === 4000 && /Dana changed Spending each month to \$4,000\. Before: \$3,900\./.test(await sheetText(B)), await sheetText(B));
  await B.click('[data-a="duouse"]');
  await wait(2600);
  chk('Sam: one tap put his number back, and it went out', DB.fields['plan-1'].spend.value.v === 3900 && /Done/.test(await sheetText(B)));
  await B.setViewportSize({ width: 1280, height: 800 });
  await wait(300);
  await shot(B, '11-sam-done-1280');
  await B.setViewportSize({ width: 390, height: 844 });
  await B.click('[data-a="close"]');
  await A.evaluate(() => duoSyncAll());
  await wait(600);

  // ---- 6. looking around writes nothing: no part goes back and forth ----
  let before = DB.puts.length;
  for (let i = 0; i < 3; i++) {
    if (i === 1) before = DB.puts.length; /* the first look at a screen can leave one mark; after that, nothing */
    for (const pg of [A, B]) {
      await pg.evaluate(() => { go('money'); go('home'); ACT.menu && ACT.menu(); closeSheet(); save(); });
      await wait(1900);
      await pg.evaluate(() => duoSyncAll());
      await wait(400);
    }
  }
  const moved = DB.puts.slice(before).filter(p => p.keys.length);
  chk('looking around sends nothing from one phone to the other', moved.length === 0, moved.slice(0, 6));
  const notes = await A.evaluate(() => duoMem(C().shared.id).notes.length);
  chk('Dana: no note for a change nobody made', notes <= 5, notes);

  // ---- 7. leave ----
  await B.evaluate(() => ACT.duo());
  await B.click('[data-a="duoleave"]');
  await shot(B, '12-sam-leave-390');
  await B.click('[data-a="duoleaveyes"]');
  await wait(500);
  chk('Sam left: his copy stays, and the database has one person on the plan', (await B.evaluate(() => !C().shared && C().take === 5100)) && Object.keys(DB.members['plan-1']).join() === 'user-a');
  // ---- 8. Dana's phone follows: the list, the line under the name of the plan, a note (the tester's finding 7) ----
  await A.evaluate(() => duoSyncAll());
  await wait(600);
  await A.evaluate(() => ACT.duo());
  await wait(600);
  chk('Dana: Sam is off the list, and the sheet no longer says that both phones have the plan', /You are the only person on this plan now/.test(await sheetText(A)) && !/Both phones have the same plan/.test(await sheetText(A)) && /Sam left this plan and kept a copy/.test(await sheetText(A)), await sheetText(A));
  await shot(A, '13-dana-after-sam-left-390');
  // ---- 9. a link can be cancelled, and a cancelled link says its real reason (findings 10, 12 and 13) ----
  await A.click('[data-a="duoinvite"]');
  await A.waitForSelector('#duolink');
  const link2 = await A.inputValue('#duolink');
  await shot(A, '14-dana-new-link-390');
  await A.click('[data-a="duounlink"]');
  await wait(600);
  chk('Dana: the cancelled link is gone, with one calm line', /That link no longer works\./.test(await sheetText(A)) && !(await A.$('#duolink')) && !Object.keys(DB.invites).some(c => link2.endsWith(c)), await sheetText(A));
  await shot(A, '15-dana-link-cancelled-390');
  await B.goto(BASE + '/game/' + link2.slice(link2.indexOf('?')), { waitUntil: 'load' });
  await B.waitForSelector('[data-a="duojoin"]', { timeout: 20000 });
  await B.click('[data-a="duojoin"]');
  await wait(800);
  chk('Sam, with a game of his own: the old link says its reason, and offers no other thing', /This invite link was used already, or it is more than 7 days old\. Ask for a new link\./.test(await sheetText(B)) && !(await B.$('[data-a="duoshare"]')), await sheetText(B));
  await shot(B, '16-sam-old-link-390');
  chk('no error on either phone', A.errs.length + B.errs.length === 0, A.errs.concat(B.errs).slice(0, 5));
  await browser.close();
  console.log(bad ? bad + ' failed' : 'all ok');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
