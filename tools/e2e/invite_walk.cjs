// The walk for SLAM-INVITE-1, on a phone 390 wide: Eli adds a person by name, gets their link (copy, text, QR),
// and the person opens it, makes a login and takes the file. Then the ways a link stops working.
//   create, open, new sign-up, claim; claim twice; expired; cancelled; someone who already has a plan (their
//   answers win, and they choose whether Eli sees it); the email confirmed on another device; the host's "/"
//   redirect; and the folded Joined section.
// The database is a stand-in kept in this file (the real rules are tried in test/doors.test.js): the walk shows
// that the screens ask the right things of it and say the right words back.
// Use: node tools/e2e/invite_walk.cjs            (serves the repository itself; no set-up, no network)
//      WALK_OUT=some/folder node tools/e2e/invite_walk.cjs   keeps the screenshots
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const local = require('./local.cjs');

const OUT = process.env.WALK_OUT || null, bad = [];
const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}`); if (!yes) bad.push(what); };
const sha = t => crypto.createHash('sha256').update(String(t), 'utf8').digest('hex');
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');

// ---- The stand-in database: accounts, plans, the files Eli made, and their links. ----
const db = { users: [], plans: {}, files: [], invites: [], confirm: false, signups: [], cleared: 0 };
const ADMIN = 'eli@example.com';
const account = (email, password, confirmed = true) => {
  const u = { id: crypto.randomUUID(), email, password, confirmed, meta: {} };
  db.users.push(u);
  return u;
};
const userOut = u => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, user_metadata: u.meta, app_metadata: {} });
const session = u => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, exp, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: `r-${u.id}`, user: userOut(u) };
};
const status = i => (i.revoked_at ? 'revoked' : i.claimed_at ? 'used' : new Date(i.expires_at) <= new Date() ? 'expired' : 'ok');
const rpc = {
  is_admin: me => me?.email === ADMIN,
  peek_invite: (me, a) => {
    const i = db.invites.find(x => x.token_hash === sha(a.raw_token));
    if (!i) return { status: 'not_found' };
    i.opened_at ??= new Date().toISOString();
    return { display_name: i.display_name, status: status(i) };
  },
  claim_file: (me, a) => {
    const i = db.invites.find(x => x.token_hash === sha(a.raw_token));
    if (!i) return { status: 'not_found' };
    const f = db.files.find(x => x.id === i.file_id), st = status(i);
    if (st === 'used' && i.claimed_by === me.id) return { status: 'ok', display_name: i.display_name, merged: true, data: f.data };
    if (st !== 'ok') return { status: st };
    Object.assign(i, { claimed_by: me.id, claimed_email: me.email, claimed_at: new Date().toISOString() });
    Object.assign(f, { claimed_by: me.id, claimed_at: i.claimed_at });
    const had = Boolean(db.plans[me.id]);
    if (!had) db.plans[me.id] = { owner: me.id, data: {}, share_with_coach: true, updated_at: i.claimed_at };
    return { status: 'ok', display_name: i.display_name, merged: had, data: f.data };
  },
};
function answer(method, url, headers, body) {
  const u = new URL(url), q = u.searchParams, eq = k => (q.get(k) || '').replace(/^eq\./, '');
  const me = db.users.find(x => (headers.authorization || '').includes(b64({ sub: x.id }).slice(0, 40))) ?? null;
  const [, area, , name, fn] = u.pathname.split('/');
  if (area === 'auth') {
    if (name === 'signup') {
      if (db.users.some(x => x.email === body.email)) return [400, { msg: 'User already registered' }];
      const nu = account(body.email, body.password, !db.confirm);
      nu.meta = body.data ?? {};
      db.signups.push(body);
      return [200, nu.confirmed ? session(nu) : userOut(nu)];
    }
    if (name === 'token') {
      const who = q.get('grant_type') === 'password' ? db.users.find(x => x.email === body.email && x.password === body.password) : db.users.find(x => `r-${x.id}` === body.refresh_token);
      if (!who) return [400, { error_description: 'Invalid login credentials', msg: 'Invalid login credentials' }];
      return who.confirmed ? [200, session(who)] : [400, { error_description: 'Email not confirmed', msg: 'Email not confirmed' }];
    }
    if (name === 'user' && me) {
      if (method === 'PUT') { Object.assign(me.meta, body.data ?? {}); if (body.data?.claim_token === null) db.cleared += 1; }
      return [200, userOut(me)];
    }
    return [200, {}];
  }
  if (name === 'rpc') return [200, rpc[fn] ? rpc[fn](me, body ?? {}) : null];
  const one = rows => (/pgrst\.object/.test(headers.accept || '') ? (rows[0] ?? null) : rows);
  if (name === 'plans') {
    if (method === 'GET') return [200, one(q.get('owner')?.startsWith('eq.') ? [db.plans[eq('owner')]].filter(Boolean) : [])];
    if (method === 'POST' && me) db.plans[me.id] = { ...db.plans[me.id], ...body };
    return [201, []];
  }
  if (name === 'plan_starts') {
    if (method === 'POST') { const f = { id: crypto.randomUUID(), name: body.name ?? null, email: body.email ?? null, data: {}, made_at: new Date().toISOString(), claimed_at: null }; db.files.push(f); return [201, one([f])]; }
    if (method === 'PATCH') { const f = db.files.find(x => x.id === eq('id')); Object.assign(f, body); return [200, [{ id: f.id }]]; }
    if (method === 'DELETE') { db.files = db.files.filter(x => x.id !== eq('id')); return [204, null]; }
    return [200, me?.email === ADMIN ? [...db.files].reverse() : []];
  }
  if (name === 'file_invites') {
    if (me?.email !== ADMIN) return [200, []];
    if (method === 'POST') { db.invites.push({ id: crypto.randomUUID(), created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 14 * 864e5).toISOString(), opened_at: null, claimed_by: null, claimed_email: null, claimed_at: null, revoked_at: null, ...body }); return [201, []]; }
    if (method === 'PATCH') { for (const i of db.invites) if (i.file_id === eq('file_id') && !i.claimed_at && !i.revoked_at) i.revoked_at = body.revoked_at; return [204, null]; }
    return [200, [...db.invites].reverse()];
  }
  return [method === 'GET' ? 200 : 201, []];
}

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const BASE = await local.base(8796), b = await local.launch(chromium);
  // A fresh browser each time: a new person, or the same person on another device.
  const device = async () => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
    await ctx.route('https://twuxggigsfsdczsyvupk.supabase.co/**', async r => {
      const req = r.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      let body = null; try { body = req.postDataJSON(); } catch { body = null; }
      const [code, out] = answer(req.method(), req.url(), req.headers(), body);
      return r.fulfill({ status: code, headers: { ...cors, 'content-type': 'application/json' }, body: out == null && code === 204 ? '' : JSON.stringify(out) });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => bad.push('page error: ' + e.message));
    return p;
  };
  const shot = async (p, name) => { if (OUT) await p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true }); };
  const fits = async (p, where) => ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${where}: nothing runs off the side at 390`);
  const words = p => p.evaluate(() => document.body.innerText);
  const signIn = async (p, email, pw) => {
    await p.goto(`${BASE}/app/#/signin`); await p.click('.seg button:text-is("I have an account")');
    await p.fill('input[type=email]', email); await p.fill('input[type=password]', pw); await p.click('button:text-is("Continue")');
  };
  const gone = async (p, what) => { await p.waitForSelector('h1'); ok(/This link doesn't work anymore\.\s*Text Eli for a new one\./.test(await words(p)), `${what}: "This link doesn't work anymore. Text Eli for a new one."`); ok((await p.locator('main button').count()) >= 1, `${what}: there is a way on`); };

  console.log('(1) Eli adds a person with just a name');
  account(ADMIN, 'eli-password');
  const eli = await device();
  await signIn(eli, ADMIN, 'eli-password'); await eli.waitForFunction(() => !location.hash.includes('signin'));
  await eli.goto(`${BASE}/app/#/coach`); await eli.waitForSelector('summary:text-is("Add a person")');
  ok(!(await eli.isVisible('#addname')), 'the name field is folded away until "Add a person" is tapped');
  ok(!/Start a file for someone/.test(await words(eli)), 'the old "start a file by email" card is gone');
  await eli.click('summary:text-is("Add a person")'); await eli.fill('#addname', 'Sam'); await eli.click('button:text-is("Save")');
  await eli.waitForSelector('.invite');
  const link = (await eli.textContent('.invite .linkout')).trim(), token = link.split('?t=')[1];
  ok(new RegExp(`^${BASE}/app/join\\?t=[A-Za-z0-9_-]{43}$`).test(link), `the link is {site}/app/join?t=TOKEN (${link.replace(token, 'TOKEN')})`);
  ok(db.invites[0].token_hash === sha(token) && !JSON.stringify(db).includes(token), 'the database got the sha256 of the token, never the token');
  const three = await eli.$$eval('.invite3 > *', els => els.map(e => [e.textContent, e.getBoundingClientRect().height]));
  ok(three.map(x => x[0]).join('|') === 'Copy link|Text it|Show QR' && three.every(x => x[1] >= 44), 'three big buttons: Copy link, Text it, Show QR');
  const sms = await eli.getAttribute('.invite3 a', 'href');
  ok(decodeURIComponent(sms) === `sms:?body=Hey Sam, I set up your Stress Less About Money plan. Tap to make your login and finish it: ${link}`, '"Text it" opens a text with the message and the link written');
  await eli.click('button:text-is("Show QR")'); ok(await eli.isVisible('svg.qr'), '"Show QR" shows the code');
  await fits(eli, 'the coach page with the link card'); await shot(eli, 'invite-1-link-card');
  ok(await eli.isVisible('button:text-is("Open the file and fill it in")'), 'an optional way to open the file and fill it in');
  db.files[0].data = { a: { age: 41, home: 'rent' } }; // what Eli filled in
  await eli.reload(); await eli.waitForSelector('.person');
  ok(/Sam\s*Not opened/.test(await words(eli)) && !(await eli.isVisible('.invite')), 'the list says "Not opened", and the link itself is not shown again');

  console.log('(2) Sam opens the link and makes a login; the email is confirmed on another device');
  db.confirm = true;
  const sam = await device();
  // The host (Cloudflare) answers /app/join?t=... with a redirect to /app/join/?t=... The token has to come through.
  let hops = 0;
  await sam.route(u => u.pathname === '/app/join', r => { hops += 1; const u = new URL(r.request().url()); return r.fulfill({ status: 307, headers: { location: `${u.origin}/app/join/${u.search}` } }); });
  await sam.goto(link); await sam.waitForSelector('h1');
  ok(hops === 1, 'the link went through the host\'s "/" redirect');
  ok(sam.url().endsWith(`/app/#/join/${token}`), 'the link lands on the join page of the app');
  ok(/Hi Sam, Eli set up your plan\.\s*Make a login to see it\./.test(await words(sam)), '"Hi Sam, Eli set up your plan. Make a login to see it."');
  ok(await sam.isVisible('#elisees') && /Eli can see this plan\. You can change that in Settings\./.test(await words(sam)), 'someone new reads "Eli can see this plan. You can change that in Settings."');
  await fits(sam, 'the join page'); await shot(sam, 'invite-2-join');
  await sam.fill('#jmail', 'sam@example.com'); await sam.fill('#jpw', 'sams-password'); await sam.click('button:text-is("Make my login")');
  await sam.waitForFunction(() => /Check your email/.test(document.body.innerText));
  ok(db.signups[0]?.data?.claim_token === token, 'the token went onto the new account (claim_token)');
  ok((await sam.evaluate(() => sessionStorage.getItem('slam_claim'))) === token, 'and is kept in this tab');
  await eli.reload(); await eli.waitForSelector('.person'); ok(/Sam\s*Opened/.test(await words(eli)), 'Eli sees "Opened"');
  db.users.find(u => u.email === 'sam@example.com').confirmed = true; // Sam taps the link in the email, on a laptop
  const laptop = await device();
  await signIn(laptop, 'sam@example.com', 'sams-password');
  await laptop.waitForSelector('button:text-is("Add this plan to my account")');
  ok(true, 'on the other device, after sign-in: one button, "Add this plan to my account"');
  ok(!(await laptop.$('#letsee')) && await laptop.isVisible('#elisees'), 'someone new is not asked; the one line says Eli can see the plan');
  await laptop.click('button:text-is("Add this plan to my account")');
  await laptop.waitForFunction(() => location.hash === '#/profile');
  await laptop.waitForFunction(() => /Filled in for you\. Is this right\?/.test(document.body.textContent));
  ok(true, 'Sam lands on Profile, where each answer says "Filled in for you. Is this right?"');
  const samId = db.users.find(u => u.email === 'sam@example.com').id;
  ok(db.plans[samId].data.a.age === 41 && db.plans[samId].share_with_coach === true, 'the plan is saved to the account with what Eli filled in, coach on');
  ok(db.cleared === 1 && (await laptop.evaluate(() => sessionStorage.getItem('slam_claim'))) === null, 'the token is cleared from the account and the tab');
  await fits(laptop, 'Profile after joining'); await shot(laptop, 'invite-3-filled-in');
  // Settings is its own small screen. The foot of Profile has one row that opens it; the switch in it is on.
  ok(!(await laptop.$('details.fold > summary:has-text("Settings")')), 'the Settings card is gone from Profile');
  await laptop.click('#tosettings button'); await laptop.waitForFunction(() => location.hash === '#/settings'); await laptop.waitForSelector('#settings');
  ok(/Signed in as\s*sam@example\.com/.test(await laptop.textContent('#whoami')) && await laptop.isVisible('#settings button:text-is("Sign out")'), 'Settings shows who is signed in, the coach switch and Sign out');
  const sw = laptop.locator('#settings label.check:has-text("Eli can see this plan") input');
  ok(await sw.isChecked(), 'Sam opens Settings from the foot of Profile and finds the switch "Eli can see this plan", on');
  await sw.uncheck(); await laptop.waitForTimeout(300);
  ok(db.plans[samId].share_with_coach === false, 'turning it off there turns coach off for the plan');
  await sw.check(); await laptop.waitForTimeout(300);
  ok(db.plans[samId].share_with_coach === true, 'and on again');
  await fits(laptop, 'Settings open'); await shot(laptop, 'invite-5-settings');
  await eli.reload(); await eli.waitForSelector('.person');
  ok(/Sam\s*Joined \(sam@example\.com, \w{3} \d+\)/.test(await words(eli)), 'Eli sees "Joined" with the email and the date');

  console.log('(3) the link works once');
  const other = await device(); await other.goto(link); await gone(other, 'the same link, opened again');

  console.log('(4) expired, a new link, a cancelled link');
  const add = async name => { await eli.click('summary:text-is("Add a person")'); await eli.fill('#addname', name); await eli.click('button:text-is("Save")'); await eli.waitForSelector(`.invite strong:text-is("${name}'s link is ready")`); return (await eli.textContent('.invite .linkout')).trim(); };
  const old = await add('Dee');
  db.invites.at(-1).expires_at = new Date(Date.now() - 1000).toISOString();
  const late = await device(); await late.goto(old); await gone(late, 'an expired link');
  await eli.reload(); await eli.waitForSelector('.person'); ok(/Dee\s*Expired/.test(await words(eli)), 'Eli sees "Expired"');
  const row = name => eli.locator('.person', { hasText: name });
  await row('Dee').locator('button:text-is("New link")').click(); await eli.waitForSelector('.invite');
  const fresh = (await eli.textContent('.invite .linkout')).trim();
  ok(fresh !== old && db.invites.filter(i => i.display_name === 'Dee').length === 2, '"New link" makes another link');
  const dee = await device(); await dee.goto(fresh); await dee.waitForSelector('h1'); ok(/Hi Dee/.test(await words(dee)), 'the new link works');
  await eli.reload(); await eli.waitForSelector('.person');
  await row('Dee').locator('button:text-is("Cancel link")').click(); await eli.waitForFunction(() => /Dee\s*Link cancelled/.test(document.body.innerText));
  const off = await device(); await off.goto(fresh); await gone(off, 'a cancelled link');
  await row('Dee').locator('button:text-is("New link")').click(); await eli.waitForSelector('.invite');
  const third = (await eli.textContent('.invite .linkout')).trim();
  await row('Dee').locator('button:text-is("New link")').click(); await eli.waitForFunction(t => !document.querySelector('.invite .linkout').textContent.includes(t), third.split('?t=')[1]);
  const stale = await device(); await stale.goto(third); await gone(stale, 'a link replaced by a newer one');
  const none = await device(); await none.goto(`${BASE}/app/join?t=not-a-real-token`); await gone(none, 'a link that never was');

  console.log('(5) someone who already has a plan: their answers win, Eli\'s fill the blanks');
  db.confirm = false;
  const ana = account('ana@example.com', 'anas-password');
  db.plans[ana.id] = { owner: ana.id, data: { a: { age: 30 }, st: { age: 'exact' }, share: false, started: '2026-11-01T00:00:00.000Z', at: '2026-11-01T00:00:00.000Z' }, share_with_coach: false, updated_at: '2026-11-01T00:00:00.000Z' };
  const forAna = await add('Ana'); db.files.at(-1).data = { a: { age: 55, home: 'own' } };
  const anaPage = await device(); await anaPage.goto(forAna); await anaPage.waitForSelector('#jmail');
  await anaPage.click('button:text-is("I already have a login")');
  await anaPage.fill('#jmail', 'ana@example.com'); await anaPage.fill('#jpw', 'anas-password'); await anaPage.click('button:text-is("Sign in")');
  await anaPage.waitForSelector('#letsee');
  ok(/Let Eli see this plan\?/.test(await words(anaPage)), 'she is asked one thing: "Let Eli see this plan?"');
  ok((await anaPage.getAttribute('#letsee button:text-is("Yes")', 'aria-pressed')) === 'true' && (await anaPage.getAttribute('#letsee button:text-is("Not now")', 'aria-pressed')) === 'false', 'Yes is picked to begin with');
  ok(!db.files.at(-1).claimed_at, 'nothing is taken until she taps the button');
  await fits(anaPage, 'the question'); await shot(anaPage, 'invite-4-let-eli-see');
  await anaPage.click('#letsee button:text-is("Not now")'); await anaPage.click('button:text-is("Add this plan to my account")');
  await anaPage.waitForFunction(() => location.hash === '#/profile'); await anaPage.waitForTimeout(400);
  const saved = db.plans[ana.id];
  ok(saved.data.a.age === 30 && saved.data.a.home === 'own', 'her age stays 30 (hers wins); the blank (her home) is filled');
  ok(saved.data.filled?.home === 'ask' && !saved.data.filled?.age, 'only the filled answer asks "Is this right?"');
  ok(saved.share_with_coach === false && saved.data.share === false, '"Not now": Eli does not see her plan');
  ok(db.files.at(-1).claimed_at, 'the file Eli made is put away (claimed)');
  // The other answer: Bo had coach off, leaves Yes picked, and Eli sees the plan.
  const bo = account('bo@example.com', 'bos-password');
  db.plans[bo.id] = { owner: bo.id, data: { a: { age: 44 }, st: { age: 'exact' }, share: false, revealed: true, started: '2026-11-01T00:00:00.000Z', at: '2026-11-01T00:00:00.000Z' }, share_with_coach: false, updated_at: '2026-11-01T00:00:00.000Z' };
  const forBo = await add('Bo'); db.files.at(-1).data = { a: { home: 'rent' } };
  const boPage = await device(); await signIn(boPage, 'bo@example.com', 'bos-password'); await boPage.waitForFunction(() => !location.hash.includes('signin'));
  await boPage.goto(forBo); await boPage.waitForSelector('#letsee');
  ok(!(await boPage.isVisible('#jmail')), 'already signed in: no login form, the question and one button');
  await boPage.click('button:text-is("Add this plan to my account")'); await boPage.waitForFunction(() => location.hash === '#/profile'); await boPage.waitForTimeout(400);
  ok(db.plans[bo.id].share_with_coach === true && db.plans[bo.id].data.share === true && db.plans[bo.id].data.a.age === 44, '"Yes": Eli sees the plan, and his own answers stay');
  // Bo has seen his plan, so he has the app's Menu. Settings is in it, in the place "Me" (the five places, Dec 25
  // 2026; it was under More before); the claim line links there too.
  await boPage.waitForFunction(() => location.hash === '#/profile');
  await boPage.evaluate(() => { location.hash = '#/plan'; }); await boPage.waitForSelector('.menubtn');
  await boPage.click('.menubtn'); await boPage.waitForSelector('.drawer');
  const inMenu = '.mlist > button:text-is("Settings")', setLine = boPage.locator('.drawer ' + inMenu);
  const setGroup = boPage.locator('.drawer .mgroup', { has: boPage.locator(inMenu) }).first();
  ok((await setGroup.locator('> summary').textContent()).trim() === 'Me', 'Settings is a line of the place "Me" in the menu');
  if (!(await setLine.isVisible())) await setGroup.locator('> summary').click();
  await setLine.click();
  await boPage.waitForSelector('#settings');
  const boSw = boPage.locator('#settings label.check:has-text("Eli can see this plan") input');
  ok(await boSw.isChecked(), 'a signed-in person opens Settings from the menu (Menu, Me, Settings): the switch is on');
  await boSw.uncheck(); await boPage.waitForTimeout(300); ok(db.plans[bo.id].share_with_coach === false, 'coach off from Settings');
  await boSw.check(); await boPage.waitForTimeout(300); ok(db.plans[bo.id].share_with_coach === true, 'and on again');
  await fits(boPage, 'Settings from the menu'); await shot(boPage, 'invite-6-settings-menu');

  console.log('(6) 30 days after joining, a person moves to the folded "Joined" section');
  db.files.find(f => f.name === 'Sam').claimed_at = new Date(Date.now() - 31 * 864e5).toISOString();
  await eli.reload(); await eli.waitForSelector('details.joined');
  ok((await eli.textContent('details.joined > summary')).trim() === 'Joined: 1' && !(await eli.evaluate(() => document.querySelector('details.joined').open)), 'a folded section "Joined: 1"');
  ok(!(await eli.locator('.person', { hasText: 'Sam' }).first().isVisible()), 'Sam is not in the open list');
  await eli.click('details.joined > summary'); ok(await eli.locator('details.joined .person', { hasText: 'Sam' }).isVisible(), 'and is still there when the section is opened: nothing is deleted');
  await fits(eli, 'the people list');

  await b.close();
  console.log(bad.length ? `\n${bad.length} finding(s):\n- ${bad.join('\n- ')}` : '\nThe invite walk passed.');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
