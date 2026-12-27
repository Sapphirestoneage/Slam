// Opens every page of the site with its content security policy in force and lists anything the policy refuses.
// A refusal is either an attack that was stopped (none is expected here) or something the page needs that the
// policy forgot, which would be a broken feature on the live site. So this must print "nothing refused".
// Run: node tools/e2e/csp.cjs            every page of the older app, the game's pages (with taps), the SLAM app
//      node tools/e2e/csp.cjs game       one part: web, game or app
// Other hosts are not reached from here: the fonts and the database are cut off after the policy has had its say,
// and the chart library and the spreadsheet library are served from node_modules in place of their CDNs.
const fs = require('fs');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
const EXCELJS = require('path').join(__dirname, '../../node_modules/exceljs/dist/exceljs.min.js');

(async () => {
  const only = process.argv[2];
  const { pages } = await import('../csp.mjs');
  const base = await local.serve();
  const browser = await require('./local.cjs').launch(chromium);
  const refused = [], errors = [];
  let n = 0, sheet = false, addon = false, picture = false;
  for (const [file, kind] of pages().filter(p => !only || p[1] === only)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(base)) return route.continue();
      if (/cdnjs\.cloudflare\.com.*echarts/.test(u) && fs.existsSync(local.ECHARTS)) return route.fulfill({ path: local.ECHARTS, contentType: 'application/javascript' });
      if (/cdn\.jsdelivr\.net\/npm\/exceljs@/.test(u) && fs.existsSync(EXCELJS)) return route.fulfill({ path: EXCELJS, contentType: 'application/javascript' });
      return route.abort();
    });
    const page = await ctx.newPage();
    await page.exposeFunction('__refused', (what, by, sample) => refused.push(`${file}: ${by} refused ${what}${sample ? ` "${sample.slice(0, 60)}"` : ''}`));
    await page.addInitScript(() => document.addEventListener('securitypolicyviolation', e => window.__refused(e.blockedURI || 'inline', e.violatedDirective, (e.sample || '') + ' @ ' + (e.sourceFile || '').split('/').slice(-2).join('/').split('?')[0] + ':' + e.lineNumber)));
    page.on('pageerror', e => { if (/Content Security|EvalError|unsafe-eval/.test(e.message)) errors.push(`${file}: ${e.message.slice(0, 120)}`); });
    try {
      await page.goto(`${base}/${file.split('\\').join('/')}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(kind === 'web' ? 700 : 1500);
      // A few taps, so parts that load on a tap (a sheet, a chart, a file reader) are tried too.
      const taps = kind === 'game' ? 60 : kind === 'app' ? 25 : file === 'planner.html' ? 40 : 6;
      for (let i = 0; i < taps; i++) {
        const did = await page.evaluate(k => {
          const all = [...document.querySelectorAll('button, [data-a], [role="button"], summary, a[href^="#"]')].filter(el => el.checkVisibility && el.checkVisibility() && !/sign out|delete|remove|start over|reset/i.test(el.textContent));
          if (!all.length) return false;
          all[(k * 7919) % all.length].click();
          return true;
        }, i + 1).catch(() => false);
        if (!did) break;
        await page.waitForTimeout(kind === 'web' ? 60 : 120);
      }
      // The spreadsheet library comes from another site the first time a spreadsheet is made or read. No tap above
      // is sure to reach it, so it is tried here by name: load it, write a workbook, read it back.
      if (file === 'planner.html') {
        const cell = await page.evaluate(async () => {
          const { loadExcelJS } = await import(location.origin + '/js/sheet/load.js');
          const X = await loadExcelJS();
          const made = new X.Workbook();
          made.addWorksheet('a').getCell('A1').value = 123;
          const read = new X.Workbook();
          await read.xlsx.load(await made.xlsx.writeBuffer());
          return read.getWorksheet('a').getCell('A1').value;
        }).catch(e => String(e.message).slice(0, 120));
        if (cell !== 123) errors.push(`${file}: the spreadsheet library did not run under the policy (${cell})`);
        else sheet = true;
      }
      // The SLAM app reads a picture of a paper with a compiled reader in a worker (vendor/read). No tap above is
      // sure to choose a picture, so a made-up pay stub is drawn here and read: the policy must let all of it run.
      if (file.split('\\').join('/') === 'app/index.html') {
        const { readInPage, stampOf } = require('./read_picture.cjs');
        const b64 = await page.evaluate(() => {
          const c = Object.assign(document.createElement('canvas'), { width: 900, height: 500 }), g = c.getContext('2d');
          g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 500); g.fillStyle = '#111'; g.font = '26px Arial';
          ['Earnings Statement  Maple Lane Bakery', 'Gross Pay  2,500.00', 'Federal Income Tax  250.00', 'Social Security  155.00', 'Medicare  36.25', 'Net Pay  2,058.75']
            .forEach((line, i) => g.fillText(line, 50, 70 + i * 70));
          return c.toDataURL('image/png').split(',')[1];
        });
        const got = await page.evaluate(readInPage, { pages: [{ b64, type: 'image/png', name: 'stub.png' }], kind: 'stub', stamp: stampOf() }).catch(e => ({ why: String(e.message).slice(0, 120), values: [] }));
        const net = got.values.find(x => x.k === 'net')?.v ?? got.refused ?? got.why;
        if (net !== 2058.75) errors.push(`${file}: the picture reader did not run under the policy (${net})`);
        else picture = true;
      }
      // The game opens a sealed add-on and runs its text (game/account/addon.js: adRun). No add-on is here, so the
      // loader is tried with two lines of its own: one that runs, one that stops with an error.
      if (file.split('\\').join('/') === 'game/index.html') {
        const got = await page.evaluate(async () => {
          if (typeof adRun !== 'function') return 'adRun is not on the page';
          const ran = await adRun('function __probeOfTheWalk() { return 7; } window.__probeSeen = (window.__probeSeen || 0) + 1;');
          const stopped = await adRun('throw new Error("the probe of the walk stops here")');
          const ok = ran === true && stopped === false && typeof __probeOfTheWalk === 'function' && __probeOfTheWalk() === 7 && window.__probeSeen === 1;
          return ok ? 'ok' : JSON.stringify({ ran, stopped, seen: window.__probeSeen });
        }).catch(e => String(e.message).slice(0, 120));
        if (got !== 'ok') errors.push(`${file}: the add-on loader did not run under the policy (${got})`);
        else addon = true;
      }
      n++;
    } catch (e) {
      errors.push(`${file}: ${String(e.message).split('\n')[0].slice(0, 120)}`);
    }
    await ctx.close();
  }
  await browser.close();
  // Known and harmless: the retirement engine's bundled checker (zod) asks once whether it may build code from
  // text, is told no, and takes its slower path. Nothing is broken by the refusal.
  const known = r => /script-src refused eval .*vendor\/retire-engine\.js/.test(r);
  const unique = [...new Set(refused)].filter(r => !known(r));
  console.log(`${n} pages opened. ${unique.length ? `The policy refused ${unique.length} thing(s):` : 'The policy refused nothing.'}`);
  if (sheet) console.log('The spreadsheet library loaded, wrote a workbook and read it back.');
  if (picture) console.log('The picture reader ran in its worker and read a made-up pay stub.');
  if (addon) console.log('The add-on loader ran a text as a file of the tab, and answered no for a text that stops.');
  unique.slice(0, 60).forEach(r => console.log('  ' + r));
  errors.slice(0, 20).forEach(r => console.log('  error: ' + r));
  process.exit(unique.length || errors.length ? 1 : 0);
})();
