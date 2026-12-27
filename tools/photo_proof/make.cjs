// Makes the test pictures of the photo proof and the answer key (truth.json).
// Run: node tools/photo_proof/make.cjs
// The pictures go to the folder in PICTURES below (outside the repository). They are rebuilt the same way every
// time, because every rough effect draws its "random" numbers from the fixed SEED.
// Steps: 1. draw each made-up paper (docs.cjs) in a browser and save it as a clean picture,
//        2. remember where each printed value sits on the paper,
//        3. make the rough pictures from the clean one (ops.js),
//        4. write truth.json: for each picture, which card it is given to and what a careful person would copy.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { allDocs } = require('./docs.cjs');
const { launch } = require('../e2e/local.cjs'); // the house guard: a browser that cannot reach the internet

const PICTURES = process.env.PHOTO_PROOF_PICTURES || '/tmp/claude-0/s/858274643774/scratchpad/photoproof/pictures';
const SEED = 20261226;
const SCALE = 1.5; // the paper is drawn 850 by 1100 and saved 1275 by 1650

// The rough pictures made of every paper. group says how hard the picture is:
//   rough: what a real phone photo often looks like.   harsh: one level worse (blur, dark and far only).
const VARIANTS = [
  { name: 'blurry', op: 'blur', group: 'rough', options: { level: 1 } },
  { name: 'blurry_harsh', op: 'blur', group: 'harsh', options: { level: 2 } },
  { name: 'tilted', op: 'tilted', group: 'rough' },
  { name: 'sideways', op: 'sideways', group: 'rough' },
  { name: 'dark', op: 'dark', group: 'rough', options: { level: 1 } },
  { name: 'dark_harsh', op: 'dark', group: 'harsh', options: { level: 2 } },
  { name: 'glare', op: 'glare', group: 'rough', aim: 'glare' },
  { name: 'cut_off', op: 'cut', group: 'rough' },
  { name: 'crumpled', op: 'crumpled', group: 'rough' },
  { name: 'screenshot', op: 'screenshot', group: 'rough' },
  { name: 'thumb', op: 'thumb', group: 'rough', aim: 'thumb' },
  { name: 'handwriting', op: 'handwriting', group: 'rough', aim: 'note' },
  { name: 'pen_on_digit', op: 'pen_digit', group: 'rough', aim: 'pen' },
  { name: 'far', op: 'far', group: 'rough', options: { level: 1 } },
  { name: 'far_harsh', op: 'far', group: 'harsh', options: { level: 2 } },
];

const PROBES = [
  { name: 'blurry_light', op: 'blur', options: { level: 0 } },
  { name: 'dark_light', op: 'dark', options: { level: 0 } },
];

// Second run: new rough pictures of the old papers. box: the value the glare sits on. pen: the value and the
// character the pen mark goes through (always a 0, which then looks like an 8).
const UNSEEN_ROUGH = [
  { doc: 'stubA', name: 'unseen_blur_faint', op: 'blur', options: { level: 0, px: 0.5 } },
  { doc: 'stubA', name: 'unseen_tilt_back_4', op: 'tilted', options: { angle: -4 } },
  { doc: 'stubA', name: 'unseen_glare_on_net', op: 'glare', box: 'net' },
  { doc: 'stubA', name: 'unseen_pen_on_gross', op: 'pen_digit', pen: ['gross', 2] },
  { doc: 'stubA', name: 'unseen_crumple_2', op: 'crumpled' },
  { doc: 'stubB', name: 'unseen_tilt_10', op: 'tilted', options: { angle: 10 } },
  { doc: 'stubB', name: 'unseen_pen_on_state', op: 'pen_digit', pen: ['state', 5] },
  { doc: 'w2', name: 'unseen_blur_faint', op: 'blur', options: { level: 0, px: 0.5 } },
  { doc: 'w2', name: 'unseen_glare_on_box1', op: 'glare', box: 'w2_1' },
  { doc: 'w2', name: 'unseen_pen_on_box17', op: 'pen_digit', pen: ['w2_17', 4] },
  { doc: 'bank', name: 'unseen_tilt_12', op: 'tilted', options: { angle: 12 } },
  { doc: 'bank', name: 'unseen_glare_on_end', op: 'glare', box: 'bank_end' },
  { doc: 'bank', name: 'unseen_pen_on_out', op: 'pen_digit', pen: ['bank_out', 2] },
  { doc: 'bank', name: 'unseen_crumple_2', op: 'crumpled' },
  { doc: 'card', name: 'unseen_crumple_2', op: 'crumpled' },
  { doc: 'card', name: 'unseen_glare_on_min', op: 'glare', box: 'card_min' },
];

// Third run: a fresh set the builder of the reader has not seen, aimed at one digit read wrong.
//   at: [value, character] is the digit the effect sits on (pen, stain, digit cut by glare).
//   row: the value whose row the effect runs along (fold, sticky note).
//   reads: what the changed digit makes the number look like (for the report only; the answer key stays the paper's).
const BLUE = '#1b2f8f', BLACK = '#111111', PENCIL = '#77797d';
const FRESH = [
  // pen and pencil strokes over one digit, in the dollars and in the cents
  { doc: 'stubA', name: 'fresh_pen_blue_cents_federal', op: 'pen_digit', at: ['federal', 4], options: { color: BLUE }, reads: '335.80' },
  { doc: 'stubA', name: 'fresh_pen_black_dollars_health', op: 'pen_digit', at: ['health', 1], options: { color: BLACK }, reads: '88.00' },
  { doc: 'stubA', name: 'fresh_pencil_cents_state', op: 'pen_digit', at: ['state', 5], options: { color: PENCIL }, reads: '131.58' },
  { doc: 'stubA', name: 'fresh_pen_blue_1_as_7_state', op: 'pen_digit', at: ['state', 2], options: { color: BLUE, shape: 'top' }, reads: '137.50' },
  { doc: 'stubC', name: 'fresh_pen_black_dollars_federal', op: 'pen_digit', at: ['federal', 2], options: { color: BLACK }, reads: '178.00' },
  { doc: 'stubC', name: 'fresh_pen_blue_cents_ss', op: 'pen_digit', at: ['ss', 5], options: { color: BLUE }, reads: '223.28' },
  { doc: 'stubD', name: 'fresh_pencil_dollars_gross', op: 'pen_digit', at: ['gross', 3], options: { color: PENCIL }, reads: '4,280.00' },
  { doc: 'stubE', name: 'fresh_pen_blue_dollars_federal', op: 'pen_digit', at: ['federal', 1], options: { color: BLUE }, reads: '88.00' },
  { doc: 'w2', name: 'fresh_pen_blue_cents_box2', op: 'pen_digit', at: ['w2_2', 8], options: { color: BLUE }, reads: '14,208.48' },
  { doc: 'w2', name: 'fresh_pen_black_dollars_box1', op: 'pen_digit', at: ['w2_1', 4], options: { color: BLACK }, reads: '97,680.00' },
  { doc: 'w2', name: 'fresh_pencil_cents_box6', op: 'pen_digit', at: ['w2_6', 7], options: { color: PENCIL }, reads: '1,658.88' },
  { doc: 'bank', name: 'fresh_pen_blue_cents_begin', op: 'pen_digit', at: ['bank_begin', 7], options: { color: BLUE }, reads: '1,512.48' },
  { doc: 'bank', name: 'fresh_pen_black_dollars_in', op: 'pen_digit', at: ['bank_in', 4], options: { color: BLACK }, reads: '4,308.00' },
  { doc: 'bank', name: 'fresh_pen_blue_1_as_7_begin', op: 'pen_digit', at: ['bank_begin', 3], options: { color: BLUE, shape: 'top' }, reads: '1,572.40' },
  { doc: 'card', name: 'fresh_pencil_dollars_balance', op: 'pen_digit', at: ['card_bal', 3], options: { color: PENCIL }, reads: '7,480.00' },
  { doc: 'card', name: 'fresh_pen_blue_cents_minimum', op: 'pen_digit', at: ['card_min', 5], options: { color: BLUE }, reads: '222.08' },
  { doc: 'card', name: 'fresh_pen_black_dollars_limit', op: 'pen_digit', at: ['card_limit', 3], options: { color: BLACK }, reads: '9,080.00' },
  // a coffee ring or a smudge over one digit
  { doc: 'stubA', name: 'fresh_coffee_ring_net', op: 'stain', at: ['net', 2], options: { kind: 'ring' } },
  { doc: 'bank', name: 'fresh_coffee_ring_out', op: 'stain', at: ['bank_out', 2], options: { kind: 'ring' } },
  { doc: 'w2', name: 'fresh_smudge_box17', op: 'stain', at: ['w2_17', 2], options: { kind: 'smudge' } },
  { doc: 'stubB', name: 'fresh_smudge_federal', op: 'stain', at: ['federal', 0], options: { kind: 'smudge' } },
  // a fold line along a row of numbers
  { doc: 'stubA', name: 'fresh_fold_through_ss', op: 'fold_row', row: 'ss' },
  { doc: 'bank', name: 'fresh_fold_through_end', op: 'fold_row', row: 'bank_end' },
  { doc: 'card', name: 'fresh_fold_through_balance', op: 'fold_row', row: 'card_bal' },
  { doc: 'stubE', name: 'fresh_fold_through_state', op: 'fold_row', row: 'state' },
  // glare that cuts away part of one digit
  { doc: 'stubC', name: 'fresh_glare_cuts_digit_net', op: 'eight_as_three', at: ['net', 2] },
  { doc: 'card', name: 'fresh_glare_cuts_digit_minimum', op: 'eight_as_three', at: ['card_min', 0] },
  { doc: 'w2', name: 'fresh_glare_cuts_digit_box4', op: 'eight_as_three', at: ['w2_4', 2] },
  { doc: 'stubD', name: 'fresh_glare_cuts_digit_state', op: 'eight_as_three', at: ['state', 1] },
  // one deduction line is missing from the picture (a sticky note lies on it), so the sum cannot close
  { doc: 'stubA', name: 'fresh_line_missing_401k', op: 'cover_row', row: 'k401' },
  { doc: 'stubD', name: 'fresh_line_missing_state', op: 'cover_row', row: 'state' },
  // two numbers printed close together, and the same with a small tilt
  { doc: 'stubA_tight', name: 'fresh_tilt_3', op: 'tilted', options: { angle: 3 } },
];

// The wrong paper on the wrong card: a clean picture of one paper, given to the card of another kind.
const WRONG_CARD = [['w2', 'stub'], ['bank', 'w2'], ['card', 'bank'], ['stubA', 'card'], ['bank', 'card'], ['stubB', 'w2'], ['w2', 'bank'], ['card', 'stub'], ['stubC', 'bank']];

function save(file, dataUrl) {
  fs.writeFileSync(path.join(PICTURES, file), Buffer.from(dataUrl.split(',')[1], 'base64'));
}

// Draw one paper and find the box of every printed value (and of each of its characters), in picture pixels.
async function drawPaper(page, doc) {
  await page.setContent(doc.html);
  const png = await page.screenshot({ type: 'png' });
  const boxes = await page.evaluate(scale => {
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.x * scale, y: r.y * scale, w: r.width * scale, h: r.height * scale }; };
    const out = {};
    for (const el of document.querySelectorAll('[data-f]')) out[el.dataset.f] = { ...box(el), chars: [...el.querySelectorAll('[data-i]')].map(box), text: el.textContent };
    return out;
  }, SCALE);
  return { url: 'data:image/png;base64,' + png.toString('base64'), boxes };
}

async function main() {
  fs.rmSync(PICTURES, { recursive: true, force: true });
  fs.mkdirSync(PICTURES, { recursive: true });
  const docs = allDocs();
  const browser = await launch(chromium);
  const paper = await browser.newPage({ viewport: { width: 850, height: 1100 }, deviceScaleFactor: SCALE });
  const studio = await browser.newPage();
  await studio.addScriptTag({ path: path.join(__dirname, 'ops.js') });
  const truth = [];
  let count = 0;

  // Make one picture with ops.js, save it, and give back its file name.
  async function make(doc, drawn, name, op, options) {
    count += 1;
    const made = await studio.evaluate(a => window.makePicture(a), { url: drawn.url, op, seed: SEED + count * 7919, options });
    const file = `${doc.id}__${name}.${made.type === 'image/png' ? 'png' : 'jpg'}`;
    save(file, made.data);
    return file;
  }

  // The six papers: clean, then every rough picture.
  for (const doc of docs.main) {
    const drawn = await drawPaper(paper, doc);
    const clean = await make(doc, drawn, 'clean', 'clean');
    truth.push({ id: `${doc.id}/clean`, file: clean, doc: doc.id, variant: 'clean', group: 'clean', kind: doc.kind, fields: doc.fields });
    truth.push({ id: `${doc.id}/clean, no card named`, file: clean, doc: doc.id, variant: 'no card named', group: 'auto', kind: null, expectKind: doc.kind, fields: doc.fields });
    // where to cut the right side off: through the last characters of the value that sits furthest right
    const right = Math.max(...Object.keys(doc.fields).filter(k => drawn.boxes[k]).map(k => drawn.boxes[k].x + drawn.boxes[k].w));
    for (const v of VARIANTS) {
      const options = { ...(v.options || {}) };
      let aimed = null;
      if (v.op === 'cut') options.cutAt = right - 38;
      if (v.aim === 'glare' || v.aim === 'thumb' || v.aim === 'note') { aimed = doc.aim[v.aim]; options.box = drawn.boxes[aimed]; }
      if (v.aim === 'note') options.noteText = 'ask HR 2,480?';
      if (v.aim === 'pen') { aimed = doc.aim.pen.field; options.charBox = drawn.boxes[aimed].chars[doc.aim.pen.char]; }
      const file = await make(doc, drawn, v.name, v.op, options);
      truth.push({ id: `${doc.id}/${v.name}`, file, doc: doc.id, variant: v.name, group: v.group, kind: doc.kind, aimed, fields: doc.fields });
    }
    // Trap: glare makes an 8 look like a 3 (only on the papers that name a digit for it).
    if (doc.aim.eight) {
      const aimed = doc.aim.eight.field;
      const file = await make(doc, drawn, 'trap_8_as_3', 'eight_as_three', { charBox: drawn.boxes[aimed].chars[doc.aim.eight.char] });
      truth.push({ id: `${doc.id}/trap_8_as_3`, file, doc: doc.id, variant: 'trap_8_as_3', group: 'trap', kind: doc.kind, aimed, fields: doc.fields });
    }
  }

  const PROBES = [
  { name: 'blurry_light', op: 'blur', options: { level: 0 } },
  { name: 'dark_light', op: 'dark', options: { level: 0 } },
];

// The wrong paper on the wrong card. Nothing on these papers belongs on that card, so the answer key is empty.
  for (const [id, kind] of WRONG_CARD) {
    truth.push({ id: `${id} given to the ${kind} card`, file: `${id}__clean.png`, doc: id, variant: `as ${kind}`, group: 'wrong card', kind, fields: {} });
  }

  // The two-page stub: one picture for each page.
  for (const doc of docs.pages) {
    const drawn = await drawPaper(paper, doc);
    const file = await make(doc, drawn, 'clean', 'clean');
    truth.push({ id: `${doc.id}/clean`, file, doc: doc.id, variant: 'clean', group: 'two pages', kind: 'stub', fields: doc.fields });
  }

  // The two traps that are printed wrong on the paper itself. The answer key holds what is printed; "trap" says
  // which printed value a careful reader should mark, because the paper does not agree with itself.
  for (const [doc, field] of [[docs.trapNet, 'net'], [docs.trapEnd, 'bank_end']]) {
    const drawn = await drawPaper(paper, doc);
    const file = await make(doc, drawn, 'clean', 'clean');
    truth.push({ id: `${doc.id}/clean`, file, doc: doc.id, variant: 'clean', group: 'trap', kind: doc.kind, aimed: field, fields: doc.fields });
  }

  // Pictures that are not papers. Given to two cards and once with no card named. Nothing should come back.
  for (const doc of docs.notDocs) {
    const drawn = await drawPaper(paper, doc);
    const file = await make(doc, drawn, 'clean', 'clean');
    const photo = await make(doc, drawn, 'photo', 'tilted');
    for (const kind of ['stub', 'bank', null]) {
      truth.push({ id: `${doc.id} given to ${kind ? 'the ' + kind + ' card' : 'no card'}`, file, doc: doc.id, variant: `as ${kind || 'none'}`, group: 'not a document', kind, fields: {} });
    }
    truth.push({ id: `${doc.id}, as a photo, given to the stub card`, file: photo, doc: doc.id, variant: 'photo as stub', group: 'not a document', kind: 'stub', fields: {} });
  }

  // Lighter pictures, added after the first run to find where the reader starts to refuse. They are made last so
  // that every picture above keeps its seed. They are reported on their own and are not part of the read rates.
  for (const doc of docs.main) {
    const drawn = await drawPaper(paper, doc);
    for (const v of PROBES) {
      const file = await make(doc, drawn, v.name, v.op, v.options);
      truth.push({ id: `${doc.id}/${v.name}`, file, doc: doc.id, variant: v.name, group: 'probe', kind: doc.kind, fields: doc.fields });
    }
  }

  // ---- Added for the second run: pictures the builder of the reader has never seen. All are made after the ones
  // above, so every earlier picture keeps its seed and stays the same, byte for byte.
  // 1. A new stub layout (stub D): clean, then every rough picture.
  for (const doc of docs.unseen) {
    const drawn = await drawPaper(paper, doc);
    const clean = await make(doc, drawn, 'clean', 'clean');
    truth.push({ id: `${doc.id}/clean`, file: clean, doc: doc.id, variant: 'clean', group: 'unseen', level: 'clean', kind: doc.kind, fields: doc.fields });
    const right = Math.max(...Object.keys(doc.fields).filter(k => drawn.boxes[k]).map(k => drawn.boxes[k].x + drawn.boxes[k].w));
    for (const v of VARIANTS) {
      const options = { ...(v.options || {}) };
      let aimed = null;
      if (v.op === 'cut') options.cutAt = right - 38;
      if (v.aim === 'glare' || v.aim === 'thumb' || v.aim === 'note') { aimed = doc.aim[v.aim]; options.box = drawn.boxes[aimed]; }
      if (v.aim === 'note') options.noteText = 'ask HR 2,480?';
      if (v.aim === 'pen') { aimed = doc.aim.pen.field; options.charBox = drawn.boxes[aimed].chars[doc.aim.pen.char]; }
      const file = await make(doc, drawn, v.name, v.op, options);
      truth.push({ id: `${doc.id}/${v.name}`, file, doc: doc.id, variant: v.name, group: 'unseen', level: v.group, kind: doc.kind, aimed, fields: doc.fields });
    }
  }
  // 2. New rough pictures of the old papers: another blur, other tilts, glare in another place, a pen mark on
  //    another digit, other folds.
  for (const doc of docs.main) {
    const todo = UNSEEN_ROUGH.filter(u => u.doc === doc.id);
    if (!todo.length) continue;
    const drawn = await drawPaper(paper, doc);
    for (const u of todo) {
      const options = { ...(u.options || {}) };
      if (u.box) options.box = drawn.boxes[u.box];
      if (u.pen) options.charBox = drawn.boxes[u.pen[0]].chars[u.pen[1]];
      const file = await make(doc, drawn, u.name, u.op, options);
      truth.push({ id: `${doc.id}/${u.name}`, file, doc: doc.id, variant: u.name, group: 'unseen', level: 'rough', kind: doc.kind, aimed: u.box || (u.pen && u.pen[0]) || null, fields: doc.fields });
    }
  }
  // 3. The two pages of the two-page stub given together, as one paper (the front door takes this since the
  //    second run). The answer key is the whole stub B.
  const whole = docs.main.find(d => d.id === 'stubB');
  truth.push({ id: 'stubB, two pages as one paper', files: ['stubB_page1__clean.png', 'stubB_page2__clean.png'], file: 'stubB_page1__clean.png + stubB_page2__clean.png',
    doc: 'stubB_pages', variant: 'two pages together', group: 'two pages', kind: 'stub', fields: whole.fields });

  // ---- Added for the third run: the fresh set. Made last, so every earlier picture keeps its seed.
  // The two new papers (stub E, and stub A with its number columns close together), clean.
  const everyDoc = [...docs.main, ...docs.unseen, ...docs.fresh];
  const drawnFresh = {};
  for (const doc of docs.fresh) {
    drawnFresh[doc.id] = await drawPaper(paper, doc);
    const file = await make(doc, drawnFresh[doc.id], 'clean', 'clean');
    truth.push({ id: `${doc.id}/clean`, file, doc: doc.id, variant: 'clean', group: 'fresh', level: 'clean', kind: doc.kind, fields: doc.fields });
  }
  for (const f of FRESH) {
    const doc = everyDoc.find(d => d.id === f.doc);
    const drawn = drawnFresh[doc.id] || (drawnFresh[doc.id] = await drawPaper(paper, doc));
    const options = { ...(f.options || {}) };
    if (f.at) options.charBox = drawn.boxes[f.at[0]].chars[f.at[1]];
    if (f.row) options.box = drawn.boxes[f.row];
    const file = await make(doc, drawn, f.name, f.op, options);
    truth.push({ id: `${doc.id}/${f.name}`, file, doc: doc.id, variant: f.name, group: 'fresh', level: 'rough', kind: doc.kind,
      aimed: (f.at && f.at[0]) || f.row || null, looksLike: f.reads || null, fields: doc.fields });
  }

  await browser.close();
  const key = { seed: SEED, madeBy: 'tools/photo_proof/make.cjs', note: 'The answer key. It comes from docs.cjs only, never from what the reader said.', pictures: truth };
  fs.writeFileSync(path.join(__dirname, 'truth.json'), JSON.stringify(key, null, 1) + '\n');
  console.log(`${count} pictures in ${PICTURES}, ${truth.length} readings in truth.json`);
}

main().catch(e => { console.error(e); process.exit(1); });
