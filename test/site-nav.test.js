// SPDX-License-Identifier: AGPL-3.0-only
// The navigation of every public page (SLAM-NAV-1): the top bar, the label strip and the three-bar menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SITE } from '../js/site/config.js';
const require = createRequire(import.meta.url);
import { allPages, navFile, stripLabels, lastLabel, quizCards, toolsFile, top, menu } from '../tools/site_pages.mjs';

const ROOT = new URL('..', import.meta.url);
const html = allPages().filter(([f]) => f.endsWith('.html'));
const made = new Set(html.map(([f]) => f)), there = f => made.has(f) || existsSync(new URL(f, ROOT));
const INSIDE = ['account.html', 'admin.html']; // the signed-in screens: the top bar only
const CATS = ['Debt and credit', 'Spending', 'Home', 'Your future', 'Safety net', 'Work and pay', 'Together'];
const hrefs = part => [...part.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]);

test('every public page: the top bar, the strip with its five labels in order, and the menu with its sections', () => {
  assert.ok(html.length >= 47);
  for (const [f, page] of html) {
    const bar = /<header class="si-top">[\s\S]*?<\/header>/.exec(page)?.[0]; assert.ok(bar, `${f}: the top bar`);
    assert.match(bar, /<a class="si-brand" href="(\.\/|\/)">/, `${f}: the logo goes home`);
    assert.match(bar, /<a class="si-icon" href="\/?library\.html#q" aria-label="Search"/, `${f}: the search button`);
    assert.match(bar, /<button class="si-icon" type="button" data-menu-btn aria-expanded="false" aria-controls="menu" aria-label="Menu"/, `${f}: the menu button`);
    assert.ok(bar.indexOf('si-brand') < bar.indexOf('aria-label="Search"') && bar.indexOf('aria-label="Search"') < bar.indexOf('data-menu-btn'), `${f}: logo, then search, then the menu`);
    const panel = /<div class="si-menu" id="menu" data-menu hidden>[\s\S]*?\n<\/div>/.exec(bar)?.[0]; assert.ok(panel, `${f}: the menu, closed`);
    assert.deepEqual([...panel.matchAll(/<button class="si-mhead" type="button" aria-expanded="false" aria-controls="(m-[a-z]+)">([^<]+)</g)].map(m => m[2]), ['Tools', 'Quizzes', 'Resources', 'Account'], `${f}: four sections, each a heading button, all closed`);
    for (const id of ['tools', 'quizzes', 'resources', 'account']) assert.match(panel, new RegExp(`<div id="m-${id}" hidden>`), `${f}: ${id} is folded`);
    assert.match(panel, /<a class="si-mlink" href="\/?tips\.html">Tips<\/a>\n<a class="si-btn primary wide" href="\/?work\.html">Work with Eli<\/a>/, `${f}: Tips, then the Work with Eli button`);
    assert.doesNotMatch(page, / on[a-z]+="/, `${f}: no inline handler`);
    const strip = /<nav class="si-strip" aria-label="Sections" data-strip>[\s\S]*?<\/nav>/.exec(page)?.[0];
    if (INSIDE.includes(f)) { assert.equal(strip, undefined, `${f}: no strip inside the account`); continue; }
    assert.ok(strip && page.indexOf('</header>') < page.indexOf(strip) && page.indexOf(strip) < page.indexOf('<main'), `${f}: the strip sits under the bar and above the page`);
    assert.deepEqual([...strip.matchAll(/>([^<]+)<\/a>/g)].map(m => m[1]), ['Tools', 'Quizzes', 'Resources', 'Sign in', 'Tips'], `${f}: the five labels in order`);
    assert.ok((strip.match(/aria-current/g) || []).length <= 1, `${f}: one label marked at most`);
    assert.match(strip, /data-account-link="My account">Sign in</, `${f}: the account label reads My account when signed in`);
  }
});

test('the menu: the tool categories, every public quiz by name, the resources, and both account lists', () => {
  const m = menu(''), part = id => new RegExp(`<div id="m-${id}" hidden>([\\s\\S]*?)</div>`).exec(m)[1], names = s => [...s.matchAll(/>([^<]+)<\/a>/g)].map(x => x[1].replace(/&amp;/g, '&'));
  assert.deepEqual(names(part('tools')), CATS); assert.deepEqual(toolsFile().groups.slice(0, 7), CATS);
  assert.deepEqual(hrefs(part('tools')), ['debt-and-credit', 'spending', 'home', 'your-future', 'safety-net', 'work-and-pay', 'together'].map(s => `library.html#cat-${s}`));
  const lib = html.find(([f]) => f === 'library.html')[1]; for (const h of hrefs(part('tools'))) assert.ok(lib.includes(`id="${h.split('#')[1]}"`), `the tools page has ${h}`);
  assert.deepEqual(names(part('quizzes')), quizCards().map(c => c.title)); assert.ok(quizCards().length >= 12);
  assert.deepEqual(names(part('resources')), ['Help and contact', 'About Eli', 'Free Money Fit Call', 'Weekly tips']);
  assert.match(part('account'), /<ul data-when="out">.*Sign in.*Make a free account.*<\/ul><ul data-when="in" hidden>.*My results.*My plan.*My Wrapped.*App settings.*Sign out.*<\/ul>/);
});

test('every public quiz has a card on the Quizzes page, in the card style of the tools page', () => {
  const page = html.find(([f]) => f === 'quizzes.html')[1];
  for (const c of quizCards()) { assert.ok(page.includes(`<a class="si-tool" href="${c.href}" data-card="${c.id}">`), `${c.id} has a card`); assert.ok(c.line && c.line.length <= 120, `${c.id}: one line`); }
  assert.equal(new Set(quizCards().map(c => c.id)).size, quizCards().length);
});

test('Blog shows from 3 posts; until then the label reads Tips and opens the weekly tips page', () => {
  const N = navFile(), post = n => Array.from({ length: n }, (_, i) => ({ title: `Post ${i}`, href: 'tips.html', line: 'x', date: '2026-12-19' }));
  assert.equal(N.blog.from, 3);
  for (const n of [0, 1, 2]) { assert.equal(lastLabel(post(n)).label, 'Tips'); assert.equal(lastLabel(post(n)).href, 'tips.html'); }
  for (const n of [3, 9]) { assert.equal(lastLabel(post(n)).label, 'Blog'); assert.equal(lastLabel(post(n)).href, 'blog.html'); }
  assert.deepEqual(stripLabels(post(3)).map(l => l.label), ['Tools', 'Quizzes', 'Resources', 'Sign in', 'Blog']);
  assert.deepEqual(stripLabels().map(l => l.label), ['Tools', 'Quizzes', 'Resources', 'Sign in', 'Tips'], 'today: no posts yet');
  assert.equal(made.has('blog.html'), false, 'no blog page is written until there are posts');
  const tips = html.find(([f]) => f === 'tips.html')[1]; assert.match(tips, /data-tip /); assert.match(tips, /One email a week\. Unsubscribe anytime\./);
});

test('every link in the strip and the menu goes to a page that exists, and no public page links into game/', () => {
  for (const [f, page] of html) {
    const nav = (/<header class="si-top">[\s\S]*?<\/header>/.exec(page)[0]) + (/<nav class="si-strip"[\s\S]*?<\/nav>/.exec(page)?.[0] ?? '');
    for (const h of hrefs(nav)) { const file = h.replace(/^\//, '').split('#')[0] || 'index.html'; assert.ok(file === './' || there(file === './' ? 'index.html' : file), `${f}: ${h} goes nowhere`); }
    assert.doesNotMatch(page, /href="\/?game\//, `${f}: a link into game/`);
  }
  assert.match(readFileSync(new URL('work.html', ROOT), 'utf8'), /id="book"/, 'the free call link lands on the booking part');
  assert.match(html.find(([f]) => f === 'resources.html')[1], /href="work\.html#book"/);
});

test('the frame script: the menu, Escape, a tap outside, the fade and the search box, with no inline code', () => {
  const js = readFileSync(new URL('js/site/chrome.js', ROOT), 'utf8');
  for (const need of ['data-menu-btn', "'Escape'", 'aria-expanded', 'data-when', "classList.toggle('more'", "location.hash === '#q'"]) assert.ok(js.includes(need), need);
  assert.match(top('', { strip: false }), /<\/header>$/);
});

// SLAM-NAV-2
test('Past tips: read from the table of sent tips, newest first, each folded to its title, hidden while there is none', async () => {
  const { sentTips, showPastTips } = await import('../js/site/tips.js');
  assert.deepEqual(sentTips(null), []); assert.deepEqual(sentTips([{ title: '', body: 'x', sent_on: '2026-12-01' }, { title: 'No day', body: 'x' }]), []);
  const rows = [{ title: 'Older tip', body: 'One.', sent_on: '2026-12-01' }, { title: 'Newer <tip>', body: 'Two.\n\nThree.', sent_on: '2026-12-15', link: 'fire-number.html' }];
  assert.equal(sentTips([{ title: 'T', body: 'B', sent_on: '2026-12-01', link: 'https://elsewhere.example/' }])[0].link, null, 'a link is a page of this site or nothing');
  assert.deepEqual(sentTips(rows), [{ title: 'Newer <tip>', day: 'Dec 15, 2026', paragraphs: ['Two.', 'Three.'], link: 'fire-number.html' }, { title: 'Older tip', day: 'Dec 1, 2026', paragraphs: ['One.'], link: null }]);
  const page = html.find(([f]) => f === 'tips.html')[1];
  assert.match(page, /<section id="past" data-past hidden aria-labelledby="past-h">\n<h2 id="past-h">Past tips<\/h2>/, 'the section is written hidden');
  assert.match(page, /src="js\/site\/tips\.js/); assert.ok(!existsSync(new URL('data/site/tips.json', ROOT)), 'the file is no longer the source');
  // On the page: nothing shows with no rows or no answer; with rows the section opens and each tip is folded.
  const made = [], node = (tag) => ({ tag, kids: [], className: '', textContent: null, append(...k) { this.kids.push(...k); } });
  const list = { replaceChildren: (...k) => made.push(...k) }, past = { hidden: true, querySelector: () => list };
  const doc = { querySelector: () => past, createElement: node };
  assert.equal(await showPastTips(doc, { load: async () => [] }), 0); assert.equal(await showPastTips(doc, { load: async () => { throw new Error('offline'); } }), 0); assert.equal(past.hidden, true);
  assert.equal(await showPastTips(doc, { load: async () => rows }), 2); assert.equal(past.hidden, false);
  assert.deepEqual(made.map(d => [d.tag, d.className, d.open, d.kids[0].tag, d.kids[0].textContent]), [['details', 'si-fold', undefined, 'summary', 'Newer <tip>'], ['details', 'si-fold', undefined, 'summary', 'Older tip']]);
});

test('the top bar goes slim once the page is scrolled, and gives its height back so the page does not jump', () => {
  const js = readFileSync(new URL('js/site/chrome.js', ROOT), 'utf8'), css = readFileSync(new URL('css/site.css', ROOT), 'utf8');
  assert.match(js, /classList\.toggle\('slim', want\)/); assert.match(js, /marginBottom = want \?/);
  assert.match(js, /moved > 0/, 'it slims on the way down only, so the full bar returns on the way up');
  assert.match(css, /\.si-top\.slim \.si-brand small \{ display: none; \}/);
});

test('no Back in the top bar, so each step-by-step public tool keeps its own Back inside its steps', () => {
  assert.ok(!/data-back|>Back</.test(top('')));
  for (const [file, word] of [['js/solo/retireguide.js', "btn('Back'"], ['js/site/era.js', 'Back one'], ['js/site/quiz.js', 'onBack'], ['js/solo/quiz.js', 'Back'], ['js/site/work.js', 'Back']])
    assert.ok(readFileSync(new URL(file, ROOT), 'utf8').includes(word), `${file} has its own Back`);
});

test('the mail function sends the weekly tip for the admin only, and keeps it in sent_tips only once it was sent', () => {
  const fn = readFileSync(new URL('supabase/functions/mail/index.ts', ROOT), 'utf8'), at = fn.indexOf('body?.kind === "send_tip"');
  assert.ok(at > 0); const part = fn.slice(at, fn.indexOf('return reply(400, { error: "kind?" })'));
  assert.ok(part.indexOf('rpc/is_admin') < part.indexOf('"admin only"') && part.indexOf('"admin only"') < part.indexOf('send('), 'the admin is checked before anything is sent');
  assert.ok(part.indexOf('if (!RESEND)') < part.indexOf('db("sent_tips"'), 'nothing is kept while the email service is off');
  assert.ok(part.indexOf('if (!sent)') < part.indexOf('db("sent_tips"'), 'a tip is kept only when it went out');
});

// SLAM-INVITE-3
test('the weekly tip screen: the queue in order, a move changes only the rows that move, and a tip is checked before it is saved', async () => {
  const { queueOf, moveTip, tipCheck } = await import('../js/site/tips.js');
  const rows = [{ id: 'c', position: 3 }, { id: 'a', position: 1 }, { id: 'b', position: 2 }, null];
  assert.deepEqual(queueOf(rows).map(t => t.id), ['a', 'b', 'c']); assert.deepEqual(queueOf(null), []);
  assert.deepEqual(moveTip(rows, 'c', -1), [{ id: 'c', position: 2 }, { id: 'b', position: 3 }], 'up: the two swap');
  assert.deepEqual(moveTip(rows, 'a', 1), [{ id: 'b', position: 1 }, { id: 'a', position: 2 }], 'down: the next tip changes');
  assert.deepEqual(moveTip(rows, 'a', -1), []); assert.deepEqual(moveTip(rows, 'c', 1), []); assert.deepEqual(moveTip(rows, 'nobody', 1), []);
  const tied = [{ id: 'x', position: 0, created_at: '2026-12-02' }, { id: 'y', position: 0, created_at: '2026-12-01' }];
  assert.deepEqual(queueOf(tied).map(t => t.id), ['y', 'x'], 'a tie goes by the day it was written');
  assert.deepEqual(moveTip(tied, 'x', -1), [{ id: 'x', position: 1 }, { id: 'y', position: 2 }], 'a tie is numbered afresh');
  assert.equal(tipCheck({ title: 'A title', body: 'Words. More words.', link: 'fire-number.html' }), null); assert.equal(tipCheck({ title: 'A title', body: 'Words.' }), null);
  assert.match(tipCheck({ title: ' ', body: 'Words.' }), /title/); assert.match(tipCheck({ title: 'Two\nlines', body: 'Words.' }), /one line/);
  assert.match(tipCheck({ title: 'T', body: '' }), /2 to 4 short sentences/); assert.match(tipCheck({ title: 'T', body: 'B', link: 'https://x.example' }), /from the list/);
  // The screen: the send button is there and switched off, with its reason, until the mail function says email is set up.
  const view = readFileSync(new URL('js/site/tipqueue.js', ROOT), 'utf8'), fn = readFileSync(new URL('supabase/functions/mail/index.ts', ROOT), 'utf8');
  assert.ok(view.includes("'Sending turns on when email is set up'") && view.includes('disabled: S.ready ? null : true'), 'disabled, not hidden');
  assert.ok(view.includes("kind: 'tip_ready'") && view.includes("kind: 'send_tip'") && fn.includes('if (body?.kind === "tip_ready") return reply(200, { status: RESEND ? "ready" : "not_set_up" });'));
  assert.ok(view.indexOf('if (!r?.sent)') < view.indexOf("method: 'DELETE'", view.indexOf('const send =')), 'a tip leaves the queue only after it was sent');
  assert.ok(readFileSync(new URL('js/site/admin.js', ROOT), 'utf8').includes('tipCard(cloud)'));
});

test('the twelve first tips: plain words, 2 to 4 short sentences, each ending with a public tool that exists', () => {
  const sql = readFileSync(new URL('supabase/migrations/20261220140000_tip_queue.sql', ROOT), 'utf8');
  const tips = [...sql.matchAll(/^ {2}\((\d+), '([^']+)', '([^']+)', '([a-z0-9-]+\.html)'\),?$/gm)].map(m => ({ title: m[2], body: m[3], link: m[4] }));
  assert.equal(tips.length, 12);
  const pub = new Set([...toolsFile().tools.map(t => t.page), ...JSON.parse(readFileSync(new URL('data/site/quizzes.json', ROOT), 'utf8')).quizzes.map(q => q.page)]);
  for (const t of tips) {
    assert.ok(pub.has(t.link) && existsSync(new URL(t.link, ROOT)), `${t.title}: ${t.link} is a public tool`);
    const n = t.body.split(/(?<=[.?!])\s+/).length; assert.ok(n >= 2 && n <= 4, `${t.title}: ${n} sentences`);
    assert.ok(!/[\u2014\u2013]/.test(t.title + t.body), `${t.title}: no long dashes`);
    assert.ok(!/\b(good|bad|behind|ahead|fail|wrong|right choice|should|must|buy|sell|stock|fund|invest|return|guarantee)\w*\b/i.test(`${t.title} ${t.body}`.replace('right tools', '')), `${t.title}: no verdict and nothing that reads as investment advice`);
  }
  assert.equal(new Set(tips.map(t => t.link)).size, 12, 'twelve different tools');
});

// SLAM-INVITE-4
test('the real domain is named in the config and the docs only; everything else is written from the config', () => {
  const { execFileSync } = require('node:child_process');
  // game-next/ is on the branch release only: the test build, a copy of game/ (tools/promote.sh). game/ itself is read.
  const files = execFileSync('git', ['ls-files'], { cwd: new URL('.', ROOT), maxBuffer: 1 << 26 }).toString().split('\n').filter(f => !f.startsWith('game-next/')).filter(f => /\.(js|mjs|cjs|ts|py|html|css|json|xml|sql|jsonc|toml)$/.test(f) || f === 'CNAME');
  assert.ok(files.length > 1500);
  const host = new URL(SITE.PUBLIC_URL).host, named = files.filter(f => existsSync(new URL(f, ROOT)) && readFileSync(new URL(f, ROOT), 'utf8').includes(host));
  // What may hold it. The config; then files that a tool writes from the config, or that this test holds to it:
  const WRITTEN = [/^[a-z0-9-]+\.html$/, /^sitemap\.xml$/, /^data\/site\/mail\.json$/, // tools/site_pages.mjs, tools/mail_content.mjs (their --check runs in the tests)
    /^CNAME$/, /^game\/data\/qr\.js$/, /^game\/era\/print\.html$/, // the host's own file; tools/qr_slam.py and tools/qr_era.py (printed QR codes)
    /^charts\/[a-z]+\.html$/, /^tools\/ghl\/tools-page\.html$/, // tools/viz_pages.mjs; the block pasted on the other website, which has to name this one
    /^game\/index\.html$/, /^supabase\/functions\/mail\/index\.ts$/]; // the game's link preview; the function's stand-in for its SITE_ORIGIN setting
  assert.deepEqual(named.filter(f => f !== 'js/site/config.js' && !WRITTEN.some(w => w.test(f))), [], 'a file names the real domain: use SITE.PUBLIC_URL for print, the page\'s own address on screen');
  // And each of those holds the address of the config, not another one.
  assert.equal(readFileSync(new URL('CNAME', ROOT), 'utf8').trim(), host);
  assert.ok(readFileSync(new URL('game/data/qr.js', ROOT), 'utf8').includes(`window.QR_URL = "${SITE.PUBLIC_URL}/game/";`));
  assert.ok(readFileSync(new URL('game/era/print.html', ROOT), 'utf8').includes(`${host}/find-your-era.html<`));
  assert.ok(readFileSync(new URL('supabase/functions/mail/index.ts', ROOT), 'utf8').includes(`env("SITE_ORIGIN") || "${SITE.PUBLIC_URL}"`));
  assert.ok(readFileSync(new URL('tools/ghl/tools-page.html', ROOT), 'utf8').includes(`var HOME = '${SITE.PUBLIC_URL}'`));
  for (const m of readFileSync(new URL('game/index.html', ROOT), 'utf8').matchAll(/https:\/\/[a-z.]*stresslessaboutmoney\.com/g)) assert.equal(m[0], SITE.PUBLIC_URL);
  // On a screen, links are built from the address the page is open at: no script reads PUBLIC_URL but the writers.
  const readers = files.filter(f => /\.(js|mjs|cjs)$/.test(f) && !/(^|\/)tests?\//.test(f) && readFileSync(new URL(f, ROOT), 'utf8').includes('PUBLIC_URL'));
  assert.deepEqual(readers.sort(), ['js/site/config.js', 'tools/mail_content.mjs', 'tools/site_pages.mjs', 'tools/viz_pages.mjs']);
});

test('the mail function: with no email key every send branch answers not_set_up before it reads or writes anything', () => {
  const fn = readFileSync(new URL('supabase/functions/mail/index.ts', ROOT), 'utf8');
  assert.match(fn, /const NOT_SET_UP = \(\) => reply\(200, \{ status: "not_set_up", sent: false \}\);/);
  for (const kind of ['brief', 'result', 'send_tip']) { // the weekly tip sign-up is kept, waiting (SLAM-INVITE-5)
    const at = fn.indexOf(`if (body?.kind === "${kind}") {`), part = fn.slice(at, fn.indexOf('\n  }\n', at)), stop = part.indexOf('if (!RESEND) return NOT_SET_UP();');
    assert.ok(at > 0 && stop > 0, `${kind} has the stop`);
    assert.ok(!/await db\(|await send\(|advance\(/.test(part.slice(0, stop)), `${kind}: nothing is read, kept or sent before the stop`);
  }
});

test('the button at the end of a tip reads "Open: " and the tool\'s short name; every public tool and quiz has one', async () => {
  const { tipButton } = await import('../js/site/tips.js'), { tipNames } = await import('../tools/site_pages.mjs');
  const names = tipNames(), all = [...toolsFile().tools, ...JSON.parse(readFileSync(new URL('data/site/quizzes.json', ROOT), 'utf8')).quizzes];
  for (const x of all) { assert.ok(x.short && x.short.length <= 24 && x.short.split(' ').length <= 4, `${x.id} has a short name`); assert.match(`Open: ${x.short}`, /^Open: [A-Za-z0-9 $()'&,.-]{1,40}$/, `${x.id}: the mail function takes it`); }
  assert.equal(new Set(all.map(x => x.short)).size, all.length, 'no two share a short name');
  assert.equal(tipButton('credit-card-payoff.html', names), 'Open: Card payoff'); assert.equal(tipButton('gone.html', names), 'Open the tool');
  assert.ok(html.find(([f]) => f === 'tips.html')[1].includes('credit-card-payoff.html&quot;:&quot;Card payoff&quot;'), 'the Tips page carries the names');
  assert.ok(readFileSync(new URL('js/site/tipqueue.js', ROOT), 'utf8').includes('button: tipButton(v.link'), 'the admin screen sends the same words to the email');
});

test('Settings is its own screen of the app, and the site menu, the app menu, Profile and the claim line all open it', () => {
  const read = f => readFileSync(new URL(f, ROOT), 'utf8'), acct = read('app/js/screens/me/account.js');
  assert.match(acct, /export function settings\(root, go\)/); assert.ok(read('app/js/main.js').includes("route === 'settings'"));
  for (const need of ["'Signed in as '", 'Eli can see this plan, and can fill things in with me (coach on)', "'Sign out'"]) assert.ok(acct.includes(need), need);
  assert.ok(read('app/js/places.js').includes("['settings', 'Settings'"), 'the app\'s own menu (the five places)');
  assert.ok(navFile().account.in.some(l => l.label === 'App settings' && l.href === 'app/#/settings'), 'the three-bar menu, Account (the app has its own sign-in)');
  assert.ok(acct.includes("go('settings')") && !read('app/js/screens/me/profile.js').includes("'Your account'"), 'Profile keeps one row that opens it');
  assert.ok(read('app/js/screens/people/invite.js').includes("h('a', { href: '#/settings' }, 'Settings')"), 'the claim line links to it');
});
