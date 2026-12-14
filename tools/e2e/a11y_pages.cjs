// The accessibility rules (axe-core, WCAG 2.2 A and AA) on every page of the site as it opens, at phone width.
// The SLAM app and the game have deeper tours that also tap through their screens:
//   SHOTS_AXE=<file> node tools/e2e/app_shots.cjs <folder>          every screen of the SLAM app
//   node tools/game_walk/shots.cjs --dir game --out <folder> --axe <file>   every tab and menu sheet of the game
// This one covers the rest: the 87 pages of the older app and the game's side pages.
// Run: node tools/e2e/a11y_pages.cjs [file.json]     prints each rule that is broken; exit 1 when any is
const fs = require('fs');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

(async () => {
  const { pages } = await import('../csp.mjs');
  const base = await local.serve();
  const browser = await local.launch(chromium);
  const found = new Map();
  let n = 0;
  for (const [file] of pages().filter(p => !/^app[\\/]/.test(p[0]) && !/^game[\\/]index\.html$/.test(p[0].split('\\').join('/')))) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    // The chart library, from node_modules in place of its CDN (a route added later is asked first).
    await ctx.route(/cdnjs\.cloudflare\.com.*echarts/, r => (fs.existsSync(local.ECHARTS) ? r.fulfill({ path: local.ECHARTS, contentType: 'application/javascript' }) : r.abort()));
    const page = await ctx.newPage();
    try {
      await page.goto(`${base}/${file.split('\\').join('/')}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(600);
      await page.evaluate(AXE); // by evaluate: as a script tag the page's own policy would refuse it
      const got = await page.evaluate(async () => {
        const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
        return res.violations.flatMap(v => v.nodes.map(x => ({ id: v.id, impact: v.impact, target: x.target.join(' '), html: x.html.slice(0, 140), why: ((x.any[0] || x.all[0] || x.none[0] || {}).message || '').slice(0, 170) })));
      });
      for (const g of got) {
        const k = `${g.id} | ${g.target}`, at = found.get(k) || { ...g, pages: [], n: 0 };
        if (at.pages.length < 6) at.pages.push(file);
        at.n++;
        found.set(k, at);
      }
      n++;
    } catch (e) {
      found.set(`open | ${file}`, { id: 'the page did not open', impact: 'tool', target: file, html: '', why: String(e.message).split('\n')[0].slice(0, 120), pages: [file], n: 1 });
    }
    await ctx.close();
  }
  await browser.close();
  const list = [...found.values()].sort((a, b) => b.n - a.n), by = {};
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(list, null, 1));
  list.forEach(v => (by[`${v.impact} ${v.id}`] = (by[`${v.impact} ${v.id}`] || 0) + v.n));
  console.log(`${n} pages opened. ${list.length ? `${list.length} element(s) break a rule:` : 'No rule is broken on any page.'}`);
  Object.entries(by).forEach(([k, c]) => console.log(`  ${k}: ${c} time(s)`));
  process.exit(list.length ? 1 : 0);
})();
