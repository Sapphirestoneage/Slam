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

// A list on the way in: tap the kinds, add them, then the bank of each. Gives back the number of taps.
async function tapList(page, kinds, add) {
  for (const k of kinds) { await page.getByRole('button', { name: k }).click(); await page.waitForTimeout(350); }
  await page.getByRole('button', { name: add }).click();
  for (let i = 0; i < kinds.length; i++) {
    if (await page.locator('.item.on input.num').count()) throw new Error('the way in asks for a balance on a line');
    await page.locator('.item.on .chip').first().click();
    await page.getByRole('button', { name: 'Done with this one' }).click();
  }
  await page.getByRole('button', { name: 'Done, next' }).click();
  return kinds.length * 3 + 2;
}
// What the person taps, by the question's words: a chip label, or a typed number.
const PICKS = [
  [/brought you here/, { chips: ['Getting out of debt', 'Having an emergency fund'], next: true }], [/feel about money/, { chip: 'Getting by' }],
  [/How old/, { chips: ['25 to 29', '27'] }], [/Who is this plan for/, { chip: 'Just me' }], [/What do you do/, { chip: 'A job', next: true }], [/anything else come in/, { chip: 'Nothing else comes in' }], [/count on your money/, { chip: 'Just me', next: true }],
  [/Where do you live/, { chip: 'I rent' }], [/How often/, { chip: 'Every 2 weeks' }], [/each payday/, { type: '1800' }],
  [/retirement before/, { chip: 'Nothing yet' }], [/match what you put/, { chip: 'Not sure' }], [/^Home/, { range: '$800 to $1,200' }],
  [/^Food/, { range: '$200 to $400' }], [/Getting around/, { chip: 'Transit pass' }], [/Bills/, { range: '$100 to $200' }], [/Fun/, { range: '$150 to $300' }],
  // The lists on the way in are taps alone: the kinds, how many, and the bank of each. No balance is asked per line.
  [/What do you owe/, { list: page => tapList(page, ['+ Credit card', '+ Student loan'], 'Add 2 debts') }],
  [/Where is your money/, { list: page => tapList(page, ['+ Checking', '+ Savings'], 'Add 2 accounts') }],
  // Then one rough total each, on its own screen.
  [/how much cash do you have/, { range: '$1,000 to $3,000' }], [/how much do you owe/, { range: '$15,000 to $30,000' }],
  [/quick checks/, { chips: ['Through my job', "No, I'm up to date", '1 to 3 months'], next: true }],
  [/autopay/, { chip: 'No' }],
  [/how much goes out in a month/, { range: '$2,500 to $3,500' }],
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
  await page.locator('.menubtn').waitFor({ timeout: 5000 }).catch(() => {}); // the screen's file loads on first use
  // From the first question on, the Menu is there: a person can jump ahead to any stage and come back.
  if (!(await page.locator('.menubtn').count())) errors.push('no Menu on the first question: there is no way to jump ahead');
  for (const to of ['actual', 'onepage', 'path', 'charts', 'sims', 'whatif', 'export', 'paycheck', 'taxview', 'docs']) {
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
  const graphs = [];
  for (; screens < 40; screens++) {
    await page.waitForTimeout(120);
    if (/#\/reveal/.test(page.url())) {
      if (OUT) { await page.waitForTimeout(3200); await page.screenshot({ path: `${OUT}/reveal.png` }); }
      if (!(await page.getByRole('button', { name: 'Save my plan' }).count())) errors.push('reveal: no Save my plan');
      await page.getByRole('button', { name: 'See what to do first' }).click(); taps++;
    }
    if (/#\/plan/.test(page.url())) break;
    // The end of a part: its graph, once, then on.
    if (/#\/see\//.test(page.url())) {
      graphs.push(page.url().split('see/')[1]);
      if (!(await page.locator('main.part svg.chart').count())) errors.push(`${page.url().split('#')[1]}: no graph`);
      await page.getByRole('button', { name: /^(Next|Keep going and make it sharper)$/ }).click(); taps++;
      continue;
    }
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
  if (graphs.join() !== 'spend,have,debt,future') errors.push(`the graphs at the end of the parts: ${graphs}`);
  await page.waitForSelector('.moves');
  const moves = await page.locator('.move strong').allTextContents();
  // On a phone Today shows the one next thing to do; the whole list (three for this person) is on Tasks.
  const to = async r => { await page.evaluate(x => { location.hash = `#/${x}`; }, r); await page.waitForTimeout(500); };
  await to('tasks'); await page.waitForSelector('.mv .moves');
  const all = await page.locator('.mv .move strong').allTextContents();
  if (all.length !== 3 || all[0] !== moves[0]) errors.push(`tasks: the whole list is ${JSON.stringify(all)}, and Today shows ${JSON.stringify(moves)}`);
  await to('plan'); await page.waitForSelector('.moves');
  // Today is short: the answer, one move showing, four numbers. Along the bottom of a phone, the five places; the
  // Menu button, top left, holds the same five with every screen in them.
  const today = await page.evaluate(() => ({
    tall: document.documentElement.scrollHeight, tiles: document.querySelectorAll('.tiles.four .tile').length,
    showing: [...document.querySelectorAll('.move')].filter(m => m.checkVisibility()).length,
    rail: document.querySelector('.rail')?.checkVisibility() ?? false, menuAt: Math.round(document.querySelector('.menubtn').getBoundingClientRect().left),
    bar: [...document.querySelectorAll('.placebar > button')].map(b => b.textContent).join(), on: document.querySelector('.placebar > button.on')?.textContent,
    barAt: Math.round(innerHeight - document.querySelector('.placebar').getBoundingClientRect().bottom),
  }));
  if (today.tiles !== 4 || today.showing !== 1 || today.rail || today.menuAt > 24 || today.tall > 2000 || today.bar !== 'Today,My money,Plan,What if,Me' || today.on !== 'Today' || today.barAt !== 0) errors.push(`today: ${JSON.stringify(today)}`);
  if (OUT) await page.screenshot({ path: `${OUT}/plan.png`, fullPage: true });
  await page.getByRole('button', { name: 'I did this' }).first().click();
  await page.waitForTimeout(150);
  if (!/#\/plan/.test(page.url())) await page.getByRole('button', { name: 'Back to my plan' }).click();
  const after = await page.locator('.move strong').allTextContents();
  // The path: nine steps, the one you are on open. Profile: its groups, all closed. The menu: every tool, behind
  // closed groups, and Esc closes it. Then back to Today.
  // from(part, name): open the menu, open the place that holds the line, and tap the line.
  const from = async (part, name) => {
    await page.locator('.menubtn').first().click(); await page.waitForSelector('.drawer');
    const line = page.locator(`.drawer ${part} .mlist > button`, { hasText: name }).first();
    if (!(await line.isVisible())) await page.locator('.drawer .mgroup', { has: page.locator('.mlist > button', { hasText: name }) }).first().locator('> summary').click();
    await line.click(); await page.waitForSelector('.drawer', { state: 'detached' });
  };
  // The road is the map (SLAM-VISION-1 part 6): closed at first, only the four sections and the lit path show. A tap
  // opens the section you are in, then the step you are on with its next move, without leaving the page.
  await from('.panel', 'The road'); await page.waitForSelector('.map');
  const top = await page.evaluate(() => ({ secs: document.querySelectorAll('.msec').length, open: document.querySelectorAll('.map details[open]').length, here: document.querySelectorAll('.msec.here').length, lit: document.querySelectorAll('.roadmap .road li').length }));
  if (top.secs !== 4 || top.open !== 0 || top.here !== 1 || top.lit !== 9) errors.push(`map, top layer: ${JSON.stringify(top)}`);
  await page.locator('.msec.here > .msecbox > summary').click(); await page.locator('.msec.here .step.now > summary').click(); await page.waitForSelector('.step.now[open] .move');
  const path = await page.evaluate(() => ({ steps: document.querySelectorAll('.step').length, open: document.querySelectorAll('.step[open]').length, now: document.querySelectorAll('.step.now[open] .move').length, at: location.hash }));
  if (path.steps < 1 || path.open !== 1 || path.now !== 1 || path.at !== '#/path') errors.push(`path: ${JSON.stringify(path)}`);
  if (OUT) await page.screenshot({ path: `${OUT}/path.png`, fullPage: true });
  await from('.panel', 'Profile'); await page.waitForSelector('.pgroup');
  const prof = await page.evaluate(() => ({ groups: document.querySelectorAll('.pgroup').length, open: document.querySelectorAll('.pgroup[open]').length }));
  if (prof.groups < 8 || prof.open) errors.push(`profile: ${JSON.stringify(prof)}`);
  await page.locator('.menubtn').click(); await page.waitForSelector('.panel');
  // The menu: Today, then the five places as groups (the one you are in open), then Help. Every screen is in it.
  const menu = await page.evaluate(() => ({
    groups: [...document.querySelectorAll('.drawer .mgroup > summary')].map(x => x.textContent).join(),
    open: [...document.querySelectorAll('.drawer details[open] > summary')].map(x => x.textContent).join(),
    tools: document.querySelectorAll('.drawer .mlist > :is(button, a)').length,
  }));
  if (menu.groups !== 'My money,Plan,What if,Me,Help' || menu.open !== 'Me' || menu.tools < 30) errors.push(`menu: ${JSON.stringify(menu)}`);
  await page.keyboard.press('Escape'); await page.waitForSelector('.panel', { state: 'detached' }); await page.waitForTimeout(200);
  // The five places: each button of the bar opens its page, and each row of that page opens its screen (a tap on the
  // row, not only on its button) and marks the same place in the bar.
  for (const place of ['My money', 'Plan', 'What if', 'Me']) {
    const hub = () => page.waitForFunction(name => document.querySelector('main.place:not(.call) h1')?.textContent === name, place);
    await page.locator('.placebar > button', { hasText: place }).click(); await hub();
    const rows = await page.locator('main.place .skill strong').allTextContents(), home = page.url();
    if (rows.length < 5) errors.push(`${place}: only ${rows.length} rows`);
    for (const name of rows) {
      await page.locator('main.place .skill', { hasText: name }).first().locator('strong').click(); await page.waitForTimeout(350);
      const on = await page.locator('.placebar > button.on').textContent().catch(() => 'no bar');
      if (page.url() === home) errors.push(`${place}: ${name} did not open`);
      else if (on !== place) errors.push(`${place}: ${name} opened, and the bar marks "${on}"`);
      if (/Something broke|did not load/.test(await page.locator('#app').innerText())) errors.push(`${place}: ${name} is broken`);
      await page.goto(home); await hub();
    }
  }
  // The whole list lives on Tasks: every thing to do, and what you came for.
  await page.goto(`${BASE}/app/#/tasks`); await page.waitForSelector('.card.came');
  const came = await page.locator('.card.came').textContent();
  if (!/You came for: getting out of debt, having an emergency fund/.test(came)) errors.push(`tasks: no "you came for" line (${came})`);
  if ((await page.locator('.move').count()) < 2) errors.push('tasks: the whole list is not there');
  // On a call: what to ask next, and a question asked from it comes back to it.
  await page.goto(`${BASE}/app/#/call`); await page.waitForSelector('main.call');
  if (!(await page.locator('main.call ul.list > li').count())) errors.push('call: nothing to ask next');
  await page.locator('main.call ul.list > li').first().click(); await page.waitForSelector('main.ask');
  if (!/from=call/.test(page.url())) errors.push(`call: Ask opened ${page.url()}`);
  await page.getByRole('button', { name: /Back/ }).first().click(); await page.waitForSelector('main.call');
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
  // The tap keeps the person on the page and says where the sim is; the walk goes there itself.
  await page.getByRole('button', { name: 'Sim 1', exact: true }).click(); await at('sims'); await page.waitForSelector('details.fold summary');
  const sim1 = await page.evaluate(() => JSON.parse(localStorage.getItem('slam_plan_v1')));
  if (!sim1.scen?.[0]?.stretches?.length || (sim1.stretches ?? []).length) errors.push(`sim 1: ${JSON.stringify([sim1.scen, sim1.stretches])}`);
  await page.locator('.menubtn').first().click(); await page.locator('.panel .mlist.home > button', { hasText: 'Today' }).click(); await page.waitForSelector('.moves');
  await page.setViewportSize({ width: 1280, height: 900 });
  if (OUT) await page.screenshot({ path: `${OUT}/plan-1280.png`, fullPage: true });
  await page.waitForSelector('.deskrow');
  // On a laptop: the rail holds the five places (the one you are in open), there is no bar along the bottom and no
  // Menu button, and Today has room for the whole list.
  const desk = await page.evaluate(() => ({
    rail: Math.round(document.querySelector('.rail').getBoundingClientRect().width), menuBtn: document.querySelector('.menubtn')?.checkVisibility() ?? false,
    showing: [...document.querySelectorAll('.move')].filter(m => m.checkVisibility()).length,
    places: [...document.querySelectorAll('.rail .mgroup > summary')].map(x => x.textContent).join(), bar: document.querySelector('.placebar')?.checkVisibility() ?? false,
  }));
  if (desk.rail !== 208 || desk.menuBtn || desk.showing < 2 || desk.bar || desk.places !== 'My money,Plan,What if,Me,Help') errors.push(`desk: ${JSON.stringify(desk)}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  // The page holds still under the finger (app/js/still.js). A number typed on a line is kept, and the first tap on
  // "Done with this one" shuts the line; a tap low on a page leaves the page where it was.
  await page.setViewportSize({ width: 390, height: 700 });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('slam_plan_v1')));
  const typeAndShut = async (to, list, first) => {
    await page.goto(`${BASE}/app/#/q/${to}`); await page.waitForSelector('.ledger, .item');
    if (first) await page.getByRole('button', { name: first }).first().click();
    const shut = page.getByRole('button', { name: 'Done with this one' });
    if (!(await shut.count())) await page.locator('.ihead').first().click();
    await page.locator('.item input.num').first().click(); await page.keyboard.type('643');
    await shut.first().click(); await page.waitForTimeout(150);
    const kept = ((await saved())[list] ?? []).some(x => x.bal === 643 || x.amt === 643);
    // The next line with a blank may open by itself: the one that was typed in must not still be there.
    const open = await page.evaluate(() => [...document.querySelectorAll('.item input.num')].some(i => i.value === '643'));
    if (!kept || open) errors.push(`${to}: a typed 643 is ${kept ? 'kept' : 'lost'}, and its line is ${open ? 'still open' : 'shut'}`);
  };
  await typeAndShut('debts_amt', 'debts'); await typeAndShut('sources', 'sources', '+ Side');
  const staysPut = async (on, low) => {
    await low.waitFor(); await low.scrollIntoViewIfNeeded();
    const was = await page.evaluate(() => scrollY); await low.click(); await page.waitForTimeout(250);
    const is = await page.evaluate(() => scrollY);
    // (The page may have grown shorter: then it stands at its end, not at its top.)
    if (was < 150 || is < 100) errors.push(`${on}: a tap at ${was} left the page at ${is}`);
  };
  await page.goto(`${BASE}/app/#/gather`); await page.waitForSelector('main h1');
  await staysPut('gather', page.getByRole('button', { name: 'Not for me' }).last());
  await page.goto(`${BASE}/app/#/values`);
  await page.locator('main summary', { hasText: 'Your ideal life right now' }).click();
  await staysPut('values', page.locator('main details[open] .chip').last());
  await browser.close();
  console.log(JSON.stringify({ screens, taps, came, moves, after, sideScroll: wide, errors }, null, 1));
  if (errors.length || wide || moves.length !== 1 || after[0] === moves[0]) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
