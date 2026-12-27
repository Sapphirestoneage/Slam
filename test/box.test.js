// SPDX-License-Identifier: AGPL-3.0-only
// The number box of every calculator page (numBox, js/solo/shell.js): a chip is lit only when the box holds exactly
// its value, typing moves the lit chip at once, and no zero is kept in front (the tester's major 1, sitting 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sectionFooter } from '../js/ui/staples.js'; // before the small document below: it looks for a browser as it loads
import { boxClean, boxNumber, chipOn } from '../js/solo/box.js';

test('what the box keeps, and the number in it', () => {
  assert.equal(boxClean('05'), '5'); assert.equal(boxClean('007'), '7'); assert.equal(boxClean('0'), '0'); assert.equal(boxClean('0.5'), '0.5'); assert.equal(boxClean(''), ''); assert.equal(boxClean('1,005'), '1,005'); assert.equal(boxClean('00'), '0');
  assert.equal(boxNumber('5'), 5); assert.equal(boxNumber('1,250'), 1250); assert.equal(boxNumber(''), null); assert.equal(boxNumber('abc'), null); assert.equal(boxNumber('0'), 0); assert.equal(boxNumber('1.2.3'), null);
  assert.equal(chipOn(300, 300), true); assert.equal(chipOn(300, 75), false); assert.equal(chipOn(0, null), false, 'an empty box lights nothing'); assert.equal(chipOn(0, 0), true);
});

// a document small enough to draw one box in
class Node { constructor(tag) { this.tag = tag; this.kids = []; this.attrs = {}; this.on = {}; this.style = {}; this.value = ''; this.className = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'value') this.value = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(k, f) { this.on[k] = f; } append(...k) { this.kids.push(...k); } blur() {} }
const find = (n, ok, out = []) => { if (n instanceof Node) { if (ok(n)) out.push(n); n.kids.forEach(k => find(k, ok, out)); } return out; };

test('the view: tap $300 then type 75 and no chip is lit; type 5 into a box holding 0 and it reads 5, with the 0 chip unlit', async () => {
  globalThis.Node = Node; globalThis.document = { createElement: t => new Node(t), createTextNode: t => String(t) };
  const { numBox } = await import('../js/solo/shell.js');
  const lit = box => find(box, n => n.tag === 'button').filter(b => b.attrs['aria-pressed'] === 'true').map(b => b.kids.join(''));
  const type = (box, text) => { const i = find(box, n => n.tag === 'input')[0]; i.value = text; i.on.input({ target: i }); return i; };
  // a money box that holds the tapped $300
  const got = []; let box = numBox('Costs', 300, [0, 100, 300], (v, typing) => got.push([v, typing]));
  assert.deepEqual(lit(box), ['$300']);
  type(box, '75'); assert.deepEqual(lit(box), [], 'a typed 75 is no chip'); assert.deepEqual(got.at(-1), [75, true]);
  type(box, '100'); assert.deepEqual(lit(box), ['$100'], 'typing a chip\'s own value lights it');
  type(box, ''); assert.deepEqual(lit(box), []); assert.deepEqual(got.at(-1), [null, true]);
  // a box that starts at 0: typing 5 after the 0
  box = numBox('More hours', 0, [0, 5, 10], v => got.push([v]), { unit: 'hours' });
  assert.deepEqual(lit(box), ['0 hours']);
  const i = type(box, '05'); assert.equal(i.value, '5', 'no zero kept in front'); assert.deepEqual(lit(box), ['5 hours']); assert.deepEqual(got.at(-1), [5]);
  // a percent box keeps its scale: 7 typed is 0.07, the 7% chip
  box = numBox('Rate', null, [0.05, 0.07], v => got.push([v]), { unit: '%', scale: 100 });
  assert.deepEqual(lit(box), [], 'an empty box lights nothing'); type(box, '7'); assert.deepEqual(lit(box), ['7%']); assert.deepEqual(got.at(-1), [0.07]);
});

test('Milestones counts rows with a name, and says so: never "1 of 1 done" for a goal that is 40% funded', () => {
  const words = n => (n instanceof Node ? n.kids.map(words).join(' ') : String(n));
  const o = { add: null, count: 1, done: 1, of: 1 };
  assert.match(words(sectionFooter({}, { ...o, doneWord: 'named' })), /1 of 1 named/); assert.match(words(sectionFooter({}, o)), /1 of 1 done/, 'other lists keep their word');
  assert.match(readFileSync(new URL('../js/ui/plan-ui.js', import.meta.url), 'utf8'), /title: 'Milestones'[^\n]*\n\s*doneWord: 'named'/);
});
