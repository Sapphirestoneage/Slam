// SPDX-License-Identifier: AGPL-3.0-only
// NEXTQ-1: the next question on a calculator (the ladder), who is asking, and the six tools that carry both.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Store, newHousehold } from '../js/records.js';
import { offer } from '../js/profile.js';
import { whoOf } from '../js/math/account.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), ref = JSON.parse(read('data/reference-2026.json'));

test('who is asking: nothing on file gives the plan\'s defaults and no made-up numbers', () => {
  const who = whoOf(new Store(newHousehold({ name: 'Sam' })).doc, ref);
  assert.equal(who.age, null); assert.equal(who.retireAge, 65); assert.equal(who.hourly, null); assert.equal(who.goal, null);
  assert.deepEqual(who.pace, { r: 0.07, inflation: 0.02, wr: 0.04 });
});

test('who is asking: pay, spending and cash on file give an hourly wage and the goal of now', () => {
  const st = new Store(newHousehold({ name: 'Sam' }));
  offer(st, 'takeHome', 5190); offer(st, 'gut', 4000); offer(st, 'savings', 3000); offer(st, 'debt:Credit card', 2000);
  const who = whoOf(st.doc, ref);
  assert.equal(who.takeHome, 5190); assert.equal(who.spare, 1190); assert.equal(who.cash, 3000); assert.equal(who.debt, 2000);
  assert.equal(who.hourly, 30, 'take-home over 173 hours, until the wage tool is filled in'); assert.equal(who.hourlyFrom, 'usual');
  assert.ok(who.goal.name.length > 3); assert.equal(who.goal.monthly, 1190);
  st.setDoc('settings', { start: { wage_hoursWeek: 40, wage_commuteWeek: 5, wage_costs: 190 } });
  const real = whoOf(st.doc, ref);
  assert.equal(real.hourlyFrom, 'wage'); assert.ok(real.hourly < 30 && real.hourly > 20, 'the real hourly wage of the wage tool');
});

test('the renderer shows a ladder under the answer: the question, one sentence, one number, the math behind a tap', () => {
  const calc = read('js/solo/calc.js'), css = read('css/site.css');
  assert.match(calc, /spec\.ladder/); assert.match(calc, /l\.answer\(V, who, R\)/); assert.match(calc, /The next question/);
  assert.match(calc, /details\.st-rung/); assert.match(calc, /st-rq[\s\S]*st-rtext[\s\S]*st-rnum/);
  assert.match(css, /\.st-rung > summary \{[^}]*min-height: 44px/, 'a rung is a tap target of 44px or more');
});
