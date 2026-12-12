// Opens every page of the site with its content security policy in force and lists anything the policy refuses.
// A refusal is either an attack that was stopped (none is expected here) or something the page needs that the
// policy forgot, which would be a broken feature on the live site. So this must print "nothing refused".
// Run: node tools/e2e/csp.cjs            every page of the older app, the game's pages (with taps), the SLAM app
//      node tools/e2e/csp.cjs game       one part: web, game or app
// Other hosts are not reached from here: the fonts and the database are cut off after the policy has had its say,
// and the chart library is served from node_modules in place of the CDN.
const fs = require('fs');
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');

(async () => {
  const only = process.argv[2];
  const { pages } = await import('../csp.mjs');
  const base = await local.serve();
  const browser = await chromium.launch();
  const refused = [], errors = [];
  let n = 0;
  for (const [file, kind] of pages().filter(p => !only || p[1] === only)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route('**/*', route => {
      const u = route.request().url();
      if (u.startsWith(base)) return route.continue();
      if (/cdnjs\.cloudflare\.com.*echarts/.test(u) && fs.existsSync(local.ECHARTS)) return route.fulfill({ path: local.ECHARTS, contentType: 'application/javascript' });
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
      const taps = kind === 'game' ? 60 : kind === 'app' ? 25 : file === 'index.html' ? 40 : 6;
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
  unique.slice(0, 60).forEach(r => console.log('  ' + r));
  errors.slice(0, 20).forEach(r => console.log('  error: ' + r));
  process.exit(unique.length || errors.length ? 1 : 0);
})();
