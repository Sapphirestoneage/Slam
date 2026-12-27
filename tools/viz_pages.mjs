#!/usr/bin/env node
// Writes charts/*.html, one page a chart tool, from js/viz/tools.js. Run: node tools/viz_pages.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { TOOLS } from '../js/viz/tools.js';
import { withLine } from './csp.mjs';
import { SITE as CONFIG } from '../js/site/config.js';
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), SITE = CONFIG.PUBLIC_URL;
mkdirSync('charts', { recursive: true });
for (const t of TOOLS) {
  const next = TOOLS.find(x => x.id === t.next), url = `${SITE}/charts/${t.id}.html`;
  if (!next) throw new Error(`${t.id}: no tool ${t.next}`);
  writeFileSync(`charts/${t.id}.html`, withLine(`<!doctype html>
<html lang="en" data-viz="${t.id}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.name)}: Stress Less About Money</title>
<meta name="description" content="${esc(t.line)} Free, no sign-up.">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t.name)}">
<meta property="og:description" content="${esc(t.line)} Free, no sign-up.">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/img/share.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#080d3f">
<link rel="icon" type="image/png" sizes="32x32" href="../img/favicon-32.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,300..600&amp;family=Schibsted+Grotesk:wght@400..700&amp;display=swap">
<link rel="stylesheet" href="../css/viz.css">
<style>[data-embed] .si-top, [data-embed] .si-foot { display: none; } [data-embed] body { overflow: hidden; }</style>
</head>
<body>
<header class="si-top"><a href="../"><img src="../img/logo-192.png" alt="" width="36" height="36">Stress Less About Money</a><a href="https://stresslessaboutmoney.com/book">Free call</a></header>
<main id="main">
<h1>${esc(t.name)}</h1>
<div id="vz-app"${t.game ? '' : ' class="two"'}>${t.game ? '<p>Loading the years…</p>' : `
<div class="vz-say" aria-live="polite"><p id="vz-lead"></p><div id="vz-big"></div><p id="vz-line"></p></div>
<div id="vz-chart" role="img"></div>
<div><div id="vz-inputs"></div><div class="vz-hint"><span id="vz-hint"></span><button id="vz-reset" type="button" hidden>Start over</button></div><div id="vz-share"></div></div>
`}</div>
<div class="vz-end"><a class="vz-btn thin" id="nexttool" href="${next.id}.html">Next: ${esc(next.name)} ›</a><p class="vz-note">${esc(t.note)}</p></div>
</main>
<footer class="si-foot"><a href="../library.html">Every tool</a><a href="../privacy.html">Privacy</a><p>For learning, not investment advice.</p></footer>
<script type="module" src="../js/site/embed.js"></script>
<script type="module" src="../js/viz/page.js"></script>
</body>
</html>
`, 'web'));
}
console.log(`${TOOLS.length} chart tools written`);
