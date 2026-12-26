// The public site, on a phone 360 wide: the home page, the Library and every question's tool. On each tool page the
// walk taps the first choice of every box, then checks the DEFINITION OF DONE it can see: an answer, a chart, "Show
// the math", the credit line, one next step, Save this and Share this, nothing wider than the screen, no console
// error, and the menu button. It also opens a shared link and checks that nothing of it is saved.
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
    // the home page: six questions and a button to the tools page (SLAM-TOOLS-1), each a link to a page that exists
    await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.waitForTimeout(300);
    if ((await page.$$('.si-six a')).length !== 6) fail('home', 'not six questions up front');
    if ((await page.getAttribute('#all', 'href')) !== 'library.html' || /\d/.test(await page.textContent('#all'))) fail('home', 'the button to all questions');
    for (const l of await page.$$eval('.si-door, .si-strip a, .si-six a, .si-start a, .si-allq a', as => as.map(a => a.getAttribute('href')))) if (!fs.existsSync(path.join(ROOT, l))) fail('home', `a door to ${l}, which does not exist`);
    if (!/What's your money question\?/.test(await page.textContent('h1'))) fail('home', 'the headline');
    await wide('home'); await shot('home');
    await page.goto(`${BASE}/library.html`, { waitUntil: 'load' });
    // the tools page: six cards under Most used, then a card for each question, each a link to a page that exists
    if ((await page.$$('.si-most a.si-tool')).length !== 6) fail('library', 'not six cards under Most used');
    const cards = await page.$$eval('[data-cats] a.si-tool', as => as.map(a => a.getAttribute('href')));
    for (const q of questions) if (!cards.includes(tools.find(t => t.id === q.tool).page)) fail('library', `no card for ${q.tool}`);
    for (const l of cards) if (!fs.existsSync(path.join(ROOT, l))) fail('library', `${l} does not exist`);
    const cut = await page.$$eval('a.si-tool', as => as.filter(a => a.offsetParent && (a.scrollWidth > a.clientWidth + 1 || a.getBoundingClientRect().height < 44)).length); if (cut) fail('library', `${cut} cards cut off or too small to tap`);
    if (!(await page.$('[data-menu-btn]'))) fail('library', 'no menu button');
    await wide('library'); await shot('library');
    for (const q of [...questions, ...tools.filter(t => t.title).map(t => ({ tool: t.id }))]) { // the 20 questions, then the quick games and checkups on the same frame
      const t = tools.find(x => x.id === q.tool), where = `${t.page} (${width})`; errs.length = 0;
      await page.goto(`${BASE}/${t.page}`, { waitUntil: 'load' });
      try { await page.waitForSelector(t.module === 'canon' ? '#main .st-chips, #main input:not([hidden])' : '#main .st-card', { timeout: 8000 }); } catch { fail(where, 'the tool did not draw'); continue; }
      if (!(await page.$('[data-menu-btn]'))) fail(where, 'no menu button');
      if (t.id === 'cardpick') { await page.waitForSelector('#carry #nexttool', { timeout: 8000 }).catch(() => fail(where, 'no next tool at the end')); for (const [sel, what] of [['#carry figure', 'no chart'], ['#carry #math', 'no "Show the math"'], ['#savethis', 'no Save this'], ['#credit', 'no credit line']]) if (!(await page.$(sel))) fail(where, what); }
      if (t.module !== 'canon') { await wide(where); await shot(t.id); if (errs.length) fail(where, errs[0]); continue; }
      // tap the first amount under every number box and the first choice of every question not yet answered
      for (let pass = 0; pass < 12; pass++) {
        const did = await page.evaluate(() => {
          for (const f of document.querySelectorAll('#main .st-card .st-field')) {
            // A cost box can hold a second box, folded under it ("How much it goes up in a year"). That one has its own
            // chips and its own typical value: it is not this box's answer, so only this box's own chips count.
            const own = e => e.closest('.st-field') === f;
            const chips = [...f.querySelectorAll('.st-chip')].filter(own); if (!chips.length || chips.some(c => c.getAttribute('aria-pressed') === 'true')) continue;
            const input = [...f.querySelectorAll('input')].find(own); if (input && input.value) continue;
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
    // the quizzes: the list, then each one tapped through to a result that ends with a next tool, sharing and Back
    const quizzes = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site/quizzes.json'), 'utf8')).quizzes;
    await page.goto(`${BASE}/quizzes.html`, { waitUntil: 'load' });
    for (const l of await page.$$eval('.si-qs a', as => as.map(a => a.getAttribute('href')))) if (!fs.existsSync(path.join(ROOT, l.endsWith('/') ? `${l}index.html` : l))) fail('quizzes', `${l} does not exist`);
    await wide('quizzes'); await shot('quizzes');
    const done = async (where, name) => {
      const has = async sel => !!(await page.$(sel)), text = (await page.textContent('#main')).replace(/\s+/g, ' ');
      if (/NaN|undefined|\bnull\b|\u2014/.test(text)) fail(where, `the result reads "${text.slice(0, 160)}"`);
      for (const [sel, what] of [['#nexttool', 'no tool to try next'], ['#share', 'no sharing'], ['#answer details', 'no "Show the math"'], ['#coach', 'no coaching line'], ['#mailme', 'no "Email me my full result"'], ['[data-menu-btn]', 'no menu button']]) if (!(await has(sel))) fail(where, what);
      if (!/not investment advice/.test(text)) fail(where, 'no trust line');
      await wide(where); await shot(name); if (errs.length) fail(where, errs[0]);
    };
    const tapThrough = async pick => { for (let i = 0; i < 30 && !(await page.$('#answer')); i++) { const bs = await page.$$('.st-quizrows button, .st-quizcards button, .st-quizscale button'); if (!bs.length) break; await bs[Math.min(pick(i), bs.length - 1)].click(); await page.waitForTimeout(30); } };
    for (const z of quizzes.filter(x => x.kind === 'quiz' && x.id !== 'twins')) {
      const where = `${z.page} (${width})`; errs.length = 0; const t0 = Date.now();
      await page.goto(`${BASE}/${z.page}`, { waitUntil: 'load' }); await page.evaluate(() => localStorage.clear()); await page.reload({ waitUntil: 'load' });
      try { await page.waitForSelector('#ask .st-btn.primary', { timeout: 8000 }); } catch { fail(where, 'the quiz did not draw'); continue; }
      await page.click('#ask .st-btn.primary'); await tapThrough(() => 0);
      if (!(await page.$('#answer'))) { fail(where, 'no result after every tap'); continue; }
      if (Date.now() - t0 > 120000) fail(where, 'longer than two minutes');
      await done(where, `quiz-${z.id}`);
      if (z.id === 'firetype') { await page.click('#want .st-btn.primary'); await tapThrough(() => 9); if (!(await page.$('#want .st-code.two'))) fail(where, 'now and who you want to be: no two addresses'); await shot('quiz-firetype-want'); }
    }
    // the pair quiz: A taps and gets an invite link; B opens it, taps, and sees the match and a link to send back
    errs.length = 0;
    await page.goto(`${BASE}/money-twins.html`, { waitUntil: 'load' }); await page.evaluate(() => localStorage.clear()); await page.reload({ waitUntil: 'load' });
    await page.click('#ask .st-btn.primary'); await tapThrough(() => 0);
    if (!(await page.$('#invite'))) fail('twins', 'no invite link after the first person finishes');
    await shot('quiz-twins-invite');
    await page.goto(`${BASE}/money-twins.html?a=00000000`, { waitUntil: 'load' }); await page.click('#ask .st-btn.primary'); await tapThrough(i => i % 4);
    const pc = await page.textContent('#answer .st-big').catch(() => '');
    if (pc !== '50%') fail('twins', `the match reads "${pc}", not 50%`);
    if (!(await page.$('#sendback'))) fail('twins', 'no way to send the match back');
    if (!/kept private/.test(await page.textContent('#answer'))) fail('twins', 'the first person\'s answers show though they did not allow it');
    await done(`money-twins.html (${width})`, 'quiz-twins-match');
    await page.goto(`${BASE}/money-twins.html?a=00000000s&b=01230123`, { waitUntil: 'load' }); await page.waitForSelector('#answer');
    if (/kept private\. Them/.test(await page.textContent('#answer'))) fail('twins', 'the first person allowed their answers and they do not show');
    // Higher or Lower: six rounds, then a score
    errs.length = 0;
    await page.goto(`${BASE}/higher-or-lower.html`, { waitUntil: 'load' }); await page.click('#ask .st-btn.primary');
    for (let i = 0; i < 6; i++) { await page.click('#ask .st-btn.primary'); await page.waitForTimeout(30); await page.click('#ask .st-btn.primary'); }
    if (!/of 6/.test(await page.textContent('#answer .st-big').catch(() => ''))) fail('higher-or-lower', 'no score after six rounds');
    await done(`higher-or-lower.html (${width})`, 'quiz-hilo');
    // the spending map reads a statement file: the boxes fill, the answer shows, and the note says what was read
    errs.length = 0; await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE}/where-does-my-money-go.html`, { waitUntil: 'load' }); await page.waitForSelector('#statement');
    await page.setInputFiles('#statementfile', require('node:path').join(__dirname, '../../fixtures/import/rocket-money-nov.csv'));
    await page.waitForSelector('#statementnote', { timeout: 8000 }).catch(() => fail('statement', 'no note after the file was read'));
    await page.waitForSelector('#answer.hero', { timeout: 4000 }).catch(() => fail('statement', 'the file did not give an answer'));
    if (!/Read 23 rows/.test(await page.textContent('#statement').catch(() => ''))) fail('statement', 'the note does not say how many rows were read');
    if (!(await page.$('#nexttool')) || !(await page.$('#savethis'))) fail('statement', 'no next step after the file');
    await wide(`where-does-my-money-go.html with a statement (${width})`); await shot('tool-statement'); if (errs.length) fail('statement', errs[0]);
    // a shared result opens for someone else with the card and a way to find their own
    await page.evaluate(() => localStorage.clear()); await page.goto(`${BASE}/money-personality.html?r=water&from=share`, { waitUntil: 'load' }); await page.waitForSelector('#ask');
    if (!/Water: the Feeler/.test(await page.textContent('#ask'))) fail('shared result', 'the card of the shared result does not show');
    await page.evaluate(() => localStorage.clear());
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
