// SPDX-License-Identifier: AGPL-3.0-only
// NEXTQ-1: walks the six tools that carry "The next question" and "Stack it", then My stack, at 390, 1280 and 1440 wide.
// For each tool: fill the boxes from a link, open every rung, tap Stack it. Then stack.html with three pieces: move
// one, remove none. It counts the taps from a tool's answer to a three-piece stack, and fails on a console error, a
// page wider than the screen, or a rung with no number. Serves the repository itself (local.cjs): no set-up, no network.
const { chromium } = require('playwright');
const local = require('./local.cjs');
const TOOLS = [['rent-or-buy.html', { price: 400000, rent: 2000, stay: 7, downPct: 20 }, 5], ['credit-card-payoff.html', { balance: 5000, apr: 0.22, payment: 200 }, 6], ['how-much-car.html', { grossMonthly: 6500, price: 25000, apr: 0.07, carInsurance: 160, running: 150 }, 5],
  ['emergency-fund-size.html', { age: 35, spending: 4500, cash: 5000 }, 3], ['pay-off-debt-or-invest.html', { apr: 0.07, match: 'all', extra: 200 }, 3], ['raise-or-bonus.html', { kind: 'raise', amount: 400, step: 'fund' }, 4]];
const pack = v => Buffer.from(JSON.stringify(v)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
(async () => {
  const BASE = await local.base(8793), browser = await local.launch(chromium), bad = [];
  for (const width of [390, 1280, 1440]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 } }), page = await ctx.newPage(); let taps = 0;
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(`${width} console: ${m.text()}`); });
    page.on('pageerror', e => bad.push(`${width} page error: ${e}`));
    const wide = async name => { const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (sw > iw + 1) bad.push(`${width} ${name}: ${sw} wide on a ${iw} screen`); };
    for (const [file, values, rungs] of TOOLS) {
      await page.goto(`${BASE}/${file}?v=${pack(values)}`, { waitUntil: 'load' }); await page.waitForSelector('#ladder', { timeout: 8000 }).catch(() => bad.push(`${width} ${file}: no ladder`));
      const n = await page.locator('#ladder details.st-rung').count(); if (n !== rungs) bad.push(`${width} ${file}: ${n} rungs, expected ${rungs}`);
      for (let i = 0; i < n; i++) { const r = page.locator('#ladder details.st-rung').nth(i); if (!(await r.locator('.st-rnum').innerText()).trim()) bad.push(`${width} ${file}: rung ${i + 1} has no number`); await r.locator('summary').click(); if (!(await r.locator('ol.st-math li').count())) bad.push(`${width} ${file}: rung ${i + 1} has no math`); }
      await wide(file);
      if (TOOLS.findIndex(t => t[0] === file) >= 3) { await page.locator('#stackit button', { hasText: 'Stack it' }).click(); taps++; await page.waitForSelector('#seestack'); await page.waitForTimeout(500); await wide(`${file} stacked`); }
    }
    await page.locator('#seestack').click(); taps++; // the last piece's own See my stack
    await page.waitForSelector('#timeline .sk-pieces li', { timeout: 8000 }).catch(() => bad.push(`${width} stack.html: no pieces`));
    const pieces = await page.locator('#timeline .sk-pieces li').count(); if (pieces !== 3) bad.push(`${width} stack.html: ${pieces} pieces, expected 3`);
    for (const id of ['#totals', '#checks', '#timeline', '#pairs']) if (!(await page.locator(id).count())) bad.push(`${width} stack.html: ${id} is missing`);
    await wide('stack.html');
    const first = await page.locator('#timeline .sk-pieces li').first().innerText();
    await page.locator('#timeline .sk-pieces li').first().getByRole('button', { name: /down/i }).click(); await page.waitForTimeout(300);
    if ((await page.locator('#timeline .sk-pieces li').first().innerText()) === first) bad.push(`${width} stack.html: moving a piece down did not reorder`);
    await wide('stack.html after a move'); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/nextq_stack_${width}.png`, fullPage: true });
    console.log(`${width} wide: six tools and My stack walked. Taps from the first answer to a three-piece stack: ${taps} (Stack it on three tools, then See my stack).`);
    await ctx.close();
  }
  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log('The next question and My stack: nothing wide, no console errors.'); process.exit(0);
})();
