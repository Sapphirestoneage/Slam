// The walk for SLAM-TOOLS-1, on a phone 360 wide: the guided retirement calculator and the tools page.
//   (1) a 24-year-old taps "Max my Roth IRA" and fixes two guesses;
//   (2) a 35-year-old starts from "$80,000 a year" and plays this or that until the gap closes;
//   (3) someone with income above the Roth IRA phase-out sees the plain note and its "i";
//   (4) Start here, answered as a person in era 6, lands on the guided calculator;
//   (5) the tools page: search, Most used, every category, and a card opens its tool.
// Nobody may get stuck, and nothing may run off the side.
// Use: node tools/e2e/tools_walk.cjs            (serves the repository itself; no set-up, no network)
//      WALK_OUT=some/folder node tools/e2e/tools_walk.cjs   keeps a screenshot of every step
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const local = require('./local.cjs');

const OUT = process.env.WALK_OUT || null, bad = [];
const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}`); if (!yes) bad.push(what); };

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const BASE = await local.base(8797), b = await local.launch(chromium);
  const person = async () => { const p = await (await b.newContext({ viewport: { width: 360, height: 640 } })).newPage(); p.on('pageerror', e => bad.push('page error: ' + e.message)); return p; };
  const shot = async (p, name) => { if (OUT) await p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true }); };
  const fitsOn = async (p, where) => ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${where}: nothing runs off the side at 360`);
  const stepIs = async (p, n) => { await p.waitForFunction(k => document.querySelector('#main .st-eyebrow')?.textContent.trim().toLowerCase() === `step ${k} of 7`, n); };
  // A first-time visitor is asked what they spend a month before the rest is filled in (SLAM-NAV-2). Skip keeps the typical plan.
  const skip = async p => { if (await p.$('#askspend')) await p.click('#askspend button:text-is("Skip")'); await p.waitForSelector('#filled'); };
  const next = async (p, words, n, name) => { await p.click(`#main button:has-text("${words}")`); await stepIs(p, n); await fitsOn(p, `step ${n}`); if (name) await shot(p, name); };
  const change = async (p, key, { chip = null, type = null }) => { await p.click(`#row_${key} > button.st-btn`); if (chip) await p.click(`#row_${key} .st-chip:text-is("${chip}")`); else { await p.fill(`#f_${key}`, type); await p.locator(`#f_${key}`).blur(); } await p.waitForTimeout(80); };
  const gap = p => p.innerText('#gap');

  console.log('(1) 24, Max my Roth IRA, fixes two guesses');
  let p = await person();
  await p.goto(BASE + '/on-track-to-retire.html'); await p.waitForSelector('#start_roth'); await fitsOn(p, 'step 1'); await shot(p, 'retire-1-start');
  ok((await p.$$('.rg-start')).length === 5, 'five ways to start, one tap each');
  await p.click('#start_roth'); await stepIs(p, 2); await skip(p); await fitsOn(p, 'step 2'); await shot(p, 'retire-2-filled');
  ok((await p.$$('#filled .rg-guess')).length >= 5, 'the rest is filled in grey and marked Guess');
  ok(/625 a month/.test(await p.innerText('#filled')), 'the Roth IRA limit is $625 a month');
  await next(p, 'Show my chart', 3, 'retire-3-chart');
  ok(/At this pace you reach \$[\d,]+ by \d+, enough for \$[\d,]+ a year\./.test(await p.innerText('#answer')), 'one plain sentence on top of the chart');
  ok(!!(await p.$('#answer .sc-line')) && !!(await p.$('#math')), 'a growth curve, the target line and Show the math');
  await next(p, 'Make it real', 4);
  const before = await p.innerText('#answer .rg-answer');
  await change(p, 'age', { type: '24' }); await change(p, 'invested', { chip: '$0' });
  ok(/Exact/.test(await p.innerText('#row_age')) && /Close/.test(await p.innerText('#row_invested')), 'a typed value reads Exact and a tapped one reads Close');
  ok((await p.innerText('#answer .rg-answer')) !== before, 'the chart and the answer follow the change');
  ok(/gap/i.test(await gap(p)), 'the gap shows in dollars a year and in years'); await fitsOn(p, 'step 4, changed'); await shot(p, 'retire-4-make-it-real');
  if (await p.$('#main button:has-text("Find the leak")')) { await next(p, 'Find the leak', 5); await next(p, 'this or that', 6); for (let i = 0; i < 8 && await p.$('#opt_a'); i++) { await p.click('#opt_a'); await p.waitForTimeout(80); } }
  await p.click('#main button:has-text("See my plan")'); await stepIs(p, 7); await fitsOn(p, 'step 7');
  ok(/No gap/.test(await gap(p)), 'person 1 ends with the gap closed');
  ok(/account\.html/.test(await p.getAttribute('#savethis', 'href')) && /work\.html/.test(await p.getAttribute('#workwith', 'href')), 'Save this and Work with Eli are on the last screen');
  await p.close();

  console.log('(2) 35, starts from $80,000 a year, plays this or that until the gap closes');
  p = await person();
  await p.goto(BASE + '/on-track-to-retire.html'); await p.waitForSelector('#start_goal');
  await p.click('#start_goal'); await p.waitForSelector('#goal'); await shot(p, 'retire-1b-goal');
  ok((await p.$$eval('#goal .st-chip', c => c.map(x => x.textContent))).join() === '$40,000,$60,000,$80,000,$100,000', 'goal chips: $40k, $60k, $80k, $100k, and a box for another amount');
  await p.click('#goal .st-chip:text-is("$80,000")'); await stepIs(p, 2);
  ok(/\$80,000 a year/.test(await p.innerText('#filled')), 'the goal is kept, the monthly saving is worked out');
  await next(p, 'Show my chart', 3); await next(p, 'Make it real', 4);
  await change(p, 'age', { chip: '35' });
  ok(/short/.test(await gap(p)), 'starting at 35 opens a gap');
  await next(p, 'Find the leak', 5, 'retire-5-find-the-leak');
  ok(/Starting later/.test(await p.innerText('#leak')), 'the leak names its cause');
  const work = await p.$eval('#working', d => ({ open: d.open, words: d.querySelector('summary').textContent }));
  ok(!work.open && /^What's already working: gives back \$[\d,]+ a year$/.test(work.words), 'what gives back is one folded row, "What\'s already working"');
  ok(!/gives back/.test(await p.innerText('#leak figure')), 'the bars that show are only what widens the gap');
  ok(/Your biggest lever: .+\. The one change that matters most: .+/.test(await p.innerText('#lever')), 'one line: the biggest lever and the one change');
  await next(p, 'this or that', 6, 'retire-6-this-or-that');
  ok(!!(await p.$('#opt_a')) && !!(await p.$('#opt_b')), 'two choices on a card');
  let cards = 0;
  for (; cards < 8 && await p.$('#opt_a'); cards++) { const was = await gap(p); await p.click(cards % 2 ? '#opt_a' : '#opt_b'); await p.waitForTimeout(80); ok((await gap(p)) !== was, `card ${cards + 1}: the pick redraws the chart and the gap`); }
  ok(/No gap/.test(await gap(p)), `the gap is closed after ${cards} cards`); await shot(p, 'retire-6b-gap-closed');
  await next(p, 'See my plan', 7, 'retire-7-plan');
  ok((await p.$$('#summary .rg-picks li')).length === cards, 'the summary lists every pick');
  await p.click('#main button:has-text("Share this")');
  ok(!(await p.isChecked('#withnumbers')), 'Share this hides the amounts unless the box is ticked');
  await p.waitForTimeout(400); await p.reload(); await stepIs(p, 7); ok(true, 'the plan is still there after a reload');
  await p.close();

  console.log('(3) income above the Roth IRA phase-out');
  p = await person();
  await p.goto(BASE + '/on-track-to-retire.html'); await p.waitForSelector('#start_roth'); await p.click('#start_roth'); await stepIs(p, 2); await skip(p);
  await next(p, 'Show my chart', 3); await next(p, 'Make it real', 4);
  ok(!(await p.$('#rothnote')), 'no note before an income is entered');
  await change(p, 'income', { type: '200000' }); await p.waitForSelector('#rothnote');
  ok(/may not be allowed/.test(await p.innerText('#rothnote')), 'it says plainly that a direct Roth IRA contribution may not be allowed');
  await p.click('#rothnote .st-wayinfo');
  ok(/\$158,000/.test(await p.innerText('#rothnote [role=note]')) && /\$173,000/.test(await p.innerText('#rothnote [role=note]')), 'the "i" note gives the 2027 phase-out');
  await fitsOn(p, 'the Roth IRA note'); await shot(p, 'retire-4b-roth-income');
  await change(p, 'income', { chip: '$100,000' }); ok(!(await p.$('#rothnote')), 'under the phase-out the note goes away');
  // SLAM-NAV-1: the plan from step 2 is fixed; a change in Make it real moves the chart and shows as a gap
  const gap0 = await gap(p), stop0 = await p.innerText('#row_retireAge .rg-val'), said0 = await p.innerText('#answer .rg-answer');
  ok(/No gap/.test(gap0), 'before: the plan from step 2 holds');
  await change(p, 'spendYear', { chip: '$100,000' });
  ok(/short of \$100,000/.test(await gap(p)) && (await gap(p)) !== gap0, 'more spending in Make it real opens a gap');
  ok((await p.innerText('#row_retireAge .rg-val')) === stop0 && (await p.innerText('#answer .rg-answer')) === said0, 'the age to stop and the savings are not solved again');
  await change(p, 'spendYear', { chip: '$40,000' }); ok(/No gap/.test(await gap(p)), 'less spending closes it again'); await change(p, 'spendYear', { chip: '$100,000' }); await shot(p, 'retire-4d-spending-moves-the-gap');
  await p.click(`#main button:has-text("${(await p.$('#main button:has-text("Find the leak")')) ? 'Find the leak' : 'See my plan'}")`); await p.waitForTimeout(100);
  ok(/Step [57] of 7/i.test(await p.innerText('#main .st-eyebrow')), 'person 3 moves on');
  await p.close();

  // SLAM-TOOLS-2: the catch-up, the married Roth IRA range, and the invested guess that follows the age
  console.log('(3b) 55, Max both: the catch-up totals; married above $250,000: the married note; 30 next to 50: another invested guess');
  p = await person();
  await p.goto(BASE + '/on-track-to-retire.html'); await p.waitForSelector('#start_both');
  ok(/\$8,500/.test(await p.innerText('#ask')) && /\$11,750/.test(await p.innerText('#ask')) && /\$1,100/.test(await p.innerText('#ask')), 'the first screen names the catch-up amounts');
  await p.click('#start_both'); await stepIs(p, 2); await skip(p);
  ok(/\$21,000/.test(await p.innerText('#filled')) && /2,750 a month/.test(await p.innerText('#filled')), 'at the grey age of 30: $21,000 invested and the standard $2,750 a month');
  await next(p, 'Show my chart', 3); await next(p, 'Make it real', 4);
  await change(p, 'age', { chip: '50' });
  ok(/\$133,000/.test(await p.innerText('#row_invested')) && /Guess/.test(await p.innerText('#row_invested')), 'at 50 the invested guess is $133,000, still marked Guess');
  await change(p, 'age', { chip: '55' });
  ok(/\$239,000/.test(await p.innerText('#row_invested')), 'at 55 it is $239,000');
  ok(/3,550 a month/.test(await p.innerText('#row_monthly')), 'Max both at 55 is $3,550 a month ($42,600 a year)');
  const cu = await p.innerText('#catchup');
  ok(/\$8,500 more in a 401\(k\)/.test(cu) && /\$1,100 more in an IRA/.test(cu) && /\$42,600 a year/.test(cu), 'a note names the catch-up and the total');
  await change(p, 'age', { chip: '60' }); ok(/\$11,750 more in a 401\(k\)/.test(await p.innerText('#catchup')), 'at 60 the higher 401(k) catch-up');
  await change(p, 'invested', { chip: '$100,000' }); await change(p, 'age', { chip: '55' });
  ok(/\$100,000/.test(await p.innerText('#row_invested')), 'an amount the person set does not move with the age');
  await change(p, 'income', { type: '255000' }); await p.waitForSelector('#rothnote');
  ok(/filing on your own/.test(await p.innerText('#rothnote')) && /married, filing together/.test(await p.innerText('#rothnote')), 'filing not known: both main ranges are spoken to');
  await p.click('#row_filing .st-chip:text-is("Married, together")'); await p.waitForTimeout(80);
  ok(/married, filing together, a direct Roth IRA contribution may be smaller/.test(await p.innerText('#rothnote')), 'married, $255,000: the married note');
  await p.click('#rothnote .st-wayinfo'); const info = await p.innerText('#rothnote [role=note]');
  ok(/\$250,000 to \$260,000/.test(info) && !/\$158,000/.test(info), 'its "i" gives the married range only');
  await fitsOn(p, 'the catch-up and the married note'); await shot(p, 'retire-4c-catch-up-married');
  await p.close();

  console.log('(4) Start here, as a person in era 6, lands on the guided calculator');
  p = await person();
  const tools = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', 'site', 'era.json'), 'utf8')).tools;
  ok(tools['6'] === 'retire' && tools['7'] === 'retire', 'eras 6 and 7 name the retirement tool as their first move');
  await p.goto(BASE + '/index.html'); await p.click('.si-start a'); await p.waitForSelector('#ask .st-chip');
  const tap = async t => { await p.click(`#ask .st-chip:text-is("${t}")`); await p.waitForTimeout(60); };
  for (const t of process.env.ERA6 ? process.env.ERA6.split('|') : ERA6) { if (t === 'Next') await p.click('#ask .st-btn.primary'); else await tap(t); }
  await p.waitForSelector('#answer');
  console.log(`     result: ${(await p.textContent('#answer h1, #answer h2')).trim()}; first move opens ${await p.getAttribute('#nexttool', 'href')}`);
  ok((await p.getAttribute('#nexttool', 'href')) === 'on-track-to-retire.html', 'the first move opens on-track-to-retire.html');
  await p.click('#nexttool'); await p.waitForSelector('#start_roth'); ok(true, 'and that page is the guided calculator'); await fitsOn(p, 'the calculator, from Start here');
  await p.close();

  console.log('(5) the tools page');
  p = await person();
  await p.goto(BASE + '/library.html'); await p.waitForSelector('#main h1'); await fitsOn(p, 'the tools page'); await shot(p, 'tools-page');
  const text = await p.innerText('#main');
  ok(!!(await p.$('#main input[type=search]')), 'a search box on top');
  ok(/Most used/.test(text), 'Most used'); ok((await p.innerText('#main h1')) === 'Tools' && /Pick the question you have\./.test(text), 'the heading is Tools');
  for (const g of ['Debt and credit', 'Spending', 'Home', 'Your future', 'Safety net', 'Work and pay', 'Together']) ok(text.includes(g), `category: ${g}`);
  ok(text.indexOf('Most used') < text.indexOf('Debt and credit'), 'Most used comes before the categories');
  await p.click('#main a[href="on-track-to-retire.html"]'); await p.waitForSelector('#start_roth'); ok(true, 'a card opens its tool');
  await p.goto(BASE + '/index.html');
  ok(!/\b20 (money )?questions\b/.test(await p.innerText('body')), 'the home page has no hard-coded count');
  await p.click('#main a:has-text("See all questions")'); await p.waitForURL(/library\.html/); ok(true, '"See all questions" opens the tools page');
  await p.close();

  await b.close();
  console.log(bad.length ? `\n${bad.length} failed:\n  ${bad.join('\n  ')}` : '\ntools walk: passed at 360');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FAILED', e.message); process.exit(1); });

// The answers of a person in era 6 on the era check (the chips of find-your-era.html, in order).
const ERA6 = ['Under 25', '$2,000 to $2,999', '6 months or more', 'None of these', 'Next', '$10,000 to $49,999', '$250 to $499', 'Yes, the most allowed'];
