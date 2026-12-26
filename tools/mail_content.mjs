#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Writes data/site/mail.json: what the emails say about each quiz result and each tool, taken from the same data
// files the site reads (data/site/quizzes.json, data/site/quiz/*.json, data/site/tools.json). The mail function
// (supabase/functions/mail) reads this file from the live site, so a change of words needs no new deploy of the
// function. The function only ever sends words from this file: nothing a visitor types goes into an email.
// Run: node tools/mail_content.mjs           write the file
//      node tools/mail_content.mjs --check   change nothing; exit 1 when the file is out of date
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SITE } from '../js/site/config.js';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), json = f => JSON.parse(readFileSync(ROOT + f, 'utf8'));
// Email 3 is a client story. It is skipped until Eli writes one here and sets ready to true.
export const STORY = { ready: false, subject: 'A client story', lines: ['PLACEHOLDER for Eli: a short, true client story with permission. Three or four sentences.'] };

export function content() {
  const tools = json('data/site/tools.json').tools, toolOf = id => { const t = tools.find(x => x.id === id); return t ? { q: t.q, page: t.page } : null; }, out = {};
  for (const q of json('data/site/quizzes.json').quizzes) {
    const def = q.def && existsSync(`${ROOT}data/site/quiz/${q.def}.json`) ? json(`data/site/quiz/${q.def}.json`) : null;
    out[q.id] = { title: q.title, lines: [q.description], page: q.page, tool: toolOf(def?.tool ?? q.tool) };
    for (const [id, c] of Object.entries(def?.cards && !Array.isArray(def.cards) ? def.cards : {})) out[`${q.id}:${id}`] = { title: c.title, lines: c.lines ?? [], strength: c.strength ?? null, blind: c.blind ?? null, page: q.page, tool: toolOf(c.tool ?? def.tool ?? q.tool) };
  }
  for (const t of tools) out[t.id] = { title: t.q, lines: ['Your answer is waiting on the page, with the math behind it.'], page: t.page, tool: toolOf(t.next) };
  return out;
}
export const file = () => JSON.stringify({ note: 'Written by tools/mail_content.mjs from the site\'s data files. Do not edit by hand: edit the quiz or tool, then run the tool.', site: { name: SITE.NAME, origin: SITE.PUBLIC_URL, coach: SITE.COACH_EMAIL }, story: STORY, content: content() }, null, 1) + '\n';
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = ROOT + 'data/site/mail.json', next = file(), same = existsSync(path) && readFileSync(path, 'utf8') === next;
  if (process.argv.includes('--check')) { console.log(same ? 'the mail content is current' : 'run: node tools/mail_content.mjs'); process.exit(same ? 0 : 1); }
  if (!same) writeFileSync(path, next);
  console.log(same ? 'the mail content is current' : 'the mail content is written');
}
