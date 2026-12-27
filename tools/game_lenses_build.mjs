#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The Life Pyramid lens is written once, in js/math/lenses.js: the five levels, the level where a spending category
// starts (SLAM's own starting guess) and lnPyramid, which gives the month's spending on each level as a share.
// SLAM the Game has plain scripts, so this tool takes those declarations from the source text, removes the word
// "export", and writes them as one plain script: game/core/lenscore.js. The game writes no level and no sum of its
// own: it hands in its own spending lines (features/pyramid.js).
// Left in the web app: the other lenses of js/math/lenses.js (the drive to work, the quadrants and the rest).
// The copy is formatted with the repository's Prettier settings, so "npx prettier --write game" leaves it as it is.
// Usage: node tools/game_lenses_build.mjs          write the copy
//        node tools/game_lenses_build.mjs --check  change nothing; exit 1 when the copy is stale
// game/tests/needs-first.js runs the check.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';

const at = p => new URL(`../${p}`, import.meta.url);
const to = at('game/core/lenscore.js');
// One declaration, from its first line to the line that closes it, with the comment lines right above it.
function cut(src, name, file) {
  const lines = src.split('\n');
  const i = lines.findIndex(l => new RegExp(`^(?:export )?(?:function|const) ${name}\\b`).test(l));
  if (i < 0) throw new Error(`game_lenses_build: ${name} was not found in ${file}`);
  let j = i;
  if (/[{[]\s*$/.test(lines[i])) { j = lines.findIndex((l, n) => n > i && /^(\};?|\];)\s*$/.test(l)); if (j < 0) throw new Error(`game_lenses_build: the end of ${name} was not found in ${file}`); }
  let a = i;
  while (a > 0 && lines[a - 1].startsWith('//')) a--;
  return lines.slice(a, j + 1).join('\n').replace(/^export /m, '');
}
export async function built() {
  const math = readFileSync(at('js/math/lenses.js'), 'utf8');
  const inner = ['lnBlank', 'lnNum', 'lnRound', 'LN_PYRAMID', 'LN_PYRAMID_WORDS', 'LN_PYRAMID_START', 'lnPyramidStart', 'lnPyramid'].map(n => cut(math, n, 'js/math/lenses.js')).join('\n');
  if (/^\s*import /m.test(inner) || /^export /m.test(inner)) throw new Error('game_lenses_build: a cut part still has an import or an export.');
  const text = `/* ============================================================================
   SLAM the Game: core/lenscore.js
   PURPOSE     The Life Pyramid lens of the web app: five levels of needs, the level where a spending
               category starts, and the month's spending on each level as a share.
   INPUT       lnPyramid(cats, place): cats is [{ cat, key, amt }] (a line, its group, a month's amount),
               place is { [cat]: a level id } (the person's own taps). It reads no profile.
   OUTPUT      LN_PYRAMID (the levels, the base first), LN_PYRAMID_WORDS, LN_PYRAMID_START,
               lnPyramidStart, lnPyramid: { ready, need, total, placedTotal, unplaced, levels, cats,
               widest, base, above }. The small helpers lnBlank, lnNum and lnRound come with it.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The parts are taken from js/math/lenses.js of the main
               SLAM app. To change a level or the sum, change the source, then run:
               node tools/game_lenses_build.mjs. The tests fail when this copy is stale.
   ========================================================================= */
${inner}
`;
  const file = fileURLToPath(to);
  return prettier.format(text, { ...(await prettier.resolveConfig(file)), filepath: file });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await built();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/lenscore.js is stale. Run: node tools/game_lenses_build.mjs'); process.exit(1); }
    console.log('game/core/lenscore.js matches its sources.');
  } else { writeFileSync(to, text); console.log('game/core/lenscore.js written.'); }
}
