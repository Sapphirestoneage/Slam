#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The tax on the way out is written once, in js/math/lifetime.js: which part of Social Security is taxed (the
// provisional-income rule), the 0%, 15% and 20% bands for long-term gains, and how the parts of one year stack
// (yearTaxOn, outTax, roomUnderLine). SLAM the Game has plain scripts, so this tool cuts those parts out, word for
// word, and writes game/core/outtax.js, with the extra standard deduction from 65 of data/reference-2026.json. The
// tables of ordinary income stay in the game's one tax engine (features/retire.js): the caller hands them in.
// Usage: node tools/game_outtax_build.mjs          write the copy
//        node tools/game_outtax_build.mjs --check  change nothing; exit 1 when the copy is stale
// game/tests/tax-on-gains-and-social-security.js runs the check.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RULES } from '../js/registry/assumptions.js';

const at = p => new URL(`../${p}`, import.meta.url), FILE = 'js/math/lifetime.js';
const NAMES = ['SS_THRESHOLDS', 'taxableSocialSecurity', 'GAIN_BANDS', 'gainsTax', 'yearTaxOn', 'outTax', 'earlyCharge', 'roomUnderLine'];
// One declaration, from its first line to the line that closes it, with the comment lines right above it.
function cut(src, name) {
  const lines = src.split('\n');
  const i = lines.findIndex(l => new RegExp(`^(?:export )?(?:function|const) ${name}\\b`).test(l));
  if (i < 0) throw new Error(`game_outtax_build: ${name} was not found in ${FILE}`);
  let j = i;
  if (/[{[]\s*$/.test(lines[i])) { j = lines.findIndex((l, n) => n > i && /^(\};?|\];)\s*$/.test(l)); if (j < 0) throw new Error(`game_outtax_build: the end of ${name} was not found in ${FILE}`); }
  let a = i;
  while (a > 0 && lines[a - 1].startsWith('//')) a--;
  return lines.slice(a, j + 1).join('\n').replace(/^export /m, '');
}
export function built() {
  const ref = JSON.parse(readFileSync(at('data/reference-2026.json'), 'utf8')), src = readFileSync(at(FILE), 'utf8');
  const inner = NAMES.map(n => cut(src, n)).join('\n');
  if (/^\s*import /m.test(inner) || /^export /m.test(inner)) throw new Error('game_outtax_build: a cut part still has an import or an export.');
  const E = ref.tax.seniorExtra;
  return `/* ============================================================================
   SLAM the Game: core/outtax.js
   PURPOSE     The income tax of one year after work: on traditional money, on the gains in what is sold
               from a taxable account, and on the part of Social Security that is taxed.
   INPUT       Numbers of one year (ordinary, ss, gains, other, older) and the tax tables of the caller
               ({ key, std, fed, state }). OT_REF: the extra standard deduction from 65, with its source.
               It reads no profile.
   OUTPUT      OT_REF, otSsLines (SS_THRESHOLDS: the two lines of the Social Security rule by filing
               status), otTaxedSs (taxableSocialSecurity: the taxed part of a year of Social Security),
               otOut (outTax: the tax of a year and its parts), otEarly (earlyCharge: the 10% on
               traditional money taken before 59 and a half) and otRoom (roomUnderLine: how much
               traditional money fits under a fill line in a year with Social Security).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The parts are cut, word for word, from
               ${FILE} of the main SLAM app. To change a rule, change the source, then run:
               node tools/game_outtax_build.mjs. The tests fail when this copy is stale. Prettier does
               not format this file (.prettierignore).
   ========================================================================= */
/* From data/reference-2026.json (tax.seniorExtra): what the standard deduction is larger by from this age, a person.
   early, from RULES in js/registry/assumptions.js: the extra tax on traditional money taken out before this age. */
const OT_REF = ${JSON.stringify({ older: { single: E.single, joint: E.married, head: E.single, age: E.age, source: E.source }, early: { rate: RULES.earlyPenalty, age: RULES.penaltyAge, source: 'IRS Topic 558, additional tax on early distributions' } })};
/* One global scope in the game: the short names of the source stay inside one function. */
const {
  SS_THRESHOLDS: otSsLines,
  taxableSocialSecurity: otTaxedSs,
  outTax: otOut,
  earlyCharge: otEarly,
  roomUnderLine: otRoom,
} = (() => {
${inner}
return { SS_THRESHOLDS, taxableSocialSecurity, outTax, earlyCharge, roomUnderLine };
})();
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built(), to = at('game/core/outtax.js');
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/outtax.js is stale. Run: node tools/game_outtax_build.mjs'); process.exit(1); }
    console.log('game/core/outtax.js matches its source.');
  } else { writeFileSync(to, text); console.log('game/core/outtax.js written.'); }
}
