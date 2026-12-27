#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The benefits cliff is written once, in js/math/cliff.js (a module that reads the web app's whole document). SLAM the
// Game has plain scripts and its own profile, so this tool cuts out the pure parts, word for word, and writes them as
// one plain script: game/core/cliffcore.js. It takes each named declaration from the source text (and eitcOf from
// js/math/taxcore.js), removes the word "export", and adds the rows of data/reference-2026.json they read (CL_REF).
// Left in the web app: cliffHousehold and cliffOf (they read the web app's document) and the status guesses.
// One seam, written here and said in the header: the web app works out the tax on a raise with its own household tax
// (js/math/income.js); the game hands in its own tax engine through clTaxOf (features/cliffmap.js).
// Usage: node tools/game_cliff_build.mjs          write the copy
//        node tools/game_cliff_build.mjs --check  change nothing; exit 1 when the copy is stale
// game/tests/benefits-cliff-map.js runs the check.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const at = p => new URL(`../${p}`, import.meta.url);
// The declarations to take from js/math/cliff.js, in the order of the source.
const TAKE = ['CLIFF_PROGRAMS', 'RAISE_PICKS', 'HEALTH', 'bySize', 'fplOf', 'snapLine', 'snapBenefit', 'healthAt', 'kidsAt', 'ccapLine', 'ccapAt', 'careTypical', 'programsAt', 'raiseOf', 'breakEven', 'label', 'ON', 'lostText'];

// The names the game uses.
const OUT = ['CLIFF_PROGRAMS', 'RAISE_PICKS', 'fplOf', 'snapLine', 'snapBenefit', 'healthAt', 'kidsAt', 'eitcOf', 'ccapLine', 'ccapAt', 'careTypical', 'programsAt', 'raiseOf', 'breakEven', 'lostText'];

// One declaration, from its first line to the line that closes it (a one-line const, or a block that ends with a
// line holding only "}" or "];"). The comment lines right above it come with it.
function cut(src, name, file) {
  const lines = src.split('\n');
  const i = lines.findIndex(l => new RegExp(`^(?:export )?(?:function|const) ${name}\\b`).test(l));
  if (i < 0) throw new Error(`game_cliff_build: ${name} was not found in ${file}`);
  let j = i;
  const open = /[{[]\s*$/.test(lines[i]);
  if (open) { j = lines.findIndex((l, n) => n > i && /^(\}|\];)\s*$/.test(l)); if (j < 0) throw new Error(`game_cliff_build: the end of ${name} was not found in ${file}`); }
  let a = i;
  while (a > 0 && lines[a - 1].startsWith('//') && !lines[a - 1].startsWith('// ----------')) a--;
  return lines.slice(a, j + 1).join('\n').replace(/^export /m, '');
}

export function built() {
  const ref = JSON.parse(readFileSync(at('data/reference-2026.json'), 'utf8'));
  const cliff = readFileSync(at('js/math/cliff.js'), 'utf8'), core = readFileSync(at('js/math/taxcore.js'), 'utf8');
  const parts = TAKE.map(n => cut(cliff, n, 'js/math/cliff.js'));
  const eitc = cut(core, 'eitcOf', 'js/math/taxcore.js');
  const rows = { snap: ref.cliff.snap, eitc: ref.cliff.eitc, ccap: ref.cliff.ccap };
  const inner = `${parts.slice(0, 9).join('\n')}\n${eitc}\n${parts.slice(9).join('\n')}\n`;
  // One global scope in the game: the short names of the source (label, ON, bySize, taxOf) stay inside one function,
  // and only the names in OUT become the game's.
  const body = `const { ${OUT.join(', ')} } = (() => {\n/* The seam: the tax on a raise comes from the game's own tax engine (features/cliffmap.js). */\nconst taxOf = (H, ref, add) => clTaxOf(H, add);\n/* In place of js/format.js: the game's own way to write money, and cents for a weekly share. */\nconst fmt = { money: (v, o) => (o && o.cents ? '$' + (Math.round(v * 100) / 100).toFixed(2) : money(v)) };\n${inner}return { ${OUT.join(', ')} };\n})();\n`;
  if (/^\s*import /m.test(inner) || /^export /m.test(inner)) throw new Error('game_cliff_build: a cut part still has an import or an export.');
  const hash = createHash('sha256').update(body + JSON.stringify(rows) + JSON.stringify(ref.cliff.asOf ?? '')).digest('hex').slice(0, 16);
  const head = `/* ============================================================================
   SLAM the Game: core/cliffcore.js
   PURPOSE     The math of the benefits cliff map: food help (SNAP), the earned income credit (EITC),
               child care help (New York's CCAP), the children's coverage in New York, and what a raise
               keeps after the benefits it changes. The health chain itself is core/benefitsplan.js.
   INPUT       H, a plain household (state, nyc, adults, kids, others, ages, size, age, elderly, care,
               joint, earned, unearned, gross, magi, rentMonthly, utilitiesMonthly, snapTyped, careKids,
               careAges, careFull), and CL_REF (the reference rows). It reads no profile.
   OUTPUT      CL_REF, CLIFF_PROGRAMS, RAISE_PICKS, fplOf, snapLine, snapBenefit, healthAt, kidsAt,
               eitcOf, ccapLine, ccapAt, careTypical, programsAt, raiseOf, breakEven, lostText.
   DEPENDS ON  core/benefitsplan.js (bpRules, bpFpl, bpCoverage, BP_REF), money() of the game.
               clTaxOf (features/cliffmap.js), called when a raise is worked out, not when this loads.
   RULES       GENERATED FILE. Do not edit it. Each part is cut, word for word, from js/math/cliff.js
               (eitcOf from js/math/taxcore.js) of the main SLAM app, so the web app and the game have
               one copy of each rule. One seam: the web app works out the tax on a raise with its own
               household tax; here taxOf hands that to the game's own tax engine (clTaxOf), and the
               Child Tax Credit is not counted. To change a rule, change the source, then run:
               node tools/game_cliff_build.mjs. The tests fail when this copy is stale. Prettier does
               not format this file (.prettierignore).
   SOURCE-HASH  ${hash}
   ========================================================================= */
/* The rows of data/reference-2026.json these parts read: the ones of BP_REF, and SNAP, the EITC and child care. */
const CL_REF = Object.assign({}, BP_REF, { cliff: Object.assign({}, BP_REF.cliff, ${JSON.stringify(rows)}) });
`;
  return { text: head + body, hash };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { text } = built(), to = at('game/core/cliffcore.js');
  if (process.argv.includes('--print')) process.stdout.write(text);
  else if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/cliffcore.js is stale. Run: node tools/game_cliff_build.mjs'); process.exit(1); }
    console.log('game/core/cliffcore.js matches js/math/cliff.js.');
  } else { writeFileSync(to, text); console.log('game/core/cliffcore.js written.'); }
}
