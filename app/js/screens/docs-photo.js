// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: a picture of a paper. "Take a photo" opens the camera on a phone; "Pick a picture" takes photos and screenshots,
// several pages at once. The picture is read on this device: it, its text and its crops are never uploaded and never stored. Each step is
// math (js/math): the picture is checked and turned straight (photocheck.js); the reading code, a copy kept in vendor/read and fetched
// when a picture is first chosen, turns it into words; the field readers of a PDF find the values and the number checks mark what does
// not add up (photoread.js, docsums.js). Every value is then a row with a crop of the picture, Yes or Change, "Check this one" rows on
// top. A row goes in the plan when the person says Yes, not before. Any trouble opens the tap fields, and the rows read so far stay.
import { h, btn } from '../ui.js?v=a8fa482c';
import * as store from '../store.js?v=a8fa482c';
import { KIND_NAME } from '../math/docread.js?v=a8fa482c';
import { cardOf } from '../math/doclist.js?v=a8fa482c';
import { whichLine } from '../math/docfields.js?v=a8fa482c';
import { gray, checkPicture, tilt, paperBox, forReading, whyNot, REFUSE } from '../math/photocheck.js?v=a8fa482c';
import { linesFrom, valuesFrom, paperOf, inTurn, confirmRows } from '../math/photoread.js?v=a8fa482c';
import { looksRead, sureness } from '../math/photoread.js?v=a8fa482c';
import { whichAsk } from './docs-ask.js?v=a8fa482c';

const LIB = new URL('../../../vendor/read/', import.meta.url).href,
  LONG = 2000, // the long side of the picture that is read, in dots: more is slow and reads no better
  BROKE = 'We could not read this picture. Here are the same things as taps. What was read so far is kept.',
  NOTHING = 'We could not find the numbers on this picture. Here are the same things as taps.',
  NOT_HERE = 'Nothing from it was put on this card.',
  READER = { workerPath: `${LIB}worker.min.js`, langPath: LIB, workerBlobURL: false, cacheMethod: 'none' };
// What this visit knows about the pictures of each card: the lines read, the rows, which are answered. Memory only.
const shots = {};
let worker = null;
const sheet = (w, tall) => Object.assign(document.createElement('canvas'), { width: w, height: tall });

// An iPhone HEIC file the browser cannot open: the HEIC reader (vendor/read) gives its dots, put on a canvas.
async function heicOf(file) {
  const lib = await (await import('../../../vendor/read/libheif-bundle.mjs')).default(),
    img = new lib.HeifDecoder().decode(new Uint8Array(await file.arrayBuffer()))[0],
    w = img.get_width(),
    tall = img.get_height(),
    c = sheet(w, tall),
    show = (ok, no) => img.display(new ImageData(w, tall), dots => (dots ? ok(dots) : no(new Error('HEIC'))));
  c.getContext('2d').putImageData(await new Promise(show), 0, 0);
  return c;
}
// The picture as the browser draws it, the way up the camera held it.
async function bitmapOf(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (e) {
    if (!/hei[cf]/i.test(`${file.type} ${file.name}`)) throw e;
    return heicOf(file);
  }
}

// A canvas with the picture (or the part of it named by from) on it at this size, turned by some degrees, on white.
function canvasOf(src, w, tall, turn = 0, from = { x0: 0, y0: 0, x1: src.width, y1: src.height }) {
  const rad = (turn * Math.PI) / 180,
    sin = Math.abs(Math.sin(rad)),
    cos = Math.abs(Math.cos(rad)),
    c = sheet(Math.round(w * cos + tall * sin), Math.round(w * sin + tall * cos)),
    g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2);
  g.rotate(rad);
  g.drawImage(src, from.x0, from.y0, from.x1 - from.x0, from.y1 - from.y0, -w / 2, -tall / 2, w, tall);
  return c;
}
const shades = c => gray(c.getContext('2d').getImageData(0, 0, c.width, c.height).data, c.width, c.height);
// The picture fitted in LONG dots: all of it, or only the part named by from (in dots of the picture).
function fitted(bmp, from = { x0: 0, y0: 0, x1: bmp.width, y1: bmp.height }) {
  const by = Math.min(1, LONG / Math.max(from.x1 - from.x0, from.y1 - from.y0));
  return canvasOf(bmp, Math.round((from.x1 - from.x0) * by), Math.round((from.y1 - from.y0) * by), 0, from);
}

// The words on a canvas, each with its place and how sure the reading is. The reading code starts on first use.
async function wordsOn(canvas) {
  if (!worker) {
    const T = (await import('../../../vendor/read/tesseract.esm.min.js?v=a8fa482c')).default,
      start = core => T.createWorker('eng', 1, { ...READER, corePath: LIB + core });
    // The faster core first; an older phone that cannot run it gets the plain one.
    worker = await start('tesseract-core-simd-lstm.wasm.js').catch(() => start('tesseract-core-lstm.wasm.js'));
  }
  const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
  return (data.blocks ?? []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words)));
}
export async function rest() {
  await worker?.terminate();
  worker = null;
}

// One picture: checked, turned straight, read. Gives { refused } (a key of REFUSE) or { canvas, words, img }: img is the picture as
// shades (math/photocheck.js), for a look at the place of each value. A test reads a picture with look and rest too
// (tools/e2e/read_picture.cjs): nothing is saved by either.
export async function look(file) {
  const bmp = await bitmapOf(file);
  let flat = fitted(bmp),
    img = shades(flat);
  // A paper that fills less than half of the picture is cut out of it and read at its own size.
  const box = paperBox(img),
    by = bmp.width / flat.width,
    part = { x0: (box.x0 - 8) * by, y0: (box.y0 - 8) * by, x1: (box.x1 + 8) * by, y1: (box.y1 + 8) * by };
  if ((box.x1 - box.x0) * (box.y1 - box.y0) < img.w * img.h * 0.5) img = shades((flat = fitted(bmp, part)));
  const no = checkPicture(img);
  if (no) return { refused: no };
  const lean = tilt(img),
    read = async c => {
      const clean = sheet(c.width, c.height),
        im = shades(c),
        lit = forReading(im),
        dots = new ImageData(c.width, c.height);
      for (let i = 0; i < lit.length; i++) dots.data.set([lit[i], lit[i], lit[i], 255], i * 4);
      clean.getContext('2d').putImageData(dots, 0, 0);
      return { canvas: c, img: { ...im, lit, dim: whyNot(img) !== 'notdoc' }, words: await wordsOn(clean) };
    };
  let got = await read(lean ? canvasOf(flat, flat.width, flat.height, -lean) : flat);
  // A picture that lay on its side, or one that reads poorly, may be upside down: the other way up is tried.
  const letters = got.words.reduce((n, x) => n + x.text.length, 0);
  if (Math.abs(lean) > 45 || !looksRead(got.words) || sureness(got.words) < letters * 0.6) {
    const again = await read(canvasOf(got.canvas, got.canvas.width, got.canvas.height, 180));
    if (sureness(again.words) > sureness(got.words)) got = again;
  }
  return looksRead(got.words) ? got : { refused: whyNot(img) };
}

// A small picture of one line: where its name starts to where its value ends. A wide gap between them is left out.
function cropOf(canvas, b) {
  if (!b) return null;
  const top = b.y0 - 6,
    tall = b.y1 - b.y0 + 12,
    end = b.x1 - b.from + 12,
    split = b.from - b.x0 > 460,
    c = sheet(split ? 312 + end : b.x1 - b.x0 + 12, tall),
    g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, tall);
  g.drawImage(canvas, b.x0 - 6, top, c.width, tall, 0, 0, c.width, tall);
  if (split) g.drawImage(canvas, b.from - 6, top, end, tall, 312, 0, end, tall);
  return c.toDataURL('image/jpeg', 0.8);
}

// Read the pictures chosen on one card, page after page, into its rows. toTaps(card, note) opens the tap fields.
export async function addPictures(card, files, draw, toTaps) {
  if (!files.length) return;
  // "Add another page" goes on with the paper of this card. Every other way in starts a new paper, and the rows of the paper before it
  // stay until the new one is read (was: they come back when it cannot be).
  const was = shots[card.id],
    s = was?.more ? was : (shots[card.id] = { lines: [], rows: [], pages: 0, to: null });
  Object.assign(s, { note: 'Reading the picture on this device...', refused: null, more: false });
  draw();
  try {
    for (const file of files) {
      const got = await look(file);
      if ((s.refused = REFUSE[got.refused] ?? null)) break;
      s.lines.push(...linesFrom(got.words, s.pages, got.img));
      const old = s.rows,
        fresh = r => ({ ...r, crop: r.page === s.pages ? cropOf(got.canvas, r.box) : null });
      // What kind of paper this is. A paper of another card (a W-2 on the pay stub card) gives no rows here: see photo.
      const texts = s.lines.map(l => l.text);
      if (!s.pages) Object.assign(s, paperOf(texts, card.kinds));
      s.rows = valuesFrom(s.lines, s.kind, s.unsure).map(
        r => old.find(o => o.k === r.k && (o.done || o.v === r.v)) ?? fresh(r)
      );
      s.pages++;
    }
    if (!s.refused && !s.other && !s.rows.some(r => !r.quiet)) toTaps(card, NOTHING);
    s.ask = s.to ? null : whichLine(store.get(), s.kind, s.rows);
  } catch (e) {
    console.warn('docs-photo.js: addPictures', e);
    toTaps(card, BROKE);
  }
  await rest().catch(e => console.warn('docs-photo.js: rest', e));
  if (!s.pages && was) shots[card.id] = Object.assign(was, { refused: s.refused });
  shots[card.id].note = null;
  draw();
}

// The person said Yes to these rows (v: the value typed over the one read): they go in the plan now, and only they.
function save(s, rows, v) {
  const what = rows.length === 1 ? rows[0].label : `${rows.length} things`,
    keys = rows.map(r => r.k),
    last4 = () => String(v).padStart(4, '0').slice(-4);
  if (v !== undefined) Object.assign(rows[0], { v: rows[0].kind === 'last4' ? last4() : v, typed: true });
  store.change(pp => void (s.to = confirmRows(pp, s.kind, s.rows, keys, s.to)), `Confirmed: ${what}`, true);
  rows.forEach(r => (r.done = true));
}

// The two ways in for a picture, and what the card shows of its pictures: { buttons, part }. rowOf: the row of docs.js (a name, a value,
// Yes and Change), here with a crop of the picture and why to check it.
export function photo(card, draw, toTaps, rowOf) {
  const s = shots[card.id],
    of = `: ${card.name}`,
    base = { type: 'file', class: 'hide', onchange: e => addPictures(card, [...e.target.files], draw, toTaps) },
    camera = h('input', { ...base, 'aria-label': `Photo${of}`, accept: 'image/*', capture: 'environment' }),
    pick = h('input', { ...base, 'aria-label': `Picture${of}`, accept: 'image/*,.heic,.heif', multiple: true }),
    go = (from, more) => (s && (s.more = more), from.click()),
    tap = (label, from, more = false) => btn(label, () => go(from, more), 'ghost small', { 'aria-label': label + of }),
    buttons = [camera, pick, tap('Take a photo', camera), tap('Pick a picture', pick)],
    byTaps = () => (delete s.refused, toTaps(card, null), draw()),
    taps = btn('Enter it by taps instead', byTaps, 'ghost small', { 'aria-label': `By taps instead${of}` }),
    ways = more => h('div', { class: 'row' }, more, tap('Retake', camera), taps);
  if (!s) return { buttons, part: null };
  const { top, rest: later } = s.ask ? { top: [], rest: [] } : inTurn(s.rows),
    wait = s.rows.filter(r => !r.done).length,
    small = text => h('p', { class: 'muted small' }, text),
    row = open => r => {
      const mark = r.check.length ? h('b', {}, 'Check this one. ') : 'Read clearly.',
        why = h('small', { class: r.check.length ? 'checkit' : '' }, mark, r.check.join(' ')),
        crop = r.crop ? h('img', { class: 'crop', src: r.crop, alt: `The line on your picture: ${r.label}` }) : null,
        hid = crop ? null : h('small', { class: 'crop' }, 'This line is not shown: a private number was on it.'),
        mine = { ...r, key: `shot-${r.k}`, from: s.kind, sure: false, open, yes: v => save(s, [r], v) };
      return rowOf({ ...mine, note: [why, crop, hid] }, draw);
    },
    list = (rows, open) => (rows.length ? h('ul', { class: 'list' }, rows.map(row(open))) : null),
    all = () => (save(s, later), draw()),
    answer = to => (Object.assign(s, { to, ask: null }), draw()),
    status = { class: 'docask', role: 'status' },
    // A paper of another card: no value of it is shown here. One tap reads it as what it is, on its own card.
    as = KIND_NAME[s.kind],
    readAs = () => {
      delete shots[card.id];
      shots[cardOf(s.kind).id] = Object.assign(s, { other: false });
      draw();
      document.getElementById(`doc-${cardOf(s.kind).id}`)?.scrollIntoView({ block: 'start' });
    },
    not = { why: `This looks like ${as}, not ${card.kinds.map(k => KIND_NAME[k]).join(' or ')}.`, tip: NOT_HERE },
    stop = s.refused ?? (s.other ? not : null),
    more = s.other && !s.refused ? btn(`Read it as ${as}`, readAs, 'primary small') : null,
    no = stop ? h('div', status, h('strong', {}, stop.why), h('p', {}, stop.tip), ways(more)) : null,
    note = s.note ? h('p', { class: 'docnote', role: 'status' }, s.note) : null,
    title = wait ? `Read from your picture: ${wait} to check` : 'Everything from your picture is in your plan.';
  const read = h(
    'div',
    { class: 'docask shot' },
    h('strong', {}, title),
    wait ? small('Nothing here is in your plan until you tap Yes on it.') : null,
    s.ask && wait ? whichAsk({ which: { ask: s.ask, kind: s.kind } }, answer) : null,
    list(top, true),
    top.length && later.length ? small(`Answer the ${top.length} above first.`) : null,
    list(later, !top.length),
    !top.length && later.length > 1 ? btn(`Yes, all ${later.length} of these are right`, all, 'primary small') : null,
    stop ? null : ways(tap('Add another page', pick, true))
  );
  return { buttons, part: [note, no, s.rows.length && !s.note && !s.other ? read : null] };
}
