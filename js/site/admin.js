// SPDX-License-Identifier: AGPL-3.0-only
// The admin page of the public site (admin.html), for Eli. It shows nothing unless the database says the person signed
// in is the admin (is_admin), and every read below is refused by the database for anyone else (test/doors.test.js).
// Five jobs: set the founding spots left, write and send the weekly tip (js/site/tipqueue.js), read the funnel, read
// call requests with their briefs, export all data.
import { h, btn, chip } from '../solo/shell.js';
import { cloudConfig, cloudOf } from '../cloud.js';
import { SITE } from './config.js';
import { funnelOf, biggestDrop, tipCounts } from '../math/funnel.js';
import { tipCard } from './tipqueue.js';

const main = document.getElementById('main'), cfg = await cloudConfig(), cloud = cloudOf(cfg);
const ui = { days: 7, funnel: null, spots: null, calls: [], note: '', list: 0, tips: null, tipCounts: { waiting: 0, confirmed: 0 } };
const card = (...kids) => h('div.st-card', {}, ...kids), pct = v => `${Math.round(v * 100)}%`;
const download = (name, text) => { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name }); document.body.append(a); a.click(); a.remove(); };
const closed = line => main.replaceChildren(card(h('h1', { style: { marginTop: 0 } }, 'Admin'), h('p', {}, line), h('div.st-row', {}, h('a.st-btn.primary', { href: 'account.html#me' }, 'Sign in'), h('a.st-btn.slim', { href: './' }, 'Home'))));

async function load() {
  const [funnel, spots, calls, list, waiting] = await Promise.all([cloud.rpc('admin_funnel', { days: ui.days }), cloud.rest('site_settings?key=eq.founding_spots_left&select=value'), cloud.rest('call_requests?select=created_at,ref,answers,brief&order=created_at.desc&limit=30'), cloud.rest('email_list?select=id&unsubscribed_at=is.null'), cloud.rest('tip_waiting?select=status').catch(() => [])]);
  if (!cloud.demo) fetch(`${cfg.url}/functions/v1/mail`, { method: 'POST', headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' }, body: '{"kind":"tick"}' }).catch(() => {}); // follow-up emails that are due go out when the admin page opens
  ui.funnel = funnelOf(funnel); ui.spots = Number(spots?.[0]?.value ?? NaN); ui.calls = calls || []; ui.list = (list || []).length; ui.tipCounts = tipCounts(waiting);
}
const setSpots = async n => { await cloud.rest('site_settings?key=eq.founding_spots_left', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ value: n, updated_at: new Date().toISOString() }) }); ui.spots = n; ui.note = `Saved: ${n} of ${SITE.FOUNDING_SPOTS_TOTAL} founding spots left. The Work with Eli page shows it now.`; draw(); };
const exportAll = async () => { const [site, game] = await Promise.all([cloud.rpc('admin_backup_site'), cloud.rpc('admin_backup').catch(() => null)]); download(`slam-export-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ site, game }, null, 2)); };

function draw() {
  const F = ui.funnel, top = (name, rows) => h('div', {}, h('div.st-flabel', {}, name), rows.length ? h('ol', { style: { margin: '0 0 10px', paddingLeft: '22px' } }, rows.map(r => h('li', {}, `${r.item}: ${r.people}`))) : h('p.st-small.st-soft', {}, 'Nothing yet.'));
  main.replaceChildren(
    ui.note ? h('p.st-note', { role: 'status' }, ui.note) : null,
    h('div.st-card', { id: 'spots' }, h('h2', { style: { marginTop: 0 } }, 'Founding spots left'), h('div.st-chips', {}, Array.from({ length: SITE.FOUNDING_SPOTS_TOTAL + 1 }, (_, n) => chip(String(n), ui.spots === n, () => setSpots(n)))), h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, `The Work with Eli page says "X of ${SITE.FOUNDING_SPOTS_TOTAL} founding spots left".`)),
    h('p.st-small', { id: 'tipcounts', style: { margin: '0 0 8px' } }, `Tips: ${ui.tipCounts.waiting} waiting, ${ui.tipCounts.confirmed} confirmed`),
    ui.tips,
    h('div.st-card', { id: 'funnel' }, h('h2', { style: { marginTop: 0 } }, 'The funnel'), h('div.st-chips', {}, [[7, '7 days'], [30, '30 days'], [null, 'All time']].map(([d, label]) => chip(label, ui.days === d, async () => { ui.days = d; await load(); draw(); }))),
      F.empty ? h('p', { style: { marginTop: '12px' } }, 'No visits counted in this window yet.') : h('div', {}, F.roads.map(r => h('div', { style: { marginTop: '14px' } }, h('div.st-flabel', {}, r.name),
        h('table.ad-table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Step'), h('th', {}, 'People'), h('th', {}, 'Kept'))), h('tbody', {}, r.steps.map(s => h('tr', {}, h('td', {}, s.words), h('td', {}, String(s.people)), h('td', {}, s.kept == null ? '' : pct(s.kept)))))),
        biggestDrop(r) ? h('p.st-small', { style: { margin: '4px 0 0' } }, biggestDrop(r)) : null))),
      h('p.st-small.st-soft', {}, `People are counted by a random id on each device, never by name. Kept is the share of the step before. Emails given: ${F.emails}. Call requests: ${F.calls}.`)),
    h('div.st-card', { id: 'tops' }, h('h2', { style: { marginTop: 0 } }, 'Top questions, quizzes and tools'), top('Questions opened', F.tops.questions), top('Quizzes finished', F.tops.quizzes), top('Tools opened', F.tops.tools)),
    h('div.st-card', { id: 'partners' }, h('h2', { style: { marginTop: 0 } }, 'Partner links'), F.partners.length ? h('table.ad-table', {}, h('thead', {}, h('tr', {}, ['Link (?ref=)', 'Arrived', 'Emails', 'Accounts', 'Calls'].map(t => h('th', {}, t)))), h('tbody', {}, F.partners.map(p => h('tr', {}, [p.ref, p.arrived, p.emails, p.accounts, p.calls].map(v => h('td', {}, String(v))))))) : h('p.st-small.st-soft', {}, 'No visit through a partner link in this window. A partner link is any page with ?ref=name at the end.')),
    h('div.st-card', { id: 'calls' }, h('h2', { style: { marginTop: 0 } }, 'Call requests'), ui.calls.length ? h('div', {}, ui.calls.map(c => h('details.st-fold', {}, h('summary', {}, `${String(c.created_at).slice(0, 10)}: ${c.answers?.going ?? 'A request'}${c.ref ? ` (${c.ref})` : ''}`), h('pre.ad-brief', {}, c.brief ?? JSON.stringify(c.answers, null, 2))))) : h('p.st-small.st-soft', {}, 'None yet. Each one is also emailed to you.')),
    h('div.st-card', { id: 'export' }, h('h2', { style: { marginTop: 0 } }, 'Backups and the email list'), h('p', {}, `${ui.list} ${ui.list === 1 ? 'address is' : 'addresses are'} on the email list.`), h('div.st-row', {}, btn('Export all data', exportAll, 'primary')), h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, 'One file with every account, plan, setting, call request and the email list. The weekly routine is in BACKUPS.md.')));
}

if (!cloud?.signedIn()) closed('Sign in with the admin account first.');
else {
  const ok = await cloud.rpc('is_admin').catch(() => false);
  if (ok !== true) closed('This page is for the admin of the site.');
  else { try { await load(); ui.tips = await tipCard(cloud); draw(); } catch { closed('The numbers could not be read just now. Try again in a minute.'); } }
}
