// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: from the words found on a picture (each with its place and how sure the reading is) to rows a person can check.
// A value is clear only when the reading was sure, the picture is clean there, and a sum or the print of the number agrees. Every other
// value is a "Check this one" row, with the reasons. Nothing goes in the plan before the person says Yes (confirmRows).
// Pure: no picture file, no page.
import { scrub, readDoc, kindOf, kindPoints } from './docread.js?v=f5fdfb4d';
import { sumsOf, SUMMED } from './docsums.js?v=f5fdfb4d';
import { place, keep, confirm } from './docfields.js?v=f5fdfb4d';
import { base, fieldOf } from './doclist.js?v=f5fdfb4d';
import { num } from './docpaper.js?v=f5fdfb4d';
import { spoiled } from './photocheck.js?v=f5fdfb4d';

// A word read this surely (of 100) or more counts as read clearly.
const CLEAR = 80,
  FAINT = 'This one was hard to read on the picture.',
  UNSURE = 'We are not sure what kind of paper this is.',
  DIM = 'The picture is dark or soft here.',
  ALONE = 'Nothing else on the picture confirms this number.',
  SPOT = {
    pen: 'Pen marks are on this line of the picture.',
    washed: 'Part of this line is hard to see on the picture.',
  },
  WHOLE = /^\(?-?\$?\d{1,3}(?:,\d{3})*(?:\.\d{2})?\)?%?$/; // a number printed whole: 1,234.56 or 26.00%
const mid = w => (w.bbox.y0 + w.bbox.y1) / 2;

/** Did the reading find a paper? At least a few sure words, and a number among them. */
export function looksRead(words) {
  const good = (words ?? []).filter(w => w.confidence >= 60 && /[a-z]{2}|\d/i.test(w.text));
  return good.length >= 6 && good.some(w => /\d/.test(w.text));
}
/** How much of a picture was read surely: the letters of its sure words (to tell upright from upside down). */
export const sureness = words => (words ?? []).reduce((s, w) => s + (w.confidence >= 75 ? w.text.length : 0), 0);

// The printed lines of one picture, top to bottom. words: [{ text, confidence, bbox: { x0, y0, x1, y1 } }]. Gives [{ text, hid, page,
// sure, x0, y0, x1, y1, img, words: [{ t, sure, x0, y0, x1, y1 }] }]. hid: scrub took a number out. img: the picture as shades
// (photocheck.js), when there is one, for a look at the place of each value.
export function linesFrom(words, page = 0, img = null) {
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
      firm = ws.some(w => w.confidence > 30) ? ws.filter(w => w.confidence > 30) : ws, // not the specks at an edge
      edge = (most, k) => most(...firm.map(w => w.bbox[k])),
      box = { x0: edge(Math.min, 'x0'), y0: edge(Math.min, 'y0'), x1: edge(Math.max, 'x1'), y1: edge(Math.max, 'y1') },
      sure = Math.min(...ws.map(w => w.confidence)),
      kept = hid ? [] : ws.map(w => ({ t: w.text.trim(), sure: w.confidence, ...w.bbox }));
    return { text, hid, page, sure, ...box, img, words: kept };
  });
}

// Which paper these lines are, for a card that takes these kinds of paper. kind: what to read them as. other: the words clearly say a
// paper of another card (by 4 points or more), so no value of it is offered on this one. unsure: the words do not say that it is a paper
// of this card, so every row is one to check.
export function paperOf(texts, kinds) {
  const points = kindPoints(texts),
    of = k => points.find(p => p.kind === k).n,
    said = kindOf(texts),
    most = kinds.map(k => [k, readDoc(texts, k).length]).sort((a, b) => b[1] - a[1])[0][0];
  if (said && !kinds.includes(said) && of(said) >= Math.max(...kinds.map(of)) + 4) return { kind: said, other: true };
  return kinds.includes(said) ? { kind: said, unsure: false } : { kind: most, unsure: true };
}

// The values on the lines of a picture, as rows to confirm: [{ k, label, v, kind, picks, quiet, sure, mark, check, page, box }]. sure: 0
// to 100. mark: 'clear' or 'faint'. check: the reasons it is a "Check this one" row. box: where the label and the value are on the
// picture, or null when the line held a private number. unsure: the words did not say what kind of paper this is, so every row is one to
// check.
export function valuesFrom(lines, kind, unsure = false) {
  const texts = lines.map(l => l.text),
    found = readDoc(texts, kind),
    { broke, held } = sumsOf(kind, found, texts);
  return found.flatMap(x => {
    const f = fieldOf(kind, x.k),
      line = lines.find(l => l.text === x.line) ?? null,
      same = w => /\d/.test(w.t) && Math.abs(num(w.t) / (f?.kind === 'percent' ? 100 : 1) - x.v) < 1e-6,
      at = typeof x.v === 'number' && line ? line.words.findIndex(same) : -1,
      word = line?.words[at] ?? null,
      left = line?.words[at - 1],
      sure = Math.round(word?.sure ?? line?.sure ?? 0),
      box = line && !line.hid ? { x0: line.x0, y0: line.y0, x1: (word ?? line).x1, y1: line.y1, from: word?.x0 } : null,
      agrees = SUMMED.includes(x.k) ? held.includes(x.k) : typeof x.v !== 'number' || WHOLE.test(word?.t ?? ''),
      check = [
        ...(broke[x.k] ?? []),
        unsure && UNSURE,
        sure < CLEAR && FAINT,
        line?.img?.dim && DIM,
        box && line.img && SPOT[spoiled(line.img, box)],
        !agrees && !broke[x.k] && ALONE,
      ].filter(Boolean),
      row = { k: x.k, label: x.label, v: x.v, kind: f?.kind, picks: f?.picks ?? null, quiet: !!f?.quiet };
    // A number cut in two (4,0 12.40 or 105, 800.00): the piece before it stops inside a group of thousands. Not offered.
    if (word && /,\d{0,2}$/.test(left?.t ?? '')) return [];
    return [{ ...row, sure, mark: check.length ? 'faint' : 'clear', check, page: line?.page ?? 0, box }];
  });
}

// The rows that still wait for a Yes. top: the "Check this one" rows and the ones that say which account this is: they come first and are
// answered one by one. rest: the others, which wait until the top is done.
export function inTurn(rows) {
  const wait = (rows ?? []).filter(r => !r.done),
    first = r => r.check.length > 0 || r.quiet;
  return { top: wait.filter(first), rest: wait.filter(r => !first(r)) };
}

// The person said Yes to these rows (keys), or typed the right value into one (its row has typed: true). Only these rows are written, as
// Exact, with what says which account they belong to. to: the card, loan or account the person picked, or 'new'. Gives back the line
// written on.
/** @param {import('../types.js').Plan} p */
export function confirmRows(p, kind, rows, keys, to = null) {
  const said = rows.filter(r => r.done || keys.includes(r.k)),
    vals = said.map(r => ({ k: r.k, v: r.v })),
    all = place(p, kind, vals, to),
    put = all.filter(x => x.quiet || keys.includes(base(x.k))),
    typed = x => said.find(r => r.k === base(x.k)).typed;
  keep(p, kind, put, to);
  for (const x of put) if (keys.includes(base(x.k))) confirm(p, x.k, typed(x) ? x.v : true);
  return put.map(x => p.docs?.values?.[x.k]?.line).find(Boolean) ?? to;
}
