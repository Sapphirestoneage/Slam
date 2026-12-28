// A blank balance is never zero, on every screen. The client with five lines left blank (app/test/clients.js,
// "blanks") opens every address of the app at 390 and 1280 wide, with every fold opened. The same walk runs for two
// twins of that plan: one with the five amounts as 0 (the old mistake) and one with them filled in. A figure that
// moves between the twins hangs on the blank lines, so it must not be on the blank plan's page at all.
// No list of screens to keep up: a new screen is caught the day it is added to ROUTES, and the walk fails if the
// menu links to an address that is not in it.
// Run: node tools/e2e/blanks_walk.cjs [route]     Env: WALK_OUT (a folder for the text of each page)
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
const fs = require('node:fs');
const OUT = process.env.WALK_OUT || null, ONLY = process.argv[2];
const sims = require('../../app/data/sims.json').sims.map(s => `sims/${s.id}`);
const ROUTES = ['plan', 'reveal', 'onepage', 'path', 'in', 'out', 'owe', 'have', 'life', 'ratios', 'tasks', 'charts', 'math', 'statements',
  'later', 'markets', 'whatif', 'profile', 'money', 'results', 'try', 'me', 'call', 'gather', 'docs', 'progress', 'share', 'calc',
  'cards', 'checkin', 'export', 'joy', 'values', 'valuesplan', 'skills', 'sims', 'glossary', 'paycheck', 'taxview', 'actual', 'q/debts', 'q/accounts',
  'see/have', 'see/owe', 'see/future', ...sims];
// The amounts the filled twin gets. None is a round match for a number the blank plan may rightly show.
const FILL = { 'd-card-blank': 2000, 'd-student-blank': 10000, 'a-checking-blank': 400, 'a-savings-blank': 300, 'a-k401-blank': 10000 };
const twin = (plan, how) => {
  const p = structuredClone(plan);
  for (const x of [...p.debts, ...p.accounts]) if (x.id in FILL && how !== 'blank') x.bal = how === 'zero' ? 0 : FILL[x.id];
  p.revealed = true;
  p.started = true; // so #/see/... opens the graph at the end of a part, not the next open question
  for (const k of ['match_amt', 'benef', 'slow_month']) if (p.a[k] == null) p.st[k] = 'skip';
  return p;
};
// What counts as a figure: money, a month and year, a part of a year, an age, a count of months or years, a percent.
const FIGURE = /-?\$[\d,]+(?:\.\d+)?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{4}|(?:early|mid|late) \d{4}|\bage \d+|\bat \d\d\b|\d+(?:\.\d+)? (?:months?|years?)|\d+(?:\.\d+)?%|\d+ of \d+ (?:in range|in place|work)/g;
// A figure only the blank plan shows, and rightly: the starter fund's size where the twins show what is still to save.
// Rightly on the blank plan: the retirement number on the five numbers is what it takes, worked out from spending
// alone, and says so (math/today/five.js). It is taken out of the text before the figures are read.
const STANDS = /RETIREMENT NUMBER\s+\$[\d.,]+[kM]?/gi;
// Never right on the blank plan, whatever the twins show.
const NEVER = [/\$\?|(?:^|[\s:])\?(?:[\s.,]|$)|at least \?/, /NaN|undefined|Infinity|\[object/, /\d+ of 100 work/, /Debt free by|debt-free by [A-Z]/];

// A page is read once its text has stopped changing. On a busy machine a fixed wait read one twin half drawn, and a
// line all three show ("The usual guideline is 20% or more") then looked like a blank read as zero.
const settled = async page => {
  let last = null, same = 0;
  for (let i = 0; i < 60 && same < 2; i += 1) {
    const now = await page.evaluate(() => document.body.innerText);
    same = now === last && now.trim() ? same + 1 : 0;
    last = now;
    if (same < 2) await page.waitForTimeout(80);
  }
};

async function read(browser, BASE, plan, width, routes, ways = false) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 } }), page = await ctx.newPage(), texts = {}, errors = [], back0 = {};
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(p => { if (!localStorage.slam_plan_v1) localStorage.slam_plan_v1 = p; }, JSON.stringify(plan));
  await page.goto(`${BASE}/app/#/plan`);
  for (const r of routes) {
    await page.goto(`${BASE}/app/#/${r}`);
    await page.waitForSelector('main', { timeout: 8000 });
    await page.waitForTimeout(ONLY ? 1500 : 200); // one address alone opens cold: its data is still on the way
    await settled(page);
    for (let round = 0; round < 3; round += 1) {
      const n = await page.evaluate(() => {
        const closed = [...document.querySelectorAll('#app details:not([open])')];
        closed.forEach(d => { d.open = true; d.dispatchEvent(new Event('toggle')); });
        return closed.length;
      });
      if (!n) break;
      await page.waitForTimeout(120);
    }
    await settled(page);
    texts[r] = (await page.evaluate(() => `${location.hash}\n${document.body.innerText}`)).replace(STANDS, 'RETIREMENT NUMBER');
  }
  // A way back: from every address that shows the blank-lines bar, the first chip opens the line, the page says
  // "Back ..." and both that link and the top bar's Back land on the address left.
  for (const r of ways ? routes : []) {
    for (const back of ['main .foot button', 'header.bar button.back']) {
      await page.goto(`${BASE}/app/#/${r}`);
      await page.waitForSelector('main', { timeout: 8000 });
      if (!(await page.waitForSelector('.blanksbar button', { timeout: 1500 }).catch(() => null))) break;
      await page.locator('.blanksbar button').first().click(); // by its place, so a page that draws again is fine
      await page.waitForFunction(() => location.hash.startsWith('#/q/'), null, { timeout: 4000 }).catch(() => errors.push(`#/${r}: the chip opened no line`));
      await page.waitForTimeout(250);
      const says = await page.locator(back).first().innerText({ timeout: 3000 }).then(t => t.trim(), () => '');
      if (!/Back/.test(says)) { errors.push(`#/${r}: no way back on the line's page (${back}: "${says}")`); continue; }
      await page.locator(back).first().click();
      await page.waitForTimeout(250);
      const at = await page.evaluate(() => location.hash.slice(2).split('?')[0]);
      if (at !== r) errors.push(`#/${r}: "${says}" (${back}) lands on #/${at}`);
      else back0[r] ??= says;
    }
  }
  // Every address the menu and the pages link to has to be on the list this walk opens.
  await page.goto(`${BASE}/app/#/profile`); await page.waitForTimeout(200);
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href^="#/"]')].map(a => a.getAttribute('href').slice(2).split('?')[0]));
  await ctx.close();
  return { texts, errors, links, back0 };
}

(async () => {
  const BASE = await local.base(8539), { CLIENTS } = await import('../../app/test/clients.js');
  const plan = CLIENTS.find(c => c.id === 'blanks').plan, browser = await local.launch(chromium), problems = [], ways = {};
  const routes = ROUTES.filter(r => !ONLY || r === ONLY);
  for (const width of [390, 1280]) {
    const [blank, zero, full] = await Promise.all(['blank', 'zero', 'full'].map(how => read(browser, BASE, twin(plan, how), width, routes, how === 'blank')));
    if (OUT) console.log(width, JSON.stringify(blank.back0));
    ways[width] = Object.keys(blank.back0).length;
    if (Object.keys(blank.back0).length < 20 && !ONLY) problems.push(`${width}: the way back was tried from only ${Object.keys(blank.back0).length} addresses`);
    for (const e of blank.errors) problems.push(`${width}: ${e}`);
    for (const l of new Set(blank.links)) if (!ONLY && !ROUTES.includes(l) && !/^(q\/|deck\/|quiz|signin|settings|coach|editor|start|join|s\/|menu)/.test(l)) problems.push(`${width}: the page links to #/${l}, which this walk does not open`);
    for (const r of routes) {
      // A figure is read with the two words before it ("have ($0)"), so a $0 that is right in one place does not hide
      // one that is wrong in another. "at least $5,000" is the honest total with a line missing, so it is left out.
      const CONTEXT = new RegExp(`(?:\\S+\\s+){0,2}(?:${FIGURE.source})`, 'g');
      const figures = t => new Set(t.replace(/at least -?\$[\d,]+/g, 'at least').match(CONTEXT) || []);
      const mine = figures(blank.texts[r]), filled = figures(full.texts[r]), zeros = figures(zero.texts[r]);
      const say = (f, why) => {
        const at = blank.texts[r].indexOf(f);
        problems.push(`${width} #/${r}: "${f.replace(/\s+/g, ' ')}" ${why}: "${blank.texts[r].slice(Math.max(0, at - 60), at + f.length + 50).replace(/\s+/g, ' ')}"`);
      };
      // On the twin with zeros and not on the filled twin: the figure hangs on a blank line read as 0.
      for (const f of mine) if (zeros.has(f) && !filled.has(f)) say(f, 'reads a blank line as zero');
      // On neither twin, even as a bare figure: worked out from only part of the lines. A question page is left out: the blank plan has its empty lines open, with their chips.
      const bare = t => new Set(t.replace(/at least -?\$[\d,]+/g, 'at least').match(FIGURE) || []), known = new Set([...bare(zero.texts[r]), ...bare(full.texts[r])]);
      // The same for an address that sent the blank plan on to a question (its first line is where the page landed):
      // the ranges to tap there are choices, not the plan's numbers.
      if (!r.startsWith('q/') && !blank.texts[r].startsWith('#/q/')) for (const f of bare(blank.texts[r])) if (!known.has(f)) say(f, 'is worked out from part of the lines');
      for (const re of r === 'cards' ? NEVER.slice(1) : NEVER) { // the card vault marks what is yours to look up with "?"
        const m = blank.texts[r].match(new RegExp(`.{0,50}(?:${re.source}).{0,30}`));
        if (m) problems.push(`${width} #/${r}: shows "${m[0].replace(/\s+/g, ' ')}"`);
      }
      if (/Something broke|did not load/.test(blank.texts[r])) problems.push(`${width} #/${r}: broke`);
      if (OUT) { fs.mkdirSync(OUT, { recursive: true }); for (const [k, v] of [['blank', blank], ['zero', zero], ['full', full]]) fs.writeFileSync(`${OUT}/${width}-${r.replace(/\//g, '_')}-${k}.txt`, v.texts[r]); }
    }
  }
  await browser.close();
  console.log(problems.length ? problems.join('\n') : `No page of the blank plan reads a blank line as zero: ${routes.length} addresses at 390 and 1280. A chip leads back to its page from ${ways[390]} (390) and ${ways[1280]} (1280) of them.`);
  process.exit(problems.length ? 1 : 0);
})();
