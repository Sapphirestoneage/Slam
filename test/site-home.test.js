// SPDX-License-Identifier: AGPL-3.0-only
// The home page and the top bar of every page (SLAM-HOME-1): the tagline and the four sections on every written page
// with the page's own section marked, the home page top to bottom in the order of the prompt, the search box finding
// a tool by the words of its question, and the weekly tip going to the mail function with a yes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allPages, searchIndex, homeFile, top } from '../tools/site_pages.mjs';
import { searchOf, wordsOf } from '../js/site/search.js';
import { mailBody } from '../js/site/mail.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), json = f => JSON.parse(read(f));
const H = homeFile(), Q = json('data/site/questions.json'), T = json('data/site/tools.json');
const html = allPages().filter(([f]) => f.endsWith('.html'));
const text = s => s.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('every written page: the tagline under the name, the four sections, and one main heading that names the page', () => {
  assert.equal(H.tagline, 'Free money tools, plus a real coach when you want one.');
  assert.equal(H.nav, undefined, 'the sections are in data/site/nav.json since SLAM-NAV-1 (test/site-nav.test.js)');
  assert.ok(html.length >= 45);
  for (const [f, page] of html) {
    const bar = /<header class="si-top">[\s\S]*?<\/header>/.exec(page)?.[0] ?? '';
    assert.ok(bar.includes(`<small>${H.tagline}</small>`), `${f}: the tagline`);
    assert.match(bar, /<a class="si-brand" href="(\.\/|\/)"><img src="\/?img\/logo-192\.png"/, `${f}: the logo and the name go home`);
    assert.equal((page.match(/<h1[ >]/g) || []).length, 1, `${f}: one page name`);
    assert.ok((bar.match(/aria-current/g) || []).length <= 1, `${f}: one section marked at most`);
  }
});

test('the section marked is the one the page belongs to', () => {
  const at = f => / href="([^"]+)" aria-current="(?:page|true)"/.exec(/<nav class="si-strip"[\s\S]*?<\/nav>/.exec(html.find(([x]) => x === f)[1])?.[0] ?? '')?.[1] ?? null;
  assert.equal(at('index.html'), null, 'the home page is no section: the logo is home');
  assert.equal(at('library.html'), 'library.html'); assert.equal(at('quizzes.html'), 'quizzes.html'); assert.equal(at('work.html'), 'resources.html'); assert.equal(at('resources.html'), 'resources.html'); assert.equal(at('tips.html'), 'tips.html'); assert.equal(at('account.html'), null, 'the account has the top bar and no strip');
  for (const q of Q.questions) assert.equal(at(T.tools.find(t => t.id === q.tool).page), 'library.html', q.q);
  assert.equal(at('how-much-car.html'), 'library.html'); assert.equal(at('money-score.html'), 'quizzes.html'); assert.equal(at('money-twins.html'), 'quizzes.html');
  assert.equal(at('booked.html'), 'resources.html'); assert.equal(at('about.html'), 'resources.html'); assert.equal(at('privacy.html'), null);
  assert.match(top('', { at: 'quizzes', self: true }), /href="quizzes\.html" aria-current="page"/); assert.match(top('', { at: 'work' }), /href="resources\.html" aria-current="true"/);
});

test('the home page, top to bottom, in the words of the prompt', () => {
  const page = read('index.html'), main = /<main[\s\S]*<\/main>/.exec(page)[0], w = text(main);
  const order = ["What's your money question?", 'Straight answers. Math shown. No sign-up.', 'role="search"', 'class="si-six"', 'See all questions', 'Not sure what to ask? Start here',
    "Most of us have money problems. The goal is to get to where your problems aren't money problems.", 'Money is a language nobody taught us.', 'The more you know about your money self, the better off you are.',
    'Anxiety lives in the unknown.', 'Stress only gets solved by facing it.', 'Money is better with friends.', 'How it works', 'Simple, with the right tools.', 'One question, one tool, one straight answer.',
    'Everything is linked.', 'Every answer you give feeds the next tool, so you never start over.', 'class="si-three"', 'data-tip', 'A free 45-minute call. You leave with one real next step.',
    "If coaching is a fit, I'll walk you through the options and pricing on the call.", 'Who is Eli?'];
  let from = 0; for (const part of order) { const i = main.indexOf(part, from); assert.ok(i >= 0, `"${part}" is on the page, after what comes before it`); from = i; }
  const six = [...main.matchAll(/<ul class="si-six">([\s\S]*?)<\/ul>/g)][0][1];
  assert.deepEqual([...six.matchAll(/>([^<]+)<\/a>/g)].map(m => m[1]), ['Can I afford this apartment?', 'Should I pay off debt or invest?', 'How fast can I get out of credit card debt?', 'How big should my emergency fund be?', 'Am I on track to retire?', 'Where does my money actually go?']);
  assert.match(main, /<a class="si-btn wide" id="all" href="library\.html">See all questions<\/a>/, 'SLAM-TOOLS-1: one button to the tools page, with no count in its words');
  const lib = /<main[\s\S]*<\/main>/.exec(read('library.html'))[0];
  assert.deepEqual([...lib.matchAll(/<h2 id="cat-[^"]+">([^<]+)<\/h2>/g)].map(m => m[1]), ['Debt and credit', 'Spending', 'Home', 'Your future', 'Safety net', 'Work and pay', 'Together']);
  for (const q of Q.questions) assert.ok(lib.includes(`data-card="${q.tool}"`), `${q.q} has a card on the tools page`);
  const together = /<h2 id="cat-together">[\s\S]*?<ul class="si-tools">([\s\S]*?)<\/ul>/.exec(lib)[1];
  assert.deepEqual([...together.matchAll(/href="([^"]+)"/g)].map(m => m[1]), ['combine-money.html', 'split-the-rent.html', 'money-twins.html'], 'SLAM-HOME-2: partner money, splitting rent and the Money twins quiz sit under Together');
  assert.match(main, /href="find-your-era\.html">Not sure what to ask\? Start here</, 'Start here opens the 60-second era check, on the site');
  assert.doesNotMatch(main, /href="game\//, 'SLAM-HOME-2: no link of the home page opens the game');
  const friends = /Money is better with friends\.<\/b><span>(.*?)<\/span>/.exec(main)[1];
  assert.match(friends, /href="money-twins\.html"/); assert.match(friends, /href="account\.html#me"/, 'sharing a plan is on the Me tab of the account');
  assert.deepEqual([...(/<div class="si-three">([\s\S]*?)<\/div>/.exec(main)[1]).matchAll(/href="([^"]+)"/g)].map(m => m[1]), ['money-personality.html', 'what-kind-of-fire.html', 'money-twins.html']);
  assert.ok(w.includes("I'm Eli. I was an auditor at Deloitte, I've coached 250+ people through their money, and I'm working toward my AFC. I built this so money stops being a mystery."), "SLAM-HOME-2: the bio in Eli's own voice, facts word for word");
  assert.match(main, /data-tip-go>Send me the tip<\/button>\s*<\/div>\s*<p class="si-small" data-tip-say role="status">One email a week\. Unsubscribe anytime\.<\/p>/, 'SLAM-HOME-2: one line under the tip button');
  assert.doesNotMatch(/<section class="si-card si-tip"[\s\S]*?<\/section>/.exec(main)[0], /type="checkbox"/, 'no tick box: the button is the yes');
  const photo = (read('js/site/config.js').match(/ELI_PHOTO: '([^']*)'/) || [])[1];
  if (photo) assert.ok(main.includes(`<img class="si-photo" src="${photo}" alt="Eli"`), "Eli's photo, named in js/site/config.js");
  else assert.match(main, /class="si-photo si-photo-empty" role="img" aria-label="Eli's photo goes here"/, 'a marked place for the photo until one is named in js/site/config.js');
  assert.match(main, /<input type="email" id="tipmail"/); assert.equal((main.match(/type="email"/g) || []).length, 1, 'one email box');
  assert.doesNotMatch(page + JSON.stringify(H), /\u2014|\u2013/, 'no em dash');
  assert.doesNotMatch(w.replace('What does $100 a month turn into?', ''), /\$\s?\d/, 'no price on the home page');
  assert.ok(text(page).includes('Coaching and education, not investment advice.'));
  assert.doesNotMatch(page, / on[a-z]+="/, 'no inline handler');
});

test('search: by the words of the question, best first, as the person types', () => {
  const I = searchIndex(), first = q => searchOf(I, q)[0]?.href;
  assert.deepEqual(JSON.parse(read('data/site/search.json')), I, 'the file on disk is what the generator writes');
  for (const q of Q.questions) { const page = T.tools.find(t => t.id === q.tool).page; assert.ok(I.some(i => i.href === page && i.t === q.q), q.q); assert.equal(first(q.q), page, `typing the question finds it: ${q.q}`); }
  for (const t of T.tools) assert.ok(I.some(i => i.href === t.page), `${t.id} can be found`);
  assert.equal(first('how much car fits my pay'), 'how-much-car.html'); assert.equal(first('car'), 'how-much-car.html'); assert.ok(searchOf(I, 'ca').some(i => i.href === 'how-much-car.html') && !searchOf(I, 'ca').some(i => i.href === 'can-i-afford-this-apartment.html'), 'the start of a word is enough, and "Can" is not a topic');
  assert.deepEqual(searchOf(I, 'rent').slice(0, 3).map(i => i.href).sort(), ['can-i-afford-this-apartment.html', 'rent-or-buy.html', 'split-the-rent.html']); assert.equal(first('401k match'), '401k-match.html'); assert.equal(first('laid off'), 'lose-my-job.html');
  assert.equal(first('Emergency  FUND!'), 'emergency-fund-size.html'); assert.equal(first('coach'), 'work.html'); assert.equal(first('twins'), 'money-twins.html');
  assert.deepEqual(searchOf(I, ''), []); assert.deepEqual(searchOf(I, 'how much is my'), [], 'small words alone find nothing'); assert.deepEqual(searchOf(I, 'zzzz'), []); assert.deepEqual(searchOf(null, 'car'), []);
  assert.ok(searchOf(I, 'debt').length >= 2 && searchOf(I, 'a e i o u s t').length <= 8, 'eight results at most');
  assert.deepEqual(wordsOf("What's my 401(k)?"), ['whats', 'my', '401', 'k']);
  for (const i of I) { assert.ok(i.t && i.href && i.k && i.d, i.href); assert.doesNotMatch(i.d, /Free, no sign-up/, 'the line under a result is the part that differs'); }
});

test('the weekly tip: the button is the yes, the address is cleaned, and the mail function keeps it apart from a result', () => {
  assert.deepEqual(mailBody({ email: ' Ada@Example.com ', consent: true, kind: 'tip', item: 'weeklytip', anon: 'a', ref: null }), { kind: 'tip', email: 'ada@example.com', consent: true, item: 'weeklytip', result: null, anonymous_id: 'a', ref: null });
  assert.equal(mailBody({ email: 'not an address', consent: true, kind: 'tip' }), null);
  // SLAM-INVITE-5: the address waits (table tip_waiting); only a confirmed one goes on the email list (test/mail-fn.test.js runs it)
  const fn = read('supabase/functions/mail/index.ts'), tip = fn.slice(fn.indexOf('body?.kind === "tip"'), fn.indexOf('body?.kind === "tip_ready"'));
  assert.match(tip, /body\.consent !== true/); assert.match(tip, /status: "waiting"/); assert.doesNotMatch(tip, /"email_list"|NOT_SET_UP/, 'the sign-up is kept waiting, never put straight on the list');
  assert.match(fn.slice(fn.indexOf('async function confirmTip')), /item: "weeklytip"[^\n]*step: 5, next_at: null/, 'no result series goes to a tip address');
  assert.match(read('js/site/home.js'), /kind: 'tip', item: 'weeklytip'/);
  assert.match(text(read('privacy.html')), /If you ask for the weekly money tip/);
});

test('a question page shows the question as its name and one short line under it', () => {
  for (const q of Q.questions) {
    const page = read(T.tools.find(t => t.id === q.tool).page);
    assert.ok(page.includes(`<h1>${q.q.replace(/&/g, '&amp;')}</h1>`), q.q);
    if (q.intro) { assert.ok(q.intro.length <= 80, `${q.q}: ${q.intro.length} characters`); assert.ok(page.includes(`<p data-intro>${q.intro}</p>`), q.q); }
  }
  assert.match(read('js/solo/calc.js'), /OWN\.title \?\? spec\.title/);
});
