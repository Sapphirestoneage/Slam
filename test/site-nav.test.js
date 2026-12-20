// SPDX-License-Identifier: AGPL-3.0-only
// The navigation of every public page (SLAM-NAV-1): the top bar, the label strip and the three-bar menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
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
  assert.match(part('account'), /<ul data-when="out">.*Sign in.*Make a free account.*<\/ul><ul data-when="in" hidden>.*My results.*My plan.*My Wrapped.*Sign out.*<\/ul>/);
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
  const rows = [{ title: 'Older tip', body: 'One.', sent_on: '2026-12-01' }, { title: 'Newer <tip>', body: 'Two.\n\nThree.', sent_on: '2026-12-15' }];
  assert.deepEqual(sentTips(rows), [{ title: 'Newer <tip>', day: 'Dec 15, 2026', paragraphs: ['Two.', 'Three.'] }, { title: 'Older tip', day: 'Dec 1, 2026', paragraphs: ['One.'] }]);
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
