#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// One money engine: makes the SLAM app's copies of the shared core (app/js/math/shared/). A shared core file is a
// file of js/math with no imports: plain numbers in and out, the rates passed in. The web app reads the source, the
// game reads its own copy (tools/game_*_build.mjs), and the SLAM app reads the copy this tool makes, so each of the
// three stays whole on its own (no build step, published apart) and a rule is still changed in one place.
// After changing a source: node tools/app_engine.mjs, then npm run format:app.
// Usage: node tools/app_engine.mjs          write the copies
//        node tools/app_engine.mjs --check  change nothing; exit 1 when a copy is old (app/test/engine.test.js runs it)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const at = p => new URL(`../${p}`, import.meta.url);
// The shared core: the file of js/math, and what it holds.
export const SHARED = {
  'taxcore.js': 'Tax by brackets, the Child Tax Credit, the earned income credit.',
  'socialsecurity.js': 'Social Security: full retirement age, the benefit formula, early and late claiming, a spouse.',
  'enough.js': 'Joy per dollar, the fulfillment curve, the Enough number.',
  'homebuy.js': 'Rent or buy: the loan payment, owning and renting month by month, the year buying pulls ahead.',
};

export function built(name) {
  const src = readFileSync(at(`js/math/${name}`), 'utf8');
  if (/^import\s/m.test(src)) throw new Error(`js/math/${name} has an import: a shared core file has none`);
  const hash = createHash('sha256').update(src).digest('hex').slice(0, 16);
  const head =
    `// SPDX-License-Identifier: AGPL-3.0-only\n` +
    `// DO NOT EDIT. A copy of js/math/${name}, made by tools/app_engine.mjs, so the SLAM app works this out with the\n` +
    `// same functions as the web app and the game. Change the source, then run: node tools/app_engine.mjs\n` +
    `// SOURCE-HASH ${hash}\n`;
  return head + src.replace(/^\/\/ SPDX-License-Identifier:.*\n/, '');
}

// The names of the copies that are old or missing.
export function stale() {
  return Object.keys(SHARED).filter(name => {
    try { return readFileSync(at(`app/js/math/shared/${name}`), 'utf8') !== built(name); } catch { return true; }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const old = stale();
    console.log(old.length ? `Old copies in app/js/math/shared: ${old.join(', ')}. Run: node tools/app_engine.mjs` : 'app/js/math/shared matches its sources.');
    process.exit(old.length ? 1 : 0);
  }
  mkdirSync(at('app/js/math/shared/'), { recursive: true });
  for (const name of Object.keys(SHARED)) writeFileSync(at(`app/js/math/shared/${name}`), built(name));
  console.log(`wrote ${Object.keys(SHARED).length} files to app/js/math/shared`);
}
