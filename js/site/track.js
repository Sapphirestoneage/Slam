// SPDX-License-Identifier: AGPL-3.0-only
// The funnel (SLAM-LADDER-1, Run 8): one small row a step, so Eli can see where people stop. A row holds a random id
// made on this device (no name, no email, no answers, no amounts), the partner word of a link (?ref=name) when there
// was one, the step and the thing it was about. Rows wait on the device and go up in one call; when the database is
// not reachable they wait for the next page. The privacy page says all of this.
export const STEPS = ['question_opened', 'quiz_started', 'quiz_finished', 'quiz_shared', 'arrived_from_share', 'invite_sent', 'invite_completed', 'email_given', 'tool_opened', 'result_shown', 'chart_shared', 'save_tapped', 'account_created', 'ratio_unlocked', 'wrapped_viewed', 'coaching_tapped', 'qualify_finished', 'call_booked'];
const ID = 'slam.anon', REF = 'slam.ref', QUEUE = 'slam.funnel', MAX = 60;
const safe = fn => { try { return fn(); } catch { return null; } };
// A partner word: letters, digits, dash and underscore, 40 at most, lower case. Anything else is dropped.
export const cleanRef = v => { const s = String(v ?? '').trim().toLowerCase(); return /^[a-z0-9_-]{1,40}$/.test(s) ? s : null; };
// The partner word of this visit: the address wins and is remembered on the device; else the one remembered.
export function refOf(search = '', ls = globalThis.localStorage) {
  const now = cleanRef(new URLSearchParams(search).get('ref'));
  if (now) { safe(() => ls.setItem(REF, now)); return now; }
  return cleanRef(safe(() => ls.getItem(REF)));
}
export function anonId(ls = globalThis.localStorage, make = () => globalThis.crypto.randomUUID()) {
  let id = safe(() => ls.getItem(ID));
  if (!/^[0-9a-f-]{36}$/.test(id || '')) { id = make(); safe(() => ls.setItem(ID, id)); }
  return id;
}
// One row, or null when the step is not one of the list. `item` is a short code (a tool or quiz id), never free text.
export function rowOf(step, item, { anon, ref = null, user = null, at = new Date() } = {}) {
  if (!STEPS.includes(step) || !anon) return null;
  const it = String(item ?? '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 60) || null;
  return { anonymous_id: anon, user_id: user, ref, step, item: it, created_at: at.toISOString() };
}
const load = ls => safe(() => JSON.parse(ls.getItem(QUEUE) || '[]')) || [];
const keep = (ls, q) => safe(() => ls.setItem(QUEUE, JSON.stringify(q.slice(-MAX))));
let cfgP = null;
// Where the database is: the same public address and public key the game uses (game/account/supa.js). Not a secret.
export const supa = () => cfg();
const cfg = () => (cfgP ??= fetch(new URL('../../game/account/supa.js', import.meta.url)).then(r => (r.ok ? r.text() : '')).then(t => { const url = /SUPA_URL = "([^"]+)"/.exec(t), key = /SUPA_KEY = "([^"]+)"/.exec(t); return url && key ? { url: url[1], key: key[1] } : null; }).catch(() => null));
export async function flush(ls = globalThis.localStorage, send = null) {
  const q = load(ls); if (!q.length) return 0;
  const c = send ? null : await cfg(); if (!send && !c) return 0;
  const post = send ?? (rows => fetch(`${c.url}/rest/v1/funnel_events`, { method: 'POST', keepalive: true, headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(rows) }).then(r => r.ok));
  const ok = await Promise.resolve(post(q)).catch(() => false);
  if (ok) keep(ls, load(ls).slice(q.length));
  return ok ? q.length : 0;
}
// track('tool_opened', 'rent'). A step counted once a page for the same item, so a redraw does not count twice.
const seen = new Set();
export function track(step, item = null, { ls = globalThis.localStorage, search = globalThis.location?.search ?? '', user = null, once = true } = {}) {
  const k = `${step}:${item}`; if (once && seen.has(k)) return null; seen.add(k);
  const row = rowOf(step, item, { anon: anonId(ls), ref: refOf(search, ls), user: user ?? safe(() => JSON.parse(ls.getItem('slam.session') || 'null')?.user) ?? null });
  if (!row) return null;
  keep(ls, [...load(ls), row]);
  if (typeof fetch === 'function' && typeof document !== 'undefined') setTimeout(() => flush(ls), 400);
  return row;
}
