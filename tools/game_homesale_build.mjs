#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// Selling a home later is written once, in js/math/homesale.js. SLAM the Game has plain scripts, so this tool writes the
// file again without `export` as game/core/homesale.js, with the rules of js/registry/assumptions.js that it needs (what
// selling and buying cost, the gain that is free of tax, the tax rate), each with its source and the day it was read.
// Usage: node tools/game_homesale_build.mjs          write the copy
//        node tools/game_homesale_build.mjs --check  change nothing; exit 1 when the copy is stale
// test/homesale.test.js and game/tests/home-value-later.js run the check.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ASSUMPTIONS } from '../js/registry/assumptions.js';

const at = p => new URL(`../${p}`, import.meta.url), FILE = 'js/math/homesale.js';
const RULES_USED = { sell: 'rules.homeSelling', buy: 'rules.homeClosing', free: 'rules.homeGainFree', rate: 'rules.homeGainRate' };
export function built() {
  const src = readFileSync(at(FILE), 'utf8').replace(/^export /gm, '');
  if (/^import /m.test(src)) throw new Error('game_homesale_build: the source has an import.');
  const ref = Object.fromEntries(Object.entries(RULES_USED).map(([k, id]) => {
    const a = ASSUMPTIONS.find(x => x.id === id);
    if (!a || !a.source || !a.date) throw new Error(`game_homesale_build: ${id} has no source or date.`);
    return [k, { v: a.get(), source: a.source, date: a.date }];
  }));
  return `/* ============================================================================
   SLAM the Game: core/homesale.js
   PURPOSE     Selling a home later: what is still owed on it after some years, what a sale costs, the tax
               on the gain, and what is left once the next home is paid.
   INPUT       Plain numbers. HS_REF: what selling and buying cost, the gain that is free of tax and the
               tax rate, each { v, source, date }.
   OUTPUT      HS_REF, hsLoanRate, hsLoanLeft, hsGainTax, hsSale.
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. It is ${FILE} of the main SLAM app without its
               exports. To change a rule, change the source, then run:
               node tools/game_homesale_build.mjs. The tests fail when this copy is stale. Prettier does
               not format this file (.prettierignore).
   ========================================================================= */
/* From js/registry/assumptions.js: rules.homeSelling, rules.homeClosing, rules.homeGainFree, rules.homeGainRate. */
const HS_REF = ${JSON.stringify(ref)};
${src}`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built(), to = at('game/core/homesale.js');
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/core/homesale.js is stale. Run: node tools/game_homesale_build.mjs'); process.exit(1); }
    console.log('game/core/homesale.js matches its source.');
  } else { writeFileSync(to, text); console.log('game/core/homesale.js written.'); }
}
