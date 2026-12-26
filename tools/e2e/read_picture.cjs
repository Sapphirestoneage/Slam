// Reads pictures of papers the way the app does, from Node: a real browser opens the app (served from this folder,
// no network) and puts each file through the app's own steps (readInPage below). Nothing is saved anywhere.
// Run: node tools/e2e/read_picture.cjs stub.png [more.jpg ...] [--kind stub]     prints one JSON line for each file
// Use: const { readPictures } = require('./read_picture.cjs');
//      const out = await readPictures(['stub.png'], { kind: 'stub' });
//      out[0] = { file, refused, why, tip, kind, values: [{ k, label, v, sure, mark, check }], ms }
//        refused  null, or why the picture was not read: small, dark, glare, blurry, cut, notdoc (error: it broke)
//        sure     how surely the value was read, 0 to 100; mark is 'clear' (80 and up) or 'faint'
//        check    the reasons the row is "Check this one" (an empty list: it is not)
const fs = require('fs');
const path = require('path');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const { serve, launch, ROOT } = require('./local.cjs');
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };

// What runs in the page: the picture goes through the app's own steps (look: checked, turned straight, read;
// linesFrom and valuesFrom: the lines, the field readers, the number checks). stamp: the v of app/version.json.
async function readInPage({ b64, type, name, kind, stamp }) {
  const at = f => import(`${location.origin}/app/js/${f}?v=${stamp}`);
  const [{ look, rest }, { linesFrom, valuesFrom }, { kindOf, readDoc, FIELDS }, { REFUSE }] =
    await Promise.all(['screens/docs-photo.js', 'math/photoread.js', 'math/docread.js', 'math/photocheck.js'].map(at));
  const start = performance.now(), ms = () => Math.round(performance.now() - start);
  try {
    const got = await look(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], name, { type }));
    if (got.refused) return { refused: got.refused, ...REFUSE[got.refused], kind, values: [], ms: ms() };
    const lines = linesFrom(got.words), texts = lines.map(l => l.text);
    const as = kind ?? kindOf(texts) ?? Object.keys(FIELDS).map(k => [k, readDoc(texts, k).length]).sort((a, b) => b[1] - a[1])[0][0];
    const values = valuesFrom(lines, as).map(({ k, label, v, sure, mark, check }) => ({ k, label, v, sure, mark, check }));
    return { refused: null, kind: as, values, ms: ms() };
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
    const type = TYPES[path.extname(file).slice(1).toLowerCase()] || 'image/png';
    const b64 = fs.readFileSync(file).toString('base64');
    out.push({ file, ...(await page.evaluate(readInPage, { b64, type, name: path.basename(file), kind, stamp: stampOf() })) });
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
