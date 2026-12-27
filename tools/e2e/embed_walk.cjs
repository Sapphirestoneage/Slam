// The website block (tools/ghl/tools-page.html) on a page of another address, as on GoHighLevel. Every tile opens its
// tool; the frame fits it; a slider moves the answer; numbers are there next time; the game plays to the end; the
// picture is made with amounts hidden. Run: node tools/e2e/embed_walk.cjs   Env: WALK_OUT (a folder for pictures)
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const OUT = process.env.WALK_OUT || null;
(async () => {
  const BASE = (await local.base(8621)).replace(/\/$/, ''), bad = [];
  const block = fs.readFileSync(path.join(__dirname, '../ghl/tools-page.html'), 'utf8').replace(/var HOME = '[^']+'/, `var HOME = '${new URL(BASE).origin}'`);
  const host = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(`<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>Host</title></head><body style="margin:0">${block}</body></html>`); });
  await new Promise(r => host.listen(0, '127.0.0.1', r));
  const at = `http://127.0.0.1:${host.address().port}/tools`, browser = await local.launch(chromium), ids = [...block.matchAll(/data-p="([a-z0-9-]+)"/g)].map(m => m[1]);
  for (const width of [360, 390, 1280, 1440]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, acceptDownloads: true }), page = await ctx.newPage(), say = m => bad.push(`${width} ${m}`);
    page.on('pageerror', e => say(e.message)); await page.goto(at);
    if (OUT) await page.screenshot({ path: `${OUT}/${width}-all.png`, fullPage: true });
    for (const id of ids) {
      await page.click(`[data-p="${id}"]`);
      const f = page.frameLocator('#slamt-frame'); await f.locator(`html[data-viz="${id}"] #vz-chart svg`).waitFor();
      const big = () => f.locator('#vz-big').textContent(), was = await big();
      if (id === 'market') {
        for (let i = 0; i < 20; i++) await f.getByRole('button', { name: i % 3 ? 'Stay in' : 'Sit out', exact: true }).click();
        await f.getByText('Play again').waitFor(); if (!/of 1 game/.test(await f.locator('.vz-note').first().locator('xpath=ancestor::main').textContent())) say('market: no record');
      } else {
        for (const r of await f.locator('input[type=range]').all()) { await r.focus(); for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowRight'); }
        await page.waitForTimeout(150); if (await big() === was) say(`${id}: the answer did not move`);
      }
      await page.waitForTimeout(200);
      const S = await page.frames().find(x => x.url().includes(`/charts/${id}`)).evaluate(() => ({ main: document.getElementById('main').getBoundingClientRect().height, inner: innerHeight, wide: document.documentElement.scrollWidth - innerWidth, text: document.body.innerText, bar: document.querySelector('.si-top').offsetHeight }));
      if (Math.abs(S.inner - S.main) > 3) say(`${id}: frame ${S.inner}, tool ${S.main}`); if (S.wide > 0) say(`${id}: too wide`); if (S.bar) say(`${id}: a bar shows`); if (/NaN|undefined|Infinity/.test(S.text)) say(`${id}: a broken number`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) say(`${id}: sideways scroll`);
      const [d] = await Promise.all([page.waitForEvent('download'), f.getByText('Share the picture').click()]); if (OUT) await d.saveAs(`${OUT}/${width}-${id}-share.png`);
      if (OUT) await page.screenshot({ path: `${OUT}/${width}-${id}.png`, fullPage: true });
      // The far ends of every slider at once: nothing breaks.
      if (id !== 'market') for (const key of ['Home', 'End']) { for (const r of await f.locator('input[type=range]').all()) { await r.focus(); await page.keyboard.press(key); } await page.waitForTimeout(120); if (/NaN|undefined|Infinity/.test(await f.locator('main').innerText())) say(`${id}: breaks at ${key}`); }
      const kept = await big(); await page.click('#slamt-back'); await page.click(`[data-p="${id}"]`); await f.locator('#vz-chart svg').waitFor(); await page.waitForTimeout(150);
      if (id !== 'market' && await big() !== kept) say(`${id}: numbers not kept`); await page.click('#slamt-back');
    }
    await page.click('[data-p="grow"]'); const f = page.frameLocator('#slamt-frame'); await f.locator('#nexttool').click(); await f.locator('html[data-viz="wait"] #vz-chart svg').waitFor(); await page.waitForTimeout(300);
    if (!page.url().endsWith('#wait')) say('Next did not move the address'); await page.click('#slamt-back'); if (!await page.locator('#slamt-all').isVisible()) say('no way back'); await ctx.close();
  }
  await browser.close(); host.close(); console.log(bad.length ? `${bad.length} problems:\n${bad.join('\n')}` : 'All good'); process.exit(bad.length ? 1 : 0);
})();
