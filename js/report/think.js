// SPDX-License-Identifier: AGPL-3.0-only
// ML.5 (SLAM-APP-ALL-1, sitting 3, Dec 27 2026): think-aloud test mode. A tester drives and says what they think; the
// report bar stays pinned open at the foot of every page, so a note is one tap and one line, with no sheet to open
// and close. Each note is an ordinary report (js/report/core.js: the same row, the same queue on the device, the same
// table), and carries where the tester was when they sent it: the screen and the last taps, never what was typed in
// a money box.
// On: open any page with ?think=1 in its address. It stays on for this browser until "Stop" or ?think=0.
// Web app only: the game has its own report button and is not changed.
import { RP_TYPES } from './core.js';

export const THINK_KEY = 'slam.thinkaloud';
// Is the mode on? The address wins (?think=1 on, ?think=0 off); with neither, what this browser kept.
export function thinkOn(search, kept) {
  const m = /[?&]think=([^&#]*)/.exec(String(search ?? ''));
  if (m) return m[1] === '1' || m[1] === 'on';
  return kept === '1';
}
// What the address asks to keep: '1', '0', or null when it says nothing.
export function thinkAsk(search) {
  const m = /[?&]think=([^&#]*)/.exec(String(search ?? ''));
  return m ? (m[1] === '1' || m[1] === 'on' ? '1' : '0') : null;
}
// The status line under the bar. state: what send() returned for the last note ('sent', or kept on the device).
export function thinkSay(count, state) {
  if (!count) return 'Say what you are thinking as you go. Tap one of the three, add a few words if you want, and send. This bar stays open.';
  const n = `${count} ${count === 1 ? 'note' : 'notes'} so far.`;
  return state === 'sent' ? `Sent. ${n}` : `Kept on this device; it sends itself when it can. ${n}`;
}
// How far up the bar sits: above a row the page already pins across the foot of the screen (the planner's tab row).
// Only a row as wide as the screen counts: a toast or a menu that happens to be near the foot does not move the bar.
export function thinkLift(rects, height, width = null) {
  return Math.max(0, ...rects.filter(r => r && r.bottom >= height - 1 && r.height > 0 && r.height < height / 2 && (width == null || r.width == null || r.width >= width * 0.9)).map(r => Math.round(height - r.top)));
}
// Slim by default (the tester's major 4, sitting 3: at 390 the open bar was 200px tall and covered the toast with Undo
// and the lower rows of the More menu). One row; the kinds and the note open on a tap and stay open until "Hide".
// THINK_Z: above the planner's tab row (45) and its tracker (44), under its menus (60) and its toast (100).
export const THINK_Z = 50;
export const thinkOpenLabel = (open, count) => (open ? 'Hide' : count ? `Add a note (${count} so far)` : 'Add a note');

const THINK_CSS = `
.think-bar{position:fixed;left:0;right:0;bottom:0;z-index:${THINK_Z};background:var(--rp-bg,#fff);color:var(--rp-text,#111);border-top:2px solid var(--rp-a,#2046d4);box-shadow:0 -2px 12px rgba(0,0,0,.14);padding:6px 12px;font:15px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;flex-direction:column;gap:6px}
.think-bar *{box-sizing:border-box}
.think-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:1100px;width:100%;margin:0 auto}
.think-row strong{font-size:14px;margin-right:auto}
.think-note{flex:1 1 180px;min-width:0;min-height:44px;font:inherit;padding:8px 10px;border-radius:10px;border:2px solid var(--rp-line,#5b6b9a);background:var(--rp-in,transparent);color:inherit}
.think-say{margin:0 auto;max-width:1100px;width:100%;font-size:13px;color:var(--rp-muted,#5a6480)}
.think-bar .rp-btn{min-height:44px;padding:6px 12px}
.think-more[hidden]{display:none}
.think-more{display:flex;flex-direction:column;gap:6px}
`;

// Draw the bar. o: { facts() -> where the tester is now, send(facts, { type, note }) -> Promise<state>, store (a
// localStorage), onStop }. Returns the bar.
export function thinkBar(doc, o) {
  doc.getElementById('think-bar')?.remove();
  if (!doc.getElementById('think-css')) { const s = doc.createElement('style'); s.id = 'think-css'; s.textContent = THINK_CSS; (doc.head || doc.documentElement).appendChild(s); }
  const S = { type: null, count: 0, busy: false, open: false }, el = (tag, props = {}, ...kids) => { const n = doc.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'text') n.textContent = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v); } n.append(...kids); return n; };
  const say = el('p', { class: 'think-say', role: 'status', text: thinkSay(0) });
  const note = el('input', { class: 'think-note', type: 'text', id: 'think-note', maxlength: '600', 'aria-label': 'What you are thinking', placeholder: 'A few words, or tap the mic on your keyboard' });
  const go = el('button', { type: 'button', class: 'rp-btn rp-go', 'data-rp': 'think-send', disabled: '', text: 'Send note' });
  const types = RP_TYPES.map(t => el('button', { type: 'button', class: 'rp-btn', 'data-rp': 'think-type', 'data-v': t[0], 'aria-pressed': 'false', title: t[2], text: t[1],
    onclick: () => { S.type = t[0]; types.forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-v') === S.type ? 'true' : 'false')); go.removeAttribute('disabled'); note.focus(); } }));
  const sendNow = async () => {
    if (!S.type || S.busy) return;
    S.busy = true; go.setAttribute('disabled', '');
    let state = 'saved';
    try { state = await o.send(o.facts(), { type: S.type, note: note.value }); } catch { state = 'saved'; } // kept on the device by send() before it tries the network
    S.busy = false; S.count += 1; note.value = ''; go.removeAttribute('disabled'); say.textContent = thinkSay(S.count, state);
  };
  go.addEventListener('click', sendNow);
  note.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendNow(); } });
  const stop = el('button', { type: 'button', class: 'rp-btn', 'data-rp': 'think-stop', title: 'Close this bar. The Report button stays.', text: 'Stop', onclick: () => { try { o.store?.setItem(THINK_KEY, '0'); } catch { /* a browser with storage off: the bar still closes */ } bar.remove(); doc.body.style.paddingBottom = ''; o.onStop?.(); } });
  // one slim row; the kinds, the line and Send open under it on a tap
  const more = el('div', { class: 'think-more', id: 'think-more', hidden: '' }, el('div', { class: 'think-row' }, ...types, note, go), say);
  const toggle = el('button', { type: 'button', class: 'rp-btn rp-go', 'data-rp': 'think-open', 'aria-expanded': 'false', 'aria-controls': 'think-more', text: thinkOpenLabel(false, 0),
    onclick: () => { S.open = !S.open; if (S.open) more.removeAttribute('hidden'); else more.setAttribute('hidden', ''); toggle.setAttribute('aria-expanded', S.open ? 'true' : 'false'); toggle.textContent = thinkOpenLabel(S.open, S.count); o.onResize?.(); if (S.open) note.focus(); } });
  const bar = el('div', { class: 'think-bar', id: 'think-bar', role: 'region', 'aria-label': 'Think aloud: notes for the people who build SLAM' },
    el('div', { class: 'think-row' }, el('strong', { text: 'Think aloud' }), toggle, stop), more);
  doc.body.appendChild(bar);
  return bar;
}
