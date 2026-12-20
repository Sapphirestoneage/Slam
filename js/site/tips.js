// SPDX-License-Identifier: AGPL-3.0-only
// The Tips page (tips.html): "Past tips". The mail function saves each weekly tip it sends to the table sent_tips
// (SLAM-INVITE-2); anyone may read that table. This asks for them and lists them newest first, each folded to its
// title. With none, or with no answer, the section stays hidden and the page reads as it was written.
import { supa } from './track.js';

// The rows worth showing, newest first, each with its day in words. A pure function, so a test can ask it.
export function sentTips(rows) {
  const day = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return (Array.isArray(rows) ? rows : []).filter(r => r && typeof r.title === 'string' && r.title && typeof r.body === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.sent_on ?? ''))
    .sort((a, b) => (a.sent_on < b.sent_on ? 1 : a.sent_on > b.sent_on ? -1 : 0))
    .map(r => ({ title: r.title, day: day(r.sent_on), paragraphs: r.body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean) }));
}

export async function showPastTips(doc = globalThis.document, { load = null } = {}) {
  const past = doc?.querySelector('[data-past]'); if (!past) return 0;
  const ask = load ?? (async () => { const c = await supa(); if (!c) return null; const r = await fetch(`${c.url}/rest/v1/sent_tips?select=title,body,sent_on&order=sent_on.desc,created_at.desc&limit=200`, { headers: { apikey: c.key, Authorization: `Bearer ${c.key}` } }); return r.ok ? r.json() : null; });
  const tips = sentTips(await Promise.resolve().then(ask).catch(() => null));
  if (!tips.length) return 0;
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  past.querySelector('[data-past-list]').replaceChildren(...tips.map(t => { const d = el('details', 'si-fold'), body = el('div'); body.append(el('p', 'si-small', t.day), ...t.paragraphs.map(p => el('p', '', p))); d.append(el('summary', '', t.title), body); return d; }));
  past.hidden = false;
  return tips.length;
}
if (globalThis.document) showPastTips();
