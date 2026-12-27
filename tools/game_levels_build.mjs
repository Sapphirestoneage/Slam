#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The levels of the web app (level 1 is the five questions, levels 2 to 10 are in js/sharpen.js) are written once, in
// js/sharpen.js. SLAM the Game shows the same names and the same unlocks, and reads the state of each level from its
// own facts (game/features/levels.js). This tool copies the list as data: game/data/levels.js. Only the words and
// the order are copied (number, id, title, why, unlocks). The rules of the web app read the web app's own document,
// so they stay there.
// Usage: node tools/game_levels_build.mjs          write the copy
//        node tools/game_levels_build.mjs --check  change nothing; exit 1 when the copy is stale
// The game's test runs the check (game/tests/the-levels.js).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { levelsFor } from '../js/sharpen.js';

const to = new URL('../game/data/levels.js', import.meta.url);
const HEAD = `/* ============================================================================
   SLAM the Game: data/levels.js
   PURPOSE     Data only. The levels of the web app: the number, the name, one line of why, and what
               each level unlocks. Two orders: the usual one, and the one for a person between jobs.
   INPUT       None.
   OUTPUT      Constants: WEB_LEVELS (the usual order), WEB_LEVELS_BETWEEN (between jobs), and
               WEB_LEVEL_FIRST (level 1, the five questions).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is js/sharpen.js of the main SLAM app. To
               change a name or an unlock, change the source, then run: node tools/game_levels_build.mjs.
               The tests fail when this copy is stale. Prettier does not format this file
               (.prettierignore).
   ========================================================================= */
`;
const row = ({ def: l, n }) => ({ n, id: l.id, title: l.title, why: l.why, unlocks: l.unlocks });
export function built() {
  const usual = levelsFor({ profile: {} }).map(row), between = levelsFor({ profile: { workSituation: 'Between jobs' } }).map(row);
  if (usual.length < 5 || between.length < 5) throw new Error('js/sharpen.js gave fewer levels than expected.');
  // Level 1 has no record in js/sharpen.js: its comment calls it "the five questions". The words below say that.
  const first = { n: 1, id: 'first', title: 'The five questions', why: 'Spending, pay, what you owe, cash and what is invested.', unlocks: ['Your first plan'] };
  return `${HEAD}const WEB_LEVEL_FIRST = ${JSON.stringify(first)};\nconst WEB_LEVELS = ${JSON.stringify(usual, null, 1)};\nconst WEB_LEVELS_BETWEEN = ${JSON.stringify(between, null, 1)};\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/data/levels.js is stale. Run: node tools/game_levels_build.mjs'); process.exit(1); }
    console.log('game/data/levels.js matches js/sharpen.js.');
  } else { writeFileSync(to, text); console.log('game/data/levels.js written.'); }
}
