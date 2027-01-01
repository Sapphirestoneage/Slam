// SPDX-License-Identifier: AGPL-3.0-only
// One money engine: the app's copies of the shared core are current, and the app's math calls them (it does not
// carry formulas of its own for the same rules).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stale, SHARED } from '../../tools/app_engine.mjs';

const read = f => readFileSync(new URL(`../js/math/${f}`, import.meta.url), 'utf8');

test('each copy in js/math/shared matches its source (node tools/app_engine.mjs)', () => {
  assert.deepEqual(stale(), []);
});

test('a shared core file has no imports, so every part of SLAM can read it as it is', () => {
  for (const name of Object.keys(SHARED)) assert.doesNotMatch(read(`shared/${name}`), /^import\s/m, name);
});

test('the app reads the shared rules and keeps no second copy of them', () => {
  const uses = {
    'tax/tax.js': ['byBrackets'],
    'tax/taxcredits.js': ['childTaxCredit', 'eitcOf'],
    'retire/social.js': [
      'fullRetirementMonths',
      'piaOf',
      'claimFactor',
      'spousalExcess',
      'spousalFactor',
      'aimeFromPay',
    ],
    'whatif/sims-money.js': ['hbRun', 'hbBreakeven', 'hbPriceToRent'],
    'money/joy.js': ['enJoy', 'enCurve', 'enEnough'],
  };
  for (const [file, names] of Object.entries(uses)) {
    const src = read(file);
    for (const n of names) {
      assert.match(src, new RegExp(`import \\{[^}]*\\b${n}\\b[^}]*\\} from '../shared/`), `${file} imports ${n}`);
      assert.doesNotMatch(src, new RegExp(`function ${n}\\b|const ${n} =`), `${file} has its own ${n}`);
    }
  }
  // The rates of the benefit formula are used in one place only: the shared file.
  assert.doesNotMatch(read('retire/social.js'), /piaRate1|bendPoint1|earlyFirst36|spousalFirst36/);
});
