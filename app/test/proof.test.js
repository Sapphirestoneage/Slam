// SPDX-License-Identifier: AGPL-3.0-only
// The independent proof. test/proof/expected.js holds the answers a checker worked out from public IRS, SSA and
// state rules without reading the app's math (every step is in test/proof/WORKED.md). This test gives the same
// facts (test/proof/households.js) to the app and compares, number by number.
// NEVER change an expected answer to make this pass. Find out who is wrong, fix that side, and log it in WORKED.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { compare } from './proof/compare.mjs';
import { HOUSEHOLDS } from './proof/households.js';
import { EXPECTED } from './proof/expected.js';
import { CLIENTS } from './clients.js';

// The differences that are known limits of the app (WORKED.md, the second table of the mismatch log).
const KNOWN = {
  'family-home|state tax': 'the New York household credit is not counted',
  'high-income|state tax': 'New York limits on itemized deductions at high income are not counted (not confirmed)',
  'high-income|city tax': 'the same limit, for the city',
  'two-states|state tax': 'one state only: no second state and no credit for tax paid to it',
};

test('there are at least 24 households, each with facts and an independent answer', () => {
  assert.ok(CLIENTS.length >= 24);
  // A client made for another reason (proof: false) has no independent tax answer, and none is made up for it.
  for (const c of CLIENTS.filter(x => x.proof !== false)) {
    assert.ok(
      HOUSEHOLDS.some(h => h.id === c.id),
      `facts for ${c.id}`
    );
    assert.ok(EXPECTED[c.id]?.tax, `an expected answer for ${c.id}`);
  }
});

test('the app agrees with the independent answers, number by number', () => {
  const rows = compare(),
    bad = rows.filter(r => !r.ok && !KNOWN[`${r.id}|${r.key}`]);
  assert.ok(rows.length >= 600, `${rows.length} numbers compared`);
  assert.deepEqual(
    bad.map(r => `${r.id} ${r.key}: app ${r.app}, expected ${r.expected}`),
    []
  );
});

test('every known limit still differs (when one is fixed, take it off the list and out of WORKED.md)', () => {
  const rows = compare();
  for (const key of Object.keys(KNOWN)) {
    const r = rows.find(x => `${x.id}|${x.key}` === key);
    assert.ok(r && !r.ok, `${key} now agrees: ${KNOWN[key]}`);
  }
});
