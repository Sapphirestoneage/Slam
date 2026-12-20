// SPDX-License-Identifier: AGPL-3.0-only
// The pages about SLAM (privacy, terms, guarantees, about, questions, "not found"): the files on disk are what
// tools/site_pages.mjs writes from data/site/pages.json, each has what a link preview and a search result need,
// and the words keep the house rules (no price, no em dash, the one trust line, the guarantees word for word).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pages, render, inline, block, TRUST, FOOT_LINKS } from '../tools/site_pages.mjs';
import { SITE } from '../js/site/config.js';
import { TRUST_LINE } from '../js/trust.js';
import { backTarget } from '../js/site/chrome.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const words = html => html.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<div class="si-menu"[\s\S]*?<\/header>/, '') // the menu names every quiz; it has its own test
 .replace(/<[^>]+>/g, ' ');

test('the settings of the site have what the prompt names, and no secret', () => {
  assert.equal(SITE.CALENDLY_URL, 'https://calendly.com/stresslessaboutmoney/free-money-fit-call');
  assert.equal(SITE.COACH_EMAIL, 'stresslessaboutmoney@gmail.com');
  assert.equal(SITE.PROGRAM_NAME, 'The 90-Day Stress-Less Money Plan');
  assert.equal(SITE.FOUNDING_SPOTS_TOTAL, 10);
  assert.doesNotMatch(read('js/site/config.js'), /(secret|password|service_role|re_[A-Za-z0-9]{8,}|sk_[a-z]+_)\s*[:=]/i);
});

test('each page on disk is what the tool writes today', () => {
  for (const p of pages()) {
    assert.ok(existsSync(new URL(`../${p.file}`, import.meta.url)), `${p.file} is missing: node tools/site_pages.mjs`);
    assert.equal(read(p.file), render(p), `${p.file} is out of date: node tools/site_pages.mjs`);
  }
});

test('the pages the prompt asks for are there', () => {
  const files = pages().map(p => p.file);
  for (const f of ['privacy.html', 'terms.html', 'guarantee.html', 'about.html', 'faq.html', '404.html']) assert.ok(files.includes(f), f);
  for (const [href] of FOOT_LINKS.filter(l => l[0] !== './')) assert.ok(files.includes(href) || href === 'work.html', `the foot links to ${href}`); // work.html is written from data/site/work.json (test/coaching.test.js)
});

test('each page has a title, a description, link preview tags, an icon, and the dark sapphire look', () => {
  for (const p of pages()) {
    const html = read(p.file);
    assert.match(html, /<html lang="en" data-theme="sapphire">/, p.file);
    assert.match(html, new RegExp(`<title>[^<]{10,70}</title>`), `${p.file}: a title of a length a search result shows`);
    const d = /<meta name="description" content="([^"]+)">/.exec(html);
    assert.ok(d && d[1].length >= 50 && d[1].length <= 170, `${p.file}: a description of 50 to 170 characters (${d && d[1].length})`);
    for (const tag of ['og:title', 'og:description', 'og:image', 'og:url', 'og:site_name']) assert.match(html, new RegExp(`<meta property="${tag}" content="[^"]+">`), `${p.file}: ${tag}`);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, p.file);
    assert.match(html, /<link rel="icon"[^>]*href="\/?img\/favicon-32\.png">/, p.file);
    assert.match(html, /<meta http-equiv="Content-Security-Policy"/, p.file);
    assert.equal((html.match(/<h1>/g) || []).length, 1, `${p.file}: one main heading`);
    assert.match(html, /data-menu-btn/, `${p.file}: the menu button`);
  }
  assert.ok(existsSync(new URL('../img/share.png', import.meta.url)), 'the preview image');
  for (const f of ['favicon-32.png', 'favicon-64.png', 'apple-touch-icon.png', 'logo-192.png']) assert.ok(existsSync(new URL(`../img/${f}`, import.meta.url)), f);
});

test('the words: the one trust line, the contact address, no price, no em dash, no stock or fund pick', () => {
  assert.equal(TRUST, TRUST_LINE, 'the foot of a written page says what js/trust.js says');
  assert.equal(TRUST, 'Coaching and education, not investment advice.');
  for (const p of pages()) {
    const html = read(p.file), w = words(html);
    assert.ok(w.includes(TRUST), `${p.file}: the trust line`);
    assert.ok(html.includes(`mailto:${SITE.COACH_EMAIL}`), `${p.file}: the contact address`);
    assert.doesNotMatch(w, /\$\s?\d/, `${p.file}: no price and no dollar amount`);
    assert.doesNotMatch(html, /\u2014|\u2013/, `${p.file}: no em dash`);
    assert.doesNotMatch(w, /\b(VTSAX|VTI|VOO|SPY|QQQ|FZROX|Bitcoin)\b/i, `${p.file}: no fund or coin by name`);
  }
});

test('the legal pages say they are placeholders while the setting says so; the others do not', () => {
  for (const p of pages()) assert.equal(read(p.file).includes('Placeholder text.'), !!p.legal && SITE.LEGAL_PLACEHOLDER, p.file);
  assert.deepEqual(pages().filter(p => p.legal).map(p => p.file), ['privacy.html', 'terms.html', 'guarantee.html']);
});

test('the guarantees are word for word, and the privacy page answers its four questions', () => {
  const g = words(read('guarantee.html')), pr = words(read('privacy.html'));
  assert.ok(g.includes(`"If I don't find you at least my fee in bank bonuses, card bonuses, or cut fees, you don't pay."`));
  assert.ok(g.includes(`"Do the homework, and if you don't feel clearer by session 3, full refund."`));
  assert.match(g, /rolls over toward the full program if you join within 30 days/);
  for (const part of ['What is stored', 'Where:', 'Who can see it', 'How to delete it']) assert.ok(pr.includes(part), part);
  assert.match(pr, /18 and older/);
  const a = words(read('about.html'));
  for (const fact of ['Former Big 4 auditor', '250+ people coached', 'Accredited Financial Counselor (AFC), in progress', 'BiggerPockets Money']) assert.ok(a.includes(fact), fact);
});

test('the "not found" page works at any address: every address in it starts at the top of the site', () => {
  const html = read('404.html');
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) assert.match(m[1], /^(\/|https:|mailto:)/, m[1]);
  assert.match(html, /<meta name="robots" content="noindex">/);
});

test('a line of text: escaped first, then bold and links; a link to another site opens apart', () => {
  assert.equal(inline('a <b> & **c** [d](e.html)'), 'a &lt;b&gt; &amp; <b>c</b> <a href="e.html">d</a>');
  assert.match(inline('[x](https://example.com/a)'), /target="_blank" rel="noopener noreferrer"/);
  assert.equal(inline('{EMAIL}'), SITE.COACH_EMAIL);
  assert.throws(() => block({ table: [] }), /does not know/);
});

test('Back goes back inside the site, and home when the person came from elsewhere', () => {
  const o = 'https://play.stresslessaboutmoney.com';
  assert.equal(backTarget(`${o}/faq.html`, o, 3), 'back');
  assert.equal(backTarget('https://www.google.com/', o, 3), 'home');
  assert.equal(backTarget('', o, 5), 'home', 'a pasted link has no page before it');
  assert.equal(backTarget(`${o}/faq.html`, o, 1), 'home', 'a new tab has nothing to go back to');
  assert.equal(backTarget('not an address', o, 3), 'home');
});

// Coaching and education, not investment advice: no page, data file or script of the public site names a fund, a
// stock or a coin to buy (SLAM-LADDER-1, Run 1). The tools talk about kinds of accounts and kinds of funds only.
test('no page of the public site names a stock or a fund to buy', async () => {
  const { readdirSync, readFileSync: rd } = await import('node:fs');
  const root = new URL('../', import.meta.url);
  const pages = readdirSync(root).filter(f => f.endsWith('.html') && /data-theme="sapphire"/.test(rd(new URL(f, root), 'utf8')));
  const data = ['data/site', 'data/site/quiz', 'js/site'].flatMap(d => readdirSync(new URL(d, root), { withFileTypes: true }).filter(e => e.isFile()).map(e => `${d}/${e.name}`));
  const files = [...pages, ...data, 'js/solo/ask.js', 'js/solo/calc.js', 'js/math/account.js', 'js/math/coaching.js'];
  const PICK = /\b(VTI|VOO|VTSAX|VFIAX|VTWAX|FXAIX|FSKAX|FZROX|SWTSX|SWPPX|SPY|QQQ|VXUS|BND|SCHD|AAPL|TSLA|NVDA|AMZN|GOOG|MSFT|Bitcoin|Ethereum|Dogecoin)\b/i;
  assert.ok(pages.length >= 40, `${pages.length} pages of the site were read`);
  for (const f of files) { const m = PICK.exec(rd(new URL(f, root), 'utf8')); assert.equal(m, null, `${f} names ${m?.[0]}`); }
});
