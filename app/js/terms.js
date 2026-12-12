// SPDX-License-Identifier: AGPL-3.0-only
// One glossary (data/glossary.json). terms(text) gives the text back with each money term it knows turned into a
// tap: the tap opens one small sheet with the plain meaning. main.js hands the glossary in once, at the start.
import { h, btn } from './ui.js?v=67f7d817';

let LIST = [],
  FIND = null,
  sheet = null;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function setGlossary(data) {
  LIST = data?.terms ?? [];
  // Every spelling, longest first, so "Roth IRA" wins over "Roth". Whole words only.
  const words = LIST.flatMap(t => [t.term, ...(t.also ?? [])]).sort((a, b) => b.length - a.length);
  FIND = words.length ? new RegExp(`(?<![\\w$%])(${words.map(esc).join('|')})(?![\\w%])`, 'gi') : null;
}
export const glossary = () => LIST;
export const termOf = word =>
  LIST.find(t => [t.term, ...(t.also ?? [])].some(w => w.toLowerCase() === String(word).toLowerCase()));

function show(t) {
  sheet?.remove();
  const shut = () => {
    sheet?.remove();
    sheet = null;
  };
  sheet = h(
    'div',
    { class: 'termsheet', role: 'dialog', 'aria-label': t.term },
    h('div', {}, h('strong', {}, t.term), h('p', {}, t.say)),
    h(
      'div',
      { class: 'row' },
      btn(
        'All terms',
        () => {
          shut();
          location.hash = `#/glossary?at=${t.id}`;
        },
        'ghost small'
      ),
      btn('Close', shut, 'ghost small')
    )
  );
  document.body.append(sheet);
}

// The text as a list of plain pieces and tappable terms. Each term is marked once, the first time it shows.
export function terms(text) {
  if (!FIND || typeof text !== 'string') return text;
  const out = [],
    seen = new Set();
  let at = 0;
  for (const m of text.matchAll(FIND)) {
    const t = termOf(m[1]);
    if (!t || seen.has(t.id)) continue;
    seen.add(t.id);
    out.push(
      text.slice(at, m.index),
      h(
        'button',
        { type: 'button', class: 'term', 'aria-label': `What does ${m[1]} mean?`, onclick: () => show(t) },
        m[1]
      )
    );
    at = m.index + m[1].length;
  }
  out.push(text.slice(at));
  return out;
}
