#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The FIRE sheet (one row for each year, js/math/firesheet.js) and the session summary (js/math/recap.js) are written
// once, in the main app. SLAM the Game loads plain scripts with one global scope, so this tool writes the same code
// as one plain script: game/core/firesheet.js. It removes the word "export" and the two import lines of recap.js,
// and gives recap.js what those lines gave it: the month helpers, copied as text from js/month.js, and the game's
// own way to write money and a percent. The code sits inside one function, so its small names (list, OPS) stay out
// of the game's global scope.
// Usage: node tools/game_firesheet_build.mjs          write the copy
//        node tools/game_firesheet_build.mjs --check  change nothing; exit 1 when the copy is stale
// game/tests/session-report-fire.js runs the check.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = p => new URL(`../${p}`, import.meta.url);
const read = p => readFileSync(at(p), 'utf8');
const NAMES = ['FIRE_KINDS', 'FIRE_GUARD', 'FIRE_FLOOR', 'fireKindOf', 'fireThrough', 'fireSheetRows', 'recapChanges', 'recapNumbers', 'sessionRecap', 'recapText'];
const HEAD = `/* ============================================================================
   SLAM the Game: core/firesheet.js
   PURPOSE     The FIRE sheet: one row for each year from today to the last year of the plan, in today's
               dollars, the way a FIRE spreadsheet works it out (no income tax, one balance, one return a
               year). And the session summary: the top takeaways of one sitting and the next steps,
               drafted from the numbers then and now. features/firedash.js uses both.
   INPUT       Numbers and short texts only. No profile, no screen.
   OUTPUT      Constants: FIRE_KINDS, FIRE_GUARD, FIRE_FLOOR. Functions: fireKindOf, fireThrough,
               fireSheetRows, recapChanges, recapNumbers, sessionRecap, recapText.
   DEPENDS ON  screens/ui.js (money), only when a summary is written.
   RULES       GENERATED FILE. Do not edit it. The sources are js/math/firesheet.js and js/math/recap.js of
               the main SLAM app, with three month helpers of js/month.js. To change a rule, change the
               source, then run: node tools/game_firesheet_build.mjs. The tests fail when this copy is
               stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
`;
// A comment of the source names a screen with the mark of a path (Report, then One-pager). The game keeps that mark out of
// its files (tests/not-sure-and-profile-sheet.js), so it is written as a comma here.
const strip = p => read(p).split('\n').filter(l => !l.startsWith('// SPDX-License-Identifier') && !/^import /.test(l)).join('\n').replace(/^export /gm, '').replace(/ \u203a /g, ', ');
export function built() {
  const fire = strip('js/math/firesheet.js'), recap = strip('js/math/recap.js'), month = read('js/month.js');
  for (const [name, body] of [['firesheet.js', fire], ['recap.js', recap]])
    if (/\bexport\b/.test(body.replace(/\/\/.*$/gm, '')) || /^\s*import /m.test(body)) throw new Error(`js/math/${name} must keep export and import at the start of a line.`);
  const imports = read('js/math/recap.js').split('\n').filter(l => /^import /.test(l));
  if (imports.length !== 2 || !/\{ fmt \}/.test(imports[0]) || !/\{ addMonths, monthName \}/.test(imports[1])) throw new Error('js/math/recap.js imports something new: teach this tool about it.');
  if (read('js/math/firesheet.js').split('\n').some(l => /^import /.test(l))) throw new Error('js/math/firesheet.js must stay free of imports.');
  const pick = re => { const m = month.match(re); if (!m) throw new Error('js/month.js: a helper this tool copies was not found.'); return m[0].replace(/^export /, ''); };
  const helpers = [pick(/^export const ymOf = .*$/m), pick(/^export function addMonths\([\s\S]*?\n}$/m), pick(/^export const monthName = .*$/m)].join('\n');
  return `${HEAD}const { ${NAMES.join(', ')} } = (() => {
// From js/month.js.
${helpers}
// In place of js/format.js: the game's own way to write money, and a percent with one decimal at most.
const fmt = { money: v => money(v), pct: v => \`\${Math.round(v * 1000) / 10}%\` };
// ---- js/math/firesheet.js ----
${fire}
// ---- js/math/recap.js ----
${recap}
return { ${NAMES.join(', ')} };
})();
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const to = at('game/core/firesheet.js'), want = built();
  if (process.argv.includes('--check')) {
    let have = '';
    try { have = readFileSync(to, 'utf8'); } catch { /* no copy yet */ }
    if (have !== want) { console.error('game/core/firesheet.js is stale. Run: node tools/game_firesheet_build.mjs'); process.exit(1); }
    console.log('game/core/firesheet.js is current.');
  } else { writeFileSync(to, want); console.log('wrote game/core/firesheet.js'); }
}
