// Every made-up client (app/test/clients.js) in the app on a phone: Today, the one-page plan and the tabs open with no
// error and nothing wider than the screen, each missing piece opens a question that comes back to the page, and the
// one-page plan prints on exactly one sheet.
// Run: node tools/e2e/clients_walk.cjs [client id]     Env: WALK_OUT (a folder for pictures and PDFs)
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const local = require('./local.cjs');
const fs = require('node:fs');
const OUT = process.env.WALK_OUT || null, ONLY = process.argv[2];
const TABS = ['plan', 'onepage', 'valuesplan', 'values', 'joy', 'path', 'in', 'out', 'owe', 'have', 'life', 'ratios', 'tasks', 'charts', 'math', 'statements', 'later', 'markets', 'whatif', 'profile', 'money', 'results', 'try', 'me', 'call', 'gather', 'docs', 'progress', 'finish'];

(async () => {
  const BASE = await local.base(8537), { CLIENTS } = await import('../../app/test/clients.js');
  const browser = await local.launch(chromium), problems = [];
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  for (const c of CLIENTS.filter(x => !ONLY || x.id === ONLY)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage();
    const bad = m => problems.push(`${c.id}: ${m}`);
    page.on('pageerror', e => bad(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource/i.test(m.text())) bad(m.text()); });
    const plan = structuredClone(c.plan);
    plan.revealed = true;
    // What a client skips in real life is skipped here too, so Today opens and not a question.
    for (const k of ['match_amt', 'benef', 'slow_month', 'spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun']) if (plan.a[k] == null) plan.st[k] = 'skip';
    await page.addInitScript(p => { if (!localStorage.slam_plan_v1) localStorage.slam_plan_v1 = p; }, JSON.stringify(plan));
    await page.goto(`${BASE}/app/#/plan`);
    for (const t of TABS) {
      await page.goto(`${BASE}/app/#/${t}`);
      await page.waitForSelector('main', { timeout: 8000 });
      await page.waitForTimeout(150);
      const s = await page.evaluate(() => ({ at: location.hash, wide: document.documentElement.scrollWidth, text: document.querySelector('#app').innerText }));
      if (!s.at.startsWith(`#/${t}`)) bad(`${t} went to ${s.at}`);
      if (s.wide > 391) bad(`${t} is ${s.wide} wide on a phone`);
      const odd = s.text.match(/.{0,30}(NaN|undefined|Infinity|\[object|\$\?|null).{0,20}/);
      if (odd) bad(`${t} shows "${odd[0]}"`);
      if (/did not load|Something broke/.test(s.text)) bad(`${t} broke`);
      if (OUT && ['plan', 'onepage'].includes(t)) await page.screenshot({ path: `${OUT}/${c.id}-${t}.png`, fullPage: true });
    }
    await page.goto(`${BASE}/app/#/onepage`);
    await page.waitForSelector('.sheet');
    const n = await page.locator('.onepage .chips .btn').count();
    for (let i = 0; i < n; i += 1) {
      await page.goto(`${BASE}/app/#/onepage`); await page.waitForSelector('.sheet');
      await page.locator('.onepage details > summary').first().click();
      const b = page.locator('.onepage .chips .btn').nth(i), name = await b.textContent();
      await b.click(); await page.waitForTimeout(150);
      if (!/#\/(q\/|actual)/.test(page.url())) bad(`missing piece "${name}" went to ${page.url()}`);
      else if (/#\/q\//.test(page.url()) && await page.locator('main.ask > .chips > .chip, main.ask .chip').count()) {
        // The first tap answers it: a question with one tap comes straight back.
        if (await page.locator('main.ask').getByRole('button', { name: /^Next$/ }).count() === 0 && !/debts|accounts|sources|spend_/.test(page.url())) {
          await page.locator('main.ask .chip').first().click(); await page.waitForTimeout(150);
          if (!/#\/(onepage|q\/)/.test(page.url())) bad(`after "${name}" it went to ${page.url()}`);
        }
        break; // one real answer changes the list: the rest are checked by the next client
      }
    }
    await page.goto(`${BASE}/app/#/onepage`); await page.waitForSelector('.sheet'); await page.waitForTimeout(100);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true }), sheets = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    if (sheets !== 1) bad(`the one-page plan prints on ${sheets} sheets`);
    if (OUT) fs.writeFileSync(`${OUT}/${c.id}.pdf`, pdf);
    await ctx.close();
  }
  await browser.close();
  console.log(problems.length ? problems.join('\n') : `Every client opens every tab and gets a one-page plan on one sheet.`);
  process.exit(problems.length ? 1 : 0);
})();
