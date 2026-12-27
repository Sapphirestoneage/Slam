// Three-pass onboarding, walked by a made-up person: the link that turns it on, the three pass pages, a parked question,
// the switch off and on again with every answer kept. At 390 and 1280 wide.
// Run: node tools/e2e/passes_walk.cjs   Env: SLAM_URL, WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
const OUT = process.env.WALK_OUT || null;

(async () => {
  const BASE = await local.base(8537), browser = await local.launch(chromium), errors = [];
  for (const [w, height] of [[390, 844], [1280, 900]]) {
    const page = await (await browser.newContext({ viewport: { width: w, height } })).newPage(), asked = [], passes = [];
    const tap = (name, o = {}) => page.getByRole('button', { name, ...o }).first().click();
    const plan = () => page.evaluate(() => JSON.parse(localStorage.getItem('slam_plan_v1')));
    const shot = n => (OUT ? page.screenshot({ path: `${OUT}/${w}-${n}.png`, fullPage: true }) : null);
    const wide = async at => { if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) errors.push(`${w} ${at}: scrolls sideways`); };
    page.on('pageerror', e => errors.push(`${w}: ${e.message}`));
    const list = async (kinds, add) => {
      for (const k of kinds) { await tap(k); await page.waitForTimeout(350); }
      await tap(add);
      for (const _ of kinds) { await page.locator('.item.on .chip').first().click(); await tap('Done with this one'); }
      await tap('Done, next');
    };
    const type = async v => { await page.fill('input.num', v); await page.locator('.typed button.primary').click(); };
    const next = () => tap('Next', { exact: true });
    const DO = [
      [/brought you here/, async () => { await tap('Getting out of debt'); await next(); }], [/How old/, () => type('31')],
      [/What do you do/, async () => { await tap('A job'); await next(); }], [/Who is this plan for/, () => tap('Just me')],
      [/Where is your money/, () => list(['+ Checking', '+ Savings'], 'Add 2 accounts')], [/What do you owe/, () => list(['+ Credit card', '+ Student loan'], 'Add 2 debts')],
      [/quick checks/, async () => { for (const c of ['Through my job', "No, I'm up to date", '1 to 3 months']) await tap(c); await next(); }],
      [/How often/, () => tap('Every 2 weeks')], [/each payday/, () => type('1900')], [/anything else come in/, () => tap('Nothing else comes in')],
      [/goes out in a month/, () => type('3300')], [/how much cash/, () => type('2500')], [/how much do you owe/, () => type('21000')],
      [/in each one/, async () => { for (const n of ['1000', '1500', '6000', '15000']) { await page.locator('.callpad').focus(); await page.keyboard.type(n); await page.keyboard.press('Enter'); await page.waitForTimeout(80); } }],
      [/what rate/, async () => { await tap('25%'); await page.locator('.qrow').nth(1).getByRole('button', { name: 'Not sure' }).click(); await shot('rates'); await wide('rates'); await next(); }],
      [/does it go/, () => tap('About right')], [/match what you put/, () => tap("I don't know. Park it and keep going")],
      [/retirement before/, () => tap('Nothing yet')], [/count on your money/, async () => { await tap('Just me'); await next(); }], [/work to be optional/, () => tap('By 60')],
    ];
    await page.goto(`${BASE}/app/#/three`);
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(250);
      const url = page.url();
      if (/#\/reveal/.test(url)) break;
      if (/#\/pass\//.test(url)) {
        const id = url.split('pass/')[1];
        passes.push(id); await page.waitForSelector('main.pass');
        if (id === 'p2') { await shot('p2-guess'); await tap('$250 to $1,000'); await page.waitForTimeout(250); if (!/left/.test(await page.locator('main.pass').innerText())) errors.push(`${w}: no number after the guess`); }
        if (id === 'p3' && !/Parked: Job's 401\(k\) match/.test(await page.locator('main.pass').innerText())) errors.push(`${w}: the parked question is not in the homework`);
        await shot(id); await wide(id);
        await tap(id === 'p3' ? 'See the plan' : /^Start Pass/);
        continue;
      }
      const q = (await page.locator('main.ask h1').first().innerText()).trim(), hit = DO.find(([re]) => re.test(q));
      if (!hit) throw new Error(`No answer for: ${q}`);
      if (!asked.length) { await shot('q'); await wide('q'); }
      asked.push(q); await hit[1]();
    }
    if (passes.join() !== 'p1,p2,p3') errors.push(`${w}: pages at the end of the passes: ${passes}`);
    if (new Set(asked).size !== asked.length) errors.push(`${w}: a question was asked twice: ${asked}`);
    await tap('See what to do first'); await page.waitForTimeout(300);
    const was = await plan();
    await page.goto(`${BASE}/app/#/call`); await page.waitForSelector('.passcard'); await shot('call'); await wide('call');
    await tap('Turn off'); await page.waitForTimeout(200);
    const off = await plan();
    if (off.way || JSON.stringify(off.a) !== JSON.stringify(was.a)) errors.push(`${w}: the switch off changed an answer`);
    if (!/onboarding: off/.test(await page.locator('.passcard').innerText())) errors.push(`${w}: the card does not say off`);
    await shot('call-off');
    await tap('Turn on'); await page.waitForTimeout(400);
    if ((await plan()).way !== 'three') errors.push(`${w}: the switch did not turn on`);
    console.log(`${w}: ${asked.length} questions, passes ${passes}`);
  }
  await browser.close();
  console.log(errors.length ? `FAIL\n${errors.join('\n')}` : 'The three passes work end to end.');
  process.exit(errors.length ? 1 : 0);
})();
