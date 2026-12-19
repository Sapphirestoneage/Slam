// SPDX-License-Identifier: AGPL-3.0-only
// Work with Eli (work.html) and the prep page (booked.html). The words are written into the page by
// tools/site_pages.mjs; this script adds what needs the device or the database: the founding spots left, the
// estimate of what coaching could be worth (only from numbers on this device), and the taps before a call. The taps
// are kept as a call request (the table call_requests: anyone adds, only the admin reads) and a one-page brief goes to
// the coach through the mail function. Then the person picks a time on Calendly.
import { h, btn, chip, money, device } from '../solo/shell.js';
import { unpack } from '../start/link.js';
import { activeSpace } from '../accounts.js';
import { SITE } from './config.js';
import { supa, track, anonId, refOf } from './track.js';
import { spotsLine, worthOf, briefOf } from '../math/coaching.js';

const ref = refOf(location.search), cfg = await supa();
const head = c => ({ apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' });
const plan = async () => { const sp = activeSpace(device.loadAccount()), kept = sp ? device.loadSpace(sp.id) : null; if (!kept) return null; try { return await unpack(kept); } catch { return null; } };
const userId = () => { try { return JSON.parse(localStorage.getItem('slam.session') || 'null')?.user ?? null; } catch { return null; } };

// ---- booked.html: the prep page ----
if (document.documentElement.dataset.booked) {
  const q = new URLSearchParams(location.search), slot = document.querySelector('[data-picked]'), came = q.has('booked') || q.has('event_start_time') || q.has('invitee_uuid');
  const done = () => { track('call_booked', null); slot.replaceChildren(h('div.si-note', { role: 'status' }, h('b', {}, 'You are booked. '), 'The invite is in your email.')); };
  if (came) done();
  else slot.replaceChildren(h('p.si-row', {}, h('a.si-btn.primary', { href: SITE.CALENDLY_URL, target: '_blank', rel: 'noopener noreferrer' }, 'Pick a time'), h('button.si-btn', { type: 'button', onClick: done }, 'I picked a time')));
}

// ---- work.html ----
const book = document.querySelector('[data-book]');
if (book) {
  // the founding spots left, from the database; the line stays hidden when it cannot be read
  if (cfg) fetch(`${cfg.url}/rest/v1/site_settings?key=eq.founding_spots_left&select=value`, { headers: head(cfg) }).then(r => (r.ok ? r.json() : [])).then(rows => { const line = spotsLine(Number(rows?.[0]?.value), SITE.FOUNDING_SPOTS_TOTAL), el = document.querySelector('[data-spots]'); if (line && el) { el.textContent = line; el.hidden = false; } }).catch(() => {});

  const [W, refData, doc] = await Promise.all([fetch('data/site/work.json').then(r => r.json()), fetch('data/reference-2026.json').then(r => r.json()), plan()]);
  // what this could be worth: only with enough on this device
  const worth = doc ? worthOf(doc) : { ready: false }, slot = document.querySelector('[data-worth]');
  if (worth.ready && slot) slot.replaceChildren(h('div.st-main.si-book', {}, h('div.st-card', { id: 'worth' }, h('div.st-eyebrow', {}, 'What this could be worth to you'), h('div.st-big', {}, worth.line), h('ul', { style: { margin: '0 0 8px', paddingLeft: '20px' } }, worth.parts.map(p => h('li', {}, `${p.name}: ${money(p.amount)}`))),
    h('details.st-fold', {}, h('summary', {}, 'Show the math'), h('ol.st-math', {}, [...worth.parts.map(p => h('li.st-small', {}, p.math)), h('li.st-small', {}, `Added up: ${money(worth.total)}.`)])), h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, worth.note))));

  // the taps before the call: one question at a time, Back on each, then the time
  const ui = { at: 0, answers: {}, numbers: true, sent: false, note: '' }, hasNumbers = !!doc && Object.keys(doc.records || {}).length > 0, Q = W.questions;
  const send = async () => {
    const brief = briefOf({ answers: ui.answers, questions: Q, doc, ref: refData, sendNumbers: ui.numbers && hasNumbers, refName: ref });
    const row = { anonymous_id: anonId(), user_id: userId(), ref, answers: ui.answers, brief };
    track('qualify_finished', ui.answers.paid === 'Yes' ? 'open' : ui.answers.paid?.startsWith('Maybe') ? 'maybe' : 'free', { once: false });
    if (cfg) { // kept for the admin page, and mailed to the coach; neither one holds up the booking
      fetch(`${cfg.url}/rest/v1/call_requests`, { method: 'POST', headers: { ...head(cfg), Prefer: 'return=minimal' }, body: JSON.stringify(row) })
        .then(r => (r.ok ? fetch(`${cfg.url}/functions/v1/mail`, { method: 'POST', headers: head(cfg), body: JSON.stringify({ kind: 'brief', anonymous_id: row.anonymous_id }) }) : null)).catch(() => {}); // the function mails the row the database kept
    }
    ui.sent = true; draw();
  };
  const calendly = `${SITE.CALENDLY_URL}?utm_source=slam${ref ? `&utm_campaign=${encodeURIComponent(ref)}` : ''}`;
  function draw() {
    const q = Q[ui.at];
    book.replaceChildren(ui.sent
      ? h('div.st-card.hero', { id: 'picktime' }, h('div.st-eyebrow', {}, 'Last step'), h('h3', { style: { margin: '0 0 8px', fontSize: '1.25rem' } }, 'Pick a time that works'), h('p', {}, 'It opens Eli\'s calendar. After you pick, come back here for how to prep.'),
        h('div.st-row', {}, h('a.st-btn.primary.big', { id: 'calendly', href: calendly, target: '_blank', rel: 'noopener noreferrer', onClick: () => { setTimeout(() => { location.href = 'booked.html'; }, 400); } }, 'Pick a time')))
      : q ? h('div.st-card', { id: 'qualify' }, h('div.st-eyebrow', {}, `Question ${ui.at + 1} of ${Q.length}`), h('h3', { style: { margin: '0 0 10px', fontSize: '1.25rem' } }, q.q),
        h('div.st-chips', {}, q.options.map(o => chip(o, ui.answers[q.id] === o, () => { ui.answers[q.id] = o; ui.at += 1; draw(); }))),
        ui.at > 0 ? h('div.st-row', { style: { marginTop: '12px' } }, btn('Back', () => { ui.at -= 1; draw(); }, 'slim')) : null)
      : h('div.st-card', { id: 'review' }, h('div.st-eyebrow', {}, 'Ready'), h('h3', { style: { margin: '0 0 8px', fontSize: '1.25rem' } }, 'Send these to Eli and pick a time'), h('ul.st-small', { style: { paddingLeft: '20px' } }, Q.map(x => h('li', {}, `${x.q} ${ui.answers[x.id]}`))),
        hasNumbers ? h('label.st-check', {}, h('input', { type: 'checkbox', id: 'sendnumbers', checked: ui.numbers ? '' : null, onChange: e => { ui.numbers = e.target.checked; } }), 'Send the numbers saved on this device too, so the call starts where I am') : null,
        h('p.st-small.st-soft', {}, 'Your answers go to Eli and nobody else.'),
        h('div.st-row', {}, btn('Send and pick a time', send, 'primary big'), btn('Back', () => { ui.at -= 1; draw(); }, 'slim'))));
  }
  draw();
  if (location.hash === '#book') document.getElementById('book')?.scrollIntoView();
}
