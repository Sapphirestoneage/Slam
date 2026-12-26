#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Makes docs/REVIEW-PACK.pdf from docs/REVIEW-PACK.md: the markdown becomes one plain HTML page, and Playwright
// prints it (Letter, 0.6 inch margins, light theme). Run: node tools/review_pack_pdf.cjs
// The converter knows only what the pack uses: headings, paragraphs, lists, tables, quotes, `code` and **bold**.
// --html also writes the page to the path that follows it, to look at in a browser.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'docs', 'REVIEW-PACK.md');
const OUT = path.join(ROOT, 'docs', 'REVIEW-PACK.pdf');

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Inside a line: `code` first (nothing in it is read again), then **bold**.
const inline = s =>
  esc(s)
    .split(/(`[^`]+`)/)
    .map(part =>
      part.startsWith('`') && part.endsWith('`') && part.length > 2
        ? // A long path may break after a slash or a dot, so it does not push a table off the page.
          `<code>${part.slice(1, -1).replace(/([/.])/g, '$1<wbr>')}</code>`
        : part.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    )
    .join('');
const cells = line =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(c => c.trim());

function toHtml(md) {
  const lines = md.split('\n'),
    out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.startsWith('<!--')) {
      i += 1;
      continue;
    }
    const h = /^(#{1,4}) (.*)$/.exec(line);
    if (h) {
      const n = h[1].length,
        id = h[2].toLowerCase().replace(/[^a-z0-9]+/g, '-');
      out.push(`<h${n} id="${id}">${inline(h[2])}</h${n}>`);
      i += 1;
      continue;
    }
    if (line.startsWith('|') && /^\|[\s:|-]+\|$/.test(lines[i + 1] ?? '')) {
      const head = cells(line),
        rows = [];
      i += 2;
      while (i < lines.length && lines[i].startsWith('|')) rows.push(cells(lines[i++]));
      out.push(
        // A table whose first column is a row number keeps that column slim.
        `<table class="c${head.length}${head[0] === '#' ? ' num' : ''}"><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead>` +
          `<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      );
      continue;
    }
    const item = /^(-|\d+\.) (.*)$/.exec(line);
    if (item) {
      const tag = item[1] === '-' ? 'ul' : 'ol',
        test = tag === 'ul' ? /^- (.*)$/ : /^\d+\. (.*)$/,
        items = [];
      while (i < lines.length && test.test(lines[i])) items.push(test.exec(lines[i++])[1]);
      out.push(`<${tag}>${items.map(t => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
      continue;
    }
    if (line.startsWith('> ')) {
      const quote = [];
      while (i < lines.length && lines[i].startsWith('> ')) quote.push(lines[i++].slice(2));
      out.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4} |\||- |\d+\. |> )/.test(lines[i])) para.push(lines[i++]);
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

const CSS = `
  @page { size: Letter; margin: 0.6in; }
  html { background: #fff; color: #1a1a1a; }
  body { font: 10pt/1.42 Georgia, 'Times New Roman', serif; margin: 0; }
  h1, h2, h3, h4, th { font-family: Helvetica, Arial, sans-serif; }
  h1 { font-size: 20pt; margin: 0 0 4pt; }
  h2 { font-size: 14pt; margin: 18pt 0 6pt; padding-top: 6pt; border-top: 1.5pt solid #1a1a1a; break-after: avoid; }
  h3 { font-size: 11pt; margin: 12pt 0 4pt; break-after: avoid; }
  p, ul, ol, blockquote { margin: 0 0 6pt; }
  ul, ol { padding-left: 16pt; }
  li { margin-bottom: 1.5pt; }
  blockquote { border-left: 3pt solid #8a8a8a; padding: 4pt 8pt; background: #f4f4f1; font-weight: bold; }
  code { font: 0.86em Menlo, Consolas, 'DejaVu Sans Mono', monospace; background: #f0f0ec; padding: 0 1.5pt; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 4pt 0 10pt; font-size: 8pt; line-height: 1.3; }
  th, td { border: 0.5pt solid #9a9a9a; padding: 2.5pt 4pt; vertical-align: top; text-align: left; overflow-wrap: anywhere; }
  th { background: #e9e9e4; font-size: 7.5pt; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  table.c5, table.c7 { font-size: 7.4pt; }
  table.c3 th:nth-child(1) { width: 26%; } table.c3 th:nth-child(2) { width: 44%; }
  table.c4 th:nth-child(1) { width: 17%; } table.c4 th:nth-child(2) { width: 27%; } table.c4 th:nth-child(3) { width: 14%; }
  table.num th:nth-child(1) { width: 4%; } table.num th:nth-child(2) { width: 20%; } table.num th:nth-child(3) { width: 44%; }
  table.c5 th:nth-child(1) { width: 17%; } table.c5 th:nth-child(2) { width: 27%; } table.c5 th:nth-child(3) { width: 26%; }
  table.c5 th:nth-child(4) { width: 10%; }
  table.c7 th:nth-child(1) { width: 6%; } table.c7 th:nth-child(7) { width: 36%; }
`;

async function main() {
  const md = fs.readFileSync(SRC, 'utf8');
  const title = (/^# (.*)$/m.exec(md) ?? [])[1] ?? 'Review pack';
  const html =
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>` +
    `<style>${CSS}</style></head><body>${toHtml(md)}</body></html>`;
  const at = process.argv.indexOf('--html');
  if (at > 0 && process.argv[at + 1]) fs.writeFileSync(process.argv[at + 1], html);
  const { chromium } = require('playwright');
  const browser = await require('./e2e/local.cjs').launch(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({
      path: OUT,
      format: 'Letter',
      margin: { top: '0.6in', right: '0.6in', bottom: '0.6in', left: '0.6in' },
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="width:100%;font:7pt Helvetica,Arial,sans-serif;color:#555;padding:0 0.6in;display:flex;' +
        'justify-content:space-between"><span>SLAM review pack. Given for review. No planner has approved it.</span>' +
        '<span><span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
    });
  } finally {
    await browser.close();
  }
  // The page count, read from the PDF itself: each page is one "/Type /Page" object.
  const pages = (fs.readFileSync(OUT, 'latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  console.log(`${path.relative(ROOT, OUT)}: ${pages} pages`);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
