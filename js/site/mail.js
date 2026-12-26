// SPDX-License-Identifier: AGPL-3.0-only
// "Email me my full result" (SLAM-LADDER-1, Runs 5 and 8): one email box, one consent tick, one button, folded shut
// until tapped. The address goes to the database's own mail function (supabase/functions/mail), which holds the key of
// the email service; no key is in this code. Nothing is sent, and no address is kept, without the tick.
import { h } from '../ui/dom.js';
import { supa, track, anonId, refOf } from './track.js';

export const MAIL = { ask: 'Email me my full result', consent: 'Yes, email me my result and a few short follow-ups. One tap unsubscribes.', sent: 'Sent. Check your inbox in a minute.', off: 'That did not send. Try again in a bit.', bad: 'That does not look like an email address.', tick: 'Tick the box first, so we know it is okay to email you.' };
export const okEmail = v => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(v ?? '').trim());
// What goes to the mail function for a result. Returns null for an address that is not one, or with no consent.
export function mailBody({ email, consent, kind = 'result', item = null, result = null, anon = null, ref = null, extra = null }) {
  if (!okEmail(email) || consent !== true) return null;
  return { kind, email: String(email).trim().toLowerCase(), consent: true, item, result, anonymous_id: anon, ref, ...(extra ? { extra } : {}) };
}
// The mail function's own answer (an object), or null when it did not answer or said no.
export async function askMail(body, { cfg = supa, post = fetch } = {}) {
  const c = await cfg(); if (!c || !body) return null;
  return post(`${c.url}/functions/v1/mail`, { method: 'POST', headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(async r => (r.ok ? (await Promise.resolve(r.json?.()).catch(() => null)) ?? {} : null)).catch(() => null);
}
// Did it send? not_set_up: the email key is not there yet, nothing was sent or kept.
export async function sendMail(body, opts) { const j = await askMail(body, opts); return !!j && j.status !== 'not_set_up'; }
// The words under the weekly tip box for the mail function's answer. says: { wait, asked, off } (data/site/home.json).
export const tipSays = (answer, says) => (answer?.status === 'waiting' ? says.wait : answer?.status === 'asked' ? says.asked : says.off);
// The folded box under a result. item: the quiz or tool id. result: the result's id.
export function mailSlot(item, result) {
  const say = h('p.st-small', { role: 'status', style: { margin: '6px 0 0' } }, ''), box = h('input', { type: 'email', id: 'mailto', autocomplete: 'email', inputmode: 'email', placeholder: 'you@example.com', 'aria-label': 'Your email address' }), tick = h('input', { type: 'checkbox', id: 'mailok' });
  const go = async () => {
    if (!okEmail(box.value)) { say.textContent = MAIL.bad; return; }
    if (!tick.checked) { say.textContent = MAIL.tick; return; }
    say.textContent = 'Sending.';
    const ok = await sendMail(mailBody({ email: box.value, consent: true, item, result, anon: anonId(), ref: refOf(location.search) }));
    if (ok) track('email_given', item, { once: false });
    say.textContent = ok ? MAIL.sent : MAIL.off;
  };
  return h('details.st-fold', { id: 'mailme', style: { marginTop: '12px' } }, h('summary', {}, MAIL.ask),
    h('div.st-field', {}, h('label.st-flabel', { for: 'mailto' }, 'Your email'), box,
      h('label.st-check', { style: { marginTop: '8px' } }, tick, h('span', {}, MAIL.consent)),
      h('div.st-row', { style: { marginTop: '8px' } }, h('button.st-btn.primary', { type: 'button', onClick: go }, 'Send it')), say));
}
