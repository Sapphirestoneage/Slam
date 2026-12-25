// The MVP app (app/): a new person taps from Start to a finished plan on a phone, marks move 1 done, then visits
// the Path and Profile tabs, the menu, and the desk layout at 1280 wide.
// Run: node tools/e2e/app_walk.cjs   (it serves the repository itself; a server already on port 8537 is used when
// there is one)
// Env: SLAM_URL (default http://localhost:8537), WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
let BASE;
const OUT = process.env.WALK_OUT || null;

// What the person taps, by the question's words: a chip label, or a typed number.
const PICKS = [
  [/brought you here/, { chips: ['Getting out of debt', 'Having a cushion'], next: true }], [/feel about money/, { chip: 'Getting by' }],
  [/How old/, { chips: ['25 to 29', '27'] }], [/Who is this plan for/, { chip: 'Just me' }], [/What do you do/, { chip: 'A job', next: true }], [/anything else come in/, { chip: 'Nothing else comes in' }], [/count on your money/, { chip: 'Just me', next: true }],
  [/Where do you live/, { chip: 'I rent' }], [/How often/, { chip: 'Every 2 weeks' }], [/each payday/, { type: '1800' }],
  [/retirement before/, { chip: 'Nothing yet' }], [/match what you put/, { chip: 'Not sure' }], [/^Home/, { range: '$800 to $1,200' }],
  [/^Food/, { range: '$200 to $400' }], [/Getting around/, { chip: 'Transit pass' }], [/Bills/, { range: '$100 to $200' }], [/Fun/, { range: '$150 to $300' }],
  // The lists come first, with no amounts: tap the kinds, add them, go on.
  [/What do you owe/, { list: async page => {
    await page.getByRole('button', { name: '+ Credit card' }).click(); await page.waitForTimeout(350);
    await page.getByRole('button', { name: '+ Student loan' }).click();
    await page.getByRole('button', { name: 'Add 2 debts' }).click();
    if (await page.locator('.item.on').count()) throw new Error('the list page opened a line for its amount');
    await page.getByRole('button', { name: 'Done, next' }).click();
    return 4;
  } }],
  [/Where is your money/, { list: async page => {
    await page.getByRole('button', { name: '+ Checking' }).click(); await page.waitForTimeout(350);
    await page.getByRole('button', { name: '+ Savings' }).click();
    await page.getByRole('button', { name: 'Add 2 accounts' }).click();
    await page.getByRole('button', { name: 'Done, next' }).click();
    return 4;
  } }],
  // The amounts, later: the first line that needs a balance is open, and going on with a blank is allowed.
  [/amounts: what do you owe/, { list: async page => {
    if (!(await page.getByRole('button', { name: 'Go on, I will fill the rest in later' }).isEnabled())) throw new Error('a blank balance holds the person back');
    if (!(await page.locator('.item.on').count())) await page.locator('.ihead', { hasText: 'Credit card' }).click();
    await page.locator('.item.on input.num').first().fill('6000'); await page.locator('.item.on input.num').first().press('Tab');
    await page.locator('.item.on input.num').nth(1).fill('27'); await page.locator('.item.on input.num').nth(1).press('Tab');
    await page.locator('.item.on details.later summary').click();
    await page.locator('.item.on .chip', { hasText: 'Chase' }).click();
    await page.getByRole('button', { name: 'Done with this one' }).click();
    await page.locator('.ihead', { hasText: 'Student loan' }).click();
    await page.locator('.item.on .chip', { hasText: '$10,000' }).click();
    await page.getByRole('button', { name: 'Done with this one' }).click();
    await page.getByRole('button', { name: 'Done, next' }).click();
    return 9;
  } }],
  [/autopay/, { chip: 'No' }],
  [/amounts: about how much is in each/, { list: async page => {
    await page.locator('.item.on .ihead').click().catch(() => {});
    for (const [name, amt] of [['Checking', '$500'], ['Savings', '$2,000']]) {
      await page.locator('.ihead', { hasText: name }).click();
      await page.locator('.item.on .chip', { hasText: amt }).first().click();
      await page.getByRole('button', { name: 'Done with this one' }).click();
    }
    await page.getByRole('button', { name: 'Done, next' }).click();
    return 6;
  } }],
  [/work to be optional/, { chip: 'By 60' }], [/health insurance/, { chip: 'Through my job' }], [/highest deductible/, { chip: '$500' }],
  [/past due or in collections/, { chip: "No, I'm up to date" }], [/how long could you cover/, { chip: '1 to 3 months' }],
];

(async () => {
  BASE = await local.base(8537);
  const browser = await require('./local.cjs').launch(chromium);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}/app/`);
  if (await page.locator('.menubtn').count()) errors.push('the Menu shows on Start, before the plan has been shown');
  await page.getByRole('button', { name: 'Find out' }).click();
  await page.waitForTimeout(200);
  // From the first question on, the Menu is there: a person can jump ahead to any stage and come back.
  if (!(await page.locator('.menubtn').count())) errors.push('no Menu on the first question: there is no way to jump ahead');
  for (const to of ['actual', 'onepage', 'path', 'charts', 'sims', 'whatif', 'export']) {
    await page.goto(`${BASE}/app/#/${to}`); await page.waitForTimeout(250);
    if (!page.url().includes(`#/${to}`)) errors.push(`jump ahead: ${to} sent the person to ${page.url().split('#')[1]}`);
    if (/Something broke|did not load|NaN|undefined/.test(await page.locator('#app').innerText())) errors.push(`jump ahead: ${to} shows a broken page`);
  }
  await page.goto(`${BASE}/app/#/plan`); await page.waitForSelector('.openbar');
  if (!/questions still open/.test(await page.locator('.openbar').innerText())) errors.push('jump ahead: Today does not say what is still open');
  if (/Exact numbers/.test(await page.locator('#app').innerText())) errors.push('jump ahead: Today says "Exact numbers" with questions open');
  await page.getByRole('button', { name: 'Pick up where I left off' }).click(); await page.waitForSelector('main.ask h1');
  if (!/brought you here/.test(await page.locator('main.ask h1').textContent())) errors.push('jump ahead: "Pick up where I left off" did not go back to the first open question');
  let taps = 1, screens = 0;
  for (; screens < 40; screens++) {
    await page.waitForTimeout(120);
    if (/#\/reveal/.test(page.url())) {
      if (OUT) { await page.waitForTimeout(3200); await page.screenshot({ path: `${OUT}/reveal.png` }); }
      if (!(await page.getByRole('button', { name: 'Save my plan' }).count())) errors.push('reveal: no Save my plan');
      await page.getByRole('button', { name: 'See what to do first' }).click(); taps++;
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
    // A range fills the box with its middle: Next takes it. The box to type is always in view.
    if (a.range) { await page.locator('.amt2 .ranges').getByRole('button', { name: a.range, exact: true }).click(); await page.locator('.amt2 .typed button.primary').click(); taps += 2; }
    if (a.type) { await page.fill('input.num', a.type); await page.locator('.typed button.primary').click(); taps += 2; }
    if (a.next) { await page.getByRole('button', { name: 'Next', exact: true }).click(); taps++; }
  }
  await page.waitForSelector('.moves');
  const moves = await page.locator('.move strong').allTextContents();
  const came = await page.locator('.card.came').textContent().catch(() => '');
  if (!/You came for: getting out of debt, having a cushion/.test(came)) errors.push(`today: no "you came for" line (${came})`);
  // Today is short: the answer, one move showing, four numbers. A phone has no bar at the bottom: the L waits
  // behind the Menu button, top left.
  const today = await page.evaluate(() => ({
    tall: document.documentElement.scrollHeight, tiles: document.querySelectorAll('.tiles.four .tile').length,
    showing: [...document.querySelectorAll('.move')].filter(m => m.checkVisibility()).length,
    rail: document.querySelector('.rail')?.checkVisibility() ?? false, menuAt: Math.round(document.querySelector('.menubtn').getBoundingClientRect().left),
  }));
  if (today.tiles !== 4 || today.showing !== 1 || today.rail || today.menuAt > 24 || today.tall > 2400) errors.push(`today: ${JSON.stringify(today)}`);
  if (OUT) await page.screenshot({ path: `${OUT}/plan.png`, fullPage: true });
  await page.getByRole('button', { name: 'I did this' }).first().click();
  await page.waitForTimeout(150);
  if (!/#\/plan/.test(page.url())) await page.getByRole('button', { name: 'Back to my plan' }).click();
  const after = await page.locator('.move strong').allTextContents();
  // The path: nine steps, the one you are on open. Profile: its groups, all closed. The menu: every tool, behind
  // closed groups, and Esc closes it. Then back to Today.
  // from(part, name): open the menu and tap a line of it. part: '.panel' (the left arm and More) or '.todo' (the bottom arm).
  const from = async (part, name) => {
    await page.locator('.menubtn').first().click(); await page.waitForSelector('.drawer');
    const line = page.locator(`.drawer ${part} .mlist > button`, { hasText: name }).first();
    if (!(await line.isVisible())) await page.locator('.drawer .mgroup > summary', { hasText: 'More' }).click();
    await line.click(); await page.waitForSelector('.drawer', { state: 'detached' });
  };
  await from('.panel', 'The road'); await page.waitForSelector('.step');
  const path = await page.evaluate(() => ({ steps: document.querySelectorAll('.step').length, open: document.querySelectorAll('.step[open]').length, now: document.querySelectorAll('.step.now[open] .move').length }));
  if (path.steps !== 9 || path.open !== 1 || path.now !== 1) errors.push(`path: ${JSON.stringify(path)}`);
  if (OUT) await page.screenshot({ path: `${OUT}/path.png`, fullPage: true });
  await from('.panel', 'Profile'); await page.waitForSelector('.pgroup');
  const prof = await page.evaluate(() => ({ groups: document.querySelectorAll('.pgroup').length, open: document.querySelectorAll('.pgroup[open]').length }));
  if (prof.groups < 8 || prof.open) errors.push(`profile: ${JSON.stringify(prof)}`);
  await page.locator('.menubtn').click(); await page.waitForSelector('.panel');
  // The L over the page: the left arm in the panel, the bottom arm along the bottom of the screen, More closed.
  const menu = await page.evaluate(() => {
    const todo = document.querySelector('.drawer > .todo').getBoundingClientRect(), panel = document.querySelector('.panel').getBoundingClientRect();
    return { open: document.querySelectorAll('.drawer details[open]').length, tools: document.querySelectorAll('.drawer .mlist > :is(button, a)').length,
      l: panel.left === 0 && Math.round(todo.bottom) === innerHeight && Math.round(todo.width) === innerWidth && panel.bottom <= todo.top + 1 };
  });
  menu.arms = await page.locator('.drawer .marm .mlist > button').allTextContents();
  menu.more = await page.locator('.drawer .mgroup .mlist > button').allTextContents();
  if (menu.open || menu.tools < 25 || !menu.l || menu.arms.join() !== 'The road,Money in,Money out,What you owe,What you have,Goals and life,My ratios,One-page plan,What if,Calculators,Tasks,Charts,Show the math,Share'
    || menu.more.slice(0, 2).join() !== 'Profile,Learn') errors.push(`menu: ${JSON.stringify(menu)}`);
  await page.keyboard.press('Escape'); await page.waitForSelector('.panel', { state: 'detached' });
  // The L (ticket 28): every tab of "your stuff" and "things to do" opens its page from the menu.
  for (const name of menu.arms) {
    await page.locator('.menubtn').first().click(); await page.waitForSelector('.panel');
    await page.locator('.drawer .marm .mlist > button', { hasText: name }).click(); await page.waitForSelector('.panel', { state: 'detached' });
    await page.waitForTimeout(250);
    if (!(await page.locator('main').count()) || /#\/plan/.test(page.url())) errors.push(`the L: ${name} did not open (${page.url()})`);
  }
  // Experiments and depth: the calculator library in eight closed groups, a deck of gates, and a calculator that
  // can be tried in a sim. Main stays as it was until a sim is made Main.
  const at = async route => { await page.evaluate(r => { location.hash = `#/${r}`; }, route); await page.waitForTimeout(500); };
  await at('sims'); await page.waitForSelector('details.card.fold');
  const lib = await page.evaluate(() => ({ groups: document.querySelectorAll('main > details.card.fold').length, open: document.querySelectorAll('main > details.card.fold[open]').length }));
  if (lib.groups !== 8 || lib.open) errors.push(`library: ${JSON.stringify(lib)}`);
  await at('deck/gates-debtfree'); await page.waitForSelector('details.card.fold');
  const gates = await page.evaluate(() => ({ cards: document.querySelectorAll('details.card.fold').length, open: document.querySelectorAll('details.card.fold[open]').length, h1: document.querySelector('h1')?.textContent }));
  if (gates.cards < 5 || gates.open || gates.h1 !== 'Gates to debt-free') errors.push(`gates: ${JSON.stringify(gates)}`);
  await at('sims/afford'); await page.waitForSelector('.lead');
  const yes = await page.locator('.lead').first().textContent();
  if (!/^Yes/.test(yes)) errors.push(`afford: ${yes}`);
  await page.getByRole('button', { name: 'Sim 1', exact: true }).click(); await page.waitForSelector('details.fold summary');
  const sim1 = await page.evaluate(() => JSON.parse(localStorage.getItem('slam_plan_v1')));
  if (!sim1.scen?.[0]?.stretches?.length || (sim1.stretches ?? []).length) errors.push(`sim 1: ${JSON.stringify([sim1.scen, sim1.stretches])}`);
  await page.locator('.menubtn').first().click(); await page.locator('.panel .mlist.home > button', { hasText: 'Today' }).click(); await page.waitForSelector('.moves');
  await page.setViewportSize({ width: 1280, height: 900 });
  if (OUT) await page.screenshot({ path: `${OUT}/plan-1280.png`, fullPage: true });
  await page.waitForSelector('.deskrow');
  const desk = await page.evaluate(() => {
    const todo = document.querySelector('.rail .marm.todo').getBoundingClientRect(), stuff = document.querySelector('.rail .marm.stuff').getBoundingClientRect();
    return { rail: Math.round(document.querySelector('.rail').getBoundingClientRect().width), menuBtn: document.querySelector('.menubtn')?.checkVisibility() ?? false, showing: [...document.querySelectorAll('.move')].filter(m => m.checkVisibility()).length,
      // The L on a laptop: "your stuff" is in the rail, "things to do" runs along the bottom, right of the rail.
      l: stuff.right <= 208 && todo.left === 208 && Math.round(todo.bottom) === innerHeight };
  });
  if (desk.rail !== 208 || desk.menuBtn || desk.showing !== after.length || !desk.l) errors.push(`desk: ${JSON.stringify(desk)}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  await browser.close();
  console.log(JSON.stringify({ screens, taps, came, moves, after, sideScroll: wide, errors }, null, 1));
  if (errors.length || wide || moves.length !== 3 || after[0] === moves[0]) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
