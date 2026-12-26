// The walk for SLAM-NAV-1, on a phone 390 wide: the top bar, the label strip and the three-bar menu.
//   (1) find the credit card payoff tool using only the strip;
//   (2) find the same tool using only the three-bar menu;
//   (3) a signed-out person finds how to book the free call.
// (1) and (3) in 3 taps or fewer; by the menu the tool's card is on the screen in 3 and open on the 4th. Then the menu itself (folds, Escape, a tap outside, the keyboard), the strip (one line,
// the page's label marked, it scrolls away while the bar stays), and the signed-in words.
// Use: node tools/e2e/nav_walk.cjs            (serves the repository itself; no set-up, no network)
//      WALK_OUT=some/folder node tools/e2e/nav_walk.cjs   keeps the screenshots
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const local = require('./local.cjs');

const OUT = process.env.WALK_OUT || null, bad = [];
const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}`); if (!yes) bad.push(what); };

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const BASE = await local.base(8796), b = await local.launch(chromium);
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
  const p = await ctx.newPage(); p.on('pageerror', e => bad.push('page error: ' + e.message));
  const shot = async name => { if (OUT) await p.screenshot({ path: path.join(OUT, `${name}.png`) }); };
  const fits = async where => ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${where}: nothing runs off the side at 390`);
  let taps = 0; const tap = async sel => { await p.click(sel); taps += 1; await p.waitForTimeout(150); };
  const home = async () => { await p.goto(BASE + '/index.html'); await p.waitForSelector('[data-strip]'); taps = 0; };

  console.log('(1) the credit card payoff tool, using only the strip');
  await home(); await fits('home'); await shot('nav-1-home-strip-menu-closed');
  await tap('.si-strip a:text-is("Tools")'); await p.waitForURL(/library\.html/);
  ok((await p.getAttribute('.si-strip a[href="library.html"]', 'aria-current')) === 'page', 'Tools is marked on the tools page');
  await tap('#main [data-cats] a[href="credit-card-payoff.html"]'); await p.waitForURL(/credit-card-payoff\.html/); await p.waitForSelector('#main .st-card');
  ok(taps <= 3, `found in ${taps} taps`); await fits('the tool page'); await shot('nav-2-tool-page-strip');
  const mark = await p.$eval('.si-strip a[aria-current]', a => ({ text: a.textContent, weight: +getComputedStyle(a).fontWeight, line: parseFloat(getComputedStyle(a).borderBottomWidth), other: +getComputedStyle(a.parentElement.querySelector('a:not([aria-current])')).fontWeight }));
  ok(mark.text === 'Tools' && mark.weight >= 700 && mark.weight > mark.other && mark.line >= 2, 'on a tool page Tools is marked: bold and underlined, not by color alone');

  console.log('(2) the same tool, using only the three-bar menu');
  await home();
  ok(await p.isHidden('#menu'), 'the menu starts closed');
  await tap('[data-menu-btn]');
  ok(await p.isVisible('#menu') && (await p.getAttribute('[data-menu-btn]', 'aria-expanded')) === 'true' && await p.isVisible('[data-menu-btn] .si-x') && await p.isHidden('[data-menu-btn] .si-bars'), 'the panel opens under the bar and an X replaces the three bars');
  ok((await p.$$eval('.si-mhead', hs => hs.map(h => h.getAttribute('aria-expanded')).join())) === 'false,false,false,false', 'every section starts folded');
  await tap('.si-mhead:has-text("Tools")'); await shot('nav-3-menu-open-tools');
  await tap('#m-tools a:text-is("Debt and credit")'); await p.waitForURL(/library\.html#cat-debt-and-credit/);
  ok(await p.isHidden('#menu'), 'the menu is closed on the page it opened');
  const near = await p.evaluate(() => { const h = document.getElementById('cat-debt-and-credit').getBoundingClientRect(), a = document.querySelector('[data-cats] a[href="credit-card-payoff.html"]').getBoundingClientRect(); return { h: h.top, a: a.top, vh: innerHeight }; });
  ok(near.h >= 60 && near.h < near.vh && near.a < near.vh, 'the tools page opens at Debt and credit, under the bar, with the payoff card on the screen');
  ok(taps <= 3, `the tool's card is on the screen in ${taps} taps (menu, Tools, Debt and credit)`);
  await tap('#main [data-cats] a[href="credit-card-payoff.html"]'); await p.waitForURL(/credit-card-payoff\.html/);
  ok(taps === 4, `and it is open on tap ${taps}: the menu is one tap more than the strip`);

  console.log('(3) signed out: how to book the free call');
  await home();
  await tap('.si-strip a:text-is("Resources")'); await p.waitForURL(/resources\.html/); await fits('resources');
  ok((await p.$$eval('#main .si-tool b', bs => bs.map(x => x.textContent).join('|'))) === 'Help and contact|About Eli|Free Money Fit Call|Weekly tips', 'Resources: help, Eli, the free call, the weekly tip');
  ok(!!(await p.$('#main [data-tip] input[type=email]')), 'and the weekly tip box itself');
  await tap('#main a:has-text("Free Money Fit Call")'); await p.waitForURL(/work\.html#book/); await p.waitForSelector('#book');
  ok(taps <= 3 && /free/i.test(await p.innerText('#book')), `the booking part of Work with Eli, in ${taps} taps`);
  await home(); await tap('[data-menu-btn]'); await tap('.si-mhead:has-text("Resources")'); await tap('#m-resources a:text-is("Free Money Fit Call")'); await p.waitForURL(/work\.html#book/);
  ok(taps <= 3, `and by the menu, in ${taps} taps`);

  console.log('(4) the menu and the strip themselves');
  await home(); await tap('[data-menu-btn]');
  await tap('.si-mhead:has-text("Quizzes")'); await tap('.si-mhead:has-text("Account")');
  ok(await p.isVisible('#m-quizzes') && await p.isVisible('#m-account'), 'opening one section leaves the other open');
  ok((await p.$$eval('#m-account ul:not([hidden]) a', as => as.map(a => a.textContent).join('|'))) === 'Sign in|Make a free account', 'signed out: Sign in, Make a free account');
  ok((await p.$$('#m-quizzes a')).length >= 12, 'every public quiz by name');
  await fits('the open menu');
  await tap('.si-mhead:has-text("Quizzes")'); ok(await p.isHidden('#m-quizzes') && await p.isVisible('#m-account'), 'a heading folds its own section only');
  await p.keyboard.press('Escape'); ok(await p.isHidden('#menu') && (await p.evaluate(() => document.activeElement?.hasAttribute('data-menu-btn'))), 'Escape closes the panel and gives the button the focus back');
  await p.keyboard.press('Enter'); ok(await p.isVisible('#menu'), 'the keyboard opens it');
  await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); ok((await p.getAttribute('.si-mhead', 'aria-expanded')) === 'true', 'Tab reaches the first heading and Enter unfolds it');
  await p.keyboard.press('Enter'); await p.locator('#mission').click(); ok(await p.isHidden('#menu'), 'a tap outside closes the panel'); await home();
  const sizes = await p.$$eval('.si-icon', es => es.map(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  ok(sizes.length === 2 && sizes.every(s => s >= 44), 'search and the menu are buttons 44 or more on a side');
  const strip = await p.$eval('[data-strip]', s => ({ labels: [...s.children].map(a => a.textContent).join('|'), rows: new Set([...s.children].map(a => Math.round(a.getBoundingClientRect().top))).size, fits: s.scrollWidth <= s.clientWidth, wrap: getComputedStyle(s).whiteSpace, tall: Math.min(...[...s.children].map(a => a.getBoundingClientRect().height)) }));
  ok(strip.labels === 'Tools|Quizzes|Resources|Sign in|Tips', 'the strip: Tools, Quizzes, Resources, Sign in, Tips');
  ok(strip.rows === 1 && strip.fits && strip.wrap === 'nowrap' && strip.tall >= 44, 'all five on one line at 390, each 44 high, and the row cannot wrap');
  await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(100);
  const after = await p.evaluate(() => ({ bar: document.querySelector('.si-top').getBoundingClientRect().top, strip: document.querySelector('[data-strip]').getBoundingClientRect().bottom }));
  ok(after.bar === 0 && after.strip < 0, 'the strip scrolls away with the page; the top bar stays');
  await p.click('.si-icon[aria-label="Search"]'); await p.waitForURL(/library\.html#q/); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.activeElement?.id === 'q'), 'the search button opens the tools page with the search box ready');
  // narrower than the labels: the row scrolls sideways with a fade, and still does not wrap
  await p.setViewportSize({ width: 300, height: 700 }); await home();
  const tight = await p.$eval('[data-strip]', s => ({ rows: new Set([...s.children].map(a => Math.round(a.getBoundingClientRect().top))).size, scrolls: s.scrollWidth > s.clientWidth, fade: s.classList.contains('more'), over: document.documentElement.scrollWidth - innerWidth }));
  ok(tight.rows === 1 && tight.scrolls && tight.fade && tight.over <= 0, 'at 300 wide the row scrolls sideways with a fade at the edge, on one line');
  await p.setViewportSize({ width: 390, height: 800 });
  // signed in on this device: the words change
  await p.evaluate(() => localStorage.setItem('slam.session', JSON.stringify({ access_token: 'walk', user: 'walk' }))); await p.goto(BASE + '/tips.html'); await p.waitForSelector('[data-strip]');
  ok((await p.innerText('.si-strip a[data-account-link]')) === 'My account' && (await p.getAttribute('.si-strip a[aria-current]', 'href')) === 'tips.html', 'signed in: the label reads My account; Tips is marked on the tips page');
  await p.click('[data-menu-btn]'); await p.click('.si-mhead:has-text("Account")');
  ok((await p.$$eval('#m-account ul:not([hidden]) a', as => as.map(a => a.textContent).join('|'))) === 'My results|My plan|My Wrapped|App settings|Sign out', 'signed in: My results, My plan, My Wrapped, App settings, Sign out');
  // SLAM-INVITE-5: the line is tapped, not only read. It opens the app's Settings, which asks for the app's own sign-in.
  if (process.env.WALK_OUT) { fs.mkdirSync(process.env.WALK_OUT, { recursive: true }); await p.screenshot({ path: path.join(process.env.WALK_OUT, 'menu-app-settings.png') }); }
  await p.click('#m-account ul:not([hidden]) a:has-text("App settings")'); await p.waitForURL(/\/app\/#\/settings$/); await p.waitForSelector('#settings, main .card');
  ok(/Settings/.test(await p.innerText('body')) && await p.isVisible('button:has-text("Sign in")'), '"App settings" opens the app\'s Settings screen; signed in on the website only, it offers the app\'s sign-in');
  await p.click('button:has-text("Sign in")'); await p.waitForSelector('#appsignin');
  ok(/get a sign-in link by email. The app keeps its own sign-in, separate from the website's/.test(await p.innerText('#appsignin')), 'the app sign-in says the app keeps its own sign-in'); ok(await p.locator('#emaillink').isVisible(), 'Email me a link is a button on the app sign-in');
  if (process.env.WALK_OUT) await p.screenshot({ path: path.join(process.env.WALK_OUT, 'app-sign-in.png') });
  await p.goto(BASE + '/tips.html');
  await p.evaluate(() => localStorage.removeItem('slam.session'));
  // no page of the public site links into the game
  const into = []; for (const f of fs.readdirSync(path.join(__dirname, '../..')).filter(x => x.endsWith('.html'))) { const t = fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'); if (/<header class="si-top">/.test(t) && /href="\/?game\//.test(t)) into.push(f); }
  ok(into.length === 0, `no public page links into game/${into.length ? ': ' + into.join(', ') : ''}`);

  // ---- SLAM-NAV-2 ----
  console.log('(5) a first-time visitor in the guided calculator: a spending range, "80% of today", the chart');
  const fresh = async () => { const c = await b.newContext({ viewport: { width: 390, height: 800 } }), q = await c.newPage(); q.on('pageerror', e => bad.push('page error: ' + e.message)); await q.goto(BASE + '/on-track-to-retire.html'); await q.waitForSelector('#start_roth'); return q; };
  const wide = async (q, where) => ok((await q.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${where}: nothing runs off the side at 390`);
  let q = await fresh();
  await q.click('#start_roth'); await q.waitForSelector('#askspend');
  ok((await q.$$eval('#askspend .st-chips .st-chip', els => els.map(e => e.textContent.trim()).join(' | '))) === 'Under $3,000 a month | $3,000 to $4,999 | $5,000 to $7,999 | $8,000 or more', 'four one-tap ranges that never share an edge');
  ok(!(await q.isVisible('#spendbox_box')) && (await q.isVisible('#askspend button:text-is("Skip")')), 'the exact box is folded away, and Skip is a button');
  ok(await q.isVisible('.rg-nav button:text-is("Back")'), 'the step has its own Back');
  await wide(q, 'the spending question'); if (OUT) await q.screenshot({ path: path.join(OUT, 'nav-2-spend-question.png'), fullPage: true });
  await q.click('#askspend .st-chip:text-is("$3,000 to $4,999")'); await q.waitForSelector('#aim');
  ok(/48,000 a year/.test(await q.innerText('#filled')), 'the plan aims at today\'s spending: $48,000 a year');
  ok(/Using your \$4,000 a month\./.test(await q.innerText('#using')) && (await q.isVisible('#changespend')), 'one line says "Using your $4,000 a month." with a Change button (SLAM-INVITE-2)');
  await q.click('#changespend'); await q.waitForSelector('#askspend'); ok(true, 'Change asks the question again');
  await q.click('#askspend .st-chip:text-is("$3,000 to $4,999")'); await q.waitForSelector('#aim');
  await q.click('#aim .st-chip:text-is("80% of today")'); await q.waitForFunction(() => /38,400 a year/.test(document.querySelector('#filled')?.innerText || ''));
  ok(true, '"80% of today" moves the aim to $38,400 a year');
  await q.click('#typical_i'); ok(/among people who have retirement accounts/.test(await q.innerText('#typical_note')), 'the "i" on the grey invested amount says whose typical amount it is');
  await wide(q, 'the filled plan'); if (OUT) await q.screenshot({ path: path.join(OUT, 'nav-2-filled-80.png'), fullPage: true });
  await q.click('button:text-is("Show my chart")'); await q.waitForSelector('#answer svg, #answer canvas, #answer .st-chart');
  ok(/step 3 of 7/i.test(await q.innerText('#main .st-eyebrow')), 'and reaches the chart (3 taps after the start)');
  await q.context().close();

  console.log('(6) another first-time visitor taps Skip');
  q = await fresh(); await q.click('#start_roth'); await q.waitForSelector('#askspend'); await q.click('#askspend button:text-is("Skip")'); await q.waitForSelector('#skipnote');
  ok(/typical \$60,000 a year/.test(await q.innerText('#skipnote')), 'Skip says in grey that it uses a typical $60,000 a year');
  ok(!(await q.$('#aim')), 'no spending chips without an answer');
  await q.click('button:text-is("Show my chart")'); await q.waitForFunction(() => /step 3 of 7/i.test(document.querySelector('#main .st-eyebrow')?.innerText || '')); ok(true, 'and reaches the chart');
  await q.context().close();

  console.log('(7) the top bar shrinks on scroll, and the page does not jump');
  await p.goto(BASE + '/index.html'); await p.waitForSelector('.si-top');
  const read = () => p.evaluate(() => { const bar = document.querySelector('.si-top'), foot = document.querySelector('.si-foot'); return { h: bar.offsetHeight, slim: bar.classList.contains('slim'), tag: getComputedStyle(bar.querySelector('small')).display !== 'none', foot: Math.round(foot.getBoundingClientRect().top + scrollY), tall: document.documentElement.scrollHeight }; });
  const at0 = await read();
  ok(!at0.slim && at0.tag, `at the top the tagline shows (bar ${at0.h}px)`);
  const wheel = async dy => { await p.mouse.move(195, 400); for (let i = 0; i < Math.abs(dy) / 100; i++) { await p.mouse.wheel(0, Math.sign(dy) * 100); await p.waitForTimeout(30); } await p.waitForTimeout(200); };
  const same = (a, what) => ok(a.foot === at0.foot && a.tall === at0.tall, `${what}: nothing under the bar moved, the page did not jump`);
  await wheel(900); const down = await read(), yDown = await p.evaluate(() => scrollY);
  ok(down.slim && !down.tag && down.h <= 58, `scrolling down past the heading the tagline hides and the bar is ${down.h}px`); same(down, 'slim');
  if (OUT) await p.screenshot({ path: path.join(OUT, 'nav-2-bar-slim.png') });
  await wheel(-200); const up = await read(), yUp = await p.evaluate(() => scrollY);
  ok(!up.slim && up.tag && up.h === at0.h, 'scrolling up, the full bar with the tagline comes back (SLAM-INVITE-2)'); same(up, 'full again, mid-page');
  ok(yUp === yDown - 200, `and the scroll position is exactly where the finger put it (${yUp})`);
  await wheel(300); const again = await read(); ok(again.slim && !again.tag, 'scrolling down again, it slims again'); same(again, 'slim again');
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForFunction(() => !document.querySelector('.si-top').classList.contains('slim'));
  const back = await read(); ok(back.tag && back.h === at0.h && back.foot === at0.foot, 'back at the top the tagline shows');

  await b.close();
  console.log(bad.length ? `\n${bad.length} failed:\n  ${bad.join('\n  ')}` : '\nnav walk: passed at 390');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });
