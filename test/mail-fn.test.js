// SPDX-License-Identifier: AGPL-3.0-only
// The mail function's weekly tip sign-up, run for real against a stand-in database and a stand-in email service
// (SLAM-INVITE-5). The function is the deployed file itself (supabase/functions/mail/index.ts), its types taken off.
// No address here is a person's: every one ends in example.com.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = readFileSync(new URL('../supabase/functions/mail/index.ts', import.meta.url), 'utf8');
const FILE = join(mkdtempSync(join(tmpdir(), 'mailfn-')), 'mail.mjs');
writeFileSync(FILE, stripTypeScriptTypes(SRC));

// One copy of the function, with or without the email key, over tables kept in memory.
let copies = 0;
async function world({ key = false, mailFails = false } = {}) {
  const tables = { tip_waiting: [], email_list: [] }, mails = [], w = { tables, mails, mailFails };
  let handler = null, ids = 0;
  const match = (row, q) => [...q].every(([k, v]) => {
    if (['select', 'order', 'limit'].includes(k)) return true;
    if (v === 'is.null') return row[k] == null;
    if (v.startsWith('eq.')) return String(row[k]) === v.slice(3);
    if (v.startsWith('gte.')) return row[k] >= v.slice(4);
    if (v.startsWith('in.(')) return v.slice(4, -1).split(',').includes(String(row[k]));
    throw new Error(`filter? ${k}=${v}`);
  });
  const answer = (body, status = 200, headers = {}) => new Response(body == null ? null : JSON.stringify(body), { status, headers });
  const fetcher = async (url, init = {}) => {
    const u = new URL(url), method = init.method ?? 'GET';
    if (u.host === 'api.resend.com') { if (w.mailFails) return answer({}, 500); mails.push(JSON.parse(init.body)); return answer({ id: 'm' }); }
    if (!u.pathname.startsWith('/rest/v1/')) return answer(null, 404); // the site's words: plain words are used
    const rows = tables[u.pathname.slice(9)], hit = rows.filter(r => match(r, u.searchParams));
    if (method === 'HEAD') return answer(null, 200, { 'content-range': `*/${hit.length}` });
    if (method === 'GET') return answer(hit.slice(0, Number(u.searchParams.get('limit') ?? 1000)));
    if (method === 'DELETE') { tables[u.pathname.slice(9)] = rows.filter(r => !hit.includes(r)); return answer(null, 204); }
    const fields = JSON.parse(init.body);
    if (method === 'PATCH') { for (const r of hit) Object.assign(r, fields); return answer(hit); }
    const row = { id: ++ids, unsub_token: crypto.randomUUID(), token: crypto.randomUUID(), unsubscribed_at: null, ...fields }; rows.push(row); return answer([row], 201);
  };
  const before = [globalThis.Deno, globalThis.fetch];
  globalThis.Deno = { env: { get: k => ({ SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'service', RESEND_API_KEY: key ? 'key' : '' })[k] }, serve: f => { handler = f; } };
  await import(`${pathToFileURL(FILE)}?copy=${++copies}`);
  [globalThis.Deno] = before;
  // every call runs with the stand-in fetch, then the real one is put back
  const run = async req => { globalThis.fetch = fetcher; try { return await handler(req); } finally { globalThis.fetch = before[1]; } };
  w.post = async body => { const r = await run(new Request('https://db.test/functions/v1/mail', { method: 'POST', body: JSON.stringify(body) })); return { code: r.status, ...(await r.json()) }; };
  w.get = async query => (await run(new Request(`https://db.test/functions/v1/mail?${query}`))).text();
  return w;
}
const ask = email => ({ kind: 'tip', email, consent: true });

test('the weekly tip with no email key: the address is kept, waiting, with its yes and the date, and nothing is sent', async () => {
  const w = await world();
  assert.deepEqual(await w.post(ask('Ada@Example.com')), { code: 200, status: 'waiting', kept: true });
  const [row] = w.tables.tip_waiting;
  assert.equal(row.email, 'ada@example.com'); assert.equal(row.status, 'waiting'); assert.ok(Date.parse(row.consent_at) > Date.now() - 5000, 'the date of the yes');
  assert.deepEqual([w.tables.email_list.length, w.mails.length], [0, 0], 'not on the email list, and no email');
  const first = row.consent_at; await w.post(ask('ada@example.com'));
  assert.equal(w.tables.tip_waiting.length, 1, 'a second tap writes nothing new'); assert.equal(row.consent_at, first);
  assert.equal((await w.post({ kind: 'tip', email: 'ada@example.com' })).code, 400, 'no yes, nothing kept');
  assert.equal((await w.post(ask('not an address'))).code, 400);
  assert.deepEqual(await w.post({ kind: 'tick' }), { code: 200, sent: 0 }, 'with no key nobody is asked to confirm');
  assert.equal(row.status, 'waiting');
});

test('once the key exists each waiting address gets ONE confirm email, and no tip goes to it until it confirms', async () => {
  const w = await world({ key: true });
  w.tables.tip_waiting.push({ id: 91, email: 'ada@example.com', status: 'waiting', consent_at: '2026-12-20T00:00:00.000Z', token: '11111111-1111-4111-8111-111111111111', ref: null, anonymous_id: null },
    { id: 92, email: 'ben@example.com', status: 'waiting', consent_at: '2026-12-20T01:00:00.000Z', token: '22222222-2222-4222-8222-222222222222', ref: null, anonymous_id: null });
  await w.post({ kind: 'tick' }); // the admin page calls this when it opens: nothing else is needed
  assert.deepEqual(w.mails.map(m => m.to[0]), ['ada@example.com', 'ben@example.com']);
  assert.ok(w.mails.every(m => m.subject === 'Confirm your weekly money tip' && m.html.includes('?c=')), 'it is the confirm email, with the link');
  assert.ok(w.tables.tip_waiting.every(r => r.status === 'asked' && r.asked_at));
  await w.post({ kind: 'tick' }); await w.post(ask('ada@example.com'));
  assert.equal(w.mails.length, 2, 'one confirm email each, never a second');
  assert.equal(w.tables.email_list.length, 0, 'asked is not confirmed: the tip list is still empty');
  // Ada taps the link; Ben does not
  assert.match(await w.get('c=11111111-1111-4111-8111-111111111111'), /You are confirmed/);
  assert.deepEqual(w.tables.email_list.map(r => [r.email, r.item, r.step, r.next_at]), [['ada@example.com', 'weeklytip', 5, null]], 'only the one who confirmed is on the list, with no result series');
  assert.equal(w.tables.tip_waiting[0].status, 'confirmed'); assert.equal(w.tables.tip_waiting[1].status, 'asked');
  await w.get('c=11111111-1111-4111-8111-111111111111');
  assert.equal(w.tables.email_list.length, 1, 'a second tap adds nothing');
  assert.match(await w.get('c=33333333-3333-4333-8333-333333333333'), /does not work anymore/);
  assert.match(await w.get('c=short'), /not complete/);
});

test('with the key, a new sign-up is asked to confirm at once; an email that fails goes back to waiting', async () => {
  const w = await world({ key: true });
  assert.deepEqual(await w.post(ask('cal@example.com')), { code: 200, status: 'asked', kept: true });
  assert.equal(w.mails.length, 1); assert.equal(w.tables.tip_waiting[0].status, 'asked');
  w.mailFails = true; await w.post(ask('dee@example.com'));
  assert.equal(w.tables.tip_waiting[1].status, 'waiting', 'not marked asked when the email did not go'); assert.equal(w.tables.tip_waiting[1].asked_at, null);
  w.mailFails = false; await w.post({ kind: 'tick' });
  assert.deepEqual(w.mails.map(m => m.to[0]), ['cal@example.com', 'dee@example.com']);
  // someone on the list already: the same answer, nothing written, nothing sent
  await w.get(`c=${w.tables.tip_waiting[0].token}`);
  assert.deepEqual(await w.post(ask('cal@example.com')), { code: 200, status: 'asked', kept: true });
  assert.equal(w.mails.length, 2); assert.equal(w.tables.tip_waiting[0].status, 'confirmed');
  // after unsubscribing, the address has left the waiting table, and a new yes starts again with a new link
  const old = w.tables.tip_waiting[0].token;
  assert.match(await w.get(`u=${w.tables.email_list[0].unsub_token}`), /You are unsubscribed/);
  assert.deepEqual(w.tables.tip_waiting.map(r => r.email), ['dee@example.com']); assert.ok(w.tables.email_list[0].unsubscribed_at);
  await w.post(ask('cal@example.com'));
  const again = w.tables.tip_waiting.find(r => r.email === 'cal@example.com');
  assert.equal(w.mails.length, 3); assert.equal(again.status, 'asked'); assert.notEqual(again.token, old);
  await w.get(`c=${again.token}`);
  assert.deepEqual(w.tables.email_list.map(r => [r.email, r.unsubscribed_at]), [['cal@example.com', null]], 'the same row of the list, switched on again');
});

test('the function never writes an address to a log', () => {
  assert.doesNotMatch(SRC, /console\.(log|error|warn|info|debug)/);
});

// SLAM-INVITE-6: a confirm link is good for 14 days.
test('a confirm link older than 14 days confirms nothing: one fresh email goes, the old link is dead, the new one works', async () => {
  const w = await world({ key: true }), days = n => new Date(Date.now() - n * 86400000).toISOString(), OLD = '44444444-4444-4444-8444-444444444444', OK = '55555555-5555-4555-8555-555555555555';
  w.tables.tip_waiting.push({ id: 1, email: 'old@example.com', status: 'asked', consent_at: days(20), asked_at: days(15), token: OLD, ref: null, anonymous_id: null },
    { id: 2, email: 'intime@example.com', status: 'asked', consent_at: days(20), asked_at: days(13), token: OK, ref: null, anonymous_id: null });
  assert.match(await w.get(`c=${OLD}`), /That link expired\. We just sent you a new one\./);
  assert.equal(w.tables.email_list.length, 0, 'an expired link puts nobody on the list');
  assert.deepEqual(w.mails.map(m => [m.to[0], m.subject]), [['old@example.com', 'Confirm your weekly money tip']], 'one fresh confirm email');
  const row = w.tables.tip_waiting[0], fresh = row.token;
  assert.notEqual(fresh, OLD); assert.ok(w.mails[0].html.includes(`?c=${fresh}`), 'the new email carries the new link');
  assert.ok(Date.now() - Date.parse(row.asked_at) < 60000, 'the 14 days start again from the new email');
  // tapping the old link again, the same day or any day: no second email
  assert.match(await w.get(`c=${OLD}`), /does not work anymore/); assert.match(await w.get(`c=${OLD}`), /does not work anymore/);
  assert.equal(w.mails.length, 1, 'at most one resend: the old link no longer finds the address');
  assert.match(await w.get(`c=${fresh}`), /You are confirmed/);
  assert.deepEqual(w.tables.email_list.map(r => r.email), ['old@example.com']);
  // 13 days is in time
  assert.match(await w.get(`c=${OK}`), /You are confirmed/); assert.equal(w.mails.length, 1);
});

test('an expired link when the fresh email cannot go: nothing changes, and the page says to ask again', async () => {
  const w = await world({ key: true, mailFails: true }), OLD = '66666666-6666-4666-8666-666666666666', asked = new Date(Date.now() - 30 * 86400000).toISOString();
  w.tables.tip_waiting.push({ id: 1, email: 'old@example.com', status: 'asked', consent_at: asked, asked_at: asked, token: OLD, ref: null, anonymous_id: null });
  assert.match(await w.get(`c=${OLD}`), /That link expired\. You can ask for the weekly tip again on the site\./);
  assert.deepEqual([w.tables.tip_waiting[0].token, w.tables.tip_waiting[0].asked_at, w.tables.tip_waiting[0].status], [OLD, asked, 'asked']);
  assert.equal(w.tables.email_list.length, 0);
});
