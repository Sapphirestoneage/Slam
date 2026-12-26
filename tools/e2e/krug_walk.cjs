// A Krug-style walk of the public site on a phone 360 wide (SLAM-HOME-1). Three tasks a first-time visitor would
// try, then the trunk test on every page:
//   1. Five seconds on the home page: is what the site is on the first screen (the name, the tagline, the question,
//      one line, the search box and a question to tap), with nothing to scroll for?
//   2. Find "how much car fits my pay" using only the search box.
//   3. From a deep tool page, with an answer on screen, get to Work with Eli without the Back button.
//   Trunk test, every written page: the site's name and tagline, the page's own name, the four sections in one row,
//   the page's section marked, nothing wider than the screen.
// A script can say where the words are. Whether a stranger understands them is for a person (TESTING.md).
// Run: node tools/e2e/krug_walk.cjs   (serves the repository itself)   Env: WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const fs = require('fs'), path = require('path');
const local = require('./local.cjs');
const ROOT = path.join(__dirname, '..', '..'), OUT = process.env.WALK_OUT || null, WIDTH = Number(process.env.WALK_WIDTH || 360), FOLD = 640;

(async () => {
  const BASE = await local.base(8766), browser = await local.launch(chromium), fails = [];
  const fail = (where, what) => { fails.push(`${where}: ${what}`); console.log(`  FAIL ${where}: ${what}`); };
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: FOLD }, deviceScaleFactor: 1 }), page = await ctx.newPage();
  const shot = async name => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `krug-${name}-${WIDTH}.png`) }); } };
  const tagline = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/site/home.json'), 'utf8')).tagline;

  // 1. the first screen of the home page
  await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.waitForTimeout(400);
  const first = await page.evaluate(fold => { const seen = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom <= fold ? e.textContent.trim() : null; };
    return { name: seen('.si-brand b'), tagline: seen('.si-brand small'), h1: seen('h1'), line: seen('.si-lead'), search: seen('.si-search input') !== null, button: seen('.si-search button'), question: seen('.si-six a'), words: [...document.querySelectorAll('.si-top, .si-strip, h1, .si-lead')].map(e => e.innerText) /* what shows: the closed menu is not read */.join(' ').split(/\s+/).filter(Boolean).length }; }, FOLD);
  if (first.name !== 'Stress Less About Money') fail('task 1', 'the name of the site is not on the first screen');
  if (first.tagline !== tagline) fail('task 1', 'the tagline is not on the first screen');
  if (first.h1 !== "What's your money question?") fail('task 1', 'the question is not on the first screen');
  if (!first.line) fail('task 1', 'the one line under the question is not on the first screen');
  if (!first.search || first.button !== 'Search') fail('task 1', 'the search box and its Search button are not on the first screen');
  if (!first.question) fail('task 1', 'no question to tap on the first screen');
  if (first.words > 40) fail('task 1', `${first.words} words before the first thing to tap; 40 or fewer reads in five seconds`);
  console.log(`task 1: the first screen says "${first.name}. ${first.tagline}" then "${first.h1} ${first.line}" (${first.words} words), with the search box and "${first.question}" in view.`);
  await shot('1-first-screen');

  // 2. the car tool, by search only
  let keys = 0;
  await page.click('.si-search input'); await page.keyboard.type('how much car', { delay: 20 }); keys = 12; await page.waitForTimeout(150);
  const early = await page.$eval('.si-hits a', a => a.getAttribute('href')).catch(() => null);
  if (early !== 'how-much-car.html') fail('task 2', `after "how much car" the first result is ${early}`);
  await page.keyboard.type(' fits my pay', { delay: 20 }); await page.waitForTimeout(150);
  const hit = await page.$eval('.si-hits a', a => ({ href: a.getAttribute('href'), text: a.querySelector('b').textContent, top: a.getBoundingClientRect().top })).catch(() => null);
  if (!hit || hit.href !== 'how-much-car.html') fail('task 2', `the first result is ${hit?.href}`);
  else if (hit.top > FOLD) fail('task 2', 'the first result is under the first screen');
  await shot('2-search');
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  if (!/index\.html$|\/$/.test(new URL(page.url()).pathname)) fail('task 2', 'Enter left the page though the results were showing');
  await page.click('.si-hits a'); await page.waitForSelector('#main .st-chips', { timeout: 8000 }).catch(() => fail('task 2', 'the car tool did not draw'));
  const carName = await page.textContent('#main h1');
  if (carName !== 'How much car fits my pay?') fail('task 2', `the page is named "${carName}"`);
  console.log(`task 2: "how much car" (${keys} keys) puts "${hit?.text}" first; one tap opens a page named "${carName}".`);
  await page.fill('.si-search input', '').catch(() => null);
  await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.fill('.si-search input', 'xyzzy'); await page.waitForTimeout(150);
  if (!/Nothing matches/.test(await page.textContent('[data-results]'))) fail('task 2', 'a search that finds nothing does not say so');
  if (!(await page.$('[data-results] a[href="library.html"]'))) fail('task 2', 'a search that finds nothing offers no way on');

  // 3. deep in a tool, with an answer on screen, to Work with Eli in one tap and no Back
  await page.goto(`${BASE}/how-much-car.html`, { waitUntil: 'load' }); await page.waitForSelector('#main .st-chips');
  await page.click('#main .st-chip'); await page.waitForSelector('#answer.hero', { timeout: 4000 }).catch(() => fail('task 3', 'no answer on the car tool'));
  await page.evaluate(() => scrollTo(0, 0));
  await page.click('[data-menu-btn]');
  const link = await page.$('.si-menu a.si-btn[href="work.html"]');
  if (!link) fail('task 3', 'no Work with Eli button in the menu');
  else { await link.click(); await page.waitForLoadState('load');
    if (!/work\.html$/.test(new URL(page.url()).pathname)) fail('task 3', `the tap went to ${page.url()}`);
    if ((await page.getAttribute('.si-strip a[href="resources.html"]', 'aria-current')) !== 'true') fail('task 3', 'Resources is not marked as the section you are in');
    if (!(await page.$('a[href="#book"]'))) fail('task 3', 'no way to book on the first screen of Work with Eli'); }
  console.log('task 3: from the car tool with an answer showing, the menu button, then "Work with Eli", opens it, with Resources marked as the section.');
  await shot('3-work');

  // the trunk test on every written page
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && /<header class="si-top">/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  for (const f of pages) {
    await page.goto(`${BASE}/${f}`, { waitUntil: 'load' }); await page.waitForTimeout(f === 'account.html' || f === 'admin.html' ? 700 : 250);
    const d = await page.evaluate(() => { const nav = [...document.querySelectorAll('.si-strip a')], tops = new Set(nav.map(a => Math.round(a.getBoundingClientRect().top)));
      return { over: document.documentElement.scrollWidth - innerWidth, name: document.querySelector('.si-brand b')?.textContent, tag: document.querySelector('.si-brand small')?.getBoundingClientRect().height > 0, tagSize: parseFloat(getComputedStyle(document.querySelector('.si-brand small')).fontSize),
        nav: nav.map(a => a.textContent), rows: tops.size, small: nav.filter(a => a.getBoundingClientRect().height < 44).length, cut: nav.filter(a => a.getBoundingClientRect().right > innerWidth + 1).length, h1: [...document.querySelectorAll('h1')].map(h => h.textContent.trim()), marked: nav.filter(a => a.hasAttribute('aria-current')).length, bar: document.querySelector('.si-top').getBoundingClientRect().height }; });
    if (d.over > 1) fail(f, `${d.over}px wider than the screen`);
    if (d.name !== 'Stress Less About Money' || !d.tag) fail(f, 'the name or the tagline is missing');
    if (d.tagSize < 12) fail(f, 'the tagline is under 12px');
    const inside = f === 'account.html' || f === 'admin.html'; // the top bar only
    if (!inside && (d.nav.slice(0, 3).join('|') !== 'Tools|Quizzes|Resources' || d.nav.length !== 5)) fail(f, `the sections read ${d.nav.join(', ')}`);
    if (!inside && d.rows !== 1) fail(f, `the sections take ${d.rows} rows`);
    if (d.small) fail(f, 'a section link is under 44 high'); if (d.cut) fail(f, 'a section link is cut off');
    if (d.h1.length !== 1 || !d.h1[0]) fail(f, `the page has ${d.h1.length} names`);
    if (d.marked > 1) fail(f, 'two sections marked');
    if (d.bar > 84) fail(f, `the top bar is ${Math.round(d.bar)}px high`);
  }
  await browser.close();
  console.log(fails.length ? `\n${fails.length} problems.` : `\nThe Krug walk passed at ${WIDTH} wide: three tasks, and the trunk test on ${pages.length} pages.`);
  process.exit(fails.length ? 1 : 0);
})();
