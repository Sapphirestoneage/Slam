// Run 9 of SLAM-LADDER-1: seven people, each with a real task, on a phone 360 wide. Then every page of the public site
// against the Definition of Done that a script can see: the logo, a Back button, nothing wider than the screen, no
// console error, no em dash, the trust line, and one clear next step.
//   1 a stranger who opens a shared quiz card          2 two friends doing the pair quiz
//   3 a guest with "Can I afford this apartment?" who then signs up
//   4 a FIRE person: the FIRE quiz, then the fee X-Ray  5 an account holder: three ratios, Wrapped, the life plan
//   6 a coaching prospect whose goal has not moved in 70 days, booking through the questions
//   7 a visitor from a partner link (?ref=moishehouse)
// Run: node tools/e2e/persona_walk.cjs   (serves the repository itself)   Env: WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const fs = require('fs'), path = require('path');
const local = require('./local.cjs');
const ROOT = path.join(__dirname, '..', '..'), OUT = process.env.WALK_OUT || null, W = 360;

(async () => {
  const BASE = await local.base(8765), browser = await local.launch(chromium), fails = [], taps = {};
  const fail = (who, what) => { fails.push(`${who}: ${what}`); console.log(`  FAIL ${who}: ${what}`); };
  const person = async (who, run) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: 760 }, deviceScaleFactor: 1, hasTouch: true }), page = await ctx.newPage(), errs = [];
    page.on('console', m => { if (m.type() === 'error' && !/funnel_events|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', e => errs.push(String(e)));
    const t0 = Date.now(); let n = 0;
    const api = {
      page, ctx,
      go: async (url, wait) => { await page.goto(`${BASE}/${url}`, { waitUntil: 'load' }); if (wait) await page.waitForSelector(wait, { timeout: 8000 }); },
      tap: async sel => { n++; await page.click(sel); await page.waitForTimeout(120); },
      text: sel => page.textContent(sel).catch(() => ''),
      has: async sel => !!(await page.$(sel)),
      want: async (ok, what) => { if (!(await ok)) fail(who, what); },
      quiz: async pick => { for (let i = 0; i < 30 && !(await page.$('#answer')); i++) { const bs = await page.$$('.st-quizrows button, .st-quizcards button, .st-quizscale button'); if (!bs.length) break; n++; await bs[Math.min(pick(i), bs.length - 1)].click(); await page.waitForTimeout(40); } },
      look: async name => { const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) fail(who, `${name}: ${over}px wider than the screen`);
        if (/\u2014|NaN|undefined|\bnull\b/.test(await page.textContent('body'))) fail(who, `${name}: an em dash or a broken word on the page`);
        if (errs.length) { fail(who, `${name}: console: ${errs[0]}`); errs.length = 0; }
        if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `p-${name}.png`), fullPage: true }); } },
    };
    try { await run(api); } catch (e) { fail(who, `stopped: ${String(e).split('\n')[0]}`); }
    taps[who] = n; console.log(`${who}: ${n} taps, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    await ctx.close();
  };

  await person('1 stranger from a shared quiz card', async p => {
    await p.go('money-personality.html?r=water&from=share', '#ask');
    await p.want(/Water: the Feeler/.test(await p.text('#ask')), 'the shared card does not show the result that was shared');
    await p.want(p.has('[data-menu-btn]'), 'no menu button on the shared card');
    await p.look('1-shared-card');
    await p.tap('#ask .st-btn.primary'); await p.quiz(i => i % 3);
    await p.want(p.has('#answer'), 'no result of their own');
    for (const [sel, what] of [['#nexttool', 'no tool to try next'], ['#share', 'no way to share their own'], ['#coach', 'no coaching line'], ['#mailme', 'no "Email me my full result"']]) await p.want(p.has(sel), what);
    await p.want(!/\$\d/.test(await p.text('#answer')), 'a dollar amount on a quiz result card');
    await p.look('1-own-result');
    await p.tap('#nexttool'); await p.page.waitForSelector('#main .st-card');
    await p.want(p.has('[data-strip]'), 'the next tool has no label strip');
  });

  await person('2 two friends, the pair quiz', async p => {
    await p.go('money-twins.html', '#ask .st-btn.primary'); await p.tap('#ask .st-btn.primary'); await p.quiz(() => 0);
    await p.want(p.has('#invite'), 'the first friend gets no invite link');
    const link = await p.page.evaluate(() => document.querySelector('#invite input, #invite code, #invite [data-link]')?.value ?? document.querySelector('#invite')?.textContent.match(/https?:\S+/)?.[0] ?? null);
    await p.look('2-invite');
    const b = await p.ctx.browser().newContext({ viewport: { width: W, height: 760 } }), pb = await b.newPage(); // the second friend, on their own phone
    await pb.goto(link && /[?&]a=/.test(link) ? link.replace(/^https?:\/\/[^/]+/, BASE) : `${BASE}/money-twins.html?a=00000000`, { waitUntil: 'load' });
    await pb.click('#ask .st-btn.primary');
    for (let i = 0; i < 30 && !(await pb.$('#answer')); i++) { const bs = await pb.$$('.st-quizrows button, .st-quizcards button, .st-quizscale button'); if (!bs.length) break; await bs[Math.min(i % 4, bs.length - 1)].click(); await pb.waitForTimeout(40); }
    const pc = await pb.textContent('#answer .st-big').catch(() => '');
    if (!/^\d+%$/.test(pc)) fail('2 two friends, the pair quiz', `the second friend sees "${pc}", not a match percent`);
    const words = (await pb.textContent('#answer').catch(() => '')).replace(/\s+/g, ' ');
    for (const part of ['click', 'clash']) if (!new RegExp(part, 'i').test(words)) fail('2 two friends, the pair quiz', `no "${part}" part in the match`);
    if (!(await pb.$('#sendback'))) fail('2 two friends, the pair quiz', 'no link to send the match back');
    if (OUT) await pb.screenshot({ path: path.join(OUT, 'p-2-match.png'), fullPage: true });
    await b.close();
  });

  await person('3 guest with the apartment question, then an account', async p => {
    await p.go('index.html', '.si-six a');
    await p.want(/What's your money question\?/.test(await p.text('main, #main')), 'the home page does not lead with the question');
    await p.look('3-home');
    await p.tap('a[href="can-i-afford-this-apartment.html"]'); await p.page.waitForSelector('#main .st-chips');
    for (let i = 0; i < 6 && !(await p.has('#answer.hero')); i++) await p.page.evaluate(() => { for (const f of document.querySelectorAll('#main .st-card .st-field')) { const chips = [...f.querySelectorAll('.st-chip')], input = f.querySelector('input'); if (!chips.length || (input && input.value) || chips.some(c => c.getAttribute('aria-pressed') === 'true')) continue; chips[Math.min(1, chips.length - 1)].click(); return; } }).then(() => p.page.waitForTimeout(250));
    await p.want(p.has('#answer.hero'), 'no answer after tapping amounts');
    await p.want(/^(Yes|No|Close|It)/.test((await p.text('#answer p')).trim()) || (await p.text('#answer')).length > 40, 'the answer is not a plain sentence');
    for (const [sel, what] of [['#answer .sc-chart', 'no chart'], ['#answer #math', 'no "Show the math"'], ['#nexttool', 'no next tool'], ['#savethis', 'no Save this'], ['#credit', 'no credit line']]) await p.want(p.has(sel), what);
    await p.look('3-answer');
    await p.tap('#savethis'); await p.page.waitForSelector('#saved', { timeout: 8000 });
    await p.look('3-saved');
    await p.go('account.html?practice#me', '#signin');
    await p.page.check('#adult'); await p.page.fill('#email', 'guest@example.com'); await p.tap('#signin button:has-text("Email me a link")'); await p.page.waitForSelector('#code');
    await p.page.fill('#code', '123456'); await p.tap('#signin button:has-text("Sign in")'); await p.page.waitForSelector('#onfile', { timeout: 8000 });
    await p.want((await p.page.$$('#onfile .ac-list > li')).length >= 1, 'the number typed as a guest is not in the new account');
    await p.look('3-account');
  });

  await person('4 FIRE person: the FIRE quiz and the fee X-Ray', async p => {
    await p.go('what-kind-of-fire.html', '#ask .st-btn.primary'); const t0 = Date.now();
    await p.tap('#ask .st-btn.primary'); await p.quiz(i => (i * 2) % 3);
    await p.want(p.has('#answer .st-code'), 'no FI Address code on the result');
    await p.want(Date.now() - t0 < 120000, 'the quiz took more than two minutes');
    await p.want((await p.page.$$('#answer .st-code ~ * li, #answer .st-codekey li, #answer [data-char]')).length > 0 || /each character|stands for|means/i.test(await p.text('#answer')), 'the characters of the code are not explained');
    await p.look('4-fire-result');
    await p.go('advisor-fee.html', '#main .st-chips');
    for (let i = 0; i < 6 && !(await p.has('#answer.hero')); i++) await p.page.evaluate(() => { for (const f of document.querySelectorAll('#main .st-card .st-field')) { const chips = [...f.querySelectorAll('.st-chip')], input = f.querySelector('input'); if (!chips.length || (input && input.value) || chips.some(c => c.getAttribute('aria-pressed') === 'true')) continue; chips[Math.min(2, chips.length - 1)].click(); return; } }).then(() => p.page.waitForTimeout(250));
    await p.want(p.has('#answer.hero'), 'the fee X-Ray gave no answer');
    await p.want(p.has('#answer #math'), 'the fee X-Ray has no "Show the math"');
    await p.want(/not investment advice/.test(await p.text('#answer')), 'no trust line on the fee answer');
    await p.look('4-fee');
  });

  await person('5 account holder: three ratios, Wrapped, the life plan', async p => {
    await p.go('account.html', '.ac-nav');
    for (const label of ['What lands in your account in a month', 'What you spend in a month', 'Cash in checking and savings']) { await p.tap(`#onfile .st-chip:has-text("${label}")`); await p.page.waitForSelector('#ask .st-chips'); await p.tap('#ask .st-chips .st-chip >> nth=1'); await p.page.waitForTimeout(300); }
    await p.tap('.ac-tab[data-tab="numbers"]');
    const open = (await p.page.$$('.ac-ratio:not([data-locked])')).length;
    await p.want(open >= 3, `${open} ratios open after three numbers, fewer than 3`);
    await p.want(p.has('#unlocked'), 'no unlock moment');
    await p.want(/more answers? to unlock this/.test(await p.text('.ac-ratio[data-locked][data-ratio="housing"]')), 'a locked ratio does not say what it needs');
    await p.look('5-numbers');
    await p.tap('.ac-tab[data-tab="home"]'); await p.tap('button:has-text("Open my Wrapped")'); await p.page.waitForSelector('#wrapcard');
    let cards = 1; while (await p.has('#wrapcard button:has-text("Next")')) { await p.tap('#wrapcard button:has-text("Next")'); if (++cards > 12) break; }
    await p.want(cards >= 6 && cards <= 10, `Wrapped has ${cards} cards, not 6 to 10`);
    await p.want(p.has('a[href="work.html"]'), 'the end of Wrapped has no way to a human');
    await p.look('5-wrapped');
    await p.tap('button:has-text("Back to Home")'); await p.tap('button:has-text("Open my life plan")');
    if (!(await p.has('#bucket'))) { await p.want(p.has('#ask-age .st-chip'), 'the life plan neither opens nor asks for what it needs'); await p.tap('#ask-age .st-chip >> nth=1'); } // one number starts it: the age
    await p.page.waitForSelector('#bucket', { timeout: 8000 });
    await p.tap('#bucket .st-chip >> nth=1'); await p.page.waitForSelector('[data-bucket]');
    await p.want(/days/.test(await p.text('[data-bucket]')), 'a bucket item does not say its cost in days');
    await p.look('5-life');
  });

  await person('6 coaching prospect with a goal that has not moved', async p => {
    await p.go('account.html', '.ac-nav');
    for (const label of ['What lands in your account in a month', 'What you spend in a month', 'Cash in checking and savings']) { await p.tap(`#onfile .st-chip:has-text("${label}")`); await p.page.waitForSelector('#ask .st-chips'); await p.tap(`#ask .st-chips .st-chip >> nth=${label.startsWith('What you spend') ? 2 : 0}`); await p.page.waitForTimeout(300); }
    await p.tap('.ac-tab[data-tab="path"]'); await p.page.waitForSelector('.ac-goal[data-status="Now"]');
    await p.page.waitForTimeout(700); await p.page.reload({ waitUntil: 'load' }); await p.page.waitForSelector('.ac-nav'); await p.page.waitForTimeout(500); // a second visit the same day: the goal's progress is noted
    await p.page.clock.install({ time: new Date(Date.now() + 70 * 86400000) }); // seventy days later, nothing has moved
    await p.page.reload({ waitUntil: 'load' }); await p.page.waitForSelector('.ac-nav'); await p.tap('.ac-tab[data-tab="path"]'); await p.page.waitForSelector('.ac-goal');
    await p.want(p.has('#invite'), 'no invitation after 70 days without progress');
    await p.want(/Want a human to look at this\?/.test(await p.text('#main')), 'the invitation is not an invitation');
    await p.look('6-stalled');
    await p.tap('#invite a[href^="work.html"], a[href="work.html"]:has-text("Want a human")'); await p.page.waitForSelector('#qualify', { timeout: 8000 });
    await p.want(!/\$\d/.test((await p.text('#main')).replace(await p.text('#worth'), '')), 'a price or dollar amount on Work with Eli');
    for (let i = 0; i < 5; i++) await p.tap('#qualify .st-chip >> nth=1');
    await p.tap('#review button:has-text("Send and pick a time")'); await p.page.waitForSelector('#calendly');
    await p.want(/^https:\/\/calendly\.com\/stresslessaboutmoney\/free-money-fit-call/.test(await p.page.getAttribute('#calendly', 'href')), 'the time picker is not the Calendly address');
    await p.look('6-pick-a-time');
    await p.go('booked.html?booked=1', '#main');
    await p.want(/What to bring/.test(await p.text('#main')), 'the confirmation page has no "How to prep"');
    await p.look('6-booked');
  });

  await person('7 partner-link visitor', async p => {
    await p.go('index.html?ref=moishehouse', '.si-six a');
    await p.tap('a[href="emergency-fund-size.html"]'); await p.page.waitForSelector('#main .st-chips');
    await p.want((await p.page.evaluate(() => localStorage.getItem('slam.ref'))) === 'moishehouse', 'the partner word was not remembered on the next page');
    await p.go('work.html', '#qualify');
    for (let i = 0; i < 5; i++) await p.tap('#qualify .st-chip >> nth=0');
    await p.tap('#review button:has-text("Send and pick a time")'); await p.page.waitForSelector('#calendly');
    await p.want(/utm_campaign=moishehouse/.test(await p.page.getAttribute('#calendly', 'href')), 'the booking does not carry the partner word');
    await p.look('7-partner-booking');
  });

  // Every page of the public site (the sapphire pages) against what a script can see of the Definition of Done.
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && /data-theme="sapphire"/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  const ctx = await browser.newContext({ viewport: { width: W, height: 760 } }), page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/funnel_events|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  for (const f of pages) {
    errs.length = 0; await page.goto(`${BASE}/${f}`, { waitUntil: 'load' }); await page.waitForTimeout(350);
    const d = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, logo: !!document.querySelector('header img[src*="logo"], .si-top img[src*="logo"]'), back: !!document.querySelector('[data-menu-btn]'), dash: /\u2014/.test(document.body.textContent), trust: /not investment advice/.test(document.body.textContent),
      small: [...document.querySelectorAll('main *, #main *')].filter(e => e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12).length,
      next: document.querySelectorAll('main a[href], #main a[href], main button, #main button').length }));
    const home = f === 'index.html';
    if (d.over > 1) fail(f, `${d.over}px wider than the screen`);
    if (!d.logo) fail(f, 'no SLAM logo at the top');
    if (!d.back && !home) fail(f, 'no menu button');
    if (d.dash) fail(f, 'an em dash');
    if (!d.trust) fail(f, 'no trust line');
    if (d.small) fail(f, `${d.small} pieces of text under 12px`);
    if (!d.next) fail(f, 'a dead end: nothing to tap in the page');
    if (errs.length) fail(f, `console: ${errs[0]}`);
  }
  await ctx.close(); await browser.close();
  console.log(fails.length ? `\n${fails.length} problems.` : `\nThe seven people finished their tasks at ${W} wide, and ${pages.length} pages passed the checks of the Definition of Done.`);
  process.exit(fails.length ? 1 : 0);
})();
