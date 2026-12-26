// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: a picture of a paper. "Take a photo" opens the camera on a phone; "Pick a picture" takes
// photos and screenshots, several pages at once. The picture is read on this device: it, its text and its crops
// are never uploaded and never stored. Each step is math (js/math): the picture is checked and turned straight
// (photocheck.js); the reading code, a copy kept in vendor/read and fetched when a picture is first chosen, turns
// it into words; the field readers of a PDF find the values and the number checks mark what does not add up
// (photoread.js, docsums.js). Every value is then a row with a crop of the picture, Yes or Change, "Check this one"
// rows on top. A row goes in the plan when the person says Yes, not before. Any trouble opens the tap fields, and
// the rows read so far stay.
import { h, btn } from '../ui.js?v=21f3c9a5';
import * as store from '../store.js?v=21f3c9a5';
import { kindOf, readDoc, KIND_NAME } from '../math/docread.js?v=21f3c9a5';
import { cardOf } from '../math/doclist.js?v=21f3c9a5';
import { whichLine } from '../math/docfields.js?v=21f3c9a5';
import { gray, checkPicture, tilt, REFUSE } from '../math/photocheck.js?v=21f3c9a5';
import { linesFrom, valuesFrom, looksRead, sureness, inTurn, confirmRows } from '../math/photoread.js?v=21f3c9a5';
import { whichAsk } from './docs-ask.js?v=21f3c9a5';

const LIB = new URL('../../../vendor/read/', import.meta.url).href,
  LONG = 2000, // the long side of the picture that is read, in dots: more is slow and reads no better
  BROKE = 'We could not read this picture. Here are the same things as taps. What was read so far is kept.',
  NOTHING = 'We could not find the numbers on this picture. Here are the same things as taps.',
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

// A canvas with the picture on it at this size, turned by some degrees, on white.
function canvasOf(src, w, tall, turn = 0) {
  const rad = (turn * Math.PI) / 180,
    sin = Math.abs(Math.sin(rad)),
    cos = Math.abs(Math.cos(rad)),
    c = sheet(Math.round(w * cos + tall * sin), Math.round(w * sin + tall * cos)),
    g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2);
  g.rotate(rad);
  g.drawImage(src, -w / 2, -tall / 2, w, tall);
  return c;
}

// The words on a canvas, each with its place and how sure the reading is. The reading code starts on first use.
async function wordsOn(canvas) {
  if (!worker) {
    const T = (await import('../../../vendor/read/tesseract.esm.min.js?v=21f3c9a5')).default,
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

// One picture: checked, turned straight, read. Gives { refused } (a key of REFUSE) or { canvas, words }. A test
// reads a picture with look and rest too (tools/e2e/read_picture.cjs): nothing is saved by either.
export async function look(file) {
  const bmp = await bitmapOf(file),
    by = Math.min(1, LONG / Math.max(bmp.width, bmp.height)),
    w = Math.round(bmp.width * by),
    tall = Math.round(bmp.height * by),
    flat = canvasOf(bmp, w, tall),
    img = gray(flat.getContext('2d').getImageData(0, 0, w, tall).data, w, tall),
    no = checkPicture(img);
  if (no) return { refused: no };
  const lean = tilt(img);
  let canvas = lean ? canvasOf(bmp, w, tall, -lean) : flat,
    words = await wordsOn(canvas);
  // A picture that lay on its side, or one that reads poorly, may be upside down: the other way up is tried.
  const letters = words.reduce((n, x) => n + x.text.length, 0);
  if (Math.abs(lean) > 45 || !looksRead(words) || sureness(words) < letters * 0.6) {
    const turned = canvasOf(canvas, canvas.width, canvas.height, 180),
      again = await wordsOn(turned);
    if (sureness(again) > sureness(words)) [canvas, words] = [turned, again];
  }
  return looksRead(words) ? { canvas, words } : { refused: 'notdoc' };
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

// The kind of paper to read these lines as when the words do not say: the one that finds the most.
const best = (kinds, texts) => kinds.map(k => [k, readDoc(texts, k).length]).sort((a, b) => b[1] - a[1])[0][0];

// Read the pictures chosen on one card, page after page, into its rows. toTaps(card, note) opens the tap fields.
export async function addPictures(card, files, draw, toTaps) {
  const s = (shots[card.id] ??= { kind: null, lines: [], rows: [], pages: 0, to: null });
  let on = card;
  if (!files.length) return;
  Object.assign(s, { note: 'Reading the picture on this device...', refused: null });
  draw();
  try {
    for (const file of files) {
      const got = await look(file);
      if ((s.refused = REFUSE[got.refused] ?? null)) break;
      s.lines.push(...linesFrom(got.words, s.pages));
      const texts = s.lines.map(l => l.text),
        old = s.rows,
        fresh = r => ({ ...r, crop: r.page === s.pages ? cropOf(got.canvas, r.box) : null });
      s.kind ??= kindOf(texts) ?? best(card.kinds, texts);
      // A paper of another card (a W-2 on the pay stub card) moves to its own card, with one line that says so.
      if (!on.kinds.includes(s.kind)) {
        delete shots[on.id];
        on = cardOf(s.kind);
        shots[on.id] = Object.assign(s, { moved: `This looks like ${KIND_NAME[s.kind]}, so it is on this card.` });
      }
      s.rows = valuesFrom(s.lines, s.kind).map(r => old.find(o => o.k === r.k && (o.done || o.v === r.v)) ?? fresh(r));
      s.pages++;
    }
    if (!s.refused && !s.rows.some(r => !r.quiet)) toTaps(on, NOTHING);
    s.ask = s.to ? null : whichLine(store.get(), s.kind, s.rows);
  } catch (e) {
    console.warn('docs-photo.js: addPictures', e);
    toTaps(on, BROKE);
  }
  await rest().catch(e => console.warn('docs-photo.js: rest', e));
  s.note = null;
  draw();
  if (on !== card) document.getElementById(`doc-${on.id}`)?.scrollIntoView({ block: 'start' });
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

// The two ways in for a picture, and what the card shows of its pictures: { buttons, part }. rowOf: the row of
// docs.js (a name, a value, Yes and Change), here with a crop of the picture and why to check it.
export function photo(card, draw, toTaps, rowOf) {
  const s = shots[card.id],
    of = `: ${card.name}`,
    base = { type: 'file', class: 'hide', onchange: e => addPictures(card, [...e.target.files], draw, toTaps) },
    camera = h('input', { ...base, 'aria-label': `Photo${of}`, accept: 'image/*', capture: 'environment' }),
    pick = h('input', { ...base, 'aria-label': `Picture${of}`, accept: 'image/*,.heic,.heif', multiple: true }),
    tap = (label, from) => btn(label, () => from.click(), 'ghost small', { 'aria-label': label + of }),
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
    no = s.refused ? h('div', status, h('strong', {}, s.refused.why), h('p', {}, s.refused.tip), ways()) : null,
    note = s.note ? h('p', { class: 'docnote', role: 'status' }, s.note) : null,
    title = wait ? `Read from your picture: ${wait} to check` : 'Everything from your picture is in your plan.';
  const read = h(
    'div',
    { class: 'docask shot' },
    s.moved ? small(s.moved) : null,
    h('strong', {}, title),
    wait ? small('Nothing here is in your plan until you tap Yes on it.') : null,
    s.ask && wait ? whichAsk({ which: { ask: s.ask, kind: s.kind } }, answer) : null,
    list(top, true),
    top.length && later.length ? small(`Answer the ${top.length} above first.`) : null,
    list(later, !top.length),
    !top.length && later.length > 1 ? btn(`Yes, all ${later.length} of these are right`, all, 'primary small') : null,
    s.refused ? null : ways(tap('Add another page', pick))
  );
  return { buttons, part: [note, no, s.rows.length && !s.note ? read : null] };
}
