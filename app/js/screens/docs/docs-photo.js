// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: a picture of a paper, taken or picked (several pages at once). It is read on this device: the picture, its text
// and its crops are never uploaded and never stored. Each step is math (js/math): photocheck.js checks the picture, the reading code (a
// copy in vendor/read, fetched when a picture is first chosen) turns it into words, photoread.js makes them rows. A row goes in the plan
// when the person says Yes, not before. Any trouble says why, with Retake and the tap fields.
import { fine, inRow } from '../../parts.js?v=13ce9e6d';
import { h, btn } from '../../ui.js?v=13ce9e6d';
import * as store from '../../store.js?v=13ce9e6d';
import { KIND_NAME } from '../../math/docs/docread.js?v=13ce9e6d';
import { cardOf } from '../../math/docs/doclist.js?v=13ce9e6d';
import { whichLine } from '../../math/docs/docfields.js?v=13ce9e6d';
import {
  gray,
  checkPicture,
  tilt,
  paperBox,
  forReading,
  whyNot,
  REFUSE,
} from '../../math/docs/photocheck.js?v=13ce9e6d';
import { linesFrom, valuesFrom, paperOf, inTurn, confirmRows } from '../../math/docs/photoread.js?v=13ce9e6d';
import { looksRead, sureness } from '../../math/docs/photoread.js?v=13ce9e6d';
import { whichAsk } from './docs-ask.js?v=13ce9e6d';

const LIB = new URL('../../../../vendor/read/', import.meta.url).href,
  LONG = 2000, // the long side of the picture that is read, in dots: more is slow and reads no better
  WAIT = 30000, // a reading that stands still this long (in thousandths of a second) is given up
  NOT_HERE = 'Nothing from it was put on this card.',
  QUIET = { debug_file: '/dev/null' }, // the reading code keeps its own remarks out of the console
  READER = { workerPath: `${LIB}worker.min.js`, langPath: LIB, workerBlobURL: false, cacheMethod: 'none' };
// What this visit knows about the pictures of each card: the lines read, the rows, which are answered. Memory only.
const shots = {},
  picked = {}; // how the last picture of each card came in ('pick', 'file', else the camera): Retake opens that again
let worker = null;
const sheet = (w, tall) => Object.assign(document.createElement('canvas'), { width: w, height: tall });

// An iPhone HEIC file the browser cannot open: the HEIC reader (vendor/read) gives its dots, put on a canvas.
async function heicOf(file) {
  const lib = await (await import('../../../../vendor/read/libheif-bundle.mjs')).default(),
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

// One clock for a whole reading, from the moment a picture is chosen. Every step that ends, and every sign of life from the reading
// code, starts it again (beat). When nothing moves for WAIT the reading is given up: a file that never comes must not leave the person
// waiting.
let beat = () => {};
const clocked = work =>
  new Promise((ok, no) => {
    let alarm = 0;
    beat = () => {
      clearTimeout(alarm);
      alarm = setTimeout(() => no(new Error('The reading stood still.')), WAIT);
    };
    beat();
    work()
      .then(ok, no)
      .finally(() => clearTimeout(alarm));
  });
// The words on a canvas, each with its place and how sure the reading is. The reading code starts on first use.
async function wordsOn(canvas) {
  if (!worker) {
    const T = (await import('../../../../vendor/read/tesseract.esm.min.js?v=13ce9e6d')).default,
      opts = no => ({ ...READER, errorHandler: no, logger: () => beat() }),
      start = core =>
        new Promise((ok, no) => T.createWorker('eng', 1, { ...opts(no), corePath: LIB + core }, QUIET).then(ok, no));
    // The faster core first; an older phone that cannot run it gets the plain one.
    worker = await start('tesseract-core-simd-lstm.wasm.js').catch(() => start('tesseract-core-lstm.wasm.js'));
  }
  beat();
  const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
  return (data.blocks ?? []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words)));
}
export async function rest() {
  const old = worker;
  worker = null;
  await old?.terminate();
}

// One picture: checked, turned straight, read. Gives { refused } (a key of REFUSE) or { canvas, words, img }: img is the picture as
// shades, for a look at the place of each value. A test reads a picture with look and rest too (tools/e2e/read_picture.cjs).
export async function look(file) {
  const bmp = await bitmapOf(file).catch(e => console.warn('docs-photo.js: look', e));
  if (!bmp) return { refused: 'file' };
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
  const top = b.y0 - 3,
    tall = b.y1 - b.y0 + 6,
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

// Opened from one line of What to gather: the line a card's picture belongs to, so it is not asked (docs.js sets it).
export const lineFor = {};
// Read the pictures chosen on one card, page after page, into its rows. toTaps(card, note) opens the tap fields.
export async function addPictures(card, files, draw, toTaps, way = null) {
  if (!files.length) return;
  // "Add another page" goes on with the paper of this card. Every other way in starts a new paper: the rows of the one before go.
  const was = shots[card.id],
    s = was?.more ? was : (shots[card.id] = { lines: [], rows: [], pages: 0, to: lineFor[card.id] ?? null }),
    refuse = why => (s.refused = REFUSE[why]),
    texts = () => s.lines.map(l => l.text);
  Object.assign(s, { note: 'Reading the picture on this device...', refused: null, more: false });
  draw();
  if (way) picked[card.id] = way;
  try {
    await clocked(async () => {
      for (const file of files) {
        const got = await look(file);
        if (s.stop) return; // given up while this page was read: nothing more is put on the card
        beat();
        // A file that is no picture is left out and said: the pages beside it are still read. Any other reason stops here.
        if (got.refused && refuse(got.refused) && got.refused !== 'file') break;
        if (got.refused) continue;
        s.lines.push(...linesFrom(got.words, s.pages, got.img));
        // What kind of paper this is, from all its pages so far. A paper of another card gives no rows here: see photo.
        Object.assign(s, { other: false }, paperOf(texts(), card.kinds));
        // A row keeps its answer and its crop. Its marks are worked out again: a new page can change them.
        const old = k => s.rows.find(o => o.k === k),
          crop = r => (r.page === s.pages ? cropOf(got.canvas, r.box) : (old(r.k)?.crop ?? null));
        s.rows = valuesFrom(s.lines, s.kind, s.unsure).map(r => (old(r.k)?.done ? old(r.k) : { ...r, crop: crop(r) }));
        s.pages++;
      }
      if (!s.refused && !s.other && !s.rows.some(r => !r.quiet)) refuse('none');
      s.ask = s.to ? null : whichLine(store.get(), s.kind, s.rows);
    });
  } catch (e) {
    console.warn('docs-photo.js: addPictures', e);
    s.stop = refuse('broke');
    toTaps(card, null);
  }
  await rest().catch(e => console.warn('docs-photo.js: rest', e));
  s.note = null;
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

// The two ways in for a picture, and what the card shows of its pictures: { buttons, part }. rowOf: the row of docs.js.
export function photo(card, draw, toTaps, rowOf) {
  const s = shots[card.id],
    of = `: ${card.name}`,
    base = { type: 'file', class: 'hide', onchange: e => addPictures(card, [...e.target.files], draw, toTaps) },
    camera = h('input', { ...base, 'aria-label': `Photo${of}`, accept: 'image/*', capture: 'environment' }),
    pick = h('input', { ...base, 'aria-label': `Picture${of}`, accept: 'image/*,.heic,.heif', multiple: true }),
    // The file button of the card (docs.js), for a Retake of a picture that came in by it.
    file = { click: () => document.querySelector(`#doc-${card.id} input[aria-label^="File for"]`)?.click() },
    go = (from, more) => (
      s && (s.more = more),
      (picked[card.id] = from === pick ? 'pick' : from === file ? 'file' : ''),
      from.click()
    ),
    tap = (label, from, more = false) => btn(label, () => go(from, more), 'ghost small', { 'aria-label': label + of }),
    buttons = [camera, pick, tap('Take a photo', camera), tap('Pick a picture', pick)],
    byTaps = () => (delete s.refused, toTaps(card, null), draw()),
    taps = btn('Enter it by taps instead', byTaps, 'ghost small', { 'aria-label': `By taps instead${of}` }),
    ways = more => inRow(more, tap('Retake', { pick, file }[picked[card.id]] ?? camera), taps);
  if (!s) return { buttons, part: null };
  const { top, rest: later } = s.ask ? { top: [], rest: [] } : inTurn(s.rows, store.get()),
    wait = s.rows.filter(r => !r.done).length,
    small = text => fine(text),
    row = open => r => {
      const mark = r.check.length ? h('b', {}, 'Check this one. ') : 'Read clearly.',
        why = h('small', { class: r.check.length ? 'checkit' : '' }, mark, r.check.join(' ')),
        crop = r.crop ? h('img', { class: 'crop', src: r.crop, alt: `The line on your picture: ${r.label}` }) : null,
        hid = crop
          ? null
          : h(
              'small',
              { class: 'crop' },
              'No picture of this line: a private number is on it or may be beside it. Look at your paper for this one.'
            ),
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
