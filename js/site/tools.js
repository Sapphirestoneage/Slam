// SPDX-License-Identifier: AGPL-3.0-only
// The tools page (library.html, SLAM-TOOLS-1): "Most used". The page is written with a fixed list of six, so it
// reads with no JavaScript. This asks the database how many times each tool was opened in the last 30 days (a code
// and a count for each tool, nothing about a person) and, once there are enough opens, shows the six most opened.
// Which six is worked out by js/math/mostused.js; this only shows them. With no answer the fixed list stays.
import { supa } from './track.js';
import { mostUsed } from '../math/mostused.js';

export async function showMostUsed(doc = globalThis.document, { load = null } = {}) {
  const list = doc?.querySelector('[data-most]'); if (!list) return null;
  const cards = [...doc.querySelectorAll('[data-cats] a[data-card]')], ids = cards.map(a => a.dataset.card), fixed = (list.dataset.fixed || '').split(',').filter(Boolean);
  const ask = load ?? (async () => { const c = await supa(); if (!c) return null; const r = await fetch(`${c.url}/rest/v1/rpc/tool_counts`, { method: 'POST', headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ days: Number(list.dataset.days) || 30 }) }); return r.ok ? r.json() : null; });
  const counts = await Promise.resolve().then(ask).catch(() => null);
  const M = mostUsed(counts, { fixed, ids });
  if (M.from !== 'counts') return M;
  list.replaceChildren(...M.ids.map(id => { const li = doc.createElement('li'), a = cards.find(c => c.dataset.card === id).cloneNode(true); a.removeAttribute('data-card'); li.append(a); return li; }));
  return M;
}
if (globalThis.document) showMostUsed();
