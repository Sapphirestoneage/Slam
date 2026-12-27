// SPDX-License-Identifier: AGPL-3.0-only
// The page holds still under your finger: a screen drawn again after a tap keeps its place, and the tap counts.

// 1. The place on the page. Most screens draw themselves again after each tap. The same page (its address and its
// title) stays where it was; so does the page a question was opened from, on the way back. Any other page opens at
// its top.
const spots = new Map(); // address -> { title, y }
let last = null;
const address = () => (globalThis.location?.hash ?? '').split('?')[0];
const titleOf = root =>
  root.querySelector('.skeleton') // still loading: not a page yet
    ? ''
    : [...root.querySelectorAll('h1, header.bar:not(.slim) strong')].map(e => e.textContent).join(' / ');
// Call it before the screen is drawn, and call what it gives back after.
export function keepSpot(root) {
  const was = titleOf(root);
  if (last && was) spots.set(last, { title: was, y: globalThis.scrollY ?? 0 });
  return () => {
    const here = address(),
      title = titleOf(root),
      spot = spots.get(here),
      again = here === last || (last?.startsWith('#/q/') && !here.startsWith('#/q/')),
      said = document.querySelector('.toast');
    // A message leaves with the page it was said on. One said as the page changes stays.
    if (title && here !== last && Date.now() - said?.at > 800) said.remove();
    if (title) last = here;
    globalThis.scrollTo?.(0, again && title && spot?.title === title ? spot.y : 0);
  };
}

// 2. The tap. A box saves when it is left. Left by a tap on a button, the list is drawn again before the finger is
// up: the button is gone, and the browser drops the tap. So the same button in the new list is tapped instead. "The
// same" is the same words (else the same kind), at the same place among as many: anything less sure does nothing.
const all = () => [...document.querySelectorAll('button')],
  kindOf = b => b.className.replace(/\bon\b/, '').trim();
export function sameButton(aim, now) {
  for (const key of [b => b.textContent, kindOf]) {
    const then = aim.all.filter(b => key(b) === key(aim.b)),
      list = now.filter(b => key(b) === key(aim.b));
    if (list.length && list.length === then.length) return list[then.indexOf(aim.b)];
  }
  return null;
}
export function tapsCount(win = globalThis) {
  let aim = null;
  win.addEventListener(
    'mousedown',
    e => {
      const b = e.target.closest?.('button');
      aim = b ? { b, all: all(), x: e.clientX, y: e.clientY } : null;
    },
    true
  );
  win.addEventListener('click', e => e.target.closest?.('button') && (aim = null), true); // it landed by itself
  win.addEventListener(
    'mouseup',
    e =>
      setTimeout(() => {
        const a = aim;
        aim = null;
        if (a && !a.b.isConnected && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 12) sameButton(a, all())?.click();
      }),
    true
  );
}
