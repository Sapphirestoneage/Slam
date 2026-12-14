#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Writes app/PLAN.md, the dictionary of the SLAM app's plan object: every key (from app/js/types.js) with the files
// that write it and the files that read it (found by reading the code), and every answer (from
// app/data/questions.json) with the files that read it.
// Usage: node tools/app_plan.mjs          write app/PLAN.md
//        node tools/app_plan.mjs --check  change nothing; exit 1 when PLAN.md is old (app/test/plan.dict.test.js)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const APP = fileURLToPath(new URL('../app/', import.meta.url));
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
// The app's own scripts: not the copies of the shared core, and not this dictionary's source.
const files = walk(join(APP, 'js')).filter(f => f.endsWith('.js') && !f.includes('/shared/') && !f.endsWith('/types.js') && !f.endsWith('/math/ref.js'));
const src = Object.fromEntries(files.map(f => [f.slice(APP.length + 3), readFileSync(f, 'utf8')]));

// The keys of a typedef in types.js: [{ name, type, optional, text }].
export function shape(name) {
  const types = readFileSync(join(APP, 'js/types.js'), 'utf8');
  const block = types.match(new RegExp(`/\\*\\*(?:(?!\\*/)[\\s\\S])*@typedef \\{object\\} ${name}\\b[\\s\\S]*?\\*/`));
  if (!block) throw new Error(`no typedef ${name} in app/js/types.js`);
  const body = block[0].replace(/\n \*   /g, ' '); // a description that runs on to a second line
  return [...body.matchAll(/@property \{(.+?)\} (\[?)(\w+)\]? (.*)/g)].map(m => ({ type: m[1], optional: !!m[2], name: m[3], text: m[4].trim() }));
}

// Who writes a key of the plan, and who reads it. A write: an assignment, a push, a "set if missing", a delete.
const P = '(?:pp|p|plan|out|y)';
export function users(key) {
  const write = new RegExp(`\\b${P}\\.${key}(?:\\?\\.)?(?:\\[[^\\]]+\\])?(?:\\.\\w+)?\\s*(?:=(?!=)|\\?\\?=|\\+=)|\\b${P}\\.${key}\\.push\\(|\\(${P}\\.${key} \\?\\?=|delete ${P}\\.${key}\\b`);
  const read = new RegExp(`\\b${P}\\.${key}\\b`);
  const writes = [], reads = [];
  // The Owe and Have lists are written by the ledger screens under one name for both: pp[list].
  const byList = ['debts', 'accounts'].includes(key) ? /\bpp\[list\]/ : null;
  for (const [f, s] of Object.entries(src)) {
    if (write.test(s) || byList?.test(s)) writes.push(f);
    else if (read.test(s)) reads.push(f);
  }
  return { writes, reads };
}

// Every key the code writes through store.change (the callback's plan is always called pp), and the keys a new plan
// starts with. The test wants each of them in types.js.
export function written() {
  // A new plan, as store.js makes it: const blank = () => ({ v: 1, a: {}, ... }).
  const blank = src['store.js'].match(/const blank = \(\) => \(\{([^}]*(?:\{\}[^}]*)*)\}\);/);
  if (!blank) throw new Error('store.js: the blank plan was not found');
  const out = new Set([...blank[1].matchAll(/(\w+):/g)].map(m => m[1]));
  for (const s of Object.values(src)) for (const m of s.matchAll(/\bpp\.(\w+)\b/g)) out.add(m[1]);
  return [...out].sort();
}

const list = fs => (fs.length ? fs.map(f => `\`${f}\``).join(', ') : 'none');
const cell = s => String(s).replace(/\|/g, '\\|');

export function built() {
  const q = JSON.parse(readFileSync(join(APP, 'data/questions.json'), 'utf8'));
  const rounds = Object.fromEntries(q.rounds.map(r => [r.id, r.title]));
  const lines = [
    '# The plan, key by key',
    '',
    'Made by `node tools/app_plan.mjs` from `js/types.js`, `data/questions.json` and the code. Do not edit by hand:',
    'change `js/types.js` (what a key holds) and run the tool. `test/plan.dict.test.js` fails when this file is old.',
    '',
    'The SLAM app keeps one object, the plan (`js/store.js`). Every screen reads it and every change goes through',
    '`store.change`. This file says what is on it.',
    '',
    '## The plan',
    '',
    '| Key | What it holds | Written by | Read by |',
    '| --- | --- | --- | --- |',
  ];
  for (const k of shape('Plan')) {
    const u = users(k.name);
    lines.push(`| \`${k.name}\`${k.optional ? '' : ' (always there)'} | ${cell(k.text)} | ${list(u.writes)} | ${list(u.reads)} |`);
  }
  for (const [name, title] of [['Debt', 'One debt (`debts`)'], ['Account', 'One account (`accounts`)'], ['Later', 'After work stops (`later`)'], ['Month', 'One month from bank files (`months`)']]) {
    lines.push('', `## ${title}`, '', '| Key | What it holds |', '| --- | --- |');
    for (const k of shape(name)) lines.push(`| \`${k.name}\` | ${cell(k.text)} |`);
  }
  lines.push('', '## The answers (`a`)', '', 'One key for each question. The level is when the app asks it: 1 is the first run, 2 to 4 come later.', '',
    '| Key | Level | Round | The question | Kind | Read by |', '| --- | --- | --- | --- | --- | --- |');
  for (const x of q.questions) {
    const re = new RegExp(`['"\`]${x.id}['"\`]|\\ba\\??\\.${x.id}\\b`);
    const readers = Object.entries(src).filter(([, s]) => re.test(s)).map(([f]) => f);
    lines.push(`| \`${x.id}\` | ${x.level ?? 1} | ${cell(rounds[x.round] ?? x.round ?? '')} | ${cell(x.ask ?? x.title ?? '')} | ${x.type}${x.unit ? ` (${x.unit})` : ''} | ${list(readers)} |`);
  }
  return lines.join('\n') + '\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(APP, 'PLAN.md');
  if (process.argv.includes('--check')) {
    let same = false;
    try { same = readFileSync(out, 'utf8') === built(); } catch { /* not there yet */ }
    console.log(same ? 'app/PLAN.md is current.' : 'app/PLAN.md is old. Run: node tools/app_plan.mjs');
    process.exit(same ? 0 : 1);
  }
  writeFileSync(out, built());
  console.log(`wrote app/PLAN.md: ${shape('Plan').length} keys of the plan`);
}
