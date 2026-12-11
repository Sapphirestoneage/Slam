#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Keeps QUESTIONS.md short. The full text of every question lives in docs/questions/<year>-<month>.md, sorted into
// Open, Answered in part and Answered. QUESTIONS.md keeps the yes or no list, a place for new items, and one line
// per question that links to its full text.
// Run: node tools/questions.mjs           file the items under "## New" of QUESTIONS.md, sort every month file again
//                                         (an item that now says ANSWERED moves down), write the index
//      node tools/questions.mjs --check   change nothing; exit 1 when the index is not current (test/questions.test.js)
// An item is one numbered paragraph: "676. **What it is about.** The text ...", with any indented lines under it.
// Its state comes from its own words: "**ANSWERED by Eli, Dec 12 2026:** ..." on a line under it makes it answered;
// the same with a part in brackets, "((a), ...)", or "in part", makes it answered in part.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAIN = join(ROOT, 'QUESTIONS.md'), DIR = join(ROOT, 'docs', 'questions');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = MONTHS.map(m => m.slice(0, 3));
const STATES = [['open', 'Open'], ['part', 'Answered in part'], ['answered', 'Answered']];

// The numbered items in a piece of text, each with its number, title and state.
export function itemsOf(text) {
  const lines = text.split('\n'), starts = [];
  lines.forEach((l, i) => { if (/^\d{3,}\. /.test(l)) starts.push(i); });
  return starts.map((a, k) => {
    const body = lines.slice(a, starts[k + 1] ?? lines.length).join('\n').replace(/\n<a id="q\d+"><\/a>\s*$/, '').replace(/\n## [\s\S]*$/, '').trimEnd();
    const n = Number(body.match(/^(\d+)\./)[1]), head = body.split('\n')[0];
    const bold = head.match(/\*\*(.+?)\*\*/);
    const title = (bold ? bold[1] : head.replace(/^\d+\.\s*/, '')).replace(/\s+/g, ' ').replace(/\|/g, '/').trim().slice(0, 120);
    const marks = body.match(/\*\*(?:FOLLOW-UP )?(?:ANSWERED|Answered)[^*]*\*\*/g) ?? [];
    const inPart = marks.some(m => /in part|\(\([a-z]\)/.test(m));
    const said = /\((?:per )?Eli[,:]? (?:Oct|Nov|Dec|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep) \d/.test(title) || /^Answered|Eli's answers|answered by (Eli|Claude)/i.test(title);
    return { n, title, body, state: marks.length && !inPart ? 'answered' : marks.length ? 'part' : said ? 'answered' : 'open' };
  });
}

// The month an item belongs to: a date in its title (its first bold sentence), else the month of the item before
// it. Items are numbered in the order they were written, so a month never goes backwards.
function monthOf(item, before) {
  const t = item.title;
  const a = t.match(new RegExp(`\\b(${SHORT.join('|')})[a-z]* (\\d{1,2})(?:,? (20\\d\\d))?\\b`)), b = t.match(/\b(20\d\d)-(\d\d)-\d\d\b/);
  let found = null;
  if (a && (!b || a.index < b.index)) found = `${a[3] ?? before.slice(0, 4)}-${String(SHORT.indexOf(a[1]) + 1).padStart(2, '0')}`;
  else if (b) found = `${b[1]}-${b[2]}`;
  return found && found >= before ? found : before;
}

const monthFiles = () => (existsSync(DIR) ? readdirSync(DIR).filter(f => /^\d{4}-\d\d\.md$/.test(f)).sort() : []);
const nameOf = ym => `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;

function monthPage(ym, items) {
  const parts = [`# Questions of ${nameOf(ym)}\n`, 'The full text of each question, as it was written. `QUESTIONS.md` at the top of the repository has one line for each.',
    'To answer one: add a line under it that starts with `**ANSWERED by Eli, <date>:**`, then run `node tools/questions.mjs`.\n'];
  for (const [state, label] of STATES) {
    const mine = items.filter(i => i.state === state).sort((x, y) => x.n - y.n);
    parts.push(`## ${label} (${mine.length})\n`);
    for (const i of mine) parts.push(`<a id="q${i.n}"></a>\n\n${i.body}\n`);
  }
  return parts.join('\n');
}

function build() {
  const main = readFileSync(MAIN, 'utf8');
  const cut = (from, to) => { const a = main.indexOf(from); if (a < 0) return null; const b = to ? main.indexOf(to, a) : -1; return main.slice(a, b < 0 ? undefined : b); };
  const top = main.slice(0, main.indexOf('## New') < 0 ? main.length : main.indexOf('## New')).trimEnd();
  const fresh = itemsOf(cut('## New', '## All questions') ?? '');
  // Every item already filed, by month.
  const byMonth = new Map(monthFiles().map(f => [f.slice(0, 7), itemsOf(readFileSync(join(DIR, f), 'utf8'))]));
  // The first filing starts where the archive ends (November 2026); later ones start at the newest month on file.
  let last = [...byMonth.keys()].pop() ?? '2026-11';
  const now = new Date().toISOString().slice(0, 7);
  for (const it of fresh.sort((a, b) => a.n - b.n)) {
    last = monthOf(it, byMonth.size || fresh.length > 20 ? last : now);
    if (!byMonth.has(last)) byMonth.set(last, []);
    byMonth.get(last).push(it);
  }
  const files = new Map([...byMonth].sort().map(([ym, items]) => [`${ym}.md`, monthPage(ym, items)]));
  const index = ['## All questions, one line each', '', 'Newest month first. The number opens the full text.'];
  for (const [ym, items] of [...byMonth].sort().reverse()) {
    for (const [state, label] of STATES) {
      const mine = items.filter(i => i.state === state).sort((x, y) => y.n - x.n);
      if (!mine.length) continue;
      index.push('', `### ${nameOf(ym)}: ${label.toLowerCase()} (${mine.length})`, '', '| # | What it is about |', '|---|---|');
      for (const i of mine) index.push(`| [${i.n}](docs/questions/${ym}.md#q${i.n}) | ${i.title} |`);
    }
  }
  const all = [...byMonth.values()].flat();
  const next = Math.max(0, ...all.map(i => i.n)) + 1;
  const page = `${top}\n\n## New\n\nA new question goes here, as one numbered paragraph. The next number is ${next}. Then run \`node tools/questions.mjs\`:\nit files the paragraph under its month and adds its line below.\n\n${index.join('\n')}\n`;
  return { page, files, count: all.length, open: all.filter(i => i.state === 'open').length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { page, files, count, open } = build();
  if (process.argv.includes('--check')) {
    const stale = readFileSync(MAIN, 'utf8') !== page || [...files].some(([f, s]) => !existsSync(join(DIR, f)) || readFileSync(join(DIR, f), 'utf8') !== s);
    console.log(stale ? 'QUESTIONS.md is not current: run node tools/questions.mjs' : `QUESTIONS.md is current: ${count} questions, ${open} open`);
    process.exit(stale ? 1 : 0);
  }
  mkdirSync(DIR, { recursive: true });
  for (const [f, s] of files) writeFileSync(join(DIR, f), s);
  writeFileSync(MAIN, page);
  console.log(`${count} questions in ${files.size} month files, ${open} open; QUESTIONS.md is ${Math.round(page.length / 1024)} KB`);
}
