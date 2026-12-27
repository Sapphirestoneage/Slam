// SPDX-License-Identifier: AGPL-3.0-only
// The live Google Sheets link (BACKLOG "Send to Google Sheets", "Pull from a connected Google Sheet"), behind a switch
// that is off. Google is a stand-in here: no test reaches a Google host.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import ExcelJS from 'exceljs';
import { GOOGLE_SHEETS } from '../js/sheet/google-config.js';
import { GOOGLE, GOOGLE_POLICY, sheetsOn, sheetIdOf, sheetUrlOf, multipartBody, googleLink, autoSender } from '../js/sheet/google.js';
import { googleSheetsPolicy, lineFor } from '../tools/csp.mjs';
import { buildWorkbook } from '../js/sheet/workbook.js';
import { workbookBuffer, readWorkbook } from '../js/sheet/excel.js';
import { compare, linesOf } from '../js/import-sheet.js';
import { householdFromInputs } from '../js/demo.js';

const root = new URL('..', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const ref = JSON.parse(read('data/reference-2026.json'));
const ON = { on: true, clientId: 'test-client-id.apps.googleusercontent.com' };

// A stand-in for Google: a sign-in that hands out a token, and a Drive that keeps the bytes it is sent.
function standIn({ expires = 3600 } = {}) {
  const calls = [], files = new Map(); let loads = 0, n = 0;
  const loadGis = async () => { loads++; return { accounts: { oauth2: { initTokenClient: ({ client_id, scope, callback }) => ({ requestAccessToken: () => { calls.push({ signIn: { client_id, scope } }); callback({ access_token: 'tok', expires_in: expires }); } }) } } }; };
  const json = (o, status = 200) => ({ ok: status < 300, status, json: async () => o });
  const fetch = async (url, init) => {
    calls.push({ url, method: init.method, auth: init.headers.Authorization, type: init.headers['Content-Type'] ?? null });
    if (init.headers.Authorization !== 'Bearer tok') return json({ error: { message: 'no token' } }, 401);
    if (init.method === 'POST') { // a new file: the bytes are the part after the second blank line of the multipart body
      const b = init.body, text = new TextDecoder('latin1').decode(b), at = text.indexOf('\r\n\r\n', text.indexOf(GOOGLE.xlsx)) + 4, end = text.lastIndexOf('\r\n--');
      const id = `sheetid${String(++n).padStart(20, '0')}`; files.set(id, b.slice(at, end)); return json({ id, name: JSON.parse(text.slice(text.indexOf('{'), text.indexOf('}') + 1)).name, webViewLink: `https://docs.google.com/spreadsheets/d/${id}/edit` });
    }
    const id = url.match(/files\/([^/?]+)/)[1];
    if (!files.has(id)) return json({ error: { message: 'File not found' } }, 404);
    if (init.method === 'PATCH') { files.set(id, init.body); return json({ id }); }
    return { ok: true, status: 200, arrayBuffer: async () => files.get(id).buffer.slice(files.get(id).byteOffset, files.get(id).byteOffset + files.get(id).byteLength) };
  };
  return { calls, files, loadGis, fetch, loads: () => loads };
}

test('the switch is off in the repository, with no client id', () => {
  assert.deepEqual(GOOGLE_SHEETS, { on: false, clientId: '' });
  assert.equal(sheetsOn(), false);
  assert.equal(sheetsOn({ on: true, clientId: '' }), false, 'on with no client id is still off');
  assert.equal(sheetsOn({ on: false, clientId: 'x' }), false);
  assert.equal(sheetsOn(ON), true);
});

test('switch off loads nothing: no Google script, no call, no button, and no Google host in any page', async () => {
  const S = standIn(), G = googleLink({ fetch: S.fetch, loadGis: S.loadGis }); // the repository's own config
  await assert.rejects(G.signIn(), /turned off/); await assert.rejects(G.send(new Uint8Array(4)), /turned off/); await assert.rejects(G.pull('x'), /turned off/);
  assert.equal(S.loads(), 0, 'the sign-in script was not asked for'); assert.equal(S.calls.length, 0, 'nothing was sent');
  assert.equal(googleSheetsPolicy(), null, 'the policy tool adds nothing');
  for (const f of readdirSync(root).filter(x => x.endsWith('.html'))) assert.ok(!/accounts\.google\.com|googleapis\.com\/(?!css)|www\.googleapis/.test(read(f).match(/Content-Security-Policy[^>]*>/)?.[0] ?? ''), `${f}: no Google sign-in or Drive host in its policy`);
  // the screen file draws nothing while off: its first line of work is the switch
  assert.match(read('js/ui/gsheet-ui.js'), /export function googleButtons\(app, tools\) \{\n {2}if \(!sheetsOn\(\)\) return null;/);
  // and the Google script's address is in one file only
  const users = ['js', 'js/ui', 'js/sheet', 'js/math', 'js/solo', 'js/start'].flatMap(d => readdirSync(new URL(d, root)).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`)).filter(f => /accounts\.google\.com|googleapis\.com\/(upload|drive)/.test(read(f)));
  assert.deepEqual(users, ['js/sheet/google.js']);
});

test('switch on: the policy tool writes the three Google hosts into the planner page only', () => {
  const on = googleSheetsPolicy("export const GOOGLE_SHEETS = { on: true, clientId: 'abc.apps.googleusercontent.com' };");
  assert.deepEqual(on, { 'script-src': GOOGLE_POLICY['script-src'], 'connect-src': GOOGLE_POLICY['connect-src'], 'frame-src': GOOGLE_POLICY['frame-src'] }, 'the tool and the module name the same hosts');
  assert.equal(googleSheetsPolicy("export const GOOGLE_SHEETS = { on: true, clientId: '' };"), null);
  const line = lineFor(read('planner.html'), 'web');
  assert.ok(!line.includes('accounts.google.com'), 'off: the planner\'s line is as it was');
  assert.ok(!('frame-src' in Object.fromEntries(line.split('; ').map(p => p.split(' ')))), 'off: no frame-src');
});

test('ids and links', () => {
  const id = '1AbC_dEfGhIjKlMnOpQrStUvWxYz0123456789-_xyz';
  assert.equal(sheetIdOf(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=0`), id); assert.equal(sheetIdOf(id), id);
  assert.equal(sheetIdOf('https://example.com/'), null); assert.equal(sheetIdOf(''), null);
  assert.equal(sheetUrlOf(id), `https://docs.google.com/spreadsheets/d/${id}/edit`);
});

test('the upload body: the name and kind as JSON, then the workbook bytes untouched', () => {
  const bytes = new Uint8Array([80, 75, 3, 4, 0, 255, 13, 10]), b = multipartBody({ name: 'SLAM plan', mimeType: GOOGLE.sheet }, bytes, 'BND');
  const text = new TextDecoder('latin1').decode(b);
  assert.ok(text.startsWith('--BND\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{"name":"SLAM plan","mimeType":"application/vnd.google-apps.spreadsheet"}\r\n--BND\r\nContent-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n'));
  assert.ok(text.endsWith('\r\n--BND--'));
  const at = text.indexOf('\r\n\r\n', text.indexOf(GOOGLE.xlsx)) + 4;
  assert.deepEqual([...b.slice(at, at + bytes.length)], [...bytes]);
});

test('both ways: the workbook the download makes goes out, comes back through the same reader, and shows no change; a changed cell shows as one change', async () => {
  const made = householdFromInputs(JSON.parse(read('fixtures/demo.json')).inputs, { name: 'Demo client' }), doc = made.doc ?? made;
  const plan = buildWorkbook(doc, ref, { now: new Date('2026-12-26T12:00:00Z') }), bytes = new Uint8Array(await workbookBuffer(ExcelJS, plan));
  const S = standIn(), G = googleLink({ cfg: ON, fetch: S.fetch, loadGis: S.loadGis });
  await assert.rejects(G.send(bytes), /sign in again/, 'nothing goes out before sign-in');
  await G.signIn(); await G.signIn();
  assert.equal(S.loads(), 1, 'the script is asked for once, on the first sign-in');
  assert.deepEqual(S.calls.find(c => c.signIn).signIn, { client_id: ON.clientId, scope: 'https://www.googleapis.com/auth/drive.file' }, 'the one narrow scope');
  const out = await G.send(bytes, { name: 'SLAM plan: Demo client' });
  assert.equal(out.made, true); assert.equal(out.name, 'SLAM plan: Demo client'); assert.equal(sheetIdOf(out.url), out.id);
  const post = S.calls.find(c => c.method === 'POST');
  assert.ok(post.url.startsWith('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart')); assert.equal(post.auth, 'Bearer tok'); assert.match(post.type, /^multipart\/related; boundary=/);
  assert.deepEqual([...S.files.get(out.id)], [...bytes], 'Drive got the download\'s own bytes');
  // back: the same reader, the same compare as a file brought back
  const grid = await readWorkbook(ExcelJS, await G.pull(out.id)), res = compare(grid, doc, { ref });
  assert.ok(!res.wrongClient); assert.equal(linesOf(res).length, 0, 'sent and pulled with no edit: no change to review');
  // a change made in the sheet: one cell edited, then Update puts the new workbook in the same sheet
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(bytes);
  const aRow = plan.sheets.find(x => x.name === 'Assumptions').rows.findIndex(r => r?.[0]?.v === 'Return a year, after inflation');
  wb.getWorksheet('Assumptions').getCell(aRow + 1, 3).value = 0.055; // the same edit test/roundtrip.test.js makes in a file
  const again = await G.send(new Uint8Array(await wb.xlsx.writeBuffer()), { id: out.id });
  assert.equal(again.made, false); assert.equal(again.id, out.id);
  const patch = S.calls.find(c => c.method === 'PATCH');
  assert.ok(patch.url.includes(`/upload/drive/v3/files/${out.id}?uploadType=media`)); assert.equal(patch.type, GOOGLE.xlsx);
  const res2 = compare(await readWorkbook(ExcelJS, await G.pull(out.id)), doc, { ref });
  const lines = linesOf(res2);
  assert.equal(lines.length, 1, `one changed cell is one line on the review screen: ${JSON.stringify(lines).slice(0, 400)}`); assert.equal(lines[0].tab, 'Assumptions');
  await assert.rejects(G.pull('nosuchsheet00000000000000'), /not found/);
});

test('a token that ran out: the next call asks for a new sign-in and sends nothing', async () => {
  let t = 0;
  const S = standIn({ expires: 120 }), G = googleLink({ cfg: ON, fetch: S.fetch, loadGis: S.loadGis, now: () => t });
  await G.signIn(); assert.equal(G.signedIn(), true);
  t = 61000; assert.equal(G.signedIn(), false, 'a minute before it runs out it is treated as gone');
  const before = S.calls.length;
  await assert.rejects(G.send(new Uint8Array(2)), e => e.status === 401);
  assert.equal(S.calls.length, before);
});

test('update on save: one send after the wait, however many changes; nothing while signed out', async () => {
  const timers = []; let sent = 0, ok = true;
  const A = autoSender({ send: async () => { sent++; return {}; }, ready: () => ok, wait: 30000, setTimer: (f, ms) => { timers.push({ f, ms, on: true }); return timers.length - 1; }, clearTimer: i => { timers[i].on = false; } });
  A.touch(); A.touch(); A.touch();
  assert.deepEqual(timers.map(x => x.on), [false, false, true]); assert.equal(timers[2].ms, 30000); assert.equal(sent, 0);
  await timers[2].f(); assert.equal(sent, 1, 'three changes, one send');
  ok = false; A.touch(); await timers[3].f(); assert.equal(sent, 1, 'signed out: nothing sent');
  ok = true; A.touch(); A.stop(); assert.equal(timers[4].on, false); assert.equal(A.waiting(), false);
});
