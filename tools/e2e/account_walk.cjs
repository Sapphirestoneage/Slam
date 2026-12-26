// The account (account.html) on a phone 360 wide, then at 1280: a guest adds numbers by taps, ratios unlock with
// their math, the path skips and brings back a step, Wrapped turns to its last card (no dollar amount in the summary),
// the life plan takes a bucket item and moves it, a tool's Save this becomes a goal, Work with Eli takes five taps to
// the time picker and the prep page, and practice mode signs in, keeps
// the guest's numbers, and deletes the account. No console error, nothing wider than the screen.
// Run: node tools/e2e/account_walk.cjs   (serves the repository itself)   Env: WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const fs = require('fs'), path = require('path');
const local = require('./local.cjs');
const OUT = process.env.WALK_OUT || null, WIDTHS = (process.env.WALK_WIDTHS || '360,1280').split(',').map(Number);

(async () => {
  const BASE = await local.base(8765), browser = await local.launch(chromium), fails = [];
  const fail = (where, what) => { fails.push(`${where}: ${what}`); console.log(`  FAIL ${where}: ${what}`); };
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 760 }, deviceScaleFactor: 1 }), page = await ctx.newPage(), errs = [];
    page.on('console', m => { if (m.type() === 'error' && !/funnel_events|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    page.on('pageerror', e => errs.push(String(e)));
    const check = async name => { const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 1) fail(name, `${over}px wider than the screen at ${width}`);
      if (errs.length) { fail(name, `console: ${errs[0]}`); errs.length = 0; }
      if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `account-${name}-${width}.png`), fullPage: true }); } };
    const tab = async name => { await page.click(`.ac-tab[data-tab="${{ Home: 'home', 'My path': 'path', 'My numbers': 'numbers', Me: 'me' }[name]}"]`); await page.waitForTimeout(150); };
    const text = sel => page.textContent(sel).catch(() => '');
    // a guest opens the account: four tabs and the Library, one next step
    await page.goto(`${BASE}/account.html`, { waitUntil: 'load' }); await page.waitForSelector('.ac-nav', { timeout: 8000 });
    const tabs = await page.$$eval('.ac-tab', as => as.map(a => a.textContent));
    if (tabs.join('|') !== 'Home|My path|My numbers|Me') fail('home', `tabs: ${tabs.join('|')}`);
    if (!(await page.$('.si-menu a[href^="library.html"]'))) fail('home', 'no way to the tools in the menu');
    if (/null|undefined/.test(await page.textContent('#main'))) fail('home', 'the word null or undefined on the page');
    if (!(await page.$('[data-menu-btn]'))) fail('home', 'no menu button');
    if (!/Add one number/.test(await text('#next'))) fail('home', 'the first next step is not a number to add');
    if (!(await page.$('#signin'))) fail('home', 'a new guest is not offered an account');
    await check('empty');
    // five numbers by taps, then the age
    for (const label of ['What lands in your account in a month', 'What you spend in a month', 'Cash in checking and savings', 'What you have invested', 'Credit card debt']) {
      await page.click(`#onfile .st-chip:has-text("${label}")`); await page.waitForSelector('#ask .st-chips');
      await page.click(`#ask .st-chips .st-chip >> nth=${label.startsWith('What you spend') ? 0 : 2}`); await page.waitForTimeout(350);
    }
    if ((await page.$$('#onfile .ac-list > li')).length !== 5) fail('home', `${(await page.$$('#onfile .ac-list > li')).length} numbers on file, not 5`);
    if (!/Done\. You know your cushion/.test(await text('#win'))) fail('home', 'the week-one win is not done after three numbers');
    await page.click('#onfile .ac-sure >> nth=0'); await page.click('#onfile .st-chip:has-text("Exact")'); await page.waitForTimeout(300);
    if (!/Exact/.test(await text('#onfile .ac-sure >> nth=0'))) fail('home', 'a number could not be marked Exact');
    await page.click('#payday summary'); await page.click('#payday .st-chip:has-text("10%")'); await page.waitForTimeout(150);
    if (!/Move \$/.test(await text('#payday'))) fail('home', 'the payday check-in names no amount');
    await page.click('#gamemode'); await page.waitForTimeout(200);
    if (!(await page.$('#game a[href="game/?play=1"]'))) fail('home', 'Game mode on shows no way into the game');
    await check('home');
    // My numbers: ratios open with their math, a locked one says what it needs, the age unlocks the Rule of 5
    await tab('My numbers');
    if (!(await page.$('#unlocked'))) fail('numbers', 'no unlock moment');
    const open = await page.$$('.ac-ratio:not([data-locked])');
    if (open.length < 5) fail('numbers', `${open.length} ratios open, fewer than 5`);
    for (const r of open) if (!(await r.$('details summary'))) fail('numbers', 'an open ratio has no Show the math');
    if (!/more answers? to unlock this/.test(await text('[data-ratio="housing"][data-locked]'))) fail('numbers', 'a locked ratio does not say what it needs');
    await page.click('[data-ratio="ruleOf5"] .st-chip'); await page.waitForSelector('#ask .st-chips'); await page.click('#ask .st-chips .st-chip >> nth=1'); await page.waitForTimeout(350);
    if (await page.$('[data-ratio="ruleOf5"][data-locked]')) fail('numbers', 'the Rule of 5 stayed locked after the age');
    await check('numbers');
    // My path: eight steps, one goal now; a skip moves on and comes back; a roadblock offers a human
    await tab('My path');
    if ((await page.$$('.ac-goal')).length !== 8) fail('path', 'not eight steps');
    const now = await page.getAttribute('.ac-goal[data-status="Now"]', 'data-goal');
    if (!now) fail('path', 'no goal of now');
    if (!(await page.$('.ac-goal[data-status="Now"] .st-pbar'))) fail('path', 'the goal of now has no progress bar');
    await page.click('.ac-goal[data-status="Now"] .st-chip:has-text("It scares me")'); await page.waitForTimeout(200);
    if (!/a call sorts out/.test(await text('.ac-goal[data-status="Now"]'))) fail('path', 'a roadblock got no answer');
    await page.click('.ac-goal[data-status="Now"] button:has-text("apply to me")'); await page.waitForTimeout(250);
    if ((await page.getAttribute(`.ac-goal[data-goal="${now}"]`, 'data-status')) !== 'Skipped') fail('path', 'the skip did not skip');
    if ((await page.getAttribute('.ac-goal[data-status="Now"]', 'data-goal')) === now) fail('path', 'the next step did not open after a skip');
    await page.click(`.ac-goal[data-goal="${now}"] button:has-text("Bring it back")`); await page.waitForTimeout(250);
    await check('path');
    // Wrapped: to the last card; the summary holds no dollar amount
    await tab('Home'); await page.click('button:has-text("Open my Wrapped")'); await page.waitForSelector('#wrapcard');
    let n = 0; while (await page.$('#wrapcard button:has-text("Next")')) { await page.click('#wrapcard button:has-text("Next")'); n++; if (n > 12) break; }
    if (n < 5 || n > 9) fail('wrapped', `${n + 1} cards, not 6 to 10`);
    if (/\$/.test(await text('#wrapshare ul'))) fail('wrapped', 'a dollar amount in the summary');
    await check('wrapped');
    // The life plan: a bucket item lands in a chapter, and moving it says what that does
    await page.click('button:has-text("Back to Home")'); await page.click('button:has-text("Open my life plan")'); await page.waitForSelector('#bucket');
    await page.click('#bucket .st-chip >> nth=2'); await page.waitForSelector('[data-bucket]');
    if (!/A year later/.test(await text('[data-bucket]'))) fail('life', 'no way to move an item');
    const was = await text('[data-bucket] small'); await page.click('[data-bucket] button:has-text("A year later")'); await page.waitForTimeout(250);
    if ((await text('[data-bucket] small')) === was) fail('life', 'moving an item changed nothing');
    await check('life');
    // Save this on a tool: the result becomes a goal in one tap
    await page.goto(`${BASE}/account.html?from=payoff`, { waitUntil: 'load' }); await page.waitForSelector('#saved');
    await page.click('#saved button:has-text("Make this my goal")'); await page.waitForSelector('.ac-goal');
    if (!(await page.$('.st-note'))) fail('goal', 'no word on what the tap did');
    await check('goal');
    // Work with Eli: no price, the worth estimate from the guest's numbers, five taps, then the time and the prep page
    await page.goto(`${BASE}/work.html`, { waitUntil: 'load' }); await page.waitForSelector('#qualify', { timeout: 8000 });
    const words = await text('#main');
    if (!/Know you're okay, and know your next move/.test(words)) fail('work', 'the headline');
    for (const g of ["If I don't find you at least my fee in bank bonuses, card bonuses, or cut fees, you don't pay.", "Do the homework, and if you don't feel clearer by session 3, full refund."]) if (!words.includes(g)) fail('work', `a guarantee is not word for word: ${g.slice(0, 30)}`);
    if (/\$\d/.test(words.replace(await text('#worth'), ''))) fail('work', 'a dollar amount outside the worth estimate');
    if (!(await page.$('#worth details summary'))) fail('work', 'the worth estimate has no Show the math');
    await check('work');
    for (let i = 0; i < 5; i++) { if (i === 2 && !(await page.$('#qualify button:has-text("Back")'))) fail('work', 'no Back inside the questions'); await page.click('#qualify .st-chip >> nth=0'); await page.waitForTimeout(120); }
    if (!(await page.$('#sendnumbers'))) fail('work', 'no say over sending the saved numbers');
    await page.click('#review button:has-text("Send and pick a time")'); await page.waitForSelector('#calendly');
    if (!/^https:\/\/calendly\.com\/stresslessaboutmoney\/free-money-fit-call\?utm_source=slam/.test(await page.getAttribute('#calendly', 'href'))) fail('work', 'the time picker is not the Calendly address');
    await check('work-time');
    await page.goto(`${BASE}/booked.html`, { waitUntil: 'load' }); await page.waitForSelector('[data-picked] button');
    if (!/What to bring/.test(await text('#main')) || !/Three things to think about/.test(await text('#main'))) fail('booked', 'the prep page is missing a part');
    await page.click('[data-picked] button:has-text("I picked a time")'); if (!/You are booked/.test(await text('[data-picked]'))) fail('booked', 'no word after picking a time');
    await check('booked');
    await page.goto(`${BASE}/account.html#path`, { waitUntil: 'load' }); await page.waitForSelector('.ac-goal');
    if (!(await page.$('a[href="work.html"]:has-text("Want a human to look at this?")'))) fail('path', 'no way to a human on the path');
    // Practice mode: tick 18 or older, an email, the code; the guest's numbers are in the account; then delete it
    await page.goto(`${BASE}/account.html?practice#me`, { waitUntil: 'load' }); await page.waitForSelector('#signin');
    if (await page.$('#email')) fail('me', 'the email box shows before the 18 or older tick');
    await page.check('#adult'); await page.fill('#email', 'walker@example.com'); await page.click('#signin button:has-text("Email me a link")'); await page.waitForSelector('#code');
    await page.fill('#code', '123456'); await page.click('#signin button:has-text("Sign in")'); await page.waitForSelector('#onfile', { timeout: 8000 });
    if ((await page.$$('#onfile .ac-list > li')).length !== 5) fail('me', 'the guest\'s numbers did not move into the account');
    await tab('Me');
    if (!/Signed in as walker@example.com/.test(await text('#main'))) fail('me', 'not signed in');
    if (!(await page.$('#sharing button:has-text("Copy an invite link")'))) fail('me', 'no invite link when signed in');
    await check('me');
    await page.click('#mydata button:has-text("Delete my account")'); await page.click('#mydata button:has-text("Yes, delete it all")'); await page.waitForURL(u => !/account\.html/.test(String(u)), { timeout: 8000 }).catch(() => fail('me', 'deleting did not leave the account'));
    const left = await page.evaluate(() => Object.keys(localStorage).filter(k => k === 'slam.account' || k.startsWith('slam.space.') || k === 'slam.session'));
    if (left.length) fail('me', `after deleting, the device still holds ${left.join(', ')}`);
    // The admin page: closed to a visitor; in practice mode the admin sets the spots and reads the funnel
    await page.goto(`${BASE}/admin.html`, { waitUntil: 'load' }); await page.waitForSelector('#main a[href="account.html#me"]');
    if (await page.$('#funnel')) fail('admin', 'the funnel shows to a visitor');
    await page.goto(`${BASE}/account.html?practice#me`, { waitUntil: 'load' }); await page.waitForSelector('#signin');
    await page.check('#adult'); await page.fill('#email', 'admin@example.com'); await page.click('#signin button:has-text("Email me a link")'); await page.waitForSelector('#code'); await page.fill('#code', '123456'); await page.click('#signin button:has-text("Sign in")'); await page.waitForSelector('#next', { timeout: 8000 });
    await page.goto(`${BASE}/admin.html`, { waitUntil: 'load' }); await page.waitForSelector('#funnel', { timeout: 8000 });
    await page.click('#spots .st-chip:has-text("7")'); await page.waitForTimeout(200);
    if (!/Saved: 7 of 10/.test(await text('#main'))) fail('admin', 'the spots did not save');
    if (!/Got an answer/.test(await text('#funnel')) || !/78%/.test(await text('#funnel'))) fail('admin', 'the funnel shows no drop-off');
    if (!/moishehouse/.test(await text('#partners'))) fail('admin', 'no partner report');
    await page.click('#funnel .st-chip:has-text("30 days")'); await page.waitForTimeout(200);
    await check('admin');
    await ctx.close();
    console.log(`account walk at ${width}: done`);
  }
  await browser.close(); local.here?.close?.();
  console.log(fails.length ? `${fails.length} failed` : 'the account walk passed');
  process.exit(fails.length ? 1 : 0);
})();
