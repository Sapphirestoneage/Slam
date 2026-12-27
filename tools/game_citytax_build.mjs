#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// City income tax is written once: stateTax in js/math/income.js works out New York State's tax and New York City's
// on New York taxable income, with byBrackets of js/math/taxcore.js. SLAM the Game has plain scripts, so this tool
// cuts those parts out, word for word, and writes game/core/citytax.js, with the rows of data/reference-2026.json they
// read (tax.state.NY for the state's deduction, and tax.local with each city's brackets and its source).
// A city that is not in tax.local is the player's own rate (features/citytax.js): this file guesses none.
// Usage: node tools/game_citytax_build.mjs          write the copy
//        node tools/game_citytax_build.mjs --check  change nothing; exit 1 when the copy is stale
// game/tests/city-income-tax.js runs the check.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = p => new URL(`../${p}`, import.meta.url);
// One declaration, from its first line to the line that closes it, with the comment lines right above it.
function cut(src, name, file) {
  const lines = src.split('\n');
  const i = lines.findIndex(l => new RegExp(`^(?:export )?(?:function|const) ${name}\\b`).test(l));
  if (i < 0) throw new Error(`game_citytax_build: ${name} was not found in ${file}`);
  let j = i;
  if (/[{[]\s*$/.test(lines[i])) { j = lines.findIndex((l, n) => n > i && /^(\};?|\];)\s*$/.test(l)); if (j < 0) throw new Error(`game_citytax_build: the end of ${name} was not found in ${file}`); }
  let a = i;
  while (a > 0 && lines[a - 1].startsWith('//')) a--;
  return lines.slice(a, j + 1).join('\n').replace(/^export /m, '');
}
export function built() {
  const ref = JSON.parse(readFileSync(at('data/reference-2026.json'), 'utf8'));
  const core = readFileSync(at('js/math/taxcore.js'), 'utf8'), income = readFileSync(at('js/math/income.js'), 'utf8');
  const inner = [cut(core, 'byBrackets', 'js/math/taxcore.js'), cut(core, 'takenBack', 'js/math/taxcore.js'), cut(income, 'placeKey', 'js/math/income.js'), cut(income, 'stateTax', 'js/math/income.js')].join('\n');
  if (/^\s*import /m.test(inner) || /^export /m.test(inner)) throw new Error('game_citytax_build: a cut part still has an import or an export.');
  const rows = { tax: { state: { NY: ref.tax.state.NY }, local: ref.tax.local } };
  return `/* ============================================================================
   SLAM the Game: core/citytax.js
   PURPOSE     City income tax for the tax view: New York City's tax on New York taxable income, from the
               city's own brackets in the reference data.
   INPUT       Numbers: pay before taxes a year, pre-tax contributions a year, the filing status, the
               place ({ state, nyc }). CT_REF: the reference rows. It reads no profile.
   OUTPUT      CT_REF (tax.state.NY and tax.local, each with its source) and ctStateTax (stateTax of the
               web app: { state, local, marginal, taxable, applies, nyc }; the game uses local).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The parts are cut, word for word, from js/math/taxcore.js
               (byBrackets, takenBack) and js/math/income.js (placeKey, stateTax) of the main SLAM app. To change a
               rule, change the source, then run: node tools/game_citytax_build.mjs. The tests fail when
               this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
/* From data/reference-2026.json: New York State's deduction and brackets, and each city on file with its source. */
const CT_REF = ${JSON.stringify(rows)};
/* One global scope in the game: the short names of the source stay inside one function. */
const { stateTax: ctStateTax } = (() => {
${inner}
return { stateTax };
})();
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built(), to = at('game/core/citytax.js');
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/citytax.js is stale. Run: node tools/game_citytax_build.mjs'); process.exit(1); }
    console.log('game/core/citytax.js matches its sources.');
  } else { writeFileSync(to, text); console.log('game/core/citytax.js written.'); }
}
