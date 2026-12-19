// SPDX-License-Identifier: AGPL-3.0-only
// The quizzes of the public site, as definitions of the one engine (js/math/quizcore.js). A quiz is a data file
// (data/site/quiz/<def>.json) or a skin that already exists (js/quiz/skins). Pure: no DOM, no storage.
import { qzResult, qzCard } from '../math/quizcore.js';

// A data file that says "extends" sits on top of a skin: its own questions come first, its traits become one more
// axis of the result, and its cards are the cards. (What kind of FIRE are you: three taps on top of the FI Address.)
export function buildDef(raw, base = null) {
  if (!raw.extends) return raw;
  if (!base) throw new Error(`quiz ${raw.id}: needs the skin ${raw.extends}`);
  return { ...base, ...raw, traits: [...raw.traits, ...base.traits], questions: [...raw.questions, ...base.questions], poles: base.poles,
    result: { ...base.result, axes: [...base.result.axes, { id: raw.axis.id, name: raw.axis.name, poles: raw.traits.map(t => t.id).filter(id => id !== raw.axis.none), tie: raw.axis.tie, ...(raw.axis.none ? { none: raw.axis.none } : {}) }] } };
}

// The card the site shows for a set of answers: the engine's result and card, plus the words only the site's data
// files carry (strength, blind spot, strong and weak against, the coaching line, the tool to try next).
// For a quiz with a code, `chars` explains each character. Returns null until every question is answered.
export function siteCard(def, answers, entry = {}, all = {}) {
  const R = qzResult(def, answers);
  if (!R.ready) return null;
  const own = def.axis ? R.axes.find(a => a.id === def.axis.id).pole : R.id, raw = (def.cards || {})[own] || {}, C = def.axis ? raw : qzCard(def, R) || raw;
  const chars = !def.axis ? null : R.axes.filter(a => a.id !== def.axis.id).map(a => ({ ch: a.pole, axis: def.result.axes.find(x => x.id === a.id).name, word: def.poles[a.pole]?.word ?? '', line: def.poles[a.pole]?.line ?? null }));
  const none = own === (def.axis ? def.axis.none : def.result?.none); // the open card claims no type, so it shows no strength
  return { id: own, title: C.title, lines: C.lines || [], strength: none ? null : raw.strength ?? C.light ?? null, blind: raw.blind ?? null, strong: raw.strong || [], weak: raw.weak || [],
    coach: raw.coach ?? def.coach ?? entry.coach ?? all.coach ?? null, tool: raw.tool ?? def.tool ?? entry.tool ?? null, next: C.next?.label ?? null,
    code: chars ? chars.map(c => c.ch).join('') : null, chars, ranked: R.ranked.filter(r => r.score > 0 && (!def.axis || r.group === def.axis.id)), how: def.core?.how ?? null, confidence: R.confidence };
}
// The card of a result id alone (a shared link carries only the id): the title and lines, nothing personal.
export function sharedCard(def, id) {
  const c = (def.cards || {})[id];
  return c ? { id, title: c.title, lines: c.lines || [] } : null;
}

// Now, and who you want to be: the characters of two cards that differ. [{ axis, now, want }]
export function wantGap(now, want) {
  const rows = (now.chars || []).map((c, i) => ({ axis: c.axis, now: `${c.ch}: ${c.word}`, want: `${want.chars[i].ch}: ${want.chars[i].word}`, same: c.ch === want.chars[i].ch }));
  return [{ axis: 'FIRE type', now: now.title, want: want.title, same: now.id === want.id }, ...rows].filter(r => !r.same);
}

// Money twins: one person's taps in a link, as one digit a question, with an "s" at the end when they let the other
// person see their answers one by one. Anything that is not exactly that reads as null.
export const twinPack = (def, answers, show = false) => def.questions.map(q => String(answers[q.id])).join('') + (show ? 's' : '');
export function twinRead(def, text) {
  const m = new RegExp(`^([0-${def.questions[0].options.length - 1}]{${def.questions.length}})(s?)$`).exec(String(text ?? ''));
  return m ? { answers: Object.fromEntries(def.questions.map((q, i) => [q.id, Number(m[1][i])])), show: m[2] === 's' } : null;
}
// The side each tap leans to, one word a question: the person's own style before anyone else answers.
// An "I'm not sure" tap (an answer marked open) has no side: its word is null.
export const twinStyle = (def, answers) => def.questions.map(q => { const o = q.options[Number(answers[q.id])];
  return { topic: q.topic, word: !o || o.open ? null : Number(answers[q.id]) < q.options.filter(x => !x.open).length / 2 ? q.left : q.right }; });
