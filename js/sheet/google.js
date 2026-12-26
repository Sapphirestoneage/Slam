// SPDX-License-Identifier: AGPL-3.0-only
// The live Google Sheets link: every call to Google is in this one file, so tests run with a stand-in.
// No server and no secret: Google Identity Services in the browser hands this tab a short-lived token for ONE scope,
// drive.file, which reaches only the files this app made (or the person opened with it), never the rest of the Drive.
// What travels is the same workbook the download makes (js/sheet/excel.js workbookBuffer): Drive turns the .xlsx
// into a Google Sheet on the way in, and hands a Google Sheet back as .xlsx on the way out, which the same reader
// reads (readWorkbook) and the same review screen shows. So there is one workbook shape and one reader.
// The token is kept in memory only: never in the plan, the link, or storage. Closing the tab forgets it.
import { GOOGLE_SHEETS } from './google-config.js';

export const GOOGLE = {
  gsi: 'https://accounts.google.com/gsi/client', // the sign-in script, loaded only on the first tap of a Google button
  api: 'https://www.googleapis.com',
  scope: 'https://www.googleapis.com/auth/drive.file',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  sheet: 'application/vnd.google-apps.spreadsheet',
};
// What the content security policy needs when the switch is on (tools/csp.mjs reads this list by name).
export const GOOGLE_POLICY = { 'script-src': [GOOGLE.gsi], 'connect-src': [GOOGLE.api, 'https://accounts.google.com/gsi/'], 'frame-src': ['https://accounts.google.com/gsi/'] };
export const AUTO_WAIT_MS = 30000; // auto-update waits this long after the last change, so a burst of typing is one send

export const sheetsOn = (cfg = GOOGLE_SHEETS) => cfg?.on === true && typeof cfg.clientId === 'string' && cfg.clientId.trim() !== '';

// The id inside a Google Sheets link (or the id itself). null when the text holds none.
export function sheetIdOf(text) {
  const s = String(text ?? '').trim();
  const m = s.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/) ?? s.match(/^([A-Za-z0-9_-]{20,})$/);
  return m ? m[1] : null;
}
export const sheetUrlOf = id => (id ? `https://docs.google.com/spreadsheets/d/${id}/edit` : null);

// The body of a new file: its name and kind as JSON, then the workbook's bytes (Drive's "multipart" upload).
export function multipartBody(meta, bytes, boundary) {
  const enc = new TextEncoder();
  const head = enc.encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${GOOGLE.xlsx}\r\n\r\n`);
  const tail = enc.encode(`\r\n--${boundary}--`), data = new Uint8Array(bytes);
  const out = new Uint8Array(head.length + data.length + tail.length);
  out.set(head, 0); out.set(data, head.length); out.set(tail, head.length + data.length);
  return out;
}

// The sign-in script, added to the page on the first use and never before.
let gisLoading = null;
function loadGisScript() {
  if (globalThis.google?.accounts?.oauth2) return Promise.resolve(globalThis.google);
  gisLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GOOGLE.gsi; s.async = true;
    s.onload = () => (globalThis.google?.accounts?.oauth2 ? resolve(globalThis.google) : reject(new Error('Google sign-in did not load.')));
    s.onerror = () => { gisLoading = null; reject(new Error('Google sign-in could not load. Check the connection and try again.')); };
    document.head.append(s);
  });
  return gisLoading;
}

const WORDS = { 401: 'Google asked you to sign in again.', 403: 'Google did not allow that. This app can only reach sheets it made.', 404: 'That sheet was not found. It may have been deleted, or it was not made by this app.' };
async function fail(res, what) {
  let detail = '';
  try { detail = (await res.json())?.error?.message ?? ''; } catch { detail = ''; }
  const e = new Error(WORDS[res.status] ?? `${what} did not work (Google said ${res.status}${detail ? `: ${detail}` : ''}).`);
  e.status = res.status;
  return e;
}

// The link. cfg: the switch. fetch, loadGis: stand-ins for tests. now: a clock.
// signedIn(): is a token held and still good. signIn(): ask Google (a pop-up; must follow a tap).
// send(bytes, { name, id }): make a new Google Sheet from the workbook, or (with id) put the workbook into that sheet.
// pull(id): that sheet as .xlsx bytes, for the same reader as a file brought back.
export function googleLink({ cfg = GOOGLE_SHEETS, fetch: doFetch = (...a) => globalThis.fetch(...a), loadGis = loadGisScript, now = () => Date.now() } = {}) {
  let token = null, until = 0;
  const off = () => new Error('The Google Sheets link is turned off.');
  const signedIn = () => !!token && now() < until;
  async function signIn() {
    if (!sheetsOn(cfg)) throw off();
    if (signedIn()) return true;
    const g = await loadGis();
    await new Promise((resolve, reject) => {
      const client = g.accounts.oauth2.initTokenClient({ client_id: cfg.clientId.trim(), scope: GOOGLE.scope,
        callback: r => { if (r?.access_token) { token = r.access_token; until = now() + (Number(r.expires_in) || 3600) * 1000 - 60000; resolve(); } else reject(new Error('Google sign-in was not finished.')); },
        error_callback: () => reject(new Error('Google sign-in was closed before it finished.')) });
      client.requestAccessToken();
    });
    return true;
  }
  const signOut = () => { token = null; until = 0; };
  async function call(url, init, what) {
    if (!sheetsOn(cfg)) throw off();
    if (!signedIn()) throw Object.assign(new Error(WORDS[401]), { status: 401 });
    const res = await doFetch(url, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${token}` } });
    if (res.status === 401) signOut();
    if (!res.ok) throw await fail(res, what);
    return res;
  }
  async function send(bytes, { name = 'SLAM plan', id = null } = {}) {
    const fields = 'fields=id,name,webViewLink,modifiedTime';
    if (id) { // the same sheet, new contents: Drive converts the .xlsx into the Google Sheet that is already there
      const res = await call(`${GOOGLE.api}/upload/drive/v3/files/${encodeURIComponent(id)}?uploadType=media&${fields}`, { method: 'PATCH', headers: { 'Content-Type': GOOGLE.xlsx }, body: new Uint8Array(bytes) }, 'Updating the sheet');
      const f = await res.json();
      return { id: f.id, url: f.webViewLink ?? sheetUrlOf(f.id), name: f.name ?? name, at: f.modifiedTime ?? null, made: false };
    }
    const boundary = `slam${now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    const res = await call(`${GOOGLE.api}/upload/drive/v3/files?uploadType=multipart&${fields}`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body: multipartBody({ name, mimeType: GOOGLE.sheet }, bytes, boundary) }, 'Making the sheet');
    const f = await res.json();
    return { id: f.id, url: f.webViewLink ?? sheetUrlOf(f.id), name: f.name ?? name, at: f.modifiedTime ?? null, made: true };
  }
  async function pull(id) {
    const res = await call(`${GOOGLE.api}/drive/v3/files/${encodeURIComponent(id)}/export?mimeType=${encodeURIComponent(GOOGLE.xlsx)}`, { method: 'GET' }, 'Reading the sheet');
    return res.arrayBuffer();
  }
  return { on: () => sheetsOn(cfg), signedIn, signIn, signOut, send, pull };
}

// Auto-update on save: one send, AUTO_WAIT_MS after the last change. Nothing is sent while signed out (a token cannot
// be asked for without a tap), and one send runs at a time. setTimer / clearTimer: stand-ins for tests.
export function autoSender({ send, ready = () => true, wait = AUTO_WAIT_MS, setTimer = (f, ms) => setTimeout(f, ms), clearTimer = t => clearTimeout(t), onDone = () => {}, onError = () => {} } = {}) {
  let timer = null, busy = false, again = false;
  async function run() {
    timer = null;
    if (!ready()) return;
    if (busy) { again = true; return; }
    busy = true;
    try { onDone(await send()); } catch (e) { onError(e); } finally { busy = false; if (again) { again = false; touch(); } }
  }
  function touch() { if (timer != null) clearTimer(timer); timer = setTimer(run, wait); }
  return { touch, stop() { if (timer != null) clearTimer(timer); timer = null; again = false; }, waiting: () => timer != null };
}
