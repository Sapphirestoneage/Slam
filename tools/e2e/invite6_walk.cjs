// SPDX-License-Identifier: AGPL-3.0-only
// SLAM-INVITE-6: three screens at 390 wide. The app's sign-in (Email me a link is a bordered button, the helper words,
// an empty address is asked for before anything is sent), the weekly tip box on the home page (a bad address is
// turned away on the page; nothing is sent from this walk), and the admin page in practice mode (the one Tips line).
// Fails on a console error or a page wider than the screen. Serves the repository itself (local.cjs).
const { chromium } = require('playwright');
const local = require('./local.cjs');
(async () => {
  const BASE = await local.base(8796), browser = await local.launch(chromium), bad = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
  await ctx.route(/supabase\.co/, r => r.abort()); // nothing from this walk reaches the live project
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) bad.push(`console: ${m.text()}`); });
  page.on('pageerror', e => bad.push(`page error: ${e}`));
  const wide = async name => { const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (sw > iw + 1) bad.push(`${name}: ${sw} wide on a ${iw} screen`); };
  // 1. the app's sign-in
  await page.goto(`${BASE}/app/#/signin`, { waitUntil: 'load' }); await page.waitForSelector('#emaillink', { timeout: 8000 });
  const b = await page.evaluate(() => { const el = document.querySelector('#emaillink'), s = getComputedStyle(el), r = el.getBoundingClientRect(); return { tag: el.tagName, border: parseFloat(s.borderTopWidth), style: s.borderTopStyle, h: r.height, words: el.textContent.trim() }; });
  if (b.tag !== 'BUTTON' || b.words !== 'Email me a link' || b.border < 2 || b.style === 'none' || b.h < 44) bad.push(`app sign-in: Email me a link is not a bordered button of 44px (${JSON.stringify(b)})`);
  if (!(await page.innerText('#appsignin')).includes("Use your password, or get a sign-in link by email. The app keeps its own sign-in, separate from the website's.")) bad.push('app sign-in: the helper words are not the ones asked for');
  if (!(await page.locator('input[type=password]').count()) || !(await page.locator('button', { hasText: 'Continue' }).count())) bad.push('app sign-in: password sign-in is gone');
  await page.click('#emaillink'); await page.waitForTimeout(300);
  if (!/Type your email first/.test(await page.innerText('.msg'))) bad.push('app sign-in: an empty address was not asked for');
  await wide('app sign-in'); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/invite6_signin.png`, fullPage: true });
  // 2. the weekly tip box
  await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.waitForSelector('[data-tip] input', { timeout: 8000 });
  await page.fill('[data-tip] input', 'not an address'); await page.click('[data-tip-go]'); await page.waitForTimeout(200);
  if (!(await page.innerText('[data-tip-say]')).trim()) bad.push('tip box: a bad address got no words back');
  await wide('home, the tip box'); if (process.env.SHOTS) await page.locator('[data-tip]').screenshot({ path: `${process.env.SHOTS}/invite6_tip.png` });
  // 3. the admin page, practice mode
  await page.goto(`${BASE}/account.html?practice#me`, { waitUntil: 'load' }); await page.waitForSelector('#signin');
  await page.check('#adult'); await page.fill('#email', 'admin@example.com'); await page.click('#signin button:has-text("Email me a link")'); await page.waitForSelector('#code'); await page.fill('#code', '123456'); await page.click('#signin button:has-text("Sign in")');
  await page.waitForTimeout(600);
  await page.goto(`${BASE}/admin.html`, { waitUntil: 'load' }); await page.waitForSelector('#tipcounts', { timeout: 8000 }).catch(() => bad.push('admin: no Tips line'));
  const line = await page.innerText('#tipcounts').catch(() => '');
  if (line.trim() !== 'Tips: 2 waiting, 1 confirmed') bad.push(`admin: the Tips line reads "${line}"`);
  if (/@/.test(line)) bad.push('admin: the Tips line holds an address');
  await wide('admin'); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/invite6_admin.png` });
  await browser.close();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  console.log('SLAM-INVITE-6 at 390: the app sign-in, the tip box and the admin line are as asked. Nothing wide, no console errors.'); process.exit(0);
})();
