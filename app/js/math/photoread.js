// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: from the words found on a picture (each with its place and how sure the reading is) to
// rows a person can check.
//   linesFrom    words at the same height become one printed line, scrubbed. A line that held a private number
//                keeps no words, so no crop of the picture can show it.
//   valuesFrom   the readers a PDF goes through (docread.js) find the values, the number checks (docsums.js) mark
//                the ones that do not add up, and each value gets how clearly it was read
//   inTurn       the rows that wait, "Check this one" first
//   confirmRows  the person said Yes: only now do those rows go in the plan. Nothing else here writes to it.
// Pure: no picture, no page.
import { scrub, readDoc } from './docread.js?v=21f3c9a5';
import { numberChecks } from './docsums.js?v=21f3c9a5';
import { place, keep, confirm } from './docfields.js?v=21f3c9a5';
import { base, fieldOf } from './doclist.js?v=21f3c9a5';
import { num } from './docpaper.js?v=21f3c9a5';

// A word read this surely (of 100) or more counts as read clearly.
const CLEAR = 80,
  FAINT = 'This one was hard to read on the picture.';
const mid = w => (w.bbox.y0 + w.bbox.y1) / 2;

/** Did the reading find a paper? At least a few sure words, and a number among them. */
export function looksRead(words) {
  const good = (words ?? []).filter(w => w.confidence >= 60 && /[a-z]{2}|\d/i.test(w.text));
  return good.length >= 6 && good.some(w => /\d/.test(w.text));
}
/** How much of a picture was read surely: the letters of its sure words (to tell upright from upside down). */
export const sureness = words => (words ?? []).reduce((s, w) => s + (w.confidence >= 75 ? w.text.length : 0), 0);

// The printed lines of one picture, top to bottom. words: [{ text, confidence, bbox: { x0, y0, x1, y1 } }]. Gives
// [{ text, hid, page, sure, x0, y0, x1, y1, words: [{ t, sure, x0, y0, x1, y1 }] }]. hid: scrub took a number out.
export function linesFrom(words, page = 0) {
  const rows = [];
  for (const w of (words ?? []).filter(x => x.text.trim()).sort((a, b) => mid(a) - mid(b))) {
    const row = rows.at(-1),
      tall = w.bbox.y1 - w.bbox.y0;
    if (row && Math.abs(mid(w) - row.mid) < Math.max(tall, row.tall) * 0.5) row.words.push(w);
    else rows.push({ mid: mid(w), tall, words: [w] });
  }
  return rows.map(r => {
    const ws = r.words.sort((a, b) => a.bbox.x0 - b.bbox.x0),
      raw = ws.map(w => w.text.trim()).join(' '),
      text = scrub(raw),
      hid = text !== raw,
      edge = (most, k) => most(...ws.map(w => w.bbox[k])),
      box = { x0: ws[0].bbox.x0, y0: edge(Math.min, 'y0'), x1: edge(Math.max, 'x1'), y1: edge(Math.max, 'y1') },
      sure = Math.min(...ws.map(w => w.confidence)),
      kept = hid ? [] : ws.map(w => ({ t: w.text.trim(), sure: w.confidence, ...w.bbox }));
    return { text, hid, page, sure, ...box, words: kept };
  });
}

// The values on the lines of a picture, as rows to confirm: [{ k, label, v, kind, picks, quiet, sure, mark, check,
// page, box }]. sure: 0 to 100. mark: 'clear' or 'faint'. check: the reasons it is a "Check this one" row.
// box: where the label and the value are on the picture, or null when the line held a private number.
export function valuesFrom(lines, kind) {
  const texts = lines.map(l => l.text),
    found = readDoc(texts, kind),
    broke = numberChecks(kind, found, texts);
  return found.map(x => {
    const f = fieldOf(kind, x.k),
      line = lines.find(l => l.text === x.line) ?? null,
      same = w => /\d/.test(w.t) && Math.abs(num(w.t) / (f?.kind === 'percent' ? 100 : 1) - x.v) < 1e-6,
      word = (typeof x.v === 'number' && line?.words.find(same)) || null,
      sure = Math.round(word?.sure ?? line?.sure ?? 0),
      mark = sure >= CLEAR ? 'clear' : 'faint',
      check = [...(broke[x.k] ?? []), ...(sure >= CLEAR ? [] : [FAINT])],
      box = line && !line.hid ? { x0: line.x0, y0: line.y0, x1: (word ?? line).x1, y1: line.y1, from: word?.x0 } : null,
      row = { k: x.k, label: x.label, v: x.v, kind: f?.kind, picks: f?.picks ?? null, quiet: !!f?.quiet };
    return { ...row, sure, mark, check, page: line?.page ?? 0, box };
  });
}

// The rows that still wait for a Yes. top: the "Check this one" rows and the ones that say which account this
// is: they come first and are answered one by one. rest: the others, which wait until the top is done.
export function inTurn(rows) {
  const wait = (rows ?? []).filter(r => !r.done),
    first = r => r.check.length > 0 || r.quiet;
  return { top: wait.filter(first), rest: wait.filter(r => !first(r)) };
}

// The person said Yes to these rows (keys), or typed the right value into one (its row has typed: true). Only
// these rows are written, as Exact, with what says which account they belong to. to: the card, loan or account
// the person picked, or 'new'. Gives back the line written on.
/** @param {import('../types.js').Plan} p */
export function confirmRows(p, kind, rows, keys, to = null) {
  const said = rows.filter(r => r.done || keys.includes(r.k)),
    all = place(
      p,
      kind,
      said.map(r => ({ k: r.k, v: r.v })),
      to
    ),
    put = all.filter(x => x.quiet || keys.includes(base(x.k))),
    typed = x => said.find(r => r.k === base(x.k)).typed;
  keep(p, kind, put, to);
  for (const x of put) if (keys.includes(base(x.k))) confirm(p, x.k, typed(x) ? x.v : true);
  return put.map(x => p.docs?.values?.[x.k]?.line).find(Boolean) ?? to;
}
