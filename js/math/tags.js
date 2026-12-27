// SPDX-License-Identifier: AGPL-3.0-only
// Tags on a Budget line (spec F100, F102, F103; Dec 27 2026). Three questions about a line you already have: is it a
// need or a want, whose value is it, and which of your priorities does it serve. Pure, no DOM. The rules used:
//   Need or want    a need is what still has to be paid if money gets tight; a want is what could stop and life still
//                   runs (the needs and wants of the 50/30/20 budget, Elizabeth Warren and Amelia Warren Tyagi, All
//                   Your Worth). The person decides line by line: SLAM never guesses one.
//   Whose value     in a couple or a family, who this spending matters to. It is not who pays (that is Who pays).
//   What it serves  values-based spending, as a coach does it: a short list of what matters most to you, in order, and
//                   each line put next to the one it serves, so you see what your money backs and what has nothing yet.
// An untagged line is "not tagged": never a want, and always in the total. A line with no amount yet is counted apart:
// a blank is never a zero. A tag changes no number of the plan: it only sorts the month the Budget already has.
import { RULES } from '../registry/assumptions.js';

const tgNum = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const tgCents = v => Math.round(v * 100) / 100;

export const TG_NEED = ['Need', 'Want'];
export const TG_WHOSE = ['Me', 'Partner', 'Family', 'Other'];
// What matters most to you: the words offered (the same twelve as the game's list), and a person's own words.
export const TG_MATTERS = ['Freedom and time', 'Security', 'Family', 'Friends and community', 'Health', 'Adventure and travel', 'Learning', 'Home', 'Creating things', 'Giving', 'Fun', 'Faith'];
// A values exercise asks for the few that matter most: a list of everything ranks nothing. The taps stop at this many.
export const TG_MATTERS_TOP = 6;
export const TG_WORD_MAX = 40;

// A word for the list: no commas (a list is one cell of the spreadsheet, split at its commas), one space at a time.
export const tgWord = v => String(v ?? '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TG_WORD_MAX).trim();
export const tgSame = (a, b) => tgWord(a) !== '' && tgWord(a).toLowerCase() === tgWord(b).toLowerCase();
// The list as it is used: each word once, in the order it was tapped (the first matters most).
export function tgMatters(list) {
  const out = [];
  for (const w of Array.isArray(list) ? list : []) { const x = tgWord(w); if (x && !out.some(o => tgSame(o, x))) out.push(x); }
  return out;
}
// One tap: a word not on the list goes to the end of it, a word on it comes off. A full list takes no more.
export function tgTap(list, word) {
  const now = tgMatters(list), x = tgWord(word);
  if (!x) return now;
  if (now.some(o => tgSame(o, x))) return now.filter(o => !tgSame(o, x));
  return now.length >= TG_MATTERS_TOP ? now : [...now, x];
}

// The three questions: the field on the line, the question, and its short name. tgOf: what a line's answer reads as (null: not tagged).
export const TG_QUESTIONS = [['need', 'Need or want', 'Need or want'], ['whose', 'Whose value is this', 'Whose value'], ['serves', 'What it serves', 'What it serves']];
export const tgOf = (line, q) => {
  const v = line?.[q] ?? null;
  return q === 'need' ? (TG_NEED.includes(v) ? v : null) : q === 'whose' ? (TG_WHOSE.includes(v) ? v : null) : tgWord(v) || null;
};
// The lines with no answer to one question yet: what "tag the rest of this group" reaches, so it never writes over a tag.
export const tgLeft = (lines, q) => (lines || []).filter(l => tgOf(l, q) === null);

// The month by tag. lines: [{ id, amt (your share a month, null with no amount yet), need, whose, serves }].
// matters: the list, in order. loose: a month typed straight onto a Budget group that no line covers, so no tag can
// reach it; it is in the total and said on its own.
// Each row: { id, amt (null when none of its lines has an amount), n (its lines), blank (those with no amount), share }.
// tagged: the lines with at least one of the three.
export function tgTotals(lines = [], { matters = [], loose = 0 } = {}) {
  const L = (lines || []).map(l => ({ ...l, amt: tgNum(l.amt) })), rest = Math.max(0, tgNum(loose) ?? 0);
  const total = tgCents(L.reduce((s, l) => s + (l.amt ?? 0), 0) + rest);
  const row = (id, mine) => {
    const priced = mine.filter(l => l.amt !== null), amt = priced.length ? tgCents(priced.reduce((s, l) => s + l.amt, 0)) : null;
    return { id, amt, n: mine.length, blank: mine.length - priced.length, share: amt !== null && total > 0 ? amt / total : null };
  };
  const ask = (q, ids) => { const none = L.filter(l => tgOf(l, q) === null); return { rows: ids.map(id => row(id, L.filter(l => tgOf(l, q) === id))), none: row(null, none), tagged: L.length - none.length, of: L.length }; };
  const list = tgMatters(matters), off = [];
  for (const l of L) { const w = tgOf(l, 'serves'); if (w && !list.some(m => tgSame(m, w)) && !off.some(m => tgSame(m, w))) off.push(w); }
  const none = L.filter(l => tgOf(l, 'serves') === null);
  const serves = { rows: [...list.map(w => ({ ...row(w, L.filter(l => tgSame(tgOf(l, 'serves'), w))), listed: true })), ...off.map(w => ({ ...row(w, L.filter(l => tgSame(tgOf(l, 'serves'), w))), listed: false }))],
    none: row(null, none), tagged: L.length - none.length, of: L.length };
  return { ready: L.length > 0, of: L.length, blank: L.filter(l => l.amt === null).length, tagged: L.filter(l => TG_QUESTIONS.some(([q]) => tgOf(l, q) !== null)).length,
    total, loose: tgCents(rest), looseShare: total > 0 ? rest / total : null, matters: list, need: ask('need', TG_NEED), whose: ask('whose', TG_WHOSE), serves };
}

// Needs and wants next to take-home pay, and the 50/30/20 budget's two lines (RULES splitNeedShare and splitWantShare). Only
// what is tagged counts, so with lines still not tagged it is "so far". No take-home, or no tag: nothing to compare.
export function tgOfPay({ need = null, want = null, takeHome = null } = {}) {
  const n = tgNum(need), w = tgNum(want), pay = tgNum(takeHome);
  if (!(pay > 0) || (n === null && w === null)) return { ready: false };
  return { ready: true, takeHome: pay, need: n === null ? null : n / pay, want: w === null ? null : w / pay, lines: { need: RULES.splitNeedShare, want: RULES.splitWantShare } };
}
