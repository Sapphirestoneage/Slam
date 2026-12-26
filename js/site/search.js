// SPDX-License-Identifier: AGPL-3.0-only
// The search box of the home page and of the Questions page (SLAM-HOME-1). It looks through the 20 questions, every
// other tool, the quizzes and the call with Eli (data/site/search.json, written by tools/site_pages.mjs) by the words
// in the question, its one line and a few extra words each tool names. Results change as the person types.
// wordsOf and searchOf are pure, so a test can ask them; the rest draws.

// Words that say nothing about the topic. Left out of what is typed and of what is matched, so "how much car fits my
// pay" is a search for car, fits and pay, and "ca" does not find every question that starts with "Can".
const SKIP = new Set('a an the i my me is am are do does can should what whats how much many to of for it this that in on or and we our with if be will would you your'.split(' '));
export const wordsOf = s => String(s ?? '').toLowerCase().replace(/['\u2019]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
const topic = s => wordsOf(s).filter(w => !SKIP.has(w));
// How well one typed word fits a list of words: the whole word counts more than its start.
const fit = (typed, words, whole, start) => (words.includes(typed) ? whole : words.some(w => w.startsWith(typed)) ? start : 0);
// items: [{ t, d, w, href, k }]. Returns the items that match, best first: more of the typed words first, then the
// words of the question over its extra words over its line, then the order of the list.
export function searchOf(items, query, limit = 8) {
  const typed = topic(query); if (!typed.length) return [];
  return (items || []).map((it, i) => {
    const T = topic(it.t), W = wordsOf(it.w), D = topic(it.d);
    const scores = typed.map(q => Math.max(fit(q, T, 6, 4), fit(q, W, 4, 3), fit(q, D, 2, 1)));
    return { it, i, hits: scores.filter(Boolean).length, score: scores.reduce((a, b) => a + b, 0) };
  }).filter(r => r.hits).sort((a, b) => b.hits - a.hits || b.score - a.score || a.i - b.i).slice(0, limit).map(r => r.it);
}

// The box on a page: <form data-search> with an <input>, and <div data-results> for what is found.
export function searchBox(doc = globalThis.document, { load = () => fetch('data/site/search.json').then(r => r.json()), search = globalThis.location?.search ?? '' } = {}) {
  const form = doc?.querySelector('[data-search]'), out = doc?.querySelector('[data-results]'), box = form?.querySelector('input');
  if (!form || !out || !box) return null;
  let items = null;
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const draw = () => {
    const q = box.value.trim();
    if (!q || !items) { out.hidden = true; out.replaceChildren(); return; }
    const found = searchOf(items, q), list = el('ul', 'si-hits');
    for (const it of found) { const a = el('a'); a.href = it.href; a.append(el('b', '', it.t), el('span', '', `${it.k}. ${it.d}`)); const li = el('li'); li.append(a); list.append(li); }
    const none = el('p', 'si-small', out.dataset.none), all = el('a', '', out.dataset.all); all.href = 'library.html';
    out.replaceChildren(...(found.length ? [list] : form.getAttribute('action') && !/library\.html$/.test(globalThis.location?.pathname ?? '') ? [none, all] : [none]));
    out.hidden = false;
  };
  const ready = load().then(list => { items = Array.isArray(list) ? list : []; draw(); }).catch(() => { items = null; });
  box.addEventListener('input', draw);
  form.addEventListener('submit', e => { if (!items) return; e.preventDefault(); draw(); out.querySelector('a')?.focus(); }); // without the list (or without JavaScript) the form opens the Questions page
  const asked = new URLSearchParams(search).get('q'); if (asked) box.value = asked.slice(0, 80);
  return ready;
}
