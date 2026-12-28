// SPDX-License-Identifier: AGPL-3.0-only
// MATH-CHECK minor 15. The month of the money log and of the meter is the person's own month, not the month it is in
// London at that moment. This file sets its own time zone (each test file runs in its own process).
process.env.TZ = 'America/Los_Angeles';
import test from 'node:test';
import assert from 'node:assert/strict';

test('8pm Pacific on the last day of the month: a spend logged that day counts in that month', async () => {
  const { localDay } = await import('../js/math/core/fmt.js'),
    { spentThisMonth } = await import('../js/math/today/safe.js'),
    { meter } = await import('../js/math/retire/spendlearn.js'),
    { CLIENTS } = await import('./clients.js');
  // 8pm on Dec 31 2026 in Los Angeles is 4am on Jan 1 2027 in London.
  const now = new Date(2026, 11, 31, 20, 0);
  assert.equal(now.toISOString().slice(0, 10), '2027-01-01');
  assert.equal(localDay(now), '2026-12-31');
  const p = structuredClone(CLIENTS.find(c => c.id === 'near-retired').plan);
  p.flows = [{ id: 'f1', from: 'a1', to: 'out', amt: 300, at: localDay(now), g: 'spend_fun' }];
  assert.equal(spentThisMonth(p, now).ym, '2026-12');
  // $300 of the $700 safe amount: 43%. It used to say it needs this month's spending.
  assert.deepEqual([meter(p, now).state, meter(p, now).share], ['ok', '43%']);
});
