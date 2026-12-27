// SPDX-License-Identifier: AGPL-3.0-only
// The first tap after typing counts. A box saves when you leave it, and a save draws the screen again: the button you
// pressed is gone before the press ends, so the browser never sends its click. This remembers what was pressed and, when
// a redraw took it off the page in the middle of the press, presses its fresh copy. The copy, not the old button: it was
// drawn after the save, so it cannot write the old answer back over the one just typed.
// No DOM import, so the Node tests can drive it.
import { focusKey, findByKey } from './place.js';

const PRESSABLE = 'button, a[href], input, select, textarea, summary, [role="button"], label';
const NEAR = 12; // px: a press that moved further is a drag or a scroll, not a tap
const wordsOf = el => (el.getAttribute?.('aria-label') || el.textContent || '').trim();

const withKey = (doc, key) => [...doc.querySelectorAll('[data-focus]')].filter(x => focusKey(x) === key);

// What was pressed, said so its copy can be found: its own key, or its place and words inside the nearest thing with a key.
export function pressed(target, doc) {
  const el = target?.closest?.(PRESSABLE);
  if (!el) return null;
  const own = focusKey(el);
  if (own) { const same = withKey(doc, own); return { el, own, at: same.indexOf(el), of: same.length }; } // a key two buttons share: which of them it was
  const inside = el.closest('[data-focus]') ?? el.closest('[data-sec]');
  if (!inside) return null;
  const tag = el.tagName.toLowerCase(), words = wordsOf(el), same = [...inside.querySelectorAll(tag)].filter(x => wordsOf(x) === words);
  return same.length === 1 ? { el, key: focusKey(inside), sec: inside.dataset.sec ?? null, tag, words } : null; // two alike: no telling which
}
export function copyOf(p, doc) {
  if (p.own) { const same = withKey(doc, p.own); return same.length === p.of ? same[p.at] ?? null : null; }
  const inside = p.key ? findByKey(doc, p.key) : [...doc.querySelectorAll('[data-sec]')].find(x => x.dataset.sec === p.sec);
  const same = inside ? [...inside.querySelectorAll(p.tag)].filter(x => wordsOf(x) === p.words) : [];
  return same.length === 1 ? same[0] : null;
}
const typed = el => el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes(el.type));

export function install(doc, win) {
  let p = null;
  doc.addEventListener('mousedown', e => { const hit = e.button === 0 ? pressed(e.target, doc) : null; p = hit && { ...hit, x: e.clientX, y: e.clientY }; }, true);
  doc.addEventListener('mouseup', e => {
    const was = p; p = null;
    if (!was || was.el.isConnected || Math.abs(e.clientX - was.x) > NEAR || Math.abs(e.clientY - was.y) > NEAR) return;
    // A click that did land on something is that thing's own: never press twice.
    let landed = false;
    const seen = c => { if (c.target?.closest?.(PRESSABLE)) landed = true; };
    doc.addEventListener('click', seen, true);
    win.setTimeout(() => {
      doc.removeEventListener('click', seen, true);
      const el = landed ? null : copyOf(was, doc);
      if (!el || el.disabled) return;
      el.focus?.({ preventScroll: true });
      if (!typed(el)) el.click();
    }, 0);
  }, true);
}
