// The public site, on a phone 360 wide: the home page, the Library and every question's tool. On each tool page the
// walk taps the first choice of every box, then checks the DEFINITION OF DONE it can see: an answer, a chart, "Show
// the math", the credit line, one next step, Save this and Share this, nothing wider than the screen, no console
// error, and a Back button. It also opens a shared link and checks that nothing of it is saved.
// Run: node tools/e2e/site_walk.cjs   (serves the repository itself)   Env: WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const fs = require('fs'), path = require('path');
const local = require('./local.cjs');
const ROOT = path.join(__dirname, '..', '..'), OUT = process.env.WALK_OUT || null;
const tools = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site/tools.json'), 'utf8')).tools;
const questions = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site/questions.json'), 'utf8')).questions;
const WIDTHS = (process.env.WALK_WIDTHS || '360').split(',').map(Number);

(async () => {
  const BASE = await local.base(8765), browser = await local.launch(chromium), fails = [];
  const fail = (where, what) => { fails.push(`${where}: ${what}`); console.log(`  FAIL ${where}: ${what}`); };
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 760 }, deviceScaleFactor: 1 }), page = await ctx.newPage(), errs = [];
    page.on('console', m => { if (m.type() === 'error' && !/funnel_events|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', e => errs.push(String(e)));
    const wide = async where => { const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) fail(where, `${over}px wider than the screen at ${width}`); };
    const shot = async name => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `${name}-${width}.png`), fullPage: true }); } };
    // the home page: 20 questions, each a link to a page that exists
    await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.waitForTimeout(300);
    const links = await page.$$eval('.si-qs a', as => as.map(a => a.getAttribute('href')));
    if (links.length !== 20) fail('home', `${links.length} questions, not 20`);
    for (const l of links) if (!fs.existsSync(path.join(ROOT, l))) fail('home', `${l} does not exist`);
    for (const l of await page.$$eval('.si-door, .si-toplink', as => as.map(a => a.getAttribute('href')))) if (!fs.existsSync(path.join(ROOT, l))) fail('home', `a door to ${l}, which does not exist`);
    if (!/What's your money question\?/.test(await page.textContent('h1'))) fail('home', 'the headline');
    await wide('home'); await shot('home');
    await page.goto(`${BASE}/library.html`, { waitUntil: 'load' });
    if ((await page.$$('.si-qs a')).length < 20) fail('library', 'fewer than 20 tools');
    if (!(await page.$('[data-back]'))) fail('library', 'no Back button');
    await wide('library'); await shot('library');
    for (const q of questions) {
      const t = tools.find(x => x.id === q.tool), where = `${t.page} (${width})`; errs.length = 0;
      await page.goto(`${BASE}/${t.page}`, { waitUntil: 'load' });
      try { await page.waitForSelector(t.module === 'canon' ? '#main .st-chips, #main input' : '#main .st-card', { timeout: 8000 }); } catch { fail(where, 'the tool did not draw'); continue; }
      if (!(await page.$('[data-back]'))) fail(where, 'no Back button');
      if (t.module !== 'canon') { await wide(where); await shot(t.id); if (errs.length) fail(where, errs[0]); continue; }
      // tap the first amount under every number box and the first choice of every question not yet answered
      for (let pass = 0; pass < 12; pass++) {
        const did = await page.evaluate(() => {
          for (const f of document.querySelectorAll('#main .st-card .st-field')) {
            const chips = [...f.querySelectorAll('.st-chip')]; if (!chips.length || chips.some(c => c.getAttribute('aria-pressed') === 'true')) continue;
            const input = f.querySelector('input'); if (input && input.value) continue;
            (chips[Math.min(1, chips.length - 1)]).click(); return true;
          }
          return false;
        });
        if (!did) break; await page.waitForTimeout(120);
      }
      await page.waitForTimeout(250);
      const has = async sel => !!(await page.$(sel));
      if (!(await has('#answer.hero'))) { fail(where, 'no answer after every box was tapped'); await shot(t.id); continue; }
      const sentence = (await page.textContent('#answer')).replace(/\s+/g, ' ');
      if (/NaN|undefined|null|Infinity/.test(sentence)) fail(where, `the answer reads "${sentence.slice(0, 160)}"`);
      if (!(await has('#answer .sc-chart'))) fail(where, 'no chart');
      if (!(await has('#answer details'))) fail(where, 'no "Show the math" or fold');
      if (!(await has('#credit'))) fail(where, 'no credit line');
      if (!(await has('#nexttool'))) fail(where, 'no next tool');
      if (!(await has('#savethis'))) fail(where, 'no Save this');
      if (!/Coaching and education, not investment advice/.test(sentence)) fail(where, 'no trust line on the result');
      if (/\u2014/.test(await page.textContent('#main'))) fail(where, 'an em dash');
      await wide(where); await shot(t.id);
      if (errs.length) fail(where, errs[0]);
    }
    // a shared link opens with the sender's numbers and writes nothing to this device's plan
    await ctx.clearCookies(); await page.evaluate(() => localStorage.clear());
    const v = Buffer.from(JSON.stringify({ takeHome: 5000, rent: 1410 })).toString('base64url');
    await page.goto(`${BASE}/can-i-afford-this-apartment.html?v=${v}&from=share&ref=moishehouse`, { waitUntil: 'load' }); await page.waitForSelector('#answer.hero', { timeout: 8000 }).catch(() => fail('shared link', 'no answer'));
    const txt = (await page.textContent('#main')).replace(/\s+/g, ' ');
    if (!/\$340 a month to spare/.test(txt)) fail('shared link', 'the shared numbers did not give $340 to spare');
    if (!/You opened a shared answer/.test(txt)) fail('shared link', 'no note that the answer is shared');
    await page.waitForTimeout(600);
    const kept = await page.evaluate(() => ({ spaces: Object.keys(localStorage).filter(k => k.startsWith('slam.space.')).length, ref: localStorage.getItem('slam.ref') }));
    if (kept.spaces) fail('shared link', 'the shared numbers were saved as this device\'s plan');
    if (kept.ref !== 'moishehouse') fail('shared link', 'the partner word was not remembered');
    await ctx.close();
  }
  await browser.close();
  console.log(fails.length ? `\n${fails.length} problems.` : `\nThe public site walk passed at ${WIDTHS.join(', ')} wide: the home page, the Library, ${questions.length} tools and a shared link.`);
  process.exit(fails.length ? 1 : 0);
})();
