// Reads pictures of papers the way the app does, from Node: a real browser opens the app (served from this folder,
// no network) and puts each file through the app's own steps (readInPage below). Nothing is saved anywhere.
// Run: node tools/e2e/read_picture.cjs stub.png [more.jpg ...] [--kind stub]     prints one JSON line for each file
// Use: const { readPictures } = require('./read_picture.cjs');
//      const out = await readPictures(['stub.png', ['page1.png', 'page2.png']], { kind: 'stub' });
//      One entry of the list is one paper: a file, or a list of files that are the pages of one paper, in order.
//      kind: the card the paper is given to (stub, w2, return, bank, card, invest, loan, benefits); left out, any.
//      out[0] = { file, refused, why, tip, kind, looks, unsure, values: [{ k, label, v, sure, mark, check, page }], ms }
//        refused  null, or why nothing was read: small, dark, glare, blurry, cut, notdoc; other (the paper is of
//                 another kind than the card: looks names it, why says so, no values); error (it broke)
//        unsure   true when the words did not say what kind of paper this is (then every row is one to check)
//        sure     how surely the value was read, 0 to 100
//        check    the reasons the row is "Check this one" (an empty list: it is not); mark is 'clear' only then
//        page     which page the value is on (0 for the first)
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const { serve, launch, ROOT } = require('./local.cjs');
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };

// What runs in the page: each page goes through the app's own steps (look: checked, turned straight, read), then
// the lines of all pages together through paperOf and valuesFrom (which kind of paper, the field readers, the number
// checks). pages: [{ b64, type, name }]. stamp: the v of app/version.json.
async function readInPage({ pages, kind, stamp }) {
  const at = f => import(`${location.origin}/app/js/${f}?v=${stamp}`);
  const [{ look, rest }, { linesFrom, valuesFrom, paperOf }, { FIELDS, KIND_NAME }, { REFUSE }] =
    await Promise.all(['screens/docs/docs-photo.js', 'math/docs/photoread.js', 'math/docs/docread.js', 'math/docs/photocheck.js'].map(at));
  const start = performance.now(), ms = () => Math.round(performance.now() - start), lines = [];
  try {
    for (const [n, p] of pages.entries()) {
      const got = await look(new File([Uint8Array.from(atob(p.b64), c => c.charCodeAt(0))], p.name, { type: p.type }));
      if (got.refused) return { refused: got.refused, ...REFUSE[got.refused], page: n, kind, values: [], ms: ms() };
      lines.push(...linesFrom(got.words, n, got.img));
    }
    const paper = paperOf(lines.map(l => l.text), kind ? [kind] : Object.keys(FIELDS));
    if (paper.other) return { refused: 'other', why: `This looks like ${KIND_NAME[paper.kind]}, not ${KIND_NAME[kind]}.`, looks: paper.kind, kind, values: [], ms: ms() };
    const values = valuesFrom(lines, paper.kind, paper.unsure).map(({ k, label, v, sure, mark, check, page }) => ({ k, label, v, sure, mark, check, page }));
    return { refused: null, kind: paper.kind, unsure: !!paper.unsure, values, ms: ms() };
  } catch (e) {
    return { refused: 'error', why: String(e?.message ?? e), kind, values: [], ms: ms() };
  } finally {
    await rest();
  }
}
const stampOf = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'version.json'), 'utf8')).v;

async function readPictures(files, { kind = null } = {}) {
  const base = await serve(), browser = await launch(chromium), page = await browser.newPage(), out = [];
  await page.goto(`${base}/app/`);
  for (const file of files) {
    const pages = [file].flat().map(f => ({ b64: fs.readFileSync(f).toString('base64'), name: path.basename(f),
      type: TYPES[path.extname(f).slice(1).toLowerCase()] || 'image/png' }));
    out.push({ file, ...(await page.evaluate(readInPage, { pages, kind, stamp: stampOf() })) });
  }
  await browser.close();
  return out;
}
module.exports = { readPictures, readInPage, stampOf };

if (require.main === module) {
  const args = process.argv.slice(2), at = args.indexOf('--kind'), kind = at >= 0 ? args[at + 1] : null;
  const files = args.filter((a, i) => a !== '--kind' && (at < 0 || i !== at + 1));
  if (!files.length) { console.log('Use: node tools/e2e/read_picture.cjs picture.png [more.jpg ...] [--kind stub]'); process.exit(1); }
  readPictures(files, { kind }).then(out => { out.forEach(o => console.log(JSON.stringify(o))); process.exit(0); }, e => { console.error(e); process.exit(1); });
}
