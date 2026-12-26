#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// "What brought you here" is written once, for the web app: js/worries.js (the worries, their groups, the first
// steps of each one). SLAM the Game shows the same worries with the same words. This tool copies them as data:
// game/data/worries.js. Only the words are copied (id, group, label, steps, why). Where a worry leads is the web
// app's own screens there; the game has its own screens, so the game's file features/worry.js names the one screen
// of the game for each worry, and the game's test fails when a worry of this list has none.
// Usage: node tools/game_worries_build.mjs          write the copy
//        node tools/game_worries_build.mjs --check  change nothing; exit 1 when the copy is stale
// The game's test runs the check (game/tests/start-from-one-worry.js).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WORRIES, WORRY_GROUPS } from '../js/worries.js';

const to = new URL('../game/data/worries.js', import.meta.url);
const HEAD = `/* ============================================================================
   SLAM the Game: data/worries.js
   PURPOSE     Data only. The worries of "Start from one worry": the groups, and for each worry its
               words, its first steps, and for some the reasons (why).
   INPUT       None.
   OUTPUT      Constants: WEB_WORRY_GROUPS ([id, name]) and WEB_WORRIES ({ id, group, label, steps, why }).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is js/worries.js of the main SLAM app. To change
               a word or a step, change the source, then run: node tools/game_worries_build.mjs. The tests
               fail when this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
`;
export function built() {
  if (WORRIES.length < 10) throw new Error('js/worries.js gave fewer worries than expected.');
  const rows = WORRIES.map(w => ({ id: w.id, group: w.group, label: w.label, steps: w.steps, ...(w.why ? { why: w.why } : {}) }));
  return `${HEAD}const WEB_WORRY_GROUPS = ${JSON.stringify(WORRY_GROUPS)};\nconst WEB_WORRIES = ${JSON.stringify(rows, null, 1)};\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/data/worries.js is stale. Run: node tools/game_worries_build.mjs'); process.exit(1); }
    console.log('game/data/worries.js matches js/worries.js.');
  } else { writeFileSync(to, text); console.log('game/data/worries.js written.'); }
}
