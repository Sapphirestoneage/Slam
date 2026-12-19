#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Writes the public site as plain .html files: the home page and one page a question (data/site/questions.json), the
// Library (data/site/tools.json), and the pages about SLAM (privacy, terms, guarantees, about, questions, the "not
// found" page; data/site/pages.json), with the settings in js/site/config.js. A plain file loads fast, reads without
// JavaScript, and gives a link preview its title, description and image.
// Run: node tools/site_pages.mjs           write every page, with its content security policy
//      node tools/site_pages.mjs --check   change nothing; exit 1 when a page is missing or out of date
// To change the words of a page: edit data/site/pages.json, run this tool. To change the frame (the top bar, the
// foot, the tags in the head): edit head(), top() or foot() below, run this tool.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from '../js/site/config.js';
import { withLine } from './csp.mjs';
import { RULES } from '../js/registry/assumptions.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const TRUST = 'Coaching and education, not investment advice.'; // the same line as js/trust.js (a test compares)
export const FOOT_LINKS = [['./', 'Home'], ['work.html', 'Work with Eli'], ['about.html', 'About Eli'], ['faq.html', 'Help and contact'], ['privacy.html', 'Privacy'], ['terms.html', 'Terms'], ['guarantee.html', 'Guarantees']];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// {EMAIL} and the like, from the settings
const fill = s => String(s).replace(/\{EMAIL\}/g, SITE.COACH_EMAIL).replace(/\{PROGRAM\}/g, SITE.PROGRAM_NAME).replace(/\{CALL\}/g, SITE.CALENDLY_URL).replace(/\{UPDATED\}/g, SITE.LEGAL_UPDATED);
// A link to another site opens in a new tab and tells that site nothing about this page.
const out = href => (/^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '');
// One line of text: escaped, then **bold** and [words](address).
export const inline = s => esc(fill(s)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => `<a href="${href}"${out(href)}>${t}</a>`);

// One block of a page's body. The kinds: h2, p, ul, quote, fold (a question that opens), btns.
export function block(b) {
  if (b.h2) return `<h2>${inline(b.h2)}</h2>`;
  if (b.p) return `<p>${inline(b.p)}</p>`;
  if (b.ul) return `<ul>\n${b.ul.map(x => `<li>${inline(x)}</li>`).join('\n')}\n</ul>`;
  if (b.quote) return `<div class="si-card"><p><b>"${inline(b.quote)}"</b></p></div>`;
  if (b.fold) return `<details class="si-fold"><summary>${inline(b.fold)}</summary><div>\n${b.a.map(block).join('\n')}\n</div></details>`;
  if (b.btns) return `<p class="si-row">${b.btns.map(([label, href, kind]) => `<a class="si-btn${kind ? ' ' + kind : ''}" href="${esc(fill(href))}"${out(fill(href))}>${esc(label)}</a>`).join('')}</p>`;
  throw new Error('a block of a kind this tool does not know: ' + JSON.stringify(b).slice(0, 80));
}

// The tags in the head: the title and description a search result shows, and what a pasted link previews as.
// `base` is '' for a page at the top of the site and '/' for the "not found" page, which shows at any address.
export function head(page, base = '') {
  const title = `${page.title}: ${SITE.NAME}`, url = `${SITE.ORIGIN}/${page.file === 'index.html' ? '' : page.file}`, image = `${SITE.ORIGIN}/${page.image || 'img/share.png'}`;
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(page.description)}">`,
    page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${esc(SITE.NAME)}">`,
    `<meta property="og:title" content="${esc(page.title)}">`,
    `<meta property="og:description" content="${esc(page.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="theme-color" content="#050B24">',
    `<link rel="icon" type="image/png" sizes="32x32" href="${base}img/favicon-32.png">`,
    `<link rel="icon" type="image/png" sizes="64x64" href="${base}img/favicon-64.png">`,
    `<link rel="apple-touch-icon" href="${base}img/apple-touch-icon.png">`,
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">',
    `<link rel="stylesheet" href="${base}css/site.css">`,
  ].join('\n');
}
// The top bar of every page (SLAM-HOME-1, the trunk test): the logo, the name and the tagline go home; then the
// sections (Questions, Quizzes, Work with Eli, Sign in), with the one this page belongs to marked; and one Back
// button (not on the home page). `at` is the id of the page's section in data/site/home.json, or null.
const json = f => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));
export const homeFile = () => json('data/site/home.json');
export const top = (base = '', { back = true, at = null, self = false } = {}) => { const H = homeFile(); return `<header class="si-top">
<a class="si-brand" href="${base || './'}"><img src="${base}img/logo-192.png" alt="" width="36" height="36"><span><b>${esc(SITE.NAME)}</b><small>${esc(H.tagline)}</small></span></a>
${back ? `<a class="si-back" href="${base || './'}" data-back>Back</a>\n` : ''}<nav class="si-nav" aria-label="Sections">
${H.nav.map(n => `<a href="${base}${n.href}"${n.id === at ? ` aria-current="${self ? 'page' : 'true'}"` : ''}${n.id === 'account' ? ' data-account-link' : ''}>${esc(n.label)}</a>`).join('\n')}
</nav>
</header>`; };
// The foot: the links, the trust line with the contact address, and a place for the report button.
export const foot = (base = '') => `<footer class="si-foot">
<nav aria-label="About this site">${FOOT_LINKS.map(([href, label]) => `<a href="${base}${href === './' ? (base ? '' : './') : href}">${label}</a>`).join('')}</nav>
<p>${TRUST} Contact: <a href="mailto:${SITE.COACH_EMAIL}">${SITE.COACH_EMAIL}</a></p>
<div data-report-slot></div>
</footer>`;

const NOTICE = '<div class="si-note"><b>Placeholder text.</b> This page is a draft in plain words, for Eli to replace with final legal text before launch.</div>';

export function render(page) {
  const base = page.absolute ? '/' : '';
  const html = `<!doctype html>
<html lang="en" data-theme="sapphire">
<head>
${head(page, base)}
</head>
<body>
${top(base, { at: page.section ?? null })}
<main class="si-main" id="main">
<p class="si-eyebrow">${esc(page.eyebrow)}</p>
<h1>${esc(page.title)}</h1>
<p class="si-lead">${inline(page.lead)}</p>
${page.legal && SITE.LEGAL_PLACEHOLDER ? NOTICE + '\n' : ''}${page.body.map(block).join('\n')}
</main>
${foot(base)}
<script type="module" src="${base}js/site/chrome.js"></script>
<script type="module" src="${base}js/report/page.js"></script>
</body>
</html>
`;
  return withLine(html, 'web');
}

export const pages = () => JSON.parse(readFileSync(join(ROOT, 'data/site/pages.json'), 'utf8')).pages;

// ---- The home page, the Library and one page a question (SLAM-LADDER-1, Run 3) ----
export const questions = () => json('data/site/questions.json').questions;
export const toolsFile = () => json('data/site/tools.json');
const shell = (page, { attrs = '', topOpts = {}, main, scripts = [], css = [] }) => withLine(`<!doctype html>
<html lang="en" data-theme="sapphire"${attrs}>
<head>
${head(page).replace('<link rel="stylesheet" href="css/site.css">', [...css, 'css/site.css'].map(c => `<link rel="stylesheet" href="${c}">`).join('\n'))}
</head>
<body>
${top('', topOpts)}
${main}
${foot('')}
${[...scripts, 'js/site/chrome.js', 'js/report/page.js'].map(src => `<script type="module" src="${src}"></script>`).join('\n')}
</body>
</html>
`, 'web');

// A question's own page: the tool that answers it, under a title and description written for a search result. The
// words inside <main> are what shows before the script has drawn the tool (and to a reader with no JavaScript).
export function renderTool(q, tool) {
  const page = { file: tool.page, title: q.title, description: q.description };
  const cards = tool.module === 'cards'; // the card checker has its own sheet and a guide button
  return shell(page, { attrs: ` data-tool="${tool.tool}" data-site="${tool.id}" data-question="${q.n}"`, css: cards ? ['css/start.css', 'css/cardplan.css'] : ['css/start.css'], topOpts: { at: ['Quick games', 'Checkups'].includes(tool.group) ? 'quizzes' : 'questions' }, scripts: [`js/solo/${tool.module}.js`],
    main: `<main class="st-main si-tool" id="main" tabindex="-1">
<div class="st-card hero"><h1>${esc(q.q)}</h1><p${q.intro ? ' data-intro' : ''}>${esc(q.intro ?? q.description)}</p><p class="si-small">The tool is loading. If it does not appear, turn on JavaScript and reload.</p></div>
</main>
<span id="step" hidden></span>${cards ? '\n<button class="st-btn slim cp-go" id="go" type="button" hidden></button>' : ''}` });
}
const HOME = { file: 'index.html', title: 'What\'s your money question?', description: 'Free money tools, plus a real coach when you want one. Straight answers to your money questions, with the math shown. No sign-up.' };
const exists = f => existsSync(join(ROOT, f)) || ['library.html', 'quizzes.html', 'account.html', 'work.html'].includes(f);
// The search box of the home page and of the Questions page. With no JavaScript it opens the Questions page, which lists everything.
const searchBox = H => `<form class="si-search" role="search" action="library.html" method="get" data-search>
<label class="si-vh" for="q">${esc(H.search.label)}</label>
<input type="search" id="q" name="q" placeholder="${esc(H.search.placeholder)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-controls="results">
<button class="si-btn primary" type="submit">${esc(H.search.button)}</button>
</form>
<div class="si-results" id="results" data-results data-none="${esc(H.search.none)}" data-all="${esc(H.search.all)}" role="region" aria-live="polite" aria-label="Search results" hidden></div>`;
// Eli's picture, or a marked place for it until ELI_PHOTO in js/site/config.js names a file.
const photo = H => (SITE.ELI_PHOTO ? `<img class="si-photo" src="${esc(SITE.ELI_PHOTO)}" alt="${esc(H.eli.photoAlt)}" width="112" height="112">` : `<div class="si-photo si-photo-empty" role="img" aria-label="${esc(H.eli.placeholder)}"><span>${esc(H.eli.placeholder)}</span></div>`);
// The home page (SLAM-HOME-1): what the site is, a search box, six questions up front, a button to the tools page
// with all of them (SLAM-TOOLS-1; no count in its words), one "Start here", then why (the mission and three rules), how, the quizzes, the weekly tip, the call and who Eli is.
export function renderHome() {
  const H = homeFile(), Q = json('data/site/questions.json'), qs = Q.questions, tools = toolsFile().tools, page = t => tools.find(x => x.id === t).page;
  const top6 = Q.top.map(id => qs.find(q => q.tool === id)), quiz = id => quizFile().quizzes.find(z => z.id === id);
  return shell(HOME, { topOpts: { back: false }, scripts: ['js/site/home.js'],
    main: `<main class="si-main si-home" id="main">
<h1>${esc(H.hero.title)}</h1>
<p class="si-lead">${esc(H.hero.line)}</p>
<div data-welcome-slot></div>
${searchBox(H)}
<ul class="si-six">
${top6.map(q => `<li><a href="${page(q.tool)}">${esc(q.q)}</a></li>`).join('\n')}
</ul>
<p class="si-allq"><a class="si-btn wide" id="all" href="library.html">${esc(H.all)}</a></p>
<p class="si-start"><a class="si-btn wide" href="${H.start.href}">${esc(H.start.label)}</a><span class="si-small">${esc(H.start.line)}</span></p>
<section class="si-band" aria-labelledby="mission">
<h2 class="si-mission" id="mission">${esc(H.mission)}</h2>
<ol class="si-rules">
${H.rules.map(r => `<li><b>${esc(r.name)}</b><span>${inline(r.line)}</span></li>`).join('\n')}
</ol>
</section>
<section aria-labelledby="how">
<h2 id="how">${esc(H.howTitle)}</h2>
<div class="si-pair">
${H.how.map(x => `<div class="si-card"><b>${esc(x.name)}</b><span>${esc(x.line)}</span></div>`).join('\n')}
</div>
</section>
<section aria-labelledby="quizzes">
<h2 id="quizzes">${esc(H.quizTitle)}</h2>
<div class="si-three">
${H.quizzes.map(z => `<a class="si-door" href="${quiz(z.id).page}"><b>${esc(z.name)}</b><span>${esc(z.line)}</span></a>`).join('\n')}
</div>
</section>
<section class="si-card si-tip" aria-labelledby="tip" data-tip data-ok="${esc(H.tip.ok)}" data-off="${esc(H.tip.off)}" data-bad="${esc(H.tip.bad)}">
<h2 id="tip">${esc(H.tip.title)}</h2>
<div class="si-tiprow">
<label class="si-vh" for="tipmail">${esc(H.tip.label)}</label>
<input type="email" id="tipmail" autocomplete="email" inputmode="email" placeholder="${esc(H.tip.placeholder)}">
<button class="si-btn primary" type="button" data-tip-go>${esc(H.tip.button)}</button>
</div>
<p class="si-small" data-tip-say role="status">${esc(H.tip.line)}</p>
</section>
<section class="si-card si-workcard" aria-labelledby="work">
<h2 id="work">${esc(H.work.title)}</h2>
<p><b>${esc(H.work.line)}</b></p>
<p>${esc(H.work.pricing)}</p>
<p class="si-row"><a class="si-btn primary" href="work.html">${esc(H.work.button)}</a></p>
</section>
<section class="si-eli" aria-labelledby="eli">
${photo(H)}
<div>
<h2 id="eli">${esc(H.eli.title)}</h2>
<p>${esc(H.eli.bio)}</p>
<p class="si-small"><a href="about.html">${esc(H.eli.more)}</a></p>
</div>
</section>
</main>` });
}
// What the search box looks through: the 20 questions, every other tool, the quizzes and games, and the call with Eli.
// t: the words shown; d: one line under them; w: extra words to match (data/site/tools.json "words").
export function searchIndex() {
  const tools = toolsFile().tools, asked = new Set(questions().map(q => q.tool)), short = d => String(d || '').replace(/\s*Free, no sign-up\.$/, '');
  return [
    ...questions().map(q => { const t = tools.find(x => x.id === q.tool); return { t: q.q, href: t.page, k: 'Question', d: short(q.description), w: t.words || '' }; }),
    ...tools.filter(t => !asked.has(t.id)).map(t => ({ t: t.q, href: t.page, k: ['Quick games', 'Checkups'].includes(t.group) ? 'Quiz' : 'Tool', d: short(t.description), w: t.words || '' })),
    ...listed().map(z => ({ t: z.title, href: z.page, k: 'Quiz', d: short(z.description), w: 'quiz' })),
    { t: homeFile().work.title, href: 'work.html', k: 'Coaching', d: homeFile().work.line, w: 'coach coaching call human help book talk person' },
  ];
}
const LIBRARY = { file: 'library.html', title: 'Every money question and free tool', description: 'Every question and free calculator on Stress Less About Money, by topic: debt, spending, home, together, your future, your safety net, work and pay. No sign-up.' };
const quizFile = () => json('data/site/quizzes.json');
const listed = () => quizFile().quizzes.filter(q => !q.hidden);
// What a group of the Library holds: its tools, then its quizzes and games. [[href, words], ...]
const inGroup = g => [...toolsFile().tools.filter(t => t.group === g).map(t => [t.page, t.q]), ...listed().filter(q => (q.shelf ?? q.group) === g).map(q => [q.page, q.title])];
const PLAY = ['Quizzes', 'Quick games', 'Checkups', 'Local editions']; // the groups of quizzes.html
// The tools page (SLAM-TOOLS-1, Part A): the search box, "Most used" (six large cards), then every public tool by
// category. A card is one link: the question, one short line, and a small tag with its category. The six under Most
// used are the fixed list of data/site/tools.json; js/site/tools.js swaps in the most opened once there are enough.
const CATS = () => toolsFile().groups.filter(g => !PLAY.includes(g));
// Every card of the page: { id, href, title, line, cat }. A question's line is its intro; else "lines" in tools.json.
export function toolCards() {
  const T = toolsFile(), Q = json('data/site/questions.json'), intro = id => Q.questions.find(q => q.tool === id)?.intro ?? T.lines?.[id];
  const line = id => { const l = intro(id); if (!l) throw new Error(`the tools page has no short line for ${id}: add intro in questions.json or lines in tools.json`); return l; };
  return CATS().flatMap(cat => [...T.tools.filter(t => t.group === cat).map(t => ({ id: t.id, href: t.page, title: Q.questions.find(q => q.tool === t.id)?.q ?? t.q, line: line(t.id), cat })), ...listed().filter(q => q.shelf === cat).map(q => ({ id: q.id, href: q.page, title: q.title, line: line(q.id), cat }))]);
}
const toolCard = (c, mark = true) => `<a class="si-tool" href="${c.href}"${mark ? ` data-card="${c.id}"` : ''}><b>${esc(c.title)}</b><span>${esc(c.line)}</span><small>${esc(c.cat)}</small></a>`;
export function renderLibrary() {
  const cards = toolCards(), M = toolsFile().mostUsed, most = M.fixed.map(id => { const c = cards.find(x => x.id === id); if (!c) throw new Error(`tools.json mostUsed: ${id} has no card on the tools page`); return c; });
  return shell(LIBRARY, { topOpts: { at: 'questions', self: true }, scripts: ['js/site/home.js', 'js/site/tools.js'],
    main: `<main class="si-main si-toolspage" id="main">
<h1>Every question and tool</h1>
<p class="si-lead">All free. Each gives a plain answer, a chart and the math.</p>
${searchBox(homeFile())}
<section aria-labelledby="most">
<h2 id="most">Most used</h2>
<ul class="si-tools si-most" data-most data-fixed="${M.fixed.join(',')}" data-days="${RULES.mostUsedDays}">
${most.map(c => `<li>${toolCard(c, false)}</li>`).join('\n')}
</ul>
</section>
<div data-cats>
${CATS().map(cat => `<section aria-labelledby="cat-${slug(cat)}">\n<h2 id="cat-${slug(cat)}">${esc(cat)}</h2>\n<ul class="si-tools">\n${cards.filter(c => c.cat === cat).map(c => `<li>${toolCard(c)}</li>`).join('\n')}\n</ul>\n</section>`).join('\n')}
</div>
</main>` });
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const QUIZZES = { file: 'quizzes.html', title: 'Money quizzes and quick games', description: 'Free money quizzes, all taps, under two minutes: your money personality, your FIRE type, a money match for any two people, quick games and checkups. No sign-up.' };
export function renderQuizzes() {
  return shell(QUIZZES, { topOpts: { at: 'quizzes', self: true }, scripts: ['js/site/home.js'],
    main: `<main class="si-main" id="main">
<h1>Quizzes</h1>
<p class="si-lead">All taps, under two minutes each. Free, no sign-up.</p>
${PLAY.map(g => [g, listed().filter(q => q.group === g)]).filter(([, qs]) => qs.length || inGroup(g).length).map(([g, qs]) => `<h2>${esc(g)}</h2>\n<ul class="si-qs">\n${[...toolsFile().tools.filter(t => t.group === g).map(t => [t.page, t.q]), ...qs.map(q => [q.page, q.title])].map(([href, words]) => `<li><a href="${href}">${esc(words)}</a></li>`).join('\n')}\n</ul>`).join('\n')}
</main>` });
}
// A quiz's own page: the words inside <main> show before the script draws the quiz.
export function renderQuiz(q) {
  return shell({ file: q.page, title: q.title, description: q.description }, { attrs: ` data-quiz="${q.id}"${exists('work.html') ? ' data-work="1"' : ''}`, css: ['css/start.css'], topOpts: { at: 'quizzes' }, scripts: ['js/site/quiz.js'],
    main: `<main class="st-main si-tool" id="main" tabindex="-1">
<div class="st-card hero"><h1>${esc(q.title)}</h1><p>${esc(q.description)}</p><p class="si-small">The quiz is loading. If it does not appear, turn on JavaScript and reload.</p></div>
</main>` });
}
// Start here: the 60-second era check (SLAM-HOME-2), in the website's look under the site's top bar. It opens on
// question 1. The era rule is the engine's own: the page loads the same plain scripts as the game's era page, then
// js/site/era.js draws what they return. The words inside <main> show before the script draws the first question.
const ERA_SCRIPTS = ['engine', 'engine-map', 'engine-trees', 'engine-kinds', 'engine-profile', 'engine-routines', 'engine-words', 'engine-derive', 'engine-conditions', 'engine-moves', 'engine-samples', 'engine-time', 'engine-timecost', 'engine-life', 'engine-whatif', 'engine-lifeqs', 'engine-shapes', 'peers', 'withdraw', 'paylayers'].map(f => `game/core/${f}.js`).concat(['game/era/gamecopy.js', 'game/features/erain.js']);
export const eraFile = () => json('data/site/era.json');
export function renderEra() {
  const E = eraFile();
  return shell({ file: E.page, title: E.title, description: E.description }, { attrs: ' data-era="1"', css: ['css/start.css'], topOpts: { at: 'quizzes' }, scripts: ['js/site/era.js'],
    main: `<main class="st-main si-tool" id="main" tabindex="-1">
<div class="st-card hero"><h1>${esc(E.title)}</h1><p>${esc(E.description)}</p><p class="si-small" data-loading>The first question is loading. If it does not appear, turn on JavaScript and reload.</p></div>
</main>
${ERA_SCRIPTS.map(src => `<script src="${src}"></script>`).join('\n')}` });
}
// The account: one page, drawn by js/site/account.js. Not for search results: what it shows is the person's own.
const ACCOUNT = { file: 'account.html', title: 'My account', description: 'Your numbers, your path and your quiz results in one place, saved on every device. Free.', noindex: true };
export function renderAccount() {
  return shell(ACCOUNT, { attrs: ` data-account="1"${exists('work.html') ? ' data-work="1"' : ''}`, css: ['css/start.css'], topOpts: { at: 'account', self: true }, scripts: ['js/site/account.js'],
    main: `<main class="st-main si-tool" id="main" tabindex="-1">
<div class="st-card hero"><h1>My account</h1><p>${esc(ACCOUNT.description)}</p><p class="si-small">Your account is loading. If it does not appear, turn on JavaScript and reload.</p></div>
</main>` });
}
// Work with Eli (Run 7), laid out by the value equation: the outcome, the proof, what you get, the promises, the
// spots left, then the booking questions. The words are data/site/work.json. No price is on the page.
export const workFile = () => json('data/site/work.json');
const WORK = { file: 'work.html', title: 'Work with Eli: know you\'re okay, and know your next move', description: 'Money coaching with Eli, a former Big 4 auditor who has coached 250+ people. It starts with a free 45-minute call. Two plain guarantees.' };
export function renderWork() {
  const W = workFile();
  return shell(WORK, { attrs: ' data-work="1"', css: ['css/start.css'], topOpts: { at: 'work', self: true }, scripts: ['js/site/work.js'],
    main: `<main class="si-main" id="main">
<p class="si-eyebrow">${esc(W.eyebrow)}</p>
<h1>${esc(W.headline)}</h1>
<p class="si-lead">${inline(W.lead)}</p>
<p class="si-row"><a class="si-btn primary" href="#book">Book a free 45-minute call</a></p>
<p class="si-spots" data-spots hidden></p>
<ul class="si-proof" aria-label="About Eli">
${W.proof.map(p => `<li>${esc(p)}</li>`).join('\n')}
</ul>
${W.testimonials.length ? `<h2>What clients say</h2>\n${W.testimonials.map(t => `<div class="si-card"><p><b>"${inline(t.quote)}"</b></p><p class="si-small">${esc(t.name)}</p></div>`).join('\n')}\n` : ''}<div data-worth></div>
<h2>${inline(W.stackTitle)}</h2>
<p>${inline(W.stackLead)}</p>
<ol class="si-stack">
${W.stack.map(x => `<li><b>${inline(x.name)}</b>${x.bonus ? ' <span class="si-tag">Bonus</span>' : ''}<span>${inline(x.line)}</span></li>`).join('\n')}
</ol>
<h2>Two guarantees</h2>
${W.guarantees.map(g => `<div class="si-card"><p class="si-eyebrow">${inline(g.name)}</p><p><b>"${inline(g.quote)}"</b></p><p class="si-small">${inline(g.line)}</p></div>`).join('\n')}
<p class="si-small"><a href="guarantee.html">Read the terms of both guarantees</a></p>
<h2 id="book">${esc(W.bookTitle)}</h2>
<p>${inline(W.bookLead)}</p>
<div class="st-main si-book" data-book>
<noscript><p><a class="si-btn primary" href="${SITE.CALENDLY_URL}" target="_blank" rel="noopener noreferrer">Pick a time</a></p></noscript>
</div>
<p class="si-small">The call is free. ${TRUST} No stock or fund is picked for you.</p>
</main>` });
}
// After the questions: how to prep. Calendly can send people here once they pick a time (Eli's setup).
const BOOKED = { file: 'booked.html', title: 'How to prep for your call', description: 'What to bring to your free call with Eli, and three things to think about first.', noindex: true };
export function renderBooked() {
  const W = workFile();
  return shell(BOOKED, { attrs: ' data-booked="1"', css: ['css/start.css'], topOpts: { at: 'work' }, scripts: ['js/site/work.js'],
    main: `<main class="si-main" id="main">
<p class="si-eyebrow">Your free call</p>
<h1>${esc(W.prepTitle)}</h1>
<p class="si-lead">${inline(W.prepLead)}</p>
<div data-picked></div>
<h2>What to bring</h2>
<ul>
${W.bring.map(x => `<li>${inline(x)}</li>`).join('\n')}
</ul>
<h2>Three things to think about</h2>
<ol>
${W.think.map(x => `<li>${inline(x)}</li>`).join('\n')}
</ol>
<p>Your calendar invite has the link for the call, and a reminder comes the day before.</p>
<p class="si-row"><a class="si-btn primary" href="quizzes.html">Take a quiz while you wait</a><a class="si-btn" href="./">Back to the home page</a></p>
<p class="si-small">Need to change the time? Use the link in your calendar invite, or write to <a href="mailto:${SITE.COACH_EMAIL}">${SITE.COACH_EMAIL}</a>.</p>
</main>` });
}
// The admin page (Eli only; the database refuses everyone else): the founding spots, the funnel, call requests, export.
const ADMIN = { file: 'admin.html', title: 'Admin', description: 'The admin page of Stress Less About Money.', noindex: true };
export function renderAdmin() {
  return shell(ADMIN, { css: ['css/start.css'], topOpts: {}, scripts: ['js/site/admin.js'],
    main: `<main class="st-main si-tool" id="main" tabindex="-1">
<div class="st-card hero"><h1>Admin</h1><p class="si-small">Loading. This page needs JavaScript and an admin sign-in.</p></div>
</main>` });
}
// Every page this tool writes: [file, html].
export function allPages() {
  const tools = toolsFile().tools, out = pages().map(p => [p.file, render(p)]);
  for (const q of questions()) { const t = tools.find(x => x.id === q.tool); if (!t) throw new Error(`question ${q.n} names a tool that is not in data/site/tools.json: ${q.tool}`); out.push([t.page, renderTool(q, t)]); }
  // a tool that answers none of the 20 questions (a quick game, a checkup) carries its own title and description
  for (const t of tools.filter(x => x.title)) out.push([t.page, renderTool({ n: 0, q: t.q, title: t.title, description: t.description }, t)]);
  for (const q of quizFile().quizzes.filter(x => x.kind !== 'link')) out.push([q.page, renderQuiz(q)]);
  out.push(['index.html', renderHome()], ['library.html', renderLibrary()], ['quizzes.html', renderQuizzes()]);
  out.push(['work.html', renderWork()], [eraFile().page, renderEra()]);
  const listed = out.map(([f]) => f).filter(f => f !== '404.html'); // the account and the prep page are not in the sitemap
  out.push(['account.html', renderAccount()], ['booked.html', renderBooked()], ['admin.html', renderAdmin()]);
  out.push(['data/site/search.json', JSON.stringify(searchIndex(), null, 1) + '\n']);
  out.push(['sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map(f => `<url><loc>${SITE.ORIGIN}/${f === 'index.html' ? '' : f}</loc></url>`).join('\n')}\n</urlset>\n`]);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let changed = 0;
  const all = allPages();
  for (const [file, next] of all) {
    const path = join(ROOT, file);
    if (existsSync(path) && readFileSync(path, 'utf8') === next) continue;
    changed++;
    if (check) console.log(`${file}: missing or out of date`);
    else writeFileSync(path, next);
  }
  console.log(check ? (changed ? 'run: node tools/site_pages.mjs' : `the ${all.length} pages of the public site are current`) : `the public site: ${changed} of ${all.length} pages written`);
  if (check && changed) process.exit(1);
}
