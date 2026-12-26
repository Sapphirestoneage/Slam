// The weekly tip box of the public site (SLAM-INVITE-5), on a phone 390 wide: a visitor types an address and taps the
// button. Before the email service is switched on, the address is kept and the box says "You're on the list. We'll
// email you to confirm once tips start." Once it is on, the box says to check the inbox. If the mail function does
// not answer, the box says so and keeps what was typed. The mail function is a stand-in here: nothing leaves this
// machine, and the address is made up.
// Run: node tools/e2e/tipbox_walk.cjs   (serves the repository itself)   Env: WALK_OUT (a folder for screenshots).
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch { ({ chromium } = require('playwright')); }
const fs = require('fs'), path = require('path');
const local = require('./local.cjs');
const OUT = process.env.WALK_OUT || null, WIDTH = Number(process.env.WALK_WIDTH || 390);

(async () => {
  const BASE = await local.base(8773), browser = await local.launch(chromium), fails = [];
  const ok = (yes, what) => { console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}`); if (!yes) fails.push(what); };
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 800 }, deviceScaleFactor: OUT ? 2 : 1 }), page = await ctx.newPage(), errs = [], asked = [];
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  let answer = { status: 200, body: { status: 'waiting', kept: true } };
  await page.route('**/functions/v1/mail', r => { asked.push(JSON.parse(r.request().postData())); return r.fulfill({ status: answer.status, contentType: 'application/json', body: JSON.stringify(answer.body) }); });
  const shot = async name => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await (await page.$('[data-tip]')).screenshot({ path: path.join(OUT, `${name}.png`) }); } };
  const say = () => page.innerText('[data-tip-say]'), settle = () => page.waitForFunction(() => document.querySelector('[data-tip-say]').textContent !== 'Sending.');
  const WAIT = "You're on the list. We'll email you to confirm once tips start.";

  console.log('(1) the home page, before email is switched on');
  await page.goto(`${BASE}/index.html`, { waitUntil: 'load' }); await page.locator('[data-tip]').scrollIntoViewIfNeeded();
  ok((await say()) === 'One email a week. Unsubscribe anytime.', 'under the button: "One email a week. Unsubscribe anytime."');
  ok((await page.$$('[data-tip] input[type=checkbox]')).length === 0, 'no tick box: the button is the yes');
  await page.fill('#tipmail', 'not an address'); await page.click('[data-tip-go]');
  ok(/does not look like an email/.test(await say()) && asked.length === 0, 'something that is not an address is not sent');
  await page.fill('#tipmail', ' Walker@Example.com '); await page.click('[data-tip-go]'); await settle();
  ok((await say()) === WAIT, `it says: ${WAIT}`);
  ok(!/error|did not|try again/i.test(await say()) && !/\d{4}|soon|tomorrow|next week/i.test(await say()), 'no error, and no date promised');
  ok(asked.length === 1 && asked[0].kind === 'tip' && asked[0].email === 'walker@example.com' && asked[0].consent === true, 'the address went to the mail function once, cleaned, with the yes');
  ok((await page.inputValue('#tipmail')) === '' && await page.isEnabled('[data-tip-go]'), 'the box is emptied and the button is ready again');
  const fit = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h: document.querySelector('[data-tip-go]').getBoundingClientRect().height, b: parseFloat(getComputedStyle(document.querySelector('#tipmail')).borderTopWidth) }));
  ok(fit.over <= 0 && fit.h >= 44 && fit.b >= 1, `nothing is wider than ${WIDTH}; the button is ${Math.round(fit.h)}px tall; the box has a border`);
  await shot('tipbox-1-on-the-list');

  console.log('(2) the same box on the Tips page and on Resources');
  for (const f of ['tips.html', 'resources.html']) {
    await page.goto(`${BASE}/${f}`, { waitUntil: 'load' }); await page.fill('#tipmail', 'walker@example.com'); await page.click('[data-tip-go]'); await settle();
    ok((await say()) === WAIT, `${f}: the same words`);
  }

  console.log('(3) once email is switched on, and when the mail function does not answer');
  answer = { status: 200, body: { status: 'asked', kept: true } };
  await page.fill('#tipmail', 'walker@example.com'); await page.click('[data-tip-go]'); await settle();
  ok((await say()) === 'Check your email. One tap there confirms it.', 'with email on: "Check your email. One tap there confirms it."');
  await shot('tipbox-2-check-your-email');
  answer = { status: 500, body: { error: 'not kept' } };
  await page.fill('#tipmail', 'walker@example.com'); await page.click('[data-tip-go]'); await settle();
  ok((await say()) === 'That did not send. Try again in a bit.' && (await page.inputValue('#tipmail')) === 'walker@example.com', 'no answer: it says so and keeps what was typed');

  ok(errs.length === 0, `no error in the console${errs.length ? ': ' + errs.join(' | ') : ''}`);
  await browser.close();
  console.log(fails.length ? `\ntip box walk: ${fails.length} failed at ${WIDTH}\n  ${fails.join('\n  ')}` : `\ntip box walk: passed at ${WIDTH}`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
