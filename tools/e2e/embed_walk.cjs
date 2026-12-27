// The website block (tools/ghl/tools-page.html) on a page of another address, as on GoHighLevel: every tool loads in
// the frame with no bars, fits with no scroll of its own, takes taps, and shows an answer. Run: node tools/e2e/embed_walk.cjs
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const OUT = process.env.WALK_OUT || null;
(async () => {
  const BASE = (await local.base(8621)).replace(/\/$/, ''), bad = [];
  const block = fs.readFileSync(path.join(__dirname, '../ghl/tools-page.html'), 'utf8').replace("var HOME = 'https://play.stresslessaboutmoney.com'", `var HOME = '${new URL(BASE).origin}'`);
  const host = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(`<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>Host</title></head><body style="margin:0">${block}</body></html>`); });
  await new Promise(r => host.listen(0, '127.0.0.1', r));
  const at = `http://127.0.0.1:${host.address().port}/tools`;
  const browser = await local.launch(chromium), pages = [...block.matchAll(/data-p="([a-z0-9-]+)"/g)].map(m => m[1]);
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on('pageerror', e => bad.push(`${width}: ${e.message}`));
    for (const p of pages) {
      await page.goto('about:blank'); await page.goto(`${at}#${p}`);
      const f = page.frameLocator('#slamt-frame'), say = m => bad.push(`${width} ${p}: ${m}`);
      const guide = p === 'on-track-to-retire'; // a guide of its own, with no chips under boxes
      await f.locator(guide ? 'main button' : '.st-chips .st-chip').first().waitFor({ timeout: 15000 });
      for (let i = 0, n = await f.locator('.st-field').count(); i < n; i++) { const c = f.locator('.st-field').nth(i).locator('.st-chip'); const k = await c.count(); if (k && await c.nth(Math.min(2, k - 1)).isVisible()) await c.nth(Math.min(2, k - 1)).click(); }
      await page.waitForTimeout(400);
      const fr = page.frames().find(x => x.url().includes(`${p}.html`));
      const S = await fr.evaluate(() => ({ bars: ['.si-top', '.si-strip', '.si-foot'].filter(s => document.querySelector(s)?.offsetHeight), main: document.getElementById('main').getBoundingClientRect().height, wide: document.documentElement.scrollWidth - innerWidth, inner: innerHeight, answer: document.getElementById('answer')?.textContent.slice(0, 90) }));
      if (S.bars.length) say(`bars show: ${S.bars}`);
      if (Math.abs(S.inner - S.main) > 3) say(`frame ${S.inner}, tool ${S.main}`);
      if (S.wide > 0) say(`${S.wide}px too wide`);
      if (!guide && (!S.answer || /shows here/.test(S.answer))) say(`no answer: ${S.answer}`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) say('the page scrolls sideways');
      if (OUT) { await page.screenshot({ path: `${OUT}/${width}-${p}.png`, fullPage: true }); }
      console.log(width, p, '|', S.answer);
    }
    // Next stays in the frame and the list follows; a typed number leaves no other chip lit; Save opens a tab.
    await page.goto('about:blank'); await page.goto(`${at}#credit-card-payoff`);
    const f = page.frameLocator('#slamt-frame');
    await f.locator('.st-chip', { hasText: '$5,000' }).click(); await f.locator('input').first().click(); await f.locator('input').first().fill('7300');
    if (await f.locator('.st-field').first().locator('[aria-pressed="true"]').count()) bad.push(`${width}: a chip stays lit after typing`);
    await f.locator('#nexttool').click(); await f.locator('h1', { hasText: 'emergency fund' }).waitFor();
    await page.waitForTimeout(500);
    if (await page.locator('#slamt-pick').inputValue() !== 'emergency-fund-size') bad.push(`${width}: the list did not follow Next`);
    const [tab] = await Promise.all([page.waitForEvent('popup'), f.locator('a', { hasText: 'Browse all tools' }).click()]);
    if (!tab.url().includes('library') && tab.url() !== 'about:blank') bad.push(`${width}: Browse opened ${tab.url()}`);
    await tab.close(); await page.close();
  }
  await browser.close(); host.close();
  console.log(bad.length ? `\n${bad.length} problems:\n${bad.join('\n')}` : '\nAll good');
  process.exit(bad.length ? 1 : 0);
})();
