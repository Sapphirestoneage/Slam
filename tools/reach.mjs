#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// What the older web app (the pages at the root, the code in js/) still reaches, and what nothing reaches.
// Run: node tools/reach.mjs          writes DEAD.md
//      node tools/reach.mjs --json   the same findings as JSON
// It follows every page's scripts and every import (also import('...') and new URL('...', import.meta.url)) from four
// kinds of starting point: the pages, the builders of the game's and the SLAM app's copies (tools/), the tests, and
// the other tools. It removes nothing. A file listed here may still be wanted: read the note beside each list.
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname, relative, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rel = f => relative(ROOT, f).split('\\').join('/');
const walk = (d, skip = /node_modules|\.git$/) =>
  readdirSync(d).flatMap(f => (skip.test(f) ? [] : statSync(join(d, f)).isDirectory() ? walk(join(d, f), skip) : [join(d, f)]));
const read = f => readFileSync(f, 'utf8');
const lines = f => read(f).split('\n').length;

// ---- every file one file names
const IMPORT = /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"`]([^'"`]+)['"`]\s*\)|import\s*['"]([^'"]+)['"]|new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url\)|(?:readFileSync|readFile|fetch)\(\s*[^)'"`]*['"`]([^'"`]+\.(?:js|json|mjs))['"`]/g;
function named(file) {
  const src = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
  const out = new Set();
  for (const m of src.matchAll(IMPORT)) {
    const spec = (m[1] || m[2] || m[3] || m[4] || m[5] || '').split('?')[0];
    if (!spec || /^(node:|https?:)/.test(spec)) continue;
    for (const base of [dirname(file), ROOT]) {
      const to = resolve(base, spec);
      if (existsSync(to) && statSync(to).isFile()) { out.add(to); break; }
    }
  }
  return out;
}
function pageScripts(page) {
  const html = read(page), out = new Set();
  for (const m of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) {
    const to = resolve(dirname(page), m[1].split('?')[0]);
    if (existsSync(to)) out.add(to);
  }
  for (const m of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g))
    for (const i of m[1].matchAll(/from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]/g)) {
      const to = resolve(dirname(page), (i[1] || i[2]).split('?')[0]);
      if (existsSync(to)) out.add(to);
    }
  return out;
}
function reach(starts) {
  const seen = new Set(), todo = [...starts];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    if (/\.(js|mjs|cjs)$/.test(f)) for (const n of named(f)) todo.push(n);
  }
  return seen;
}

// ---- the starting points
const pages = readdirSync(ROOT).filter(f => f.endsWith('.html')).map(f => join(ROOT, f));
const code = walk(join(ROOT, 'js')).filter(f => f.endsWith('.js'));
const data = walk(join(ROOT, 'data')).filter(f => f.endsWith('.json'));
const tests = walk(join(ROOT, 'test')).filter(f => /\.(js|mjs|cjs)$/.test(f));
const tools = walk(join(ROOT, 'tools')).filter(f => /\.(js|mjs|cjs)$/.test(f));
const builders = tools.filter(f => /game_\w+_build\.mjs$|app_engine\.mjs$|app_reference\.cjs$/.test(f));

const fromPages = reach(pages.flatMap(p => [...pageScripts(p)]));
const fromBuilders = reach(builders);
const fromTests = reach(tests);
const fromTools = reach(tools.filter(f => !builders.includes(f)));
// The builders copy files by name from a table, so read the names out of their text as well.
for (const b of builders) for (const m of read(b).matchAll(/['"`](?:\.\.\/)*(js\/[\w/.-]+\.js|data\/[\w/.-]+\.json)['"`]/g)) { const f = join(ROOT, m[1]); if (existsSync(f)) for (const x of reach([f])) fromBuilders.add(x); }

// ---- 1. code no page reaches
const kinds = { builders: [], tests: [], tools: [], nothing: [] };
for (const f of code) {
  if (fromPages.has(f)) continue;
  (fromBuilders.has(f) ? kinds.builders : fromTests.has(f) ? kinds.tests : fromTools.has(f) ? kinds.tools : kinds.nothing).push(f);
}

// ---- 2. pages nothing links to
const allText = [...pages, ...code, join(ROOT, 'README.md')].filter(existsSync).map(f => [f, read(f)]);
const extra = ['sitemap.xml', 'manifest.webmanifest', 'sw.js', '404.html'].map(f => join(ROOT, f)).filter(existsSync).map(f => [f, read(f)]);
const orphans = pages.filter(p => {
  const name = rel(p);
  if (name === 'planner.html') return false;
  const slug = name.replace(/\.html$/, '');
  const link = new RegExp(`['"\`/(]${slug}\\.html|['"\`]${slug}['"\`]`);
  return ![...allText, ...extra].some(([f, s]) => f !== p && link.test(s));
});

// ---- 3. what js/math hands out that no code outside the tests takes
// A name counts as taken when another file imports it by name from this file, reaches it through a namespace import
// (import * as x ... x.name), or hands it on (export ... from). The game has no imports: a copy of a file puts its
// names in the one global scope, so there any other game script that has the word counts. The SLAM app's copies (app/js/math/shared) are followed the same way as the original.
const mathFiles = code.filter(f => rel(f).startsWith('js/math/'));
const appCode = walk(join(ROOT, 'app', 'js')).filter(f => f.endsWith('.js'));
const gameCode = walk(join(ROOT, 'game')).filter(f => f.endsWith('.js') && !/[\\/](tests|vendor|unused)[\\/]/.test(f));
const modules = [...code, ...tools, ...appCode];
const takes = (g, target, name) => {
  const src = read(g).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of src.matchAll(/(import|export)\s+([^'";]*?)\s+from\s*['"]([^'"]+)['"]/g)) {
    if (resolve(dirname(g), m[3].split('?')[0]) !== target) continue;
    const what = m[2];
    if (/^\*\s*$/.test(what)) return true; // export * from
    const ns = what.match(/\*\s+as\s+(\w+)/);
    if (ns && new RegExp(`\\b${ns[1]}\\.${name}\\b`).test(src)) return true;
    if (ns && m[1] === 'export') return true;
    const inBraces = (what.match(/\{([^}]*)\}/) || [, ''])[1].split(',').map(x => x.trim().split(/\s+as\s+/)[0]);
    if (inBraces.includes(name)) return true;
  }
  return false;
};
const unusedExports = [];
for (const f of mathFiles) {
  const own = read(f);
  const names = [...own.matchAll(/^export (?:async )?(?:function\*?|const|let|class) (\w+)/gm)].map(m => m[1]);
  const base = rel(f).split('/').pop();
  const appCopy = join(ROOT, 'app', 'js', 'math', 'shared', base);
  for (const n of names) {
    const word = new RegExp(`\\b${n}\\b`);
    // The math registry lists every name; a listing is not a use. Every other file counts.
    let taken = modules.some(g => g !== f && rel(g) !== 'js/registry/math.js' && takes(g, f, n));
    if (!taken && existsSync(appCopy)) taken = appCode.some(g => g !== appCopy && takes(g, appCopy, n));
    // In the game a copy can carry another name (gig.js becomes core/gigcore.js) or sit inside a larger copy, so
    // look for the name itself: a game script that has the word and does not define it is a caller.
    if (!taken) {
      const defines = new RegExp(`(?:function\\*?|const|let|var|class)\\s+${n}\\b`);
      const holders = gameCode.filter(g => word.test(read(g)));
      if (holders.some(g => defines.test(read(g)))) taken = holders.some(g => !defines.test(read(g)));
    }
    if (taken) continue;
    const inside = (own.replace(/\/\/.*$/gm, '').match(new RegExp(`\\b${n}\\b`, 'g')) || []).length > 1;
    const tested = tests.some(t => word.test(read(t)));
    unusedExports.push({ file: rel(f), name: n, inside, tested });
  }
}

// ---- 4. data no code names
const allCode = [...code, ...tools, ...tests, ...pages, ...walk(join(ROOT, 'app', 'js')).filter(f => f.endsWith('.js')), ...walk(join(ROOT, 'game')).filter(f => /\.(js|html)$/.test(f) && !/vendor/.test(f))];
const codeText = allCode.map(read).join('\n');
const dataUnused = data.filter(f => !codeText.includes(rel(f).split('/').pop()) && !codeText.includes(rel(f).split('/').slice(-2, -1)[0] + '/'));

const sum = fs => fs.reduce((n, f) => n + lines(f), 0);
const out = {
  pages: pages.length, code: code.length, codeLines: sum(code), reached: code.filter(f => fromPages.has(f)).length,
  noPage: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.map(f => ({ file: rel(f), lines: lines(f) }))])),
  orphans: orphans.map(rel), unusedExports, dataUnused: dataUnused.map(rel),
};
if (process.argv.includes('--json')) { console.log(JSON.stringify(out, null, 1)); process.exit(0); }

const table = rows => (rows.length ? ['| File | Lines |', '|---|---|', ...rows.map(r => `| \`${r.file}\` | ${r.lines} |`)].join('\n') : 'None.');
const total = rows => rows.reduce((n, r) => n + r.lines, 0);
const noCaller = unusedExports.filter(e => !e.inside), insideOnly = unusedExports.length - noCaller.length;
const byFile = {};
for (const e of noCaller) (byFile[e.file] ??= []).push(e);
const md = `# What the older web app no longer reaches

Written by \`node tools/reach.mjs\`. Run it again after a change; do not edit this file by hand.
It follows every page's scripts and every import. **It removes nothing.** Each list says what would be safe to remove
and what needs a look first.

The older web app is the ${out.pages} pages at the root and the ${out.code} files (${out.codeLines.toLocaleString('en-US')} lines) in \`js/\`.
A page reaches ${out.reached} of those files.

## 1. Code that no page reaches

### Nothing reaches it at all (${out.noPage.nothing.length} files, ${total(out.noPage.nothing).toLocaleString('en-US')} lines)

No page, no test, no tool and no builder of the game or the SLAM app names these. Safe to remove once the owner
says yes.

${table(out.noPage.nothing)}

### Only tests reach it (${out.noPage.tests.length} files, ${total(out.noPage.tests).toLocaleString('en-US')} lines)

No page uses these. Read each before removing it: a file here can be a helper that the tests themselves stand on
(the check of the demo's answers, the check that the spec and the code agree), and then it is doing its job.

${table(out.noPage.tests)}

### Only tools reach it (${out.noPage.tools.length} files, ${total(out.noPage.tools).toLocaleString('en-US')} lines)

${table(out.noPage.tools)}

### No page reaches it, but the game or the SLAM app is built from it (${out.noPage.builders.length} files)

Keep these: \`tools/game_*_build.mjs\` and \`tools/app_engine.mjs\` copy them into \`game/core\` and \`app/js/math/shared\`.

${table(out.noPage.builders)}

## 2. Pages that nothing links to (${out.orphans.length})

No other page, no script and no site map names these. A person can still open one by typing its address, and a link
from outside the site (an email, a post) does not show here. Check before removing.

${out.orphans.length ? out.orphans.map(p => `- \`${p}\``).join('\n') : 'None.'}

## 3. Names in \`js/math\` that only a test calls (${noCaller.length} names in ${Object.keys(byFile).length} files)

An exported function or table that no page, no tool, no part of the game and no part of the SLAM app uses, and that
its own file does not use either. The math registry may still list it (a listing is not a use). Read each before
removing it. On 2026-12-11 each one was read: five plain leftovers were removed, and the ones that stay are a
numbered formula of the spec (\`bonusMonths\`, \`prepaidLeft\`, \`irregularSetAside\`, \`estimateVsActual\`), a rule the
owner set (\`RC_MUST\`), a check that tests lean on (\`qzCheck\`, \`surplusIn\`, \`mappedFields\`, \`CE_CATEGORIES\`,
\`axisScores\`, \`applicablePct\`), a piece built ahead of its screen, or a line inside one of the game's copies.

${Object.entries(byFile).map(([f, es]) => `- \`${f}\`: ${es.map(e => `\`${e.name}\`${e.tested ? '' : ' (no test either)'}`).join(', ')}`).join('\n') || 'None.'}

Apart from these, ${insideOnly} names are exported but used only inside their own file. Nothing is dead there: the
word \`export\` is extra, and it lets the tests reach them.

## 4. Data files no code names (${out.dataUnused.length})

${out.dataUnused.length ? out.dataUnused.map(p => `- \`${p}\``).join('\n') : 'None.'}
`;
writeFileSync(join(ROOT, 'DEAD.md'), md);
console.log(`wrote DEAD.md: ${out.noPage.nothing.length} files nothing reaches, ${out.noPage.tests.length} only tests reach, ${out.orphans.length} pages nothing links to, ${noCaller.length} names in js/math only a test calls, ${out.dataUnused.length} data files`);
