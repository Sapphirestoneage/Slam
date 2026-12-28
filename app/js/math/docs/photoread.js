// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: from the words found on a picture (each with its place and how sure the reading is) to rows a person can check.
// A value is clear only when the reading was sure, the picture is clean there, and a sum on the paper agrees with it to the cent. Every
// other value is a "Check this one" row, with the reasons. Nothing goes in the plan before the person says Yes (confirmRows). Pure.
import { scrub, readDoc, kindOf, kindPoints } from './docread.js?v=de841513';
import { sumsOf } from './docsums.js?v=de841513';
import { place, keep, confirm } from './docfields.js?v=de841513';
import { base, fieldOf } from './doclist.js?v=de841513';
import { num } from './docpaper.js?v=de841513';
import { spoiled } from './photocheck.js?v=de841513';

// A word read this surely (of 100) or more counts as read clearly.
const CLEAR = 80,
  FAINT = 'This one was hard to read on the picture.',
  UNSURE = 'We are not sure what kind of paper this is.',
  DIM = 'The picture is dark or soft here.',
  ALONE = 'Nothing else on the picture confirms this number.',
  MIXED = 'These pages do not look like one paper.',
  // A line that names a private number, or holds digits in groups, has one. Its private words: what scrub changes, and every run of
  // digits that is not a date or an amount. No crop of the picture may reach them.
  NAMED =
    /\b(?:account|acct|card|routing|member|policy|loan)\s*(?:number|no\b|#|nbr|num|ending)|\bssn\b|social security n/i,
  PRIVATE = raw => NAMED.test(raw) || /\d{3,}[ -]\d{3,}|\d{7,}/.test(raw),
  SECRET = t => scrub(t) !== t || (/\d.*\d/.test(t) && !/[/.,%]/.test(t)),
  NEAR = 6, // dots kept between a crop and a private word
  SPOT = {
    pen: 'Pen marks are on this line of the picture.',
    washed: 'Part of this line is hard to see on the picture.',
  };
const mid = w => (w.bbox.y0 + w.bbox.y1) / 2;

/** Did the reading find a paper? At least a few sure words, and a number among them. */
export function looksRead(words) {
  const good = (words ?? []).filter(w => w.confidence >= 60 && /[a-z]{2}|\d/i.test(w.text));
  return good.length >= 6 && good.some(w => /\d/.test(w.text));
}
/** How much of a picture was read surely: the letters of its sure words (to tell upright from upside down). */
export const sureness = words => (words ?? []).reduce((s, w) => s + (w.confidence >= 75 ? w.text.length : 0), 0);

// The printed lines of one picture, top to bottom. words: [{ text, confidence, bbox }]. Gives [{ text, hid, page, sure, x0, y0, x1, y1,
// img, secret, words: [{ t, sure, x0, y0, x1, y1 }] }]. hid: a private number is on it. secret: where its private words are (they are
// not kept in words). img: the picture as shades.
export function linesFrom(words, page = 0, img = null) {
  const rows = [];
  for (const w of (words ?? []).filter(x => x.text.trim()).sort((a, b) => mid(a) - mid(b))) {
    const row = rows.at(-1),
      tall = w.bbox.y1 - w.bbox.y0;
    if (row && Math.abs(mid(w) - row.mid) < Math.max(tall, row.tall) * 0.5) row.words.push(w);
    else rows.push({ mid: mid(w), tall, words: [w] });
  }
  const half = list => list.sort((a, b) => a - b)[list.length >> 1];
  return rows.map(r => {
    const ws = r.words.sort((a, b) => a.bbox.x0 - b.bbox.x0),
      raw = ws.map(w => w.text.trim()).join(' '),
      text = scrub(raw),
      hid = text !== raw || PRIVATE(raw),
      firm = ws.some(w => w.confidence > 30) ? ws.filter(w => w.confidence > 30) : ws, // not the specks at an edge
      edge = (most, k) => most(...firm.map(w => w.bbox[k])),
      // As tall as its words are, around their middle: a word read too tall (a fold, a rule) must not pull in the line under it.
      reach = half(firm.map(w => w.bbox.y1 - w.bbox.y0)) * 0.8,
      y0 = Math.max(edge(Math.min, 'y0'), Math.round(half(firm.map(mid)) - reach)),
      y1 = Math.min(edge(Math.max, 'y1'), Math.round(half(firm.map(mid)) + reach)),
      box = { x0: edge(Math.min, 'x0'), y0, x1: edge(Math.max, 'x1'), y1 },
      sure = Math.min(...ws.map(w => w.confidence)),
      mine = hid ? ws.filter(w => SECRET(w.text.trim())) : [],
      secret = hid && !mine.length ? [box] : mine.map(w => w.bbox),
      kept = ws.filter(w => !mine.includes(w) && secret[0] !== box);
    return {
      text,
      hid,
      page,
      sure,
      ...box,
      img,
      secret,
      words: kept.map(w => ({ t: w.text.trim(), sure: w.confidence, ...w.bbox })),
    };
  });
}

// Which paper these lines are, for a card that takes these kinds. other: the words clearly say a paper of another card (by 4 points or
// more), so no value of it is offered here. unsure: the words do not say it is a paper of this card, so every row is one to check.
export function paperOf(texts, kinds) {
  const points = kindPoints(texts),
    of = k => points.find(p => p.kind === k).n,
    said = kindOf(texts),
    most = kinds.map(k => [k, readDoc(texts, k).length]).sort((a, b) => b[1] - a[1])[0][0];
  if (said && !kinds.includes(said) && of(said) >= Math.max(...kinds.map(of)) + 4) return { kind: said, other: true };
  return kinds.includes(said) ? { kind: said, unsure: false } : { kind: most, unsure: true };
}

// Do the pages look like one paper? Not when one is clearly another kind, or when two give the same field two values.
function onePaper(lines, kind) {
  const texts = [...new Set(lines.map(l => l.page))].map(n => lines.filter(l => l.page === n).map(l => l.text)),
    read = texts.map(t => readDoc(t, kind)),
    two = (a, i) => a.some(x => read.slice(i + 1).some(b => b.some(y => y.k === x.k && y.v !== x.v)));
  return !texts.some(t => paperOf(t, [kind]).other) && !read.some(two);
}

// The values on the lines of a picture, as rows to confirm: [{ k, label, v, kind, picks, quiet, sure, mark, check, page, box }]. mark:
// 'clear' or 'faint'. check: the reasons it is a "Check this one" row. box: where it is on the picture, or null for a hidden line.
export function valuesFrom(lines, kind, unsure = false) {
  const texts = lines.map(l => l.text),
    found = readDoc(texts, kind),
    { broke, soft, held } = sumsOf(kind, found, texts),
    mixed = !onePaper(lines, kind);
  return found.flatMap(x => {
    const f = fieldOf(kind, x.k),
      line = lines.find(l => l.text === x.line) ?? null,
      same = w => /\d/.test(w.t) && Math.abs(num(w.t) / (f?.kind === 'percent' ? 100 : 1) - x.v) < 1e-6,
      at = typeof x.v === 'number' && line ? line.words.findIndex(same) : -1,
      word = line?.words[at] ?? null,
      left = line?.words[at - 1],
      // The crop starts at the name of this value: the words between the number before it and itself.
      name = line?.words.findLast((w, i) => i < at && (/\d/.test(w.t) || i === 0)),
      x0 = name && /\d/.test(name.t) && name !== left ? line.words[line.words.indexOf(name) + 1].x0 : line?.x0,
      sure = Math.round(word?.sure ?? line?.sure ?? 0),
      // A value that is words (how often) on a line with a private number: the wider part of the line beside that number.
      [lo, hi] = [
        Math.min(...(line?.secret ?? []).map(s => s.x0)) - 2 * NEAR,
        Math.max(...(line?.secret ?? []).map(s => s.x1)) + 2 * NEAR,
      ],
      side = lo - line?.x0 > line?.x1 - hi ? { x0: line.x0, x1: lo } : { x0: hi, x1: line?.x1 },
      b = {
        x0,
        x1: line?.x1,
        ...(word ? { x1: word.x1 } : line?.secret.length ? side : {}),
        y0: line?.y0,
        y1: line?.y1,
        from: word?.x0,
      },
      hit = (s, by = NEAR) => s.x0 < b.x1 + by && b.x0 - by < s.x1 && s.y0 < b.y1 + by && b.y0 - by < s.y1,
      // Not within reach of a private word, and not touching a line read so poorly that nobody knows what is on it.
      around = lines.filter(l => l.page === line?.page),
      open = !around.some(l => l.secret.some(s => hit(s)) || (l !== line && l.sure < 50 && hit(l, 3))),
      box = line && f?.kind !== 'last4' && b.x1 - b.x0 > 20 && open ? b : null,
      sums = broke[x.k] ?? soft[x.k],
      check = [
        ...(sums ?? []),
        unsure && UNSURE,
        mixed && MIXED,
        sure < CLEAR && FAINT,
        line?.img?.dim && DIM,
        box && line.img && SPOT[spoiled(line.img, box)],
        !sums && !held.includes(x.k) && ALONE, // one misread digit shows only in a sum: a value in none is never clear
      ].filter(Boolean),
      row = { k: x.k, label: x.label, v: x.v, kind: f?.kind, picks: f?.picks ?? null, quiet: !!f?.quiet };
    // A number cut in two (4,0 12.40 or 105, 800.00): the piece before it stops inside a group of thousands. Not offered.
    if (word && /,\d{0,2}$/.test(left?.t ?? '')) return [];
    return [{ ...row, sure, mark: check.length ? 'faint' : 'clear', check, page: line?.page ?? 0, box }];
  });
}

// The rows that still wait for a Yes. top: the "Check this one" rows and the ones that say which account: answered first, one by one.
export function inTurn(rows, p = null) {
  // A row is done while the plan holds it: after Undo it waits again.
  const kept = Object.keys(p?.docs?.values ?? {}).map(base);
  for (const r of p ? rows : []) r.done &&= kept.includes(r.k);
  const wait = (rows ?? []).filter(r => !r.done),
    first = r => r.check.length > 0 || r.quiet;
  return { top: wait.filter(first), rest: wait.filter(r => !first(r)) };
}

// The person said Yes to these rows (keys), or typed the right value into one (typed: true). Only these rows are written, as Exact, with
// what says which account they belong to. to: the card, loan or account the person picked, or 'new'. Gives back the line written on.
/** @param {import('../../types.js').Plan} p */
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
