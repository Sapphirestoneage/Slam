#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Writes the pages about SLAM (privacy, terms, guarantees, about, questions, the "not found" page) as plain .html
// files, from data/site/pages.json and the settings in js/site/config.js. A plain file loads fast, reads without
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

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const TRUST = 'Coaching and education, not investment advice.'; // the same line as js/trust.js (a test compares)
export const FOOT_LINKS = [['./', 'Home'], ['about.html', 'About Eli'], ['faq.html', 'Questions and contact'], ['privacy.html', 'Privacy'], ['terms.html', 'Terms'], ['guarantee.html', 'Guarantees']];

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
// The top bar: the logo and the name go home, and one Back button.
export const top = (base = '') => `<header class="si-top">
<a class="si-brand" href="${base || './'}"><img src="${base}img/logo-192.png" alt="" width="36" height="36"><span>${esc(SITE.NAME)}</span></a>
<a class="si-back" href="${base || './'}" data-back>Back</a>
</header>`;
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
${top(base)}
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let changed = 0;
  for (const page of pages()) {
    const path = join(ROOT, page.file), next = render(page);
    if (existsSync(path) && readFileSync(path, 'utf8') === next) continue;
    changed++;
    if (check) console.log(`${page.file}: missing or out of date`);
    else writeFileSync(path, next);
  }
  console.log(check ? (changed ? 'run: node tools/site_pages.mjs' : `the ${pages().length} pages about SLAM are current`) : `pages about SLAM: ${changed} of ${pages().length} written`);
  if (check && changed) process.exit(1);
}
