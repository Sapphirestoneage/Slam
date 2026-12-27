// A screen of SLAM the Game, opened in a real browser (Chromium through Playwright) and saved as pictures at 390, 1280 and
// 1440 wide. For looking at a new screen while it is built. Nothing reaches the live database: a stand-in answers
// in place of the sign-in library (one signed-in person, an empty database).
// Use: node tools/game_shot.cjs <out folder> <action> [value] [more: action:value ...]
//   node tools/game_shot.cjs /tmp/shots firedash            opens ACT.firedash, saves firedash-390.png and -1280.png
//   node tools/game_shot.cjs /tmp/shots firedash recap fxtab:report     then taps fxtab with "report", saves again
//   a step that starts with js: runs that script in the page (to fill a screen with sample answers), then draws the sheet
//   a step that starts with file: gives that file to the file button on the screen (file:/tmp/stub.pdf)
//   a step that starts with see: brings that part of the sheet into view and saves a picture (see:[data-fid="fx:own"])
//   the step pdf prints the open sheet the way its print button does (Letter paper), and says how many pages;
//   menupdf prints it from the browser's own menu, with no tap on the button
// The person on screen is a made-up one (Kai, 30). Prints the page errors, and how far the page runs off the side.
const fs = require('fs');
const path = require('path');
const { base, launch } = require('./e2e/local.cjs');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const [out, act, val, ...more] = process.argv.slice(2);
if (!out || !act) { console.error('Use: node tools/game_shot.cjs <out folder> <action> [value] [action:value ...]'); process.exit(2); }
const STUB = `(function () {
  const chain = () => { const p = Promise.resolve({ data: [], error: null }); const o = new Proxy(function () {}, {
    get: (t, k) => (k === 'then' ? p.then.bind(p) : k === 'catch' ? p.catch.bind(p) : () => o), apply: () => o }); return o; };
  const session = { user: { id: 'user-1', email: 'kai@example.com' } };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: () => {}, signOut: async () => ({}) },
    from: () => chain(), rpc: () => chain() }) };
})();`;
(async () => {
  const BASE = await base(8801), browser = await launch(chromium, {});
  fs.mkdirSync(out, { recursive: true });
  let bad = 0;
  for (const w of [390, 1280, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 800 }, serviceWorkers: 'block' });
    await ctx.route(/vendor\/supabase\.js/, r => r.fulfill({ contentType: 'application/javascript', body: STUB }));
    await ctx.addInitScript(() => localStorage.setItem('slam_first_user-1', '1'));
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(BASE + '/game/', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof ACT !== 'undefined' && typeof CLOUD !== 'undefined' && CLOUD.st !== 'connecting');
    await page.evaluate(() => {
      if (SH) closeSheet();
      G.demo = false;
      G.chars = [Object.assign(newChar(), { name: 'Kai', led: true, placed: true, age: 30, ret: 60, take: 4200, spend: 3600, inv: 20000, debt: 9000,
        spends: [{ k: 'Home', amt: 1800, s: true }, { k: 'Food', amt: 700, s: true }, { k: 'Fun', amt: 400, s: true }, { k: 'Other', amt: 700, s: true }],
        cashes: [{ k: 'Checking', amt: 5400, s: true }], debts: [{ k: 'Credit card', amt: 9000, apr: 24, min: 220, s: true }] })];
      G.active = 0;
      save();
      go('home');
    });
    const steps = [[act, val]].concat(more.map(m => m.split(':')));
    for (let i = 0; i < steps.length; i++) {
      const [a, v] = steps[i];
      if (a === 'pdf' || a === 'menupdf') {
        // the open sheet as the print button sends it: print media, Letter paper, saved as a PDF and as a picture.
        // menupdf: the browser's own print menu, with no tap on the button
        await page.evaluate(tap => { window.print = () => {}; if (tap) ACT.summaryprint(); }, a === 'pdf');
        await page.emulateMedia({ media: 'print' });
        const file = path.join(out, `${a === 'pdf' ? 'print' : 'menuprint'}-${w}.pdf`);
        await page.pdf({ path: file, format: 'Letter', printBackground: true });
        await page.screenshot({ path: path.join(out, `print-${w}-full.png`), fullPage: true });
        const pages = (fs.readFileSync(file, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        console.log(`print-${w}: ${pages} Letter pages, ${file}`);
        await page.emulateMedia({ media: 'screen' });
        continue;
      }
      if (a === 'see') {
        // bring one part of the open sheet into view (see:[data-fid="cr:sidediff"]), then the picture
        await page.evaluate(sel => { const e = document.querySelector(sel); if (e) e.scrollIntoView({ block: 'center' }); }, steps[i].slice(1).join(':'));
        await page.waitForTimeout(900);
        await page.screenshot({ path: path.join(out, `see${i}-${w}.png`) });
        console.log(`see${i}-${w}: saved`);
        continue;
      }
      if (a === 'file') await page.setInputFiles('input[type=file]', steps[i].slice(1).join(':'));
      else if (a === 'js') await page.evaluate(code => { new Function(code)(); drawSheet(); }, steps[i].slice(1).join(':'));
      else await page.evaluate(([a, v]) => ACT[a]({ dataset: { v: v || '' } }), [a, v]);
      await page.waitForTimeout(500);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 0) bad++;
      const name = `${steps.slice(0, i + 1).map(s => (s[0] === 'js' ? 'filled' : s[0] === 'file' ? 'file' : s.filter(Boolean).join('-'))).join('_')}-${w}`;
      await page.screenshot({ path: path.join(out, name + '.png') });
      await page.screenshot({ path: path.join(out, name + '-full.png'), fullPage: true });
      console.log(`${name}: runs off the side by ${Math.max(0, over)}px`);
    }
    if (errs.length) { bad++; console.log('page errors:', errs.slice(0, 5)); }
    await ctx.close();
  }
  await browser.close();
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
