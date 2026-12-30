// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: "Read it to me", for a call. The planner taps in what the person reads aloud: one field at a time, in the order
// the paper prints them, on a large number pad (the keyboard works too). Next keeps the number as Close and moves down. The number checks
// of math/docs/docsums.js run on what is in so far.
import { chipRow, inRow } from '../../parts.js?v=7736e8d6';
import { h, btn, chip } from '../../ui.js?v=7736e8d6';
import * as store from '../../store.js?v=7736e8d6';
import { terms } from '../../terms.js?v=7736e8d6';
import { enter, forget } from '../../math/docs/docfields.js?v=7736e8d6';
import { show } from '../../math/docs/doccheck.js?v=7736e8d6';
import { numberChecks, inOrder } from '../../math/docs/docsums.js?v=7736e8d6';

// Where the call is on each card: which field, and the digits tapped so far. Memory only.
const calls = {};
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'Backspace'];
// One key of the pad, on c = { typed, old }: a digit, one point, or backspace. The first key after a number was shown
// (c.old) starts a new number. Gives false for a key that is not on the pad. The pass over the balances
// (screens/ask/roads.js) uses the same pad.
export function tapKey(c, key) {
  if (!KEYS.includes(key)) return false;
  if (c.old) c.typed = '';
  c.old = false;
  if (key === 'Backspace') c.typed = c.typed.slice(0, -1);
  else if (!(key === '.' && c.typed.includes('.')) && c.typed.length < 10) c.typed += key;
  return true;
}
const key = (k, press) =>
  btn(k === 'Backspace' ? '\u232b' : k, () => press(k), 'ghost', { 'aria-label': k === '.' ? 'Point' : k });
export const keyPad = press =>
  h(
    'div',
    { class: 'keys' },
    KEYS.map(k => key(k, press))
  );
// The button that starts and ends it, on a card with one kind of paper that is not tied to one account of a list.
// to: the line of What to gather this visit is for ({ kind, line }): then a statement can be read aloud too.
export const startCall = id => (calls[id] = { at: 0, typed: '' });
export function callButton(card, draw, to = null) {
  const name = { 'aria-label': `Read it to me: ${card.name}` },
    flip = () => {
      if (calls[card.id]) delete calls[card.id];
      else calls[card.id] = { at: 0, typed: '' };
      draw();
    };
  if (!to && (card.kinds.length > 1 || card.fields.some(f => f.per))) return null;
  return btn(calls[card.id] ? 'Hide Read it to me' : 'Read it to me', flip, 'ghost small', name);
}

export function callPad(card, draw, to = null) {
  const c = calls[card.id];
  if (!c) return null;
  const kind = to?.kind ?? card.kinds[0],
    fields = inOrder(kind),
    held = Object.entries(store.get().docs?.values ?? {}),
    // For one line: only the numbers kept for that line are this paper's.
    kept = Object.fromEntries(to ? held.filter(([, x]) => x.line === to.line) : held),
    values = fields.filter(f => kept[f.k]).map(f => ({ k: f.k, v: kept[f.k].v, label: f.label })),
    broke = numberChecks(kind, values),
    f = fields[c.at],
    again = () => {
      c.live = true;
      draw();
      c.pad?.focus({ preventScroll: true });
    },
    put = v => {
      const all = [...values.filter(x => x.k !== f.k), { k: f.k, v }];
      store.change(pp => void enter(pp, kind, all, f.k, 'close', to?.line ?? null), `Changed: ${f.label}`, true);
    },
    // Moving to a line shows the number it has. The first key tapped then starts a new number (c.old).
    move = to => {
      const at = Math.max(0, Math.min(fields.length, to)),
        was = kept[fields[at]?.k]?.v,
        typed = typeof was === 'number' ? String(+(was * (fields[at].kind === 'percent' ? 100 : 1)).toFixed(3)) : '';
      Object.assign(c, { at, typed, old: true });
      again();
    },
    next = () => {
      if (c.typed && Number.isFinite(+c.typed)) put(+c.typed / (f.kind === 'percent' ? 100 : 1));
      // An emptied box takes the number off this paper's list (Undo brings it back).
      else if (!c.typed && c.old === false && kept[f.k])
        store.change(pp => void forget(pp, f.k), `Cleared: ${f.label}`, true);
      move(c.at + 1);
    },
    press = key => (key === 'Enter' ? next() : tapKey(c, key) && again()),
    pick = ([v, label]) => chip(label, null, kept[f.k]?.v === v, () => (put(v), move(c.at + 1))),
    now = f && kept[f.k] ? `It says ${show(kind, f.k, kept[f.k].v)} now. ` : '',
    hint = h('small', { class: 'muted' }, `${now}Leave it empty when the paper does not have this line.`),
    typed = h('div', { class: 'big', role: 'status' }, f?.kind === 'percent' ? `${c.typed}%` : `$${c.typed}`),
    where = f ? `Read it to me: ${c.at + 1} of ${fields.length}` : 'Read it to me: that was the last one.',
    // What does not add up, said once, with a button for each line it is about: a tap goes back to that line.
    fix = x => btn(x.label, () => move(fields.findIndex(y => y.k === x.k)), 'ghost small'),
    about = why => values.filter(x => broke[x.k]?.includes(why)).map(fix),
    marked = why => h('li', { class: 'checkit' }, h('b', {}, 'Check these. '), why, inRow(about(why)));
  const pad = h(
    'div',
    { class: 'docask callpad', tabindex: '0', onkeydown: e => f && f.kind !== 'pick' && press(e.key) },
    h('small', { class: 'muted' }, where),
    f ? h('p', {}, h('strong', {}, terms(f.label))) : null,
    f?.kind === 'pick' ? chipRow(f.picks.map(pick)) : null,
    f && f.kind !== 'pick' ? [typed, hint] : null,
    // Back and Next sit above the keys: the bars at the foot of the screen cannot cover them there.
    inRow(
      c.at > 0 ? btn('Back', () => move(c.at - 1), 'ghost') : null,
      f ? btn('Next', next, 'primary', { 'aria-label': `Next: after ${f.label}` }) : null
    ),
    f && f.kind !== 'pick' ? keyPad(press) : null,
    h('ul', { class: 'list' }, [...new Set(values.flatMap(x => broke[x.k] ?? []))].map(marked))
  );
  // The page is drawn again after every tap. The pad takes the keyboard back, so digits and Enter keep working.
  const mine = () => {
    if (pad.isConnected && document.activeElement === document.body) pad.focus({ preventScroll: true });
    pad.scrollIntoView?.({ block: 'nearest' });
  };
  if (c.live) globalThis.requestAnimationFrame?.(mine);
  return (c.pad = pad);
}
