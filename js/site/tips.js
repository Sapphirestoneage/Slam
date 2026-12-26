// SPDX-License-Identifier: AGPL-3.0-only
// The weekly tips. First the Tips page (tips.html): "Past tips". The mail function saves each weekly tip it sends to the table sent_tips
// (SLAM-INVITE-2); anyone may read that table. This asks for them and lists them newest first, each folded to its
// title. With none, or with no answer, the section stays hidden and the page reads as it was written.
import { supa } from './track.js';

// The rows worth showing, newest first, each with its day in words. A pure function, so a test can ask it.
const TIP_LINK = /^[a-z0-9-]{1,60}\.html$/; // a tip's link is a page of this site, never another address
export function sentTips(rows) {
  const day = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return (Array.isArray(rows) ? rows : []).filter(r => r && typeof r.title === 'string' && r.title && typeof r.body === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.sent_on ?? ''))
    .sort((a, b) => (a.sent_on < b.sent_on ? 1 : a.sent_on > b.sent_on ? -1 : 0))
    .map(r => ({ title: r.title, day: day(r.sent_on), paragraphs: r.body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean), link: TIP_LINK.test(r.link ?? '') ? r.link : null }));
}

// The words on the button at the end of a tip: "Open: " and the tool's short name (data/site/tools.json, short).
export const tipButton = (link, names = {}) => (names?.[link] ? `Open: ${names[link]}` : 'Open the tool');
export async function showPastTips(doc = globalThis.document, { load = null } = {}) {
  const past = doc?.querySelector('[data-past]'); if (!past) return 0;
  const ask = load ?? (async () => { const c = await supa(); if (!c) return null; const r = await fetch(`${c.url}/rest/v1/sent_tips?select=title,body,sent_on,link&order=sent_on.desc,created_at.desc&limit=200`, { headers: { apikey: c.key, Authorization: `Bearer ${c.key}` } }); return r.ok ? r.json() : null; });
  const tips = sentTips(await Promise.resolve().then(ask).catch(() => null));
  if (!tips.length) return 0;
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const list = past.querySelector('[data-past-list]'); let names = {}; try { names = JSON.parse(list.dataset?.names ?? '{}'); } catch { /* plain words then */ }
  list.replaceChildren(...tips.map(t => { const d = el('details', 'si-fold'), body = el('div'); body.append(el('p', 'si-small', t.day), ...t.paragraphs.map(p => el('p', '', p))); if (t.link) { const a = el('a', 'si-btn', tipButton(t.link, names)); a.href = t.link; body.append(a); } d.append(el('summary', '', t.title), body); return d; }));
  past.hidden = false;
  return tips.length;
}

// Then the queue of tips on the admin page (js/site/tipqueue.js draws it). These three are pure, so a test can ask them.
// The queue in order: by position, then by the day it was written. The first one is the next tip.
export const queueOf = rows => (Array.isArray(rows) ? rows : []).filter(r => r && r.id != null).sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')));
// Move one tip up (by = -1) or down (by = 1). Returns the rows whose position changes: [{ id, position }], or [] at an end.
export function moveTip(rows, id, by) {
  const list = queueOf(rows), at = list.findIndex(t => t.id === id), to = at + by;
  if (at < 0 || to < 0 || to >= list.length) return [];
  const next = [...list]; [next[at], next[to]] = [next[to], next[at]];
  return next.map((t, i) => ({ id: t.id, position: i + 1 })).filter((t, i) => next[i].position !== t.position);
}
// What is missing before a tip can be saved, in words for the screen; null when it is ready.
export function tipCheck({ title = '', body = '', link = null } = {}) {
  const t = String(title).trim(), b = String(body).trim();
  if (!t) return 'Give the tip a title.';
  if (/[\n\r]/.test(t) || t.length > 140) return 'Keep the title to one line, 140 letters at most.';
  if (!b) return 'Write the tip: 2 to 4 short sentences.';
  if (b.length > 4000) return 'The tip is too long to save. Trim it.';
  if (link != null && link !== '' && !TIP_LINK.test(link)) return 'Pick a tool from the list.';
  return null;
}
if (globalThis.document?.querySelector('[data-past]')) showPastTips();
