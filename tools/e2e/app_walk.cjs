// The MVP app (app/): a new person taps from Start to a finished plan on a phone, then marks move 1 done.
// Serve the repository (python3 -m http.server 8537), then: node tools/e2e/app_walk.cjs
// Env: SLAM_URL (default http://localhost:8537), WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const BASE = process.env.SLAM_URL || 'http://localhost:8537';
const OUT = process.env.WALK_OUT || null;

// What the person taps, by the question's words: a chip label, or a typed number.
const PICKS = [
  [/brought you here/, { chips: ['Getting out of debt', 'Having a cushion'], next: true }], [/feel about money/, { chip: 'Getting by' }],
  [/How old/, { chips: ['25 to 29', '27'] }], [/Who is this plan for/, { chip: 'Just me' }], [/make money/, { chip: 'A job' }], [/count on your money/, { chip: 'Just me', next: true }],
  [/Where do you live/, { chip: 'I rent' }], [/How often/, { chip: 'Every 2 weeks' }], [/each payday/, { type: '1800' }],
  [/retirement before/, { chip: 'Nothing yet' }], [/match what you put/, { chip: 'Not sure' }], [/^Home/, { chip: '$1,200' }],
  [/^Food/, { chip: '$400' }], [/Getting around/, { chip: 'Transit pass' }], [/Bills/, { chip: '$200' }], [/Fun/, { chip: '$300' }],
  [/What do you owe/, { list: async page => {
    await page.getByRole('button', { name: '+ Credit card' }).click(); await page.waitForTimeout(350);
    await page.getByRole('button', { name: '+ Student loan' }).click();
    await page.getByRole('button', { name: 'Add 2 debts' }).click();
    await page.locator('.ihead', { hasText: 'Credit card' }).click();
    await page.locator('.item.on input.num').first().fill('6000'); await page.locator('.item.on input.num').first().press('Tab');
    await page.locator('.item.on input.num').nth(1).fill('27'); await page.locator('.item.on input.num').nth(1).press('Tab');
    await page.locator('.item.on details.later summary').click();
    await page.locator('.item.on .chip', { hasText: 'Chase' }).click();
    await page.getByRole('button', { name: 'Done with this one' }).click();
    await page.locator('.ihead', { hasText: 'Student loan' }).click();
    await page.locator('.item.on .chip', { hasText: '$10,000' }).click();
    await page.getByRole('button', { name: 'Done with this one' }).click();
    await page.getByRole('button', { name: 'Done, next' }).click();
    return 13;
  } }],
  [/autopay/, { chip: 'No' }],
  [/Where is your money/, { list: async page => {
    await page.getByRole('button', { name: '+ Checking' }).click(); await page.waitForTimeout(350);
    await page.getByRole('button', { name: '+ Savings' }).click();
    await page.getByRole('button', { name: 'Add 2 accounts' }).click();
    for (const [name, amt] of [['Checking', '$500'], ['Savings', '$2,000']]) {
      await page.locator('.ihead', { hasText: name }).click();
      await page.locator('.item.on .chip', { hasText: amt }).first().click();
      await page.getByRole('button', { name: 'Done with this one' }).click();
    }
    await page.getByRole('button', { name: 'Done, next' }).click();
    return 10;
  } }],
  [/work to be optional/, { chip: 'By 60' }], [/health insurance/, { chip: 'Through my job' }], [/highest deductible/, { chip: '$500' }],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}/app/`);
  await page.getByRole('button', { name: 'Find out' }).click();
  let taps = 1, screens = 0;
  for (; screens < 40; screens++) {
    await page.waitForTimeout(120);
    if (/#\/reveal/.test(page.url())) {
      if (OUT) { await page.waitForTimeout(3200); await page.screenshot({ path: `${OUT}/reveal.png` }); }
      if (!(await page.getByRole('button', { name: 'Save my plan' }).count())) errors.push('reveal: no Save my plan');
      await page.getByRole('button', { name: 'See my 3 moves' }).click(); taps++;
    }
    if (/#\/plan/.test(page.url())) break;
    const q = (await page.locator('main.ask h1').textContent()).trim();
    const hit = PICKS.find(([re]) => re.test(q));
    if (!hit) throw new Error(`No answer for: ${q}`);
    const a = hit[1];
    if (OUT && screens < 3) await page.screenshot({ path: `${OUT}/q${screens}.png` });
    if (a.list) { if (OUT) await page.screenshot({ path: `${OUT}/list${screens}.png`, fullPage: true }); taps += await a.list(page); continue; }
    if (a.chips) for (const c of a.chips) { await page.getByRole('button', { name: c, exact: false }).first().click(); taps++; }
    if (a.chip) { await page.getByRole('button', { name: a.chip, exact: false }).first().click(); taps++; }
    if (a.type) { await page.fill('input.num', a.type); await page.getByRole('button', { name: 'Use this' }).click(); taps += 2; }
    if (a.next) { await page.getByRole('button', { name: 'Next' }).click(); taps++; }
  }
  await page.waitForSelector('.moves');
  const moves = await page.locator('.move strong').allTextContents();
  const came = await page.locator('.card.came').textContent().catch(() => '');
  if (!/You came for: Getting out of debt.*You came for: Having a cushion/.test(came)) errors.push(`plan: no "you came for" line (${came})`);
  if (OUT) await page.screenshot({ path: `${OUT}/plan.png`, fullPage: true });
  await page.getByRole('button', { name: 'I did this' }).first().click();
  await page.waitForTimeout(150);
  if (!/#\/plan/.test(page.url())) await page.getByRole('button', { name: 'Back to my plan' }).click();
  const after = await page.locator('.move strong').allTextContents();
  await page.setViewportSize({ width: 1280, height: 900 });
  if (OUT) await page.screenshot({ path: `${OUT}/plan-1280.png`, fullPage: true });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  await browser.close();
  console.log(JSON.stringify({ screens, taps, came, moves, after, sideScroll: wide, errors }, null, 1));
  if (errors.length || wide || moves.length !== 3 || after[0] === moves[0]) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
