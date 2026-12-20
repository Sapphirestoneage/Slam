// SPDX-License-Identifier: AGPL-3.0-only
// A live call (math/live.js), walked with the made-up golden households (tests/golden/households).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { changes, recapText, lead, sideBySide, summary, suggestedSteps, netWorthPath } from '../js/math/live.js';
import { whatIf } from '../js/math/outlook.js';

const NOW = new Date(2026, 11, 15, 12);
const house = id =>
  JSON.parse(readFileSync(new URL(`../../tests/golden/households/${id}.json`, import.meta.url), 'utf8'));

test('what changed in a call: answers by their short name, list lines by their name, nothing else', () => {
  const was = house('F'),
    is = structuredClone(was);
  is.a.spend_fun = 300;
  is.accounts[0].bal = 5000;
  is.accounts.push({ id: 'new', kind: 'savings', bal: 100 });
  is.a.adj_out = -50; // a What if is never a change
  assert.deepEqual(
    changes(was, is, { spend_fun: 'Fun' }).map(c => c.line),
    ['Fun: $650 to $300', 'Checking: $9,000 to $5,000', 'Added Savings: $100']
  );
  assert.deepEqual(changes(was, structuredClone(was)), []);
});

test('the recap lists the changes and the picked steps, numbered, with no em dash', () => {
  const p = house('F'),
    text = recapText(
      p,
      { changed: [{ line: 'Fun: $650 to $300' }], steps: ['Open a Roth IRA', ' ', 'Log spending'] },
      NOW
    );
  assert.match(text, /- Fun: \$650 to \$300/);
  assert.match(text, /1\. Open a Roth IRA\n2\. Log spending/);
  assert.ok(!text.includes(String.fromCharCode(8212))); // no em dash
  assert.match(recapText(p, {}, NOW), /Nothing changed this time/);
  assert.ok(suggestedSteps(p, NOW).length >= 1);
});

test('the gentle way in: net worth under zero or FI over 20 years off leads with the next milestone', () => {
  const a = lead(house('A'), NOW);
  assert.equal(a.gentle, true);
  assert.equal(a.why, 'below');
  assert.match(a.milestone, /^Next: Card three \(0% offer\) paid off by/);
  const b = lead(house('B'), NOW);
  assert.equal(b.gentle, true);
  assert.equal(b.why, 'far'); // 20.3 years
  assert.equal(b.milestone, 'Next: a month that ends with money left');
  assert.equal(lead(house('F'), NOW).gentle, false);
  const c = house('C');
  c.accounts = [{ id: 'chk', kind: 'checking', bal: 100 }];
  assert.equal(lead(c, NOW).milestone, 'Next: $500 buffer');
});

test('the what-if side by side: the same plan shows the same, spending less moves the FI date sooner', () => {
  const p = house('F'),
    same = sideBySide(p, structuredClone(p), NOW);
  assert.ok(same.every(r => r.real === r.what));
  const rows = sideBySide(p, whatIf(p, { spend: 500 }), NOW),
    fi = rows.find(r => r.label.startsWith('Work optional'));
  assert.notEqual(fi.real, fi.what);
  assert.equal(rows.find(r => r.label === 'Left each month').what, '$4,600');
  assert.equal(netWorthPath(p, NOW)[0].v, 156000); // today: the net worth itself
});

test('the summary to print has the numbers, the timeline and next steps', () => {
  const s = summary(house('D'), NOW);
  assert.deepEqual(s.numbers[1], ['Net worth', '$304,000']);
  assert.ok(s.timeline.some(([l]) => /Work optional|FI/.test(l)));
  assert.ok(s.steps.length >= 1 && s.steps.length <= 3);
});
