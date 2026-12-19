// SPDX-License-Identifier: AGPL-3.0-only
// For a coach or planner: your card, the plans people share with you, and a one-page summary to print. The math and the
// list live in js/pro.js; this page only shows them. Invites and syncing need sign-in (or practice mode).
import { h } from '../ui/dom.js';
import { newHousehold } from '../records.js';
import { pack, unpack } from '../start/link.js';
import { newAccount, switchTo, removeSpace, deviceAdapter } from '../accounts.js';
import { cloudConfig, cloudOf } from '../cloud.js';
import { pullAll, stampKey, foldGuest } from '../sync.js';
import { money, btn } from './shell.js';
import { cardOf, setCard, addClient, stampCard, rosterOf, practiceOf, summaryOf, markOf, addMark, sinceOf } from '../pro.js';
import { movedWords } from './moved.js';
import { planOf } from '../journey.js';
import { taxSheetOf, gapsOf } from '../lifetime/inputs.js';
import { flagCard } from './papers-ui.js';
const pct = r => `${Math.round(r * 1000) / 10}%`, near = v => money(Math.round(v / 100) * 100); // a whole plan's totals read to the nearest hundred

const $ = id => document.getElementById(id), device = deviceAdapter();
const ref = await fetch('data/reference-2026.json').then(r => r.json()), cloud = cloudOf(await cloudConfig());
const ui = { note: null, edit: false, sheet: null, ask: null }, SEEN = id => `slam.pro.seen.${id}`, SKIP = id => `slam.pro.skip.${id}`;
const today = () => new Date().toISOString().slice(0, 10), skipped = id => { try { return localStorage.getItem(SKIP(id)) === today(); } catch { return false; } };
// The tax page needs the whole plan, so its data files load the first time a page is opened.
let deep = null; const deepData = () => (deep ??= Promise.all([fetch('data/priors-2026.json').then(r => r.json()), fetch('data/flags.json').then(r => r.json()), fetch('data/history-returns.json').then(r => r.json())]));
const num = k => { try { return Number(localStorage.getItem(k) || 0); } catch { return 0; } };
const box = (id, label, value, help, attrs = {}) => h('div.st-box', {}, h('label', { for: id }, label), h('div.in', {}, h('input', { id, type: 'text', value: value ?? '', autocomplete: 'off', ...attrs })), help ? h('div.st-small.st-soft', { style: { marginTop: '4px' } }, help) : null);
let pulled = false;

async function draw() {
  if (cloud?.signedIn() && !pulled) { try { if (!device.loadAccount()) device.saveAccount(newAccount((cloud.email() || 'Me').split('@')[0])); await pullAll(device, cloud); await foldGuest(device, cloud, { pack, unpack }); } catch { ui.note = 'Could not reach the server just now. This list is what this device last saw.'; } pulled = true; }
  let acct = device.loadAccount();
  const docs = {}, stamps = {}, seen = {};
  for (const s of acct?.spaces || []) { const p = device.loadSpace(s.id); try { docs[s.id] = p ? await unpack(p) : null; } catch { docs[s.id] = null; } stamps[s.id] = num(stampKey(s.id)); seen[s.id] = num(SEEN(s.id)); }
  const rows = rosterOf(acct, docs, ref, { stamps, seen }), T = practiceOf(rows), card = cardOf(acct?.pro);
  const put = async (a, id = null, doc = null) => { device.saveAccount(a); if (id && doc) { const p = await pack(doc); device.saveSpace(id, p); look(id); if (cloud?.signedIn()) { try { await cloud.saveSpace(id, p); localStorage.setItem(stampKey(id), String(Date.now())); look(id); } catch { ui.note = 'Saved on this device. It will sync when the server is reachable.'; } } }
    if (cloud?.signedIn()) { try { await cloud.saveAccount(a); } catch { /* next time */ } } draw(); };
  const end = t => (/[?.!]$/.test(t) ? t : `${t}.`);
  const look = id => { try { localStorage.setItem(SEEN(id), String(Date.now())); } catch { /* not kept */ } };
  $('step').textContent = rows.length ? `${rows.length} ${rows.length === 1 ? 'plan' : 'plans'}` : '';

  // one page to print
  if (ui.sheet && docs[ui.sheet]) { const [priors, flags, hist] = await deepData(); let T = { ready: false }, gaps = []; try { const pl = planOf(docs[ui.sheet], ref, priors, { flags }); gaps = gapsOf(pl, docs[ui.sheet], ref); T = taxSheetOf(pl, docs[ui.sheet], ref, hist); } catch { /* a plan too empty to plan a life from */ }
    const dueMark = id => docs[id] && sinceOf(docs[id], ref).last !== today() && !skipped(id) && summaryOf(docs[id], ref).done + (docs[id].records?.length ?? 0) > 0;
    const S = summaryOf(docs[ui.sheet], ref), M = sinceOf(docs[ui.sheet], ref), start = movedWords(M.sinceStart), last = movedWords(M.sinceLast), name = rows.find(r => r.id === ui.sheet)?.name ?? S.name;
    return $('main').replaceChildren(...[
      h('div.st-row.st-noprint', {}, btn('Back to the list', () => { ui.sheet = null; draw(); }, 'slim'), btn('Print or save as a PDF', () => window.print(), 'primary'), dueMark(ui.sheet) ? null : btn(M.last === M.today.on ? 'Session marked today' : 'Mark today\'s session', () => put(acct, ui.sheet, addMark(docs[ui.sheet], markOf(docs[ui.sheet], ref))), 'slim')),
      dueMark(ui.sheet) ? h('div.st-note.st-noprint', { role: 'status' }, h('strong', {}, `Is today a session with ${name}? `), 'Marking it keeps today\'s numbers, so next time the page shows what moved. ', h('span.st-row', { style: { marginTop: '6px' } }, btn('Yes, mark today', () => put(acct, ui.sheet, addMark(docs[ui.sheet], markOf(docs[ui.sheet], ref))), 'primary slim'), btn('Not a session', () => { try { localStorage.setItem(SKIP(ui.sheet), today()); } catch { /* asked again */ } draw(); }, 'slim'))) : null,
      M.marks || dueMark(ui.sheet) ? null : h('p.st-small.st-noprint', {}, 'Mark a session and the page shows what moved since then: debt, the debt free month, cash on hand, steps done. The client sees it too.'),
      h('div.st-card.st-sheet', {}, h('div.st-eyebrow', {}, card ? [card.name, card.firm].filter(Boolean).join(', ') : 'Stress Less About Money'), h('h1', { style: { margin: '0 0 2px' } }, name), h('p.st-small', { style: { margin: 0 } }, `As of ${S.on}. ${S.done} of ${S.of} steps done. ${S.next ? end(`Next: ${S.next}`) : ''}`),
        h('dl.st-sheetlines', {}, S.lines.map(l => [h('dt', {}, l.label), h('dd', {}, l.value == null ? h('span.st-soft', {}, 'Not answered yet') : h('strong', {}, l.money ? money(l.value) : l.value), l.amount != null ? h('span.st-small', {}, ` ${money(l.amount)} ${l.id === 'debt' ? 'owed' : 'on hand'}.`) : null, l.note ? h('div.st-small', {}, l.note) : null)])),
        flagCard(gaps),
        M.marks ? h('div.st-moved', {}, h('h2', {}, `Since we started, ${M.start}`), start.length ? h('ul', {}, start.map(t => h('li', {}, t))) : h('p.st-small', { style: { margin: 0 } }, 'Nothing has moved yet.'),
          M.marks > 1 && last.length ? [h('h3', {}, `Since last session, ${M.last}`), h('ul', {}, last.map(t => h('li', {}, t)))] : null) : null,
        T.now || T.ready || docs[ui.sheet].settings?.start?.return ? h('div.st-moved', {}, h('h2', {}, 'Taxes'),
          T.now ? h('p.st-small', { style: { margin: '0 0 6px' } }, `This year the next dollar of pay lands in the ${pct(T.now.rate)} federal bracket.`, T.now.room != null ? ` ${near(T.now.room)} more fits before the ${pct(T.now.nextRate)} one.` : '') : null,
          (r => (r ? h('p.st-small', { style: { margin: '0 0 6px' } }, `From the ${r.year ?? ''} return: `.replace('  ', ' '), [['agi', 'adjusted gross income'], ['taxable', 'taxable income'], ['totalTax', 'total tax'], ['refund', 'refund'], ['owe', 'owed at filing']].filter(([k]) => typeof r.lines?.[k] === 'number' && (k !== 'owe' || r.lines[k] > 0)).map(([k, t]) => `${t} ${money(r.lines[k])}`).join(', '), '.') : null))(docs[ui.sheet].settings?.start?.return),
          T.ready ? [h('p.st-small', { style: { margin: '0 0 4px' } }, `Moving taxed-later money to Roth in the free years, from age ${T.age} to ${T.planAge}. Each row is the same plan.`),
            h('div.st-taxtable', { role: 'table' }, h('div.st-taxrow.head', { role: 'row' }, ['Choice', 'Paid over a life', 'Ahead from', `Left at ${T.planAge}`].map(t => h('span', { role: 'columnheader' }, t))),
              T.fills.map(f => h('div.st-taxrow', { role: 'row', 'data-on': f.id === T.chosen ? '' : null }, h('span', { role: 'cell' }, f.name, f.id === T.chosen ? h('em', {}, ' (in the plan)') : null, f.id === T.least && f.id !== T.chosen ? h('em', {}, ' (least paid)') : null), h('span', { role: 'cell' }, near(f.cost)), h('span', { role: 'cell' }, f.id === 'none' ? 'The yardstick' : f.converted < 0.5 ? 'Nothing to move' : f.payback != null ? `Age ${f.payback}` : 'Not in this plan'), h('span', { role: 'cell' }, near(f.end), f.endTaxedLater > 50 ? h('small', {}, ` (${near(f.endTaxedLater)} still to be taxed)`) : null)))),
            T.marks.length ? h('p.st-small', { style: { margin: '6px 0 0' } }, 'Dates to know: ', T.marks.map(m => `${{ seasoned: 'first penalty-free Roth money', credit: 'no Marketplace credit', medicare: 'Medicare starts', claim: 'Social Security starts', extra: 'first extra Medicare premium', rmd: 'required withdrawals start' }[m.id]} at ${m.age}`).join(', '), '.') : null,
            h('p.st-small.st-soft', { style: { margin: '6px 0 0' } }, 'For the person who files the return: federal rules for 2026, no state retirement breaks, the extra Medicare premium on income two years earlier, working-year income not counted toward it.')] : h('p.st-small', { style: { margin: 0 } }, 'The side by side needs an age and a spending number in the plan.')) : null,
        S.open.length ? h('p.st-small', {}, `Still open: ${S.open.join(', ')}.`) : null,
        h('p.st-small.st-soft', { style: { marginBottom: 0 } }, 'Every number here comes from the answers in the plan, using the same math as the plan\'s own pages. It is a picture for a conversation, not tax, legal or investment advice.'))].filter(Boolean)); }

  const cardCard = !card || ui.edit
    ? h('div.st-card', {}, h('h2', { style: { marginTop: 0 } }, 'Your card'), h('p.st-small', {}, 'Your name goes on each client plan and on the printed page, with a button to book a time with you.'),
        h('div.st-procard', {}, box('pname', 'Your name', card?.name, null, { autocomplete: 'name' }), box('pfirm', 'Practice name', card?.firm, 'Leave empty if it is just you.'), box('plink', 'Booking link', card?.link, 'A full address starting with https.', { inputmode: 'url' })),
        h('div.st-row', { style: { marginTop: '10px' } }, btn('Save my card', () => { const raw = { name: $('pname').value, firm: $('pfirm').value, link: $('plink').value }, next = cardOf(raw); if (!next) { ui.note = 'Add your name to save the card.'; return draw(); }
          ui.note = raw.link.trim() && !next.link ? 'Saved without the booking link: it needs to start with https.' : null; ui.edit = false; put(setCard(acct ?? newAccount(next.name), raw)); }, 'primary'), card ? btn('Never mind', () => { ui.edit = false; draw(); }, 'slim text') : null))
    : h('div.st-card', {}, h('div.st-eyebrow', {}, 'Your card'), h('h2', { style: { margin: '0 0 4px' } }, [card.name, card.firm].filter(Boolean).join(', ')), h('p.st-small', { style: { margin: '0 0 8px' } }, card.link ? `Clients book a time at ${card.link}` : 'No booking link yet.'), h('div.st-row', {}, btn('Change it', () => { ui.edit = true; draw(); }, 'slim')));

  const invite = r => (cloud?.signedIn() ? btn('Copy an invite', async () => { const url = `${location.origin}${location.pathname.replace(/pro\.html$/, 'one.html')}#/join/${r.id}`; try { await navigator.clipboard.writeText(url); ui.note = `Invite for ${r.name} copied. When they open it and sign in, you both see the same plan.`; } catch { ui.note = url; } draw(); }, 'slim') : null);
  const list = !card ? null : h('div.st-card', {}, h('h2', { style: { marginTop: 0 } }, 'Client plans'),
    rows.length ? h('p.st-small', {}, `${T.clients} ${T.clients === 1 ? 'plan' : 'plans'}. ${T.changed} changed since you last looked. ${T.notStarted} not started.`) : h('p.st-small', {}, 'Add a plan for each client. You both fill in the same one, from your own phones.'),
    h('ul.st-roster', {}, rows.map(r => h('li', { 'data-row': r.id }, h('div.st-rosterhead', {}, h('strong', {}, r.name), r.changed ? h('span.st-booktag', {}, 'Changed') : null, h('span.st-small', {}, r.empty ? 'Not started' : `${r.done} of ${r.of} done. ${r.next ? end(`Next: ${r.next.title}`) : ''}`)),
      h('div.st-row', {}, btn('Open', () => { look(r.id); device.saveAccount(switchTo(acct, r.id)); location.href = 'one.html'; }, 'slim primary'), btn('One page', () => { look(r.id); ui.sheet = r.id; draw(); }, 'slim'), invite(r),
        r.carded ? null : btn('Add my card', () => put(acct, r.id, stampCard(docs[r.id] ?? newHousehold({ name: r.name }), card)), 'slim'), btn(ui.rm === r.id ? 'Tap again to take it off my list' : 'Remove', () => { if (ui.rm === r.id) { ui.rm = null; put(removeSpace(acct, r.id)); } else { ui.rm = r.id; draw(); } }, 'slim text'))))),
    h('div.st-signin', { style: { marginTop: '10px' } }, h('div.st-box', {}, h('div.in', {}, h('input', { id: 'cname', type: 'text', placeholder: 'Client name or initials', 'aria-label': 'Client name or initials', autocomplete: 'off' }))), btn('Add a client plan', async () => { const a = addClient(acct, $('cname').value), sp = a.spaces.find(s => s.id === a.active); put({ ...a, active: acct.active }, sp.id, stampCard(newHousehold({ name: sp.name }), card)); }, rows.length ? '' : 'primary')),
    cloud?.signedIn() ? null : h('p.st-small.st-soft', { style: { margin: '8px 0 0' } }, cloud ? 'Sign in on the front page to send invites and keep these in step across devices.' : 'Inviting a client needs sign-in, which turns on when the server is connected. ', cloud ? null : h('a', { href: 'one.html?practice' }, 'Try it in practice mode'), cloud ? null : '.'));

  $('main').replaceChildren(...[
    h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'For coaches and planners'), h('h1', {}, 'Your clients, one list'), h('p', { style: { marginBottom: 0 } }, 'Each client fills in their own plan on their phone. You see where each one is, what changed, and print one page for the meeting.')),
    ui.note ? h('p.st-note', { role: 'status' }, ui.note) : null, list, cardCard,
    h('div.st-row', {}, h('a.st-btn.slim', { href: 'one.html' }, 'Back to the front page'))].filter(Boolean));
}
draw();
