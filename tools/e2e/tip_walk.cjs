// The weekly tip screen of the admin page (admin.html, SLAM-INVITE-3), on a phone 390 wide: the admin signs in (practice
// mode, so nothing leaves the browser), opens the screen, edits the next tip, moves two tips, adds one, removes one,
// and sees the send button switched off with its reason. No console error, nothing wider than the screen.
// Run: node tools/e2e/tip_walk.cjs   (serves the repository itself)   Env: WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const fs = require('fs'), path = require('path');
const local = require('./local.cjs');
const OUT = process.env.WALK_OUT || null, WIDTH = Number(process.env.WALK_WIDTH || 390);

(async () => {
  const BASE = await local.base(8771), browser = await local.launch(chromium), fails = [];
  const ok = (yes, what) => { console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}`); if (!yes) fails.push(what); };
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 800 }, deviceScaleFactor: OUT ? 2 : 1 }), page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/funnel_events|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  page.on('dialog', d => d.accept());
  const shot = async name => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await (await page.$('#tips')).screenshot({ path: path.join(OUT, `${name}.png`) }); } };
  const titles = () => page.$$eval('#tipqueue .ad-tip summary', a => a.map(s => s.textContent));
  const note = () => page.textContent('#tipnote').catch(() => '');

  await page.goto(`${BASE}/account.html?practice#me`, { waitUntil: 'load' }); await page.waitForSelector('#signin');
  await page.check('#adult'); await page.fill('#email', 'admin@example.com'); await page.click('#signin button:has-text("Email me a link")');
  await page.waitForSelector('#code'); await page.fill('#code', '123456'); await page.click('#signin button:has-text("Sign in")'); await page.waitForSelector('#next', { timeout: 8000 });
  await page.goto(`${BASE}/admin.html`, { waitUntil: 'load' }); await page.waitForSelector('#tips #nexttip', { timeout: 8000 });
  await page.locator('#tips').scrollIntoViewIfNeeded();

  ok(/Next tip/.test(await page.textContent('#nexttip')) && (await page.inputValue('#nexttitle')) === 'Write down one number', 'the screen opens on "Next tip", its title in a box');
  ok((await page.inputValue('#nextbody')).startsWith('Anxiety lives in the unknown.'), 'and its words in a box under it');
  const border = await page.$eval('#nexttitle', e => parseFloat(getComputedStyle(e).borderTopWidth)); ok(border >= 1, 'the boxes have a border you can see');
  const send = page.locator('#sendtip');
  ok((await send.textContent()) === 'Sending turns on when email is set up' && await send.isDisabled() && await send.isVisible(), 'the send button is there, switched off, and says "Sending turns on when email is set up"');
  // On a phone the button spans the screen. On a wide screen the page is a column, so it spans the "Next tip" card.
  const box = await send.boundingBox(), card = await page.locator('#nexttip').boundingBox();
  ok(box.height >= 44 && box.width > (WIDTH <= 600 ? WIDTH : card.width) * 0.7, 'it is one big button');
  ok((await titles()).join('|') === 'Know where it goes|Name your cushion', 'under it, the queue: each tip folded to its title');
  await shot('tips-1-next-tip');
  // The same question, asked of the function that is deployed today (with the site's public key): email is not set up.
  try {
    const key = fs.readFileSync(path.join(__dirname, '../../app/js/auth.js'), 'utf8').match(/sb_publishable_[A-Za-z0-9_-]+/)[0];
    const out = require('child_process').execFileSync('curl', ['-s', '-m', '20', '-X', 'POST', 'https://twuxggigsfsdczsyvupk.supabase.co/functions/v1/mail', '-H', `apikey: ${key}`, '-H', `Authorization: Bearer ${key}`, '-H', 'Content-Type: application/json', '-d', '{"kind":"tip_ready"}']).toString();
    ok(JSON.parse(out).status === 'not_set_up', `the deployed mail function answers ${out.trim()}, which is what keeps the button off`);
  } catch (e) { console.log(`  --   the deployed function was not asked (no network here): ${String(e.message).slice(0, 80)}`); }

  await page.fill('#nexttitle', 'Look up one number'); await page.fill('#nextbody', 'Anxiety lives in the unknown. Look up one number today.');
  await page.click('#nexttip button:has-text("Save changes")'); await page.waitForFunction(() => /Saved: Look up one number/.test(document.getElementById('tipnote')?.textContent ?? ''));
  await page.reload(); await page.waitForSelector('#nexttip');
  ok((await page.inputValue('#nexttitle')) === 'Look up one number', 'the next tip is edited and saved (it is still there after a reload)');

  await page.click('button[aria-label="Move down: Know where it goes"]'); await page.waitForFunction(() => /Moved down/.test(document.getElementById('tipnote')?.textContent ?? ''));
  ok((await titles()).join('|') === 'Name your cushion|Know where it goes', 'two tips in the queue trade places with the arrow');
  await page.click('button[aria-label="Move up: Name your cushion"]'); await page.waitForFunction(() => document.getElementById('nexttitle')?.value === 'Name your cushion');
  ok((await titles()).join('|') === 'Look up one number|Know where it goes', 'moving the first one up makes it the next tip');
  await shot('tips-2-reordered');

  await page.click('#tips button:has-text("Add a tip")'); await page.fill('#newtitle', 'Ask about the match'); await page.fill('#newbody', 'Ask one question at work this week. One email is enough.');
  await page.selectOption('#newlink', '401k-match.html'); await page.click('#newtip button:has-text("Add to the queue")');
  await page.waitForFunction(() => /Added to the end/.test(document.getElementById('tipnote')?.textContent ?? ''));
  ok((await titles()).at(-1) === 'Ask about the match', 'a new tip goes to the end of the queue');
  await page.click('#tipqueue .ad-tip:last-child summary'); ok(/Ends with the button "Open: 401\(k\) match"/.test(await page.textContent('#tipqueue .ad-tip:last-child')), 'opened, it shows its words and the tool it ends with');
  await page.click('#tipqueue .ad-tip:last-child button:has-text("Edit")'); await page.fill('#tipqueue .ad-tip:last-child input', 'Ask HR about the match');
  await page.click('#tipqueue .ad-tip:last-child button:has-text("Save")'); await page.waitForFunction(() => /Saved: Ask HR/.test(document.getElementById('tipnote')?.textContent ?? ''));
  ok((await titles()).at(-1) === 'Ask HR about the match', 'Edit opens its boxes and Save keeps the change');
  await page.click('#tipqueue .ad-tip:last-child button:has-text("Remove")'); // the fold is still open after the save
  await page.waitForFunction(() => /Removed: Ask HR/.test(document.getElementById('tipnote')?.textContent ?? ''));
  ok((await titles()).length === 2, 'Remove takes it out, after one "are you sure"');

  await page.fill('#nexttitle', ''); await page.click('#nexttip button:has-text("Save changes")');
  ok(/Give the tip a title/.test(await note()), 'a tip with no title is not saved, and the screen says what is missing');
  const small = await page.$$eval('#tips button, #tips input, #tips select, #tips summary', els => els.filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => `${e.tagName} ${e.textContent.slice(0, 20)}`));
  ok(small.length === 0, `every tap target is 44 high or more${small.length ? `: ${small.join(', ')}` : ''}`);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(over <= 1, `nothing is wider than the screen at ${WIDTH}`);
  ok(errs.length === 0, `no console error${errs.length ? `: ${errs[0]}` : ''}`);
  await browser.close();
  console.log(fails.length ? `\n${fails.length} finding(s)` : '\nthe weekly tip walk passed');
  process.exit(fails.length ? 1 : 0);
})();
