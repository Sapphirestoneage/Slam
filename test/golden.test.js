// SPDX-License-Identifier: AGPL-3.0-only
// The golden households (tests/golden): every number the app shows for six made-up plans matches the hand math in
// tests/golden/expected.js, except the judgment calls listed in tests/golden/run.js, which wait for Eli.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runAll, runReference } from '../tests/golden/run.js';
import { REFERENCE, agrees } from '../tests/golden/reference.js';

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

// Reference answers for features not built yet (tests/golden/reference.js). The hand math there has to reach the
// answer Eli stated, so the builder starts from a number that has been worked out twice.
test('the reference answers: the hand math reaches every stated answer', () => {
  const off = REFERENCE.flatMap(c => c.rows.filter(r => !agrees(r.kind, r.hand, r.stated)).map(r => `${c.title}: ${r.key}`));
  assert.deepEqual(off, []);
});
// One test for each reference answer: a todo while the feature is not built, a real check once it is in BUILT.
for (const r of runReference())
  test(`reference answer, ${r.number} is ${r.expected}`, { todo: r.result === 'TODO' ? 'feature not built yet' : false }, () => {
    assert.equal(r.result, 'PASS', `the app says ${r.app}. ${r.note}`);
  });
