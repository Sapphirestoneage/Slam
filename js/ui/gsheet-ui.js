// SPDX-License-Identifier: AGPL-3.0-only
// The live Google Sheets link, on the screen: Send to Google Sheets, Update, Bring changes back, and update on save.
// Draws nothing while the switch is off (js/sheet/google-config.js). Every call to Google is in js/sheet/google.js;
// the workbook and the review screen are the download's own (js/ui/sheet-ui.js hands them in). The connected sheet's
// id is kept with the client (settings.googleSheet); the sign-in token is kept in memory only.
import { h } from './dom.js';
import { button, checkbox, toast } from './staples.js';
import { googleLink, autoSender, sheetsOn, sheetIdOf, sheetUrlOf } from '../sheet/google.js';

export const GS_WORDS = {
  send: 'Send to Google Sheets',
  sendLine: 'Makes a Google Sheet of this plan in your own Drive. Google asks you to sign in first. This app can reach only the sheets it made, never the rest of your Drive.',
  update: 'Update the Google Sheet',
  back: 'Bring changes back from Google Sheets',
  backLine: 'Reads your connected sheet. You see every change before anything is saved.',
  auto: 'Update the sheet when the plan changes',
  autoLine: 'While you are signed in to Google in this tab. It waits half a minute after your last change.',
  open: 'Open the sheet',
  forget: 'Disconnect',
  forgetLine: 'The sheet stays in your Drive. This plan just stops pointing at it.',
  paste: 'Connect a sheet this app made before',
};
let link = null, sender = null, lastSent = null;
const watched = new WeakSet();
const theLink = () => (link ??= googleLink());
export const sheetOf = doc => (doc?.settings?.googleSheet?.id ? doc.settings.googleSheet : null);
let own = false; // true while this file saves its own setting, so that save does not count as a change to send
const keep = (app, patch) => { own = true; try { app.store.setDoc('settings', { googleSheet: patch }); } finally { own = false; } };
const timeWords = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// One send of the open client's workbook into its connected sheet (or a new one).
async function sendNow(app, tools, { fresh = false } = {}) {
  const G = theLink(), cur = fresh ? null : sheetOf(app.store.doc);
  const { plan, bytes } = await tools.workbookFor(app);
  const out = await G.send(bytes, { name: `SLAM plan: ${plan.client ?? 'my plan'}`, id: cur?.id ?? null });
  lastSent = new Date();
  if (!cur || cur.id !== out.id) keep(app, { id: out.id, url: out.url, name: out.name, auto: cur?.auto ?? false });
  return out;
}
// Auto-update: listen to the open client's saves once, and send after the wait when its switch is ticked.
function watch(app, tools) {
  sender ??= autoSender({ send: () => sendNow(app, tools), ready: () => theLink().signedIn() && !!sheetOf(app.store.doc)?.auto,
    onError: e => toast(`The Google Sheet was not updated. ${e.message}`) });
  const store = app.store;
  if (!store || watched.has(store)) return;
  watched.add(store);
  store.subscribe(change => { if (!own && change.type !== 'readonly' && sheetOf(store.doc)?.auto && theLink().signedIn()) sender.touch(); });
}

export function googleButtons(app, tools) {
  if (!sheetsOn()) return null; // the switch is off: no button, no script, nothing
  const wrap = h('div.stack.gsheet', { style: { gap: '10px' } });
  const run = async (btn, work, done) => {
    if (!app.hasClient) { toast('Open a client first.'); return; }
    btn.disabled = true;
    try { await theLink().signIn(); watch(app, tools); const out = await work(); if (done) toast(done(out)); draw(); } catch (e) { toast(e.message || 'That did not work.'); } finally { btn.disabled = false; }
  };
  function draw() {
    const cur = app.hasClient ? sheetOf(app.store.doc) : null;
    const paste = h('input', { type: 'text', placeholder: 'Paste the sheet\'s link', 'aria-label': 'The link of a Google Sheet this app made', style: { minWidth: '220px' } });
    wrap.replaceChildren(...(cur ? [
      h('div.btn-line', {}, button(GS_WORDS.update, { iconName: 'sheet', onClick: e => run(e.currentTarget, () => sendNow(app, tools), () => 'The Google Sheet is up to date.') }),
        h('span.muted.small', {}, h('a', { href: cur.url ?? sheetUrlOf(cur.id), target: '_blank', rel: 'noopener' }, GS_WORDS.open), lastSent ? ` · sent at ${timeWords(lastSent)}` : '')),
      h('div.btn-line', {}, button(GS_WORDS.back, { iconName: 'upload', onClick: e => run(e.currentTarget, async () => { const bytes = await theLink().pull(cur.id); tools.onDone?.(); await tools.bringBack(app, bytes, 'Your Google Sheet'); }) }),
        h('span.muted.small', {}, GS_WORDS.backLine)),
      h('div.btn-line', {}, checkbox(GS_WORDS.auto, !!cur.auto, v => { keep(app, { ...cur, auto: v }); if (v) watch(app, tools); draw(); }, { key: 'gsheet:auto' }), h('span.muted.small', {}, GS_WORDS.autoLine)),
      h('div.btn-line', {}, button(GS_WORDS.forget, { size: 'small', onClick: () => { sender?.stop(); keep(app, null); draw(); } }), h('span.muted.small', {}, GS_WORDS.forgetLine)),
    ] : [
      h('div.btn-line', {}, button(GS_WORDS.send, { iconName: 'sheet', disabled: !app.hasClient, why: 'Open a client first', onClick: e => run(e.currentTarget, () => sendNow(app, tools, { fresh: true }), () => 'Your Google Sheet is made. Open it from the link beside the button.') }),
        h('span.muted.small', {}, GS_WORDS.sendLine)),
      h('details.gsheet-paste', {}, h('summary', {}, GS_WORDS.paste), h('div.btn-line', { style: { marginTop: '6px' } }, paste,
        button('Connect', { size: 'small', onClick: () => { const id = sheetIdOf(paste.value); if (!id) { toast('That is not a Google Sheets link.'); return; } if (!app.hasClient) { toast('Open a client first.'); return; } keep(app, { id, url: sheetUrlOf(id), name: null, auto: false }); draw(); } }))),
    ]));
  }
  draw();
  return wrap;
}
