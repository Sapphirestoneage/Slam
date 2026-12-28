// SPDX-License-Identifier: AGPL-3.0-only
// A blank balance is never zero, in every number the math hands to a screen. The client with five lines left blank
// (clients.js, "blanks") goes through every function the math files export, beside two twins of the same plan: one
// with the five amounts as 0 (the old mistake) and one with them filled in. A figure that moves between the twins
// hangs on the blank lines, so the blank plan must not give the figure of the twin with zeros.
// The page walk tools/e2e/blanks_walk.cjs asks the same of every screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { basename } from 'node:path';
import { CLIENTS } from './clients.js';

const NOW = new Date(2026, 11, 26),
  FILL = {
    'd-card-blank': 2000,
    'd-student-blank': 10000,
    'a-checking-blank': 400,
    'a-savings-blank': 300,
    'a-k401-blank': 10000,
  },
  twin = how => {
    const p = structuredClone(CLIENTS.find(c => c.id === 'blanks').plan);
    for (const x of [...p.debts, ...p.accounts])
      if (x.id in FILL && how !== 'blank') x.bal = how === 'zero' ? 0 : FILL[x.id];
    // "chips": every amount typed in from the chips of a page, so "Done" was never tapped on either list.
    if (how === 'chips') p.a = { ...p.a, accounts_done: false, debts_done: false };
    return p;
  };
// Every figure a result holds, by where it sits (list positions left out, so a longer list still lines up).
const FIGURE = /-?\$[\d,]+|[A-Z][a-z]{2} 20\d\d|age \d+|\d+(\.\d+)? months|\d+%/g;
function figures(v, at, out, seen = new Set()) {
  const put = f => (out[at] ??= new Set()).add(f);
  if (typeof v === 'number') put(String(Math.round(v * 100) / 100));
  // "at least $5,000" is the honest total with a line missing, so it is not a figure read as whole.
  else if (typeof v === 'string') (v.replace(/at least -?\$[\d,]+/g, '').match(FIGURE) ?? []).forEach(put);
  else if (v instanceof Date) put(v.toISOString().slice(0, 7));
  else if (v && typeof v === 'object' && !seen.has(v) && at.split('.').length < 9) {
    seen.add(v);
    for (const k of Object.keys(v)) figures(v[k], Array.isArray(v) ? at : `${at}.${k}`, out, seen);
  }
  return out;
}
// Not asked: files that read a paper or a picture, make a file or a code, or work out tax (a blank debt adds no
// deduction, which is what a tax form does too). book.js is the workbook: a blank line is a cell to type in, and its
// note says it is not counted yet.
const SKIP = /^(doc|photo|pdf|qr|invite|ref|tax|statetax|paycheck|payref|payyear|social|book|retireplan)/;
// A figure that is right on the blank plan though the twin with zeros has it too: what the lines with an amount
// earn by themselves, and how many pieces and protections apply (a count of questions, not money).
const OWN = ['cashInterest.low', 'onePage.of', 'safety.of'];

const run = (fn, how) => {
  try {
    const v = fn(twin(how), NOW);
    return v && typeof v.then === 'function' ? (v.catch(() => {}), null) : figures(v, fn.name, {});
  } catch {
    return null;
  }
};

test('no math function reads a line with no amount as zero, and a filled plan reads the same however it was filled', async () => {
  const leaks = [],
    files = fs
      .readdirSync(new URL('../js/math/', import.meta.url), { recursive: true })
      .filter(f => f.endsWith('.js') && !f.startsWith('shared') && !SKIP.test(basename(f)));
  let asked = 0;
  for (const f of files) {
    for (const fn of Object.values(await import(`../js/math/${f}`))) {
      if (typeof fn !== 'function') continue;
      const [blank, zero, full, chips] = ['blank', 'zero', 'full', 'chips'].map(how => run(fn, how));
      if (!blank || !zero || !full) continue;
      asked += 1;
      for (const [at, mine] of Object.entries(blank))
        for (const x of mine)
          if (zero[at]?.has(x) && !full[at]?.has(x) && !OWN.includes(at)) leaks.push(`${f} ${at}: ${x}`);
      // Filled in from the chips of a page ("Done" never tapped): the same numbers as the plan filled in the usual way.
      if (chips && !/^(steps|stillOpen|answered|waiting|progress)/.test(fn.name))
        assert.deepEqual(chips, full, `${f} ${fn.name}: a plan filled from the chips reads differently`);
    }
  }
  assert.ok(asked > 150, `only ${asked} functions were asked`);
  assert.deepEqual(leaks, []);
});

// The rough total (roads): one tap for "about how much cash" or "about how much you owe" is an answer, so the lines
// under it stop waiting. No tap is not zero: the same numbers go on waiting.
test('a rough total the person tapped is an answer; with no tap the blank lines are still not zero', async () => {
  const { settle } = await import('../js/math/core/guess.js'),
    { bucket, cushion, netWorth } = await import('../js/math/core/picture.js'),
    { notCounted } = await import('../js/math/core/waits.js'),
    make = a => {
      const p = twin('blank');
      Object.assign(p.a, a);
      return settle(p);
    };
  const none = make({});
  assert.equal(bucket(none, 'cash'), null);
  assert.equal(cushion(none).v, null);
  assert.equal(netWorth(none).v, null);
  assert.equal(notCounted(none).total('have'), 'needs 3 amounts');
  const cash = make({ have_total: 3000 });
  assert.equal(bucket(cash, 'cash'), 3000);
  assert.equal(netWorth(cash).v, null, 'the debts and the 401(k) still have no amount');
  assert.match(notCounted(cash).say, /2 debts and 1 account have no amount yet/);
  const both = make({ have_total: 3000, owe_total: 9000 });
  assert.equal(notCounted(both).total('owed'), '$9,000');
  assert.ok(cushion(both).v > 0);
  assert.equal(netWorth(both).v, null, 'one account still has no amount');
});
