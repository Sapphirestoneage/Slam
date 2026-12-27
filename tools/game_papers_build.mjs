#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The paper reader is written once, for the web app: js/import/tax1040.js (a Form 1040), js/import/papers.js (a W-2,
// a pay stub, a state return) and js/math/taxreturn.js (each paper in plain numbers, and where a paper and the plan
// disagree). SLAM the Game loads plain scripts with one global scope, so this tool writes the same code as one plain
// script, game/core/papers.js, inside one closed block named PAPERS (the short names of the reader, such as esc and
// LINES, must not meet the game's own). It removes the word "export" and the import lines, and adds the two small
// pieces of js/math/lifetime.js that the return's picture uses (keyOf, bracketRoom), cut out by this tool. Nothing
// else changes, so the copies cannot drift.
// Usage: node tools/game_papers_build.mjs          write the copy
//        node tools/game_papers_build.mjs --check  change nothing; exit 1 when the copy is stale
// The game's test runs the check (game/tests/read-my-papers.js).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = p => new URL(p, import.meta.url), to = at('../game/core/papers.js');
const NAMES = ['LINES', 'amountOf', 'rowsOf', 'read1040', 'W2_BOXES', 'W2_CODES', 'readW2', 'STUB_LINES', 'readStub', 'STATE_LINES', 'readState', 'readPaper', 'bracketRoom', 'returnPicture', 'w2Picture', 'stubPicture', 'statePicture', 'paperGaps', 'pdfPages'];
const HEAD = `/* ============================================================================
   SLAM the Game: core/papers.js
   PURPOSE     Read my papers: the lines of a Form 1040, a W-2 and a pay stub from the text of a PDF
               file (pieces of text with their place on the page), each paper in plain numbers, and
               where a paper and the plan disagree. The sheet "Read my papers" (features/papers.js)
               uses it.
   INPUT       Pages of text pieces { str, x, y, w }, or lines that the player typed. No profile, no
               screen.
   OUTPUT      One constant, PAPERS, with: LINES, W2_BOXES, W2_CODES, STUB_LINES, STATE_LINES (the
               lines of each paper), amountOf, rowsOf, read1040, readW2, readStub, readState, readPaper,
               bracketRoom, returnPicture, w2Picture, stubPicture, statePicture, paperGaps, pdfPages (the
               text of a PDF file, read on the device with vendor/pdfjs of the web app). And
               PAPERS_REF: the federal brackets of data/reference-2026.json with their source.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The sources are js/import/tax1040.js, js/import/papers.js,
               js/math/taxreturn.js, js/import/pdf-text.js and two pieces of js/math/lifetime.js of the main
               SLAM app. To
               change a rule, change the source, then run: node tools/game_papers_build.mjs. The tests
               fail when this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
`;
const body = p => {
  const text = readFileSync(at(p), 'utf8').split('\n').filter(l => !l.startsWith('// SPDX-License-Identifier') && !/^import .* from /.test(l)).join('\n').replace(/^export /gm, '');
  if (/^\s*import /m.test(text) || /^export\b/m.test(text)) throw new Error(`${p} has an import or export this tool does not know.`);
  return `/* ---- from ${p.replace('../', '')} ---- */\n${text.trim()}\n`;
};
export function built() {
  const life = readFileSync(at('../js/math/lifetime.js'), 'utf8');
  const keyOf = /^const keyOf = .*$/m.exec(life), room = /^export function bracketRoom\([\s\S]*?\n}\n/m.exec(life);
  if (!keyOf || !room) throw new Error('js/math/lifetime.js: keyOf or bracketRoom was not found.');
  const ref = JSON.parse(readFileSync(at('../data/reference-2026.json'), 'utf8'));
  if (!ref.tax?.brackets?.single) throw new Error('data/reference-2026.json: tax.brackets was not found.');
  // The PDF step: the same function as the web app's, with the two addresses of the PDF library given by the game's page
  // (a plain script has no import.meta). The library is the web app's copy, vendor/pdfjs, one folder above game/.
  let pdf = body('../js/import/pdf-text.js');
  const A = "import('../../vendor/pdfjs/pdf.min.mjs')", B = "new URL('../../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href";
  if (!pdf.includes(A) || !pdf.includes(B)) throw new Error('js/import/pdf-text.js: the two addresses of the PDF library were not found.');
  pdf = `const PDF_AT = name => new URL('../vendor/pdfjs/' + name, document.baseURI).href;\n` + pdf.replace(A, "import(PDF_AT('pdf.min.mjs'))").replace(B, "PDF_AT('pdf.worker.min.mjs')");
  const inner = [body('../js/import/tax1040.js'), body('../js/import/papers.js'), `/* ---- from js/math/lifetime.js (two pieces) ---- */\n${keyOf[0]}\n${room[0].replace(/^export /, '').trim()}\n`, body('../js/math/taxreturn.js'), pdf].join('\n');
  const data = `/* From data/reference-2026.json, written by tools/game_papers_build.mjs. */\nconst PAPERS_REF = ${JSON.stringify({ year: ref.year ?? 2026, source: 'data/reference-2026.json, tax.brackets', tax: { brackets: ref.tax.brackets } })};\n`;
  // Two spaces in front of each line: the functions are inside PAPERS, not at the top level of the game (the code map
  // counts a function at the start of a line as a top-level one). No source has a text that runs over a line end.
  if (inner.split('\n').some(l => (l.match(/`/g) || []).length % 2)) throw new Error('A source has a template text over more than one line: this tool cannot indent it.');
  const indented = inner.split('\n').map(l => (l ? '  ' + l : l)).join('\n');
  return `${HEAD}const PAPERS = (() => {\n${indented}\n  return { ${NAMES.join(', ')} };\n})();\n${data}`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/papers.js is stale. Run: node tools/game_papers_build.mjs'); process.exit(1); }
    console.log('game/core/papers.js matches its sources.');
  } else { writeFileSync(to, text); console.log('game/core/papers.js written.'); }
}
