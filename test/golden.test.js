// SPDX-License-Identifier: AGPL-3.0-only
// The golden households (tests/golden): every number the app shows for six made-up plans matches the hand math in
// tests/golden/expected.js, except the judgment calls listed in tests/golden/run.js, which wait for Eli.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runAll } from '../tests/golden/run.js';

test('the golden households: the app agrees with the hand math on every number', () => {
  const rows = runAll(),
    fails = rows.filter(r => r.result === 'FAIL');
  assert.ok(rows.length >= 150, `only ${rows.length} numbers checked`);
  assert.deepEqual(
    fails.map(r => `${r.household} ${r.number}: app ${r.app}, expected ${r.expected}`),
    [],
    'tests/golden: run node tests/golden/run.js for the table'
  );
});
