// SPDX-License-Identifier: AGPL-3.0-only
// ML.5 (SLAM-APP-ALL-1, sitting 3): think-aloud test mode, the report bar pinned open (js/report/think.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { thinkOn, thinkAsk, thinkSay, thinkLift, thinkBar, THINK_KEY, THINK_Z, thinkOpenLabel } from '../js/report/think.js';
import { rpMake } from '../js/report/core.js';

test('the address turns it on and off; with neither, what the browser kept', () => {
  assert.equal(thinkOn('?think=1', null), true); assert.equal(thinkOn('?a=b&think=1', '0'), true); assert.equal(thinkOn('?think=0', '1'), false, 'the address wins');
  assert.equal(thinkOn('', '1'), true); assert.equal(thinkOn('', null), false); assert.equal(thinkOn('?thinking=1', null), false); assert.equal(thinkOn(undefined, '0'), false);
  assert.equal(thinkAsk('?think=1'), '1'); assert.equal(thinkAsk('?think=0'), '0'); assert.equal(thinkAsk('?think=off'), '0'); assert.equal(thinkAsk('?x=1'), null);
});

test('the status line counts the notes and says where the last one is', () => {
  assert.match(thinkSay(0), /This bar stays open/);
  assert.equal(thinkSay(1, 'sent'), 'Sent. 1 note so far.'); assert.equal(thinkSay(3, 'sent'), 'Sent. 3 notes so far.');
  assert.match(thinkSay(2, 'saved'), /^Kept on this device; it sends itself when it can\. 2 notes so far\.$/);
});

test('the bar sits above what the page pins to the foot of the screen, and ignores a full-screen layer', () => {
  // a 900px screen: a 56px tab row at the foot (top 844) lifts the bar 56px; a top bar does not; a full-screen backdrop does not
  assert.equal(thinkLift([{ top: 844, bottom: 900, height: 56 }, { top: 0, bottom: 60, height: 60 }], 900), 56);
  assert.equal(thinkLift([{ top: 0, bottom: 900, height: 900 }], 900), 0); assert.equal(thinkLift([], 900), 0);
  assert.equal(thinkLift([{ top: 844, bottom: 900, height: 56 }, { top: 800, bottom: 900, height: 100 }], 900), 100, 'the tallest one');
});

// a document small enough to draw the bar in, with no browser
function fakeDoc() {
  const make = tag => { const n = { tag, kids: [], attrs: {}, on: {}, style: {}, value: '', textContent: '', isConnected: true,
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(k, f) { this.on[k] = f; }, append(...k) { this.kids.push(...k); }, appendChild(k) { this.kids.push(k); return k; }, remove() { this.gone = true; }, focus() { this.focused = true; } }; return n; };
  const body = make('body'), head = make('head');
  return { body, head, documentElement: make('html'), createElement: make, getElementById: () => null };
}
const find = (n, test, out = []) => { if (test(n)) out.push(n); for (const k of n.kids || []) if (typeof k === 'object') find(k, test, out); return out; };

test('the bar: a type, a line, Send; it stays open, clears the line, counts, and each note is a whole report of where the tester is', async () => {
  const doc = fakeDoc(), sent = [], kept = {};
  let where = 'Plan';
  const bar = thinkBar(doc, { facts: () => ({ screen: where, taps: ['Goals'], width: 390 }), send: async (f, o) => { sent.push(rpMake({ ...f, ...o, app: 'web', ua: 'x' })); return 'sent'; }, store: { setItem: (k, v) => { kept[k] = v; } } });
  assert.equal(doc.body.kids[0], bar);
  const types = find(bar, n => n.attrs?.['data-rp'] === 'think-type'), go = find(bar, n => n.attrs?.['data-rp'] === 'think-send')[0], note = find(bar, n => n.attrs?.id === 'think-note')[0], say = find(bar, n => n.attrs?.role === 'status')[0];
  assert.deepEqual(types.map(t => t.textContent), ['Bug', 'Idea', 'Confusing']); assert.equal(go.attrs.disabled, '', 'no type yet: Send waits');
  await go.on.click(); assert.equal(sent.length, 0);
  types[2].on.click(); assert.equal(types[2].attrs['aria-pressed'], 'true'); assert.equal(go.attrs.disabled, undefined);
  note.value = 'I do not know what "needed" means here'; await go.on.click();
  assert.equal(sent.length, 1); assert.deepEqual([sent[0].type, sent[0].screen, sent[0].note, sent[0].app], ['confusing', 'Plan', 'I do not know what "needed" means here', 'web']);
  assert.equal(note.value, '', 'the line clears'); assert.equal(say.textContent, 'Sent. 1 note so far.'); assert.equal(bar.gone, undefined, 'the bar stays');
  where = 'Budget'; await go.on.click(); // the type stays picked: a second note is one tap
  assert.equal(sent.length, 2); assert.equal(sent[1].screen, 'Budget'); assert.equal(sent[1].note, '');
  find(bar, n => n.attrs?.['data-rp'] === 'think-stop')[0].on.click(); assert.equal(bar.gone, true); assert.equal(kept[THINK_KEY], '0');
});

test('a send that fails keeps the bar working, and the page wires the mode in', async () => {
  const doc = fakeDoc(), bar = thinkBar(doc, { facts: () => ({ screen: 'Home' }), send: async () => { throw new Error('offline'); } });
  find(bar, n => n.attrs?.['data-rp'] === 'think-type')[0].on.click(); await find(bar, n => n.attrs?.['data-rp'] === 'think-send')[0].on.click();
  assert.match(find(bar, n => n.attrs?.role === 'status')[0].textContent, /^Kept on this device/);
  const page = readFileSync(new URL('../js/report/page.js', import.meta.url), 'utf8');
  assert.match(page, /thinkOn\(location\.search/); assert.match(page, /closest\('#rp-dialog, #think-bar'\)/, 'taps on the bar itself are not counted as taps of the page');
});

test('slim by default: one row, the kinds and the line open on a tap; it sits under the toast and the menus and is not moved by them', () => {
  const doc = fakeDoc(), bar = thinkBar(doc, { facts: () => ({ screen: 'Home' }), send: async () => 'sent' });
  const more = find(bar, n => n.attrs?.id === 'think-more')[0], toggle = find(bar, n => n.attrs?.['data-rp'] === 'think-open')[0];
  assert.equal(more.attrs.hidden, '', 'closed at first'); assert.equal(toggle.textContent, 'Add a note'); assert.equal(toggle.attrs['aria-expanded'], 'false');
  assert.equal(bar.kids[0].kids.length, 3, 'the slim row: the name, Add a note, Stop');
  toggle.on.click(); assert.equal(more.attrs.hidden, undefined); assert.equal(toggle.textContent, 'Hide'); assert.equal(toggle.attrs['aria-expanded'], 'true');
  toggle.on.click(); assert.equal(more.attrs.hidden, ''); assert.equal(thinkOpenLabel(false, 2), 'Add a note (2 so far)');
  // the planner's layers (css/app.css, css/shell.css): tab row 45, menus 60, toast 100
  const css = f => readFileSync(new URL(`../css/${f}`, import.meta.url), 'utf8'), z = (text, sel) => Number(new RegExp(`${sel}\\s*\\{[^}]*z-index:\\s*(\\d+)`).exec(text)[1]);
  assert.ok(z(css('shell.css'), '\\.tabs') < THINK_Z && THINK_Z < z(css('app.css'), '\\.pop') && THINK_Z < z(css('app.css'), '\\.toast'));
  // the toast stands on the bar (js/ui/staples.js), so neither covers the other
  assert.match(readFileSync(new URL('../js/ui/staples.js', import.meta.url), 'utf8'), /dock = dockedHeight\(\{ also: '#think-bar' \}\)/);
  // a toast near the foot (narrow) does not lift the bar; the tab row (full width) does
  assert.equal(thinkLift([{ top: 830, bottom: 876, height: 46, width: 300 }], 900, 390), 0);
  assert.equal(thinkLift([{ top: 844, bottom: 900, height: 56, width: 390 }, { top: 780, bottom: 899, height: 119, width: 300 }], 900, 390), 56);
});
