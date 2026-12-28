// SPDX-License-Identifier: AGPL-3.0-only
// A live call (math/people/live.js), walked with the made-up golden households (tests/golden/households).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { changes, recapText, lead, sideBySide, suggestedSteps, netWorthPath } from '../js/math/people/live.js';
import { whatIf, pickedSay } from '../js/math/plan/outlook.js';
import { forecast } from '../js/math/plan/forecast.js';
import { simPlan, keepSays, tryIn, promote } from '../js/math/whatif/scen.js';
import { leftOver } from '../js/math/core/picture.js';
import { threeStates } from '../js/math/plan/states.js';
import { CLIENTS } from './clients.js';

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
  assert.equal(lead(c, NOW).milestone, 'Next: a starter emergency fund of $500');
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

// 'negative' takes in less than goes out. Its net worth in 5, 10 and 20 years has no honest line until that gap closes, the
// same words as the three states. A what-if that closes the gap has one.
test('someone short each month: net worth ahead waits for the gap to close, on each side of the what-if', () => {
  const p = structuredClone(CLIENTS.find(c => c.id === 'negative').plan),
    short = -leftOver(p).v,
    rows = sideBySide(p, whatIf(p, { spend: Math.ceil(short) + 200 }), NOW),
    at = label => rows.find(r => r.label === label);
  assert.ok(short > 0);
  for (const y of [5, 10, 20]) {
    assert.equal(at(`Net worth in ${y} years`).real, 'Once your monthly gap closes');
    assert.match(at(`Net worth in ${y} years`).what, /^-?\$[\d,]+$/);
  }
  assert.match(at('Net worth today').real, /^-?\$[\d,]+$/); // today's is known
  assert.equal(at('Work optional, following your plan').real, 'Once your monthly gap closes');
  assert.equal(threeStates(p, 'worth', NOW).now.say, at('Net worth today').real);
});

test('the what-if rounds the age like every other screen, and the age picked has a row of its own', () => {
  const p = house('F'),
    fc = forecast(p, NOW),
    rows = sideBySide(p, whatIf(p, { stop: 50 }), NOW),
    plan = rows.find(r => r.label === 'Work optional, following your plan'),
    picked = rows.find(r => r.label === 'To stop at the age you picked');
  // One age for one thing: the same rounding as the simulators and Today (it used to be cut down to the year).
  assert.ok(plan.real.endsWith(`(age ${Math.round(fc.fiAge)})`));
  // Moving the age slider shows at once: the row names both ages and what each asks a month.
  assert.match(picked.real, /^Age 65: /);
  assert.match(picked.what, /^Age 50: /);
  assert.notEqual(picked.real, picked.what);
  assert.equal(pickedSay({ fi: 1, stop: 65, onTrack: true }), 'Age 65: what goes in today gets you there');
  assert.equal(pickedSay({ fi: 1, stop: 47, onTrack: false, need: 2345.4 }), 'Age 47: $2,345 a month');
});

test('Keep this says what it will change before the tap, and trying without it changes nothing', () => {
  const p = house('F'),
    before = JSON.stringify(p);
  simPlan(p, { w: { spend: 350, stop: 47 }, stretches: [] });
  sideBySide(p, whatIf(p, { spend: 350, stop: 47 }), NOW);
  assert.equal(JSON.stringify(p), before, 'a what-if is a copy: the plan is as it was');
  const none = keepSays(p, { spend: 0, earn: 0, stop: 65 });
  assert.equal(none.any, false);
  assert.match(none.line, /^Nothing to keep yet/);
  const k = keepSays(p, { spend: 350, stop: 47 });
  assert.deepEqual(k.plan, ['work optional by age 47 (it was 65)']);
  assert.deepEqual(k.todo, ['Spend $350 less a month']);
  assert.match(
    k.line,
    /^Changes your real plan: .* Adds to your to-do list: Spend \$350 less a month\. Your spending and pay stay/
  );
  assert.equal(
    k.kept,
    'Kept. Changes your real plan: work optional by age 47 (it was 65). Adds to your to-do list: Spend $350 less a month.'
  );
  // What it says is what promoting does.
  const q = structuredClone(p);
  tryIn(q, 0, { w: { spend: 350, stop: 47 } });
  promote(q, 0);
  assert.equal(q.a.retire_age, 47);
  assert.equal(q.todos.at(-1).text, 'Spend $350 less a month');
  assert.equal(q.a.spend_fun, p.a.spend_fun);
});
