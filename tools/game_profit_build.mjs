#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The profit engine of a one-person business is written once, in js/math/profit.js (a module). SLAM the Game loads
// plain scripts with one global scope, so this tool writes the same code as a plain script: game/core/profitcore.js. It
// only removes the word "export" and puts the game's file header on top, so the two cannot drift. A helper that another
// copied file has too (has) gets the name of this file: two files in one scope must not declare one name twice.
// Usage: node tools/game_profit_build.mjs          write the copy
//        node tools/game_profit_build.mjs --check  change nothing; exit 1 when the copy is stale
// Both test suites run the check (test/profit.test.js, game/tests/profit-engine.js).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const from = new URL('../js/math/profit.js', import.meta.url), to = new URL('../game/core/profitcore.js', import.meta.url);
const HEAD = `/* ============================================================================
   SLAM the Game: core/profitcore.js
   PURPOSE     The profit engine of a one-person business: the people who ask, the room in a month and
               the price give the profit; what holds it back; what a little more of each adds; how many
               could say no at a higher price; how many it takes to cover a month. The tab "Profit" of
               "Working for yourself" (features/profit.js) uses it.
   INPUT       Numbers. No profile, no screen.
   OUTPUT      PROFIT_KEYS, profitOf, profitMore, profitSlack, profitUnitsFor.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is js/math/profit.js of the main SLAM app. To
               change a rule, change the source, then run: node tools/game_profit_build.mjs. The tests
               fail when this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
`;
export function built() {
  const src = readFileSync(from, 'utf8');
  const body = src.split('\n').filter(l => !l.startsWith('// SPDX-License-Identifier')).join('\n').replace(/^export /gm, '')
    .replace(/\bhas\(/g, 'profitHas(').replace(/^const has = /m, 'const profitHas = ').replace(/\bpos\(/g, 'profitPos(').replace(/^const pos = /m, 'const profitPos = ');
  if (/^\s*import /m.test(body) || /\bexport\b/.test(body.replace(/\/\/.*$/gm, ''))) throw new Error('js/math/profit.js must stay free of imports, and export only at the start of a line.');
  return HEAD + body;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/profitcore.js is stale. Run: node tools/game_profit_build.mjs'); process.exit(1); }
    console.log('game/core/profitcore.js matches js/math/profit.js.');
  } else { writeFileSync(to, text); console.log('game/core/profitcore.js written.'); }
}
