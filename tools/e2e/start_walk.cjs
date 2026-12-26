// The walk for SLAM-HOME-2, on a phone 360 wide. Two people:
//   (a) taps "Start here" on the home page, has no debt and no retirement account, and must reach a result
//       without ever seeing the game: not its look, not its words, not a link into it.
//   (b) takes one headline quiz and picks the "none" or "not sure" answer every time. Nothing may get stuck.
// Use: node tools/e2e/start_walk.cjs   (serves the repository itself; no set-up, no network)
const { chromium } = require('playwright');
const local = require('./local.cjs');

const bad = [];
const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}`); if (!yes) bad.push(what); };

(async () => {
  const BASE = await local.base(8794), b = await local.launch(chromium);
  const p = await (await b.newContext({ viewport: { width: 360, height: 640 } })).newPage();
  const asked = [];
  p.on('request', r => asked.push(r.url().replace(BASE, '')));
  p.on('pageerror', e => bad.push('page error: ' + e.message));

  // What a stranger can see or tap on this screen, checked on every step of (a).
  const noGame = async where => {
    const words = await p.evaluate(() => document.body.innerText);
    ok(!/\bgames?\b/i.test(words), `${where}: the word "game" is not on the screen`);
    const links = await p.$$eval('a[href]', a => a.map(x => x.getAttribute('href')).filter(h => /(^|\/)game\//.test(h)));
    ok(links.length === 0, `${where}: no link into the game`);
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(wide <= 0, `${where}: nothing runs off the side at 360`);
  };
  const tap = async t => { await p.click(`#ask .st-chip:text-is("${t}")`); await p.waitForTimeout(60); };
  const title = () => p.textContent('#ask h1, #ask h2');

  console.log('(a) Start here, no debt, no retirement account');
  await p.goto(BASE + '/index.html');
  await p.click('.si-start a');
  await p.waitForSelector('#ask .st-chip');
  ok(/\/find-your-era\.html/.test(p.url()), 'Start here opens find-your-era.html');
  const bar = await p.$$eval('.si-strip a', a => a.map(x => x.textContent.trim()));
  for (const name of ['Tools', 'Quizzes', 'Resources', 'Sign in', 'Tips']) ok(bar.some(t => t.includes(name)), `the strip has ${name}`);
  ok(!!(await p.$('.si-top .si-brand img')) && !!(await p.$('.si-top [data-menu-btn]')), 'the top bar: the logo and the menu button');
  ok(/how old/i.test(await title()), 'the first screen is question 1, with no intro in front of it');
  await noGame('question 1');
  await tap('30 to 34'); await noGame('question 2');
  await tap('$3,000 to $3,999'); await noGame('question 3');
  await tap('1 to 2 months'); await noGame('question 4');
  ok(await p.$eval('#ask .st-btn.primary', e => e.disabled), 'debts: Next waits until something is tapped');
  await tap('Car loan'); await tap('None of these');
  let on = await p.$$eval('#ask .st-chip[aria-pressed="true"]', e => e.map(x => x.textContent));
  ok(on.length === 1 && on[0] === 'None of these', 'debts: None of these clears the others');
  await tap('Student loans');
  on = await p.$$eval('#ask .st-chip[aria-pressed="true"]', e => e.map(x => x.textContent));
  ok(on.length === 1 && on[0] === 'Student loans', 'debts: tapping a kind clears None of these');
  await tap('None of these');
  await p.click('#ask .st-btn.primary'); await noGame('question 5');
  await tap("I'm not sure"); await noGame('question 6');
  await tap("I'm not sure"); await noGame('question 7');
  ok(/most the law allows/.test(await title()), 'retirement question uses the new words');
  await p.click('.st-wayinfo');
  ok(/401\(k\)/.test(await p.textContent('[role=note]')) && /IRA/.test(await p.textContent('[role=note]')), 'the "i" note explains a 401(k) and an IRA');
  await tap("I don't have a retirement account");
  await p.waitForSelector('#answer');
  await noGame('result');
  const era = (await p.textContent('#answer h1, #answer h2')).trim();
  console.log(`     result: ${era}; first move opens ${await p.getAttribute('#nexttool', 'href')}`);
  ok(/\.html$/.test(await p.getAttribute('#nexttool', 'href')), 'the first move opens a public tool');
  ok(/account\.html/.test(await p.getAttribute('#savethis', 'href')), 'Save this goes to the account');
  ok(/work\.html/.test(await p.getAttribute('#workwith', 'href')), 'Work with Eli goes to the coaching page');
  const fromGame = asked.filter(u => /gamelook|\/game\/index\.html|\/game\/\?|\/game\/era\/(index\.html)?$/.test(u));
  ok(fromGame.length === 0, 'the game page and its look were never loaded');
  await p.click('#nexttool'); await p.waitForSelector('.si-top');
  await noGame('the tool the first move opens');

  console.log('(b) Money personality quiz, "none" every time');
  await p.goto(BASE + '/money-personality.html');
  await p.waitForSelector('#ask button.primary'); await p.click('#ask button.primary');
  for (let i = 0; i < 8; i++) {
    await p.waitForSelector('#ask .st-quizrows button');
    const q = await p.textContent('#ask h2');
    const rows = await p.$$('#ask .st-quizrows button');
    let pick = null;
    for (const r of rows) if (/none of these|not sure/i.test(await r.textContent())) pick = r;
    ok(!!pick, `question ${i + 1} has a "none" answer`);
    await (pick || rows[rows.length - 1]).click(); await p.waitForTimeout(80);
    if (i < 7) ok((await p.textContent('#ask h2')) !== q, `question ${i + 1} moved on`);
  }
  await p.waitForSelector('#answer', { timeout: 4000 });
  console.log(`     result: ${(await p.textContent('#answer h1')).trim()}`);
  ok(/\.html/.test(await p.getAttribute('#nexttool', 'href')), 'the result still offers a next tool');
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, 'result: nothing runs off the side at 360');

  await b.close();
  console.log(bad.length ? `\n${bad.length} failed:\n  ${bad.join('\n  ')}` : '\nstart walk: passed at 360');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });
