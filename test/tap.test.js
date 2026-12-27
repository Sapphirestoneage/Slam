// The first tap after typing (js/ui/tap.js): a save on leaving a box draws the screen again under the press.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { install } from '../js/ui/tap.js';

// A screen of plain objects: one tap row with a key, and buttons with their own keys.
class El {
  constructor(tag, { focus = null, text = '' } = {}, kids = []) { this.tagName = tag.toUpperCase(); this.dataset = focus ? { focus } : {}; this.textContent = text; this.kids = kids; this.clicks = 0; this.isConnected = true; for (const k of kids) k.parent = this; }
  getAttribute() { return null; }
  matches(sel) { return sel.split(',').map(s => s.trim()).some(s => (s === '[data-focus]' ? !!this.dataset.focus : s === this.tagName.toLowerCase())); }
  closest(sel) { let e = this; while (e) { if (e.matches(sel)) return e; e = e.parent; } return null; }
  querySelectorAll(sel) { return this.kids.flatMap(k => [...(k.matches(sel) ? [k] : []), ...k.querySelectorAll(sel)]); }
  focus() { this.focused = true; }
  click() { this.clicks += 1; }
}
const picks = () => new El('div', { focus: 'picks' }, [new El('button', { text: '$8,900' }), new El('button', { text: '$10,700' })]);
const screen = (...more) => [picks(), new El('button', { focus: 'btn:Tag all 2', text: 'Tag all 2' }), new El('button', { focus: 'btn:Tag all 2', text: 'Tag all 2' }), ...more];
function page() {
  const on = {}, timers = [];
  const doc = { kids: screen(), addEventListener: (t, f) => (on[t] ??= new Set()).add(f), removeEventListener: (t, f) => on[t]?.delete(f), querySelectorAll(sel) { return this.kids.flatMap(k => [...(k.matches(sel) ? [k] : []), ...k.querySelectorAll(sel)]); } };
  install(doc, { setTimeout: f => timers.push(f) });
  const fire = (t, target, x = 0) => [...(on[t] ?? [])].forEach(f => f({ target, button: 0, clientX: x, clientY: 0 }));
  const redraw = (kids = screen()) => { const off = e => { e.isConnected = false; e.kids.forEach(off); }; doc.kids.forEach(off); doc.kids = kids; };
  return { doc, fire, redraw, settle: () => timers.splice(0).forEach(f => f()) };
}

test('the button pressed was drawn again under the press: its fresh copy gets the tap, once', () => {
  const p = page(), old = p.doc.kids[0].kids[1];
  p.fire('mousedown', old); p.redraw(); p.fire('mouseup', p.doc.kids[0]); p.settle();
  assert.deepEqual([old.clicks, ...p.doc.kids[0].kids.map(b => b.clicks)], [0, 0, 1]);
  assert.equal(p.doc.kids[0].kids[1].focused, true);
});
test('two buttons with one key: the one that was pressed, and none when the screen no longer has both', () => {
  const p = page(); p.fire('mousedown', p.doc.kids[2]); p.redraw(); p.fire('mouseup', p.doc.kids[2]); p.settle();
  assert.deepEqual(p.doc.kids.slice(1).map(b => b.clicks), [0, 1]);
  const q = page(); q.fire('mousedown', q.doc.kids[2]); q.redraw(screen().slice(0, 2)); q.fire('mouseup', q.doc.kids[1]); q.settle();
  assert.equal(q.doc.kids[1].clicks, 0);
});
test('nothing is pressed twice, and a drag is not a tap', () => {
  const still = page(), b = still.doc.kids[1]; // no redraw: the browser sends its own click
  still.fire('mousedown', b); still.fire('mouseup', b); still.settle(); assert.equal(b.clicks, 0);
  const landed = page(); landed.fire('mousedown', landed.doc.kids[1]); landed.redraw(); landed.fire('mouseup', landed.doc.kids[1]); landed.fire('click', landed.doc.kids[1]); landed.settle(); assert.equal(landed.doc.kids[1].clicks, 0);
  const drag = page(); drag.fire('mousedown', drag.doc.kids[1]); drag.redraw(); drag.fire('mouseup', drag.doc.kids[1], 60); drag.settle(); assert.equal(drag.doc.kids[1].clicks, 0);
});
