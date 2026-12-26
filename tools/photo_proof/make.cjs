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

  await browser.close();
  const key = { seed: SEED, madeBy: 'tools/photo_proof/make.cjs', note: 'The answer key. It comes from docs.cjs only, never from what the reader said.', pictures: truth };
  fs.writeFileSync(path.join(__dirname, 'truth.json'), JSON.stringify(key, null, 1) + '\n');
  console.log(`${count} pictures in ${PICTURES}, ${truth.length} readings in truth.json`);
}

main().catch(e => { console.error(e); process.exit(1); });
