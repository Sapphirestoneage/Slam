// SPDX-License-Identifier: AGPL-3.0-only
// The account of the public site (account.html): Home, My path, My numbers, Me, with Wrapped and the life plan one tap
// in. It shows what js/math/account.js works out from the one plan (the same file every tool and quiz writes to) and
// calculates nothing itself. Signed out it runs on the plan kept on this device; signing in (an email link, or Google
// when it is switched on) moves that plan into the account and keeps it in step on every device (js/sync.js).
// The account's own notes live in the plan under settings.site: { goal, skip, block, seen, snap, log, bucket, payday,
// game, adult }.
import { h, btn, chip, money, numBox, device } from '../solo/shell.js';
import { Store, newHousehold } from '../records.js';
import { pack, unpack } from '../start/link.js';
import { keptOnly } from '../hard.js';
import { offer, setConf, tagsOf, signalsOf, CONF, FROM_WORDS } from '../profile.js';
import { applyFastTrack } from '../fasttrack.js';
import { newAccount, activeSpace, switchTo, removeSpace, joinShared } from '../accounts.js';
import { cloudConfig, cloudOf, sessionFromHash } from '../cloud.js';
import { pullAll, foldGuest, pusher } from '../sync.js';
import { DEMO_CONFIG, DEMO_CODE } from '../cloud-demo.js';
import { SITE } from './config.js';
import { track, refOf } from './track.js';
import { shareCard, sendCard } from './share.js';
import * as A from '../math/account.js';
import { progressCardOf } from '../math/coaching.js';

const main = document.getElementById('main'), WORK = document.documentElement.dataset.work === '1', JOIN = '#/join/';
const TABS = [['home', 'Home'], ['path', 'My path'], ['numbers', 'My numbers'], ['me', 'Me']], VIEWS = [...TABS.map(t => t[0]), 'wrapped', 'life'];
const query = new URLSearchParams(location.search);
// Practice mode (account.html?practice): sign-in and sync inside this browser, so the flow can be tried with no email.
if (query.has('practice')) { try { localStorage.setItem('slam.cloud', JSON.stringify(DEMO_CONFIG)); } catch { /* shown as off */ } }
refOf(location.search);
const [ref, toolFile, quizFile] = await Promise.all([fetch('data/reference-2026.json'), fetch('data/site/tools.json'), fetch('data/site/quizzes.json')].map(p => p.then(r => r.json())));
const tools = toolFile.tools, toolOf = id => tools.find(t => t.id === id), cloud = cloudOf(await cloudConfig()), up = cloud ? pusher(device, cloud) : null;
const ui = { tab: 'home', note: null, sentTo: null, ask: null, sure: null, card: 0, fresh: [], sureDelete: false, clash: null, pay: 'same', share: null, changes: [], from: toolOf(query.get('from')) ?? null };
const wipeDevice = () => { try { for (const k of Object.keys(localStorage)) if (k === 'slam.account' || k.startsWith('slam.space.') || k === 'slam.session' || k === 'slam.join') localStorage.removeItem(k); } catch { /* nothing kept */ } };

// Coming back from the sign-in email or from Google: the session rides in the address. A link to a shared plan waits
// until the person is signed in.
if (cloud) { const s = sessionFromHash(location.hash); if (s) { const ok = await cloud.takeSession(s); history.replaceState(null, '', `${location.pathname}#me`); ui.note = ok ? null : 'That sign-in link did not work. Ask for a new one.'; } }
if (location.hash.startsWith(JOIN)) { try { localStorage.setItem('slam.join', location.hash.slice(JOIN.length)); } catch { /* asked again below */ } history.replaceState(null, '', `${location.pathname}#me`); ui.note = cloud?.signedIn() ? null : 'You were invited to a shared plan. Sign in below and it opens.'; }

let store = null, space = null, synced = false;
async function sync() {
  if (!cloud?.signedIn() || synced) return;
  try {
    const had = await cloud.loadAccount();
    if (!device.loadAccount()) device.saveAccount(newAccount((cloud.email() || 'Me').split('@')[0]));
    await pullAll(device, cloud);
    if (await foldGuest(device, cloud, { pack, unpack })) ui.note = 'What you did before signing in is now in your account.';
    if (!had) track('account_created', ui.from?.id ?? null);
    const want = (() => { try { return localStorage.getItem('slam.join'); } catch { return null; } })();
    if (want) { await cloud.joinSpace(want); const a = joinShared(device.loadAccount(), { id: want, name: 'Shared with me', members: [] }); device.saveAccount(a); await cloud.saveAccount(a); localStorage.removeItem('slam.join'); await pullAll(device, cloud); ui.note = 'You are in. This is the plan that was shared with you.'; }
    synced = true;
  } catch { ui.note = 'Could not reach the server just now. Your answers are safe on this device and will sync next time.'; }
}
async function open() {
  space = activeSpace(device.loadAccount()); let doc = null;
  const kept = space ? device.loadSpace(space.id) : null; if (kept) { try { doc = await unpack(kept); } catch { doc = null; } }
  store = new Store(doc ?? newHousehold({ name: 'My plan' }));
}
const site = () => store.doc.settings?.site || {};
const coach = () => !!cloud?.signedIn() && cloud.email() === SITE.COACH_EMAIL && space?.kind === 'shared';
// Every change is saved at once: on this device, and a beat later in the account.
async function keep(patch = null) {
  if (patch) store.setDoc('settings', { site: { ...site(), ...patch } });
  const acct = device.loadAccount() ?? (() => { const a = newAccount('Me'); return device.saveAccount(a) ? a : null; })();
  space = activeSpace(acct); if (!space) return;
  device.saveSpace(space.id, await pack(keptOnly(store.doc))); up?.push(space.id);
}
// Once a visit, when there are numbers: what changed since last time, and one line in the log of the goal's progress.
async function visit() {
  if (!Object.keys(tagsOf(store.doc)).length) return;
  const now = A.snapshotOf(store.doc, ref), day = now.at.slice(0, 10), S = site().snap || {}, prev = S.last && S.last.at.slice(0, 10) !== day ? S.last : S.prev ?? null;
  ui.changes = A.changesOf(prev, now);
  const g = A.pathOf(store.doc, ref).current, log = site().log || [], last = log.findLast?.(e => e.id === g?.id);
  const entry = g && (!last || last.at.slice(0, 10) !== day) ? [{ at: now.at, id: g.id, progress: Math.round(g.progress * 1000) / 1000 }] : [];
  if (S.last?.at.slice(0, 10) !== day || entry.length) await keep({ snap: { first: S.first ?? now, prev, last: S.last?.at.slice(0, 10) === day ? S.last : now }, log: [...log, ...entry].slice(-40) });
}

// ---- small pieces ----
const go = tab => { ui.tab = tab; ui.ask = null; ui.sure = null; history.replaceState(null, '', `${location.pathname}${location.search}#${tab}`); draw(); scrollTo(0, 0); };
const card = (...kids) => h('div.st-card', {}, ...kids), small = (text, soft = true) => h(`p.st-small${soft ? '.st-soft' : ''}`, { style: { margin: '6px 0 0' } }, text);
const bar = p => h('div.st-pbar', { role: 'img', 'aria-label': `${Math.round(p * 100)}% done` }, h('i', { style: { width: `${Math.max(2, Math.round(p * 100))}%` } }));
const math = lines => h('details.st-fold', {}, h('summary', {}, 'Show the math'), h('ol.st-math', {}, [lines].flat().filter(Boolean).map(l => h('li.st-small', {}, l))));
const show = r => (r.unit === 'pct' ? `${Math.round(r.value * 1000) / 10}%` : r.unit === 'months' ? `${Math.round(r.value * 10) / 10} months` : money(r.value));
const monthWords = d => (d ? new Date(`${d}-15`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : null);
const human = (where, line = 'Want a human to look at this?') => (WORK ? h('a.st-btn.slim', { href: 'work.html', onClick: () => track('coaching_tapped', where, { once: false }) }, line) : null);
const download = (name, text, type) => { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); };
const ageNow = () => (store.doc.profile?.birthYear ? new Date().getFullYear() - store.doc.profile.birthYear : null);

// One question, answered by taps (or one typed number). A number that is more exact stays unless the person says so.
function askBox(id) {
  const a = A.ASKS[id], done = () => { ui.ask = null; draw(); };
  if (!a) return null;
  if (a.tool) return h('div.st-row', {}, h('a.st-btn.primary', { href: toolOf(a.tool).page }, `Answer it with: ${toolOf(a.tool).q}`), btn('Close', done, 'slim text'));
  if (a.age) return h('div', { id: `ask-${id}` }, numBox(a.label, ageNow(), a.options.filter((_, i) => i % 2 === 1 || i === 0), async (v, typing) => { if (!(v >= 18 && v <= 100)) return; applyFastTrack(store, { birthYear: new Date().getFullYear() - Math.round(v) }); await keep(); if (!typing) done(); }, { unit: 'years' }), btn('Done', done, 'slim'));
  const give = async (v, typing) => { if (v == null) return;
    const res = offer(store, a.key, v, { source: 'tool', conf: typing ? 'Close' : 'Guess' }); await keep();
    ui.clash = !res.wrote && res.ask ? { id, key: a.key, value: v, kept: res.kept } : null;
    if (!typing || ui.clash) draw(); };
  const C = ui.clash?.id === id ? ui.clash : null;
  return h('div', { id: `ask-${id}` }, numBox(a.label, tagsOf(store.doc)[a.key]?.value ?? null, a.picks, give, { help: a.help }),
    C ? h('div.st-note', { role: 'status' }, `You have ${money(C.kept.value)} on file, marked ${C.kept.conf}. `, btn(`Use ${money(C.value)}`, async () => { setConf(store, C.key, 'Guess'); offer(store, C.key, C.value, { source: 'tool', conf: 'Close' }); ui.clash = null; await keep(); done(); }, 'slim'), btn('Keep it', () => { ui.clash = null; done(); }, 'slim text')) : null,
    h('div.st-row', {}, btn('Done', done, 'slim')));
}
const KEY_ASK = { takeHome: 'takeHome', gut: 'spending', savings: 'cash', invested: 'invested', 'debt:Credit card': 'debt' };

// ---- signing in ----
function signIn() {
  if (!cloud) return card(h('h2', { style: { marginTop: 0 } }, 'Your account'), h('p', {}, 'Everything here works without an account and is kept on this device.'), small('Sign-in is not switched on yet.'));
  if (cloud.signedIn()) return card(h('div.st-eyebrow', {}, 'Your account'), h('p', { style: { fontWeight: 700 } }, `Signed in as ${cloud.email() ?? 'you'}.`), small('Your plan is saved on every device you sign in on.'),
    h('div.st-row', { style: { marginTop: '10px' } }, btn('Sign out', () => { cloud.signOut(); wipeDevice(); location.href = './'; }, 'slim')));
  const adult = ui.adult === true, email = h('input', { type: 'email', id: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'you@example.com', 'aria-label': 'Your email', value: ui.sentTo ?? '' }), code = h('input', { type: 'text', id: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', placeholder: '6-digit code', 'aria-label': 'The code from the email' });
  const send = async () => { const v = email.value.trim(); if (!/^\S+@\S+\.\S+$/.test(v)) { ui.note = 'That email does not look complete.'; return draw(); }
    const ok = await cloud.sendLink(v, `${location.origin}${location.pathname}`).catch(() => false); ui.sentTo = ok ? v : null; ui.note = ok ? null : 'The email could not be sent just now. Try again in a minute.'; draw(); };
  const verify = async () => { const ok = await cloud.verifyCode(ui.sentTo, code.value).catch(() => false); if (!ok) { ui.note = 'That code did not match. Check the newest email.'; return draw(); } ui.sentTo = null; ui.note = null; await sync(); await open(); await keep({ adult: new Date().toISOString().slice(0, 10) }); await visit(); go('home'); };
  return h('div.st-card', { id: 'signin' }, h('h2', { style: { marginTop: 0 } }, 'Save it on every device'), h('p', {}, 'A free account keeps your numbers, your path and your quiz results in one place. No password.'),
    cloud.demo ? h('div.st-note', { role: 'status' }, `Practice mode: nothing leaves this browser and no email is sent. The code is ${DEMO_CODE}.`) : null,
    h('label.st-check', {}, h('input', { type: 'checkbox', id: 'adult', checked: adult ? '' : null, onChange: e => { ui.adult = e.target.checked; draw(); } }), 'I am 18 or older'),
    !adult ? small('Accounts are for adults. Tick the box to go on.') : h('div', {},
      SITE.GOOGLE_READY ? h('div.st-row', { style: { margin: '8px 0' } }, h('a.st-btn.primary', { id: 'google', href: cloud.oauthUrl('google', `${location.origin}${location.pathname}`) }, 'Continue with Google')) : null,
      h('div.st-field', {}, h('div.st-flabel', {}, SITE.GOOGLE_READY ? 'Or get a sign-in link by email' : 'Get a sign-in link by email'), h('div.st-signin', {}, h('div.st-box', {}, h('div.in', {}, email)), btn(ui.sentTo ? 'Send it again' : 'Email me a link', send, ui.sentTo ? 'slim' : 'primary'))),
      ui.sentTo ? h('div', { style: { marginTop: '8px' } }, small(`Sent to ${ui.sentTo}. Tap the link in it on this device, or type the code from the same email.`, false), h('div.st-signin', { style: { marginTop: '6px' } }, h('div.st-box', {}, h('div.in', {}, code)), btn('Sign in', verify, 'primary'))) : null),
    small('By making an account you agree to the terms. Read them: '), h('p.st-small', { style: { margin: 0 } }, h('a', { href: 'terms.html' }, 'Terms'), ' · ', h('a', { href: 'privacy.html' }, 'Privacy')));
}

// ---- Home ----
function home() {
  const T = tagsOf(store.doc), numbers = A.numbersOf(store.doc), next = A.nextStepOf(store.doc, ref), win = A.quickWinOf(store.doc, ref, { since: device.loadAccount()?.since ?? null }), S = signalsOf(store.doc), signed = !!cloud?.signedIn(), G = A.GOAL_STEP[ui.from?.goal];
  const sureRow = n => h('div.st-chips', { style: { marginTop: '6px' } }, CONF.map(c => chip(c, n.conf === c, async () => { setConf(store, n.key, c, coach() ? { source: 'coach' } : {}); ui.sure = null; await keep(); draw(); })));
  const row = n => h('li', {}, h('div.ac-line', {}, h('span', {}, h('b', {}, n.name), h('small', {}, FROM_WORDS[n.source] ?? '')), h('b.ac-val', {}, money(n.value)),
    h('button.st-tag.ac-sure', { type: 'button', 'aria-expanded': ui.sure === n.key ? 'true' : 'false', 'aria-label': `${n.name}: ${n.conf}. Change how sure`, onClick: () => { ui.sure = ui.sure === n.key ? null : n.key; draw(); } }, n.conf)),
    ui.sure === n.key ? h('div', {}, small(coach() ? 'Mark it Exact once you have checked it against a statement.' : 'How sure are you of this number?', false), sureRow(n), KEY_ASK[n.key] ? h('div.st-row', { style: { marginTop: '8px' } }, btn('Change the number', () => { ui.ask = KEY_ASK[n.key]; ui.sure = null; draw(); }, 'slim')) : null) : null);
  const missing = Object.keys(KEY_ASK).filter(k => !T[k]).map(k => KEY_ASK[k]).concat(ageNow() ? [] : ['age']);
  const types = quizFile.quizzes.filter(q => S[q.id]).map(q => h('li', {}, h('div.ac-line', {}, h('span', {}, h('b', {}, S[q.id].title ?? S[q.id].result), h('small', {}, q.title)), h('a.st-btn.slim', { href: q.page }, 'Open'))));
  return [
    ui.from ? h('div.st-card.hero', { id: 'saved' }, h('div.st-eyebrow', {}, 'Saved'), h('h2', { style: { margin: '0 0 6px' } }, ui.from.q), h('p', {}, signed ? 'Your answer is in your plan, on every device you sign in on.' : 'Your answer is in your plan on this device.'),
      h('div.st-row', {}, G ? btn('Make this my goal', async () => { const skip = { ...(site().skip || {}) }; delete skip[G]; await keep({ goal: G, skip }); ui.from = null; const P = A.pathOf(store.doc, ref), mine = P.goals.find(g => g.id === G); ui.note = P.current?.id === G ? 'That is your goal now.' : mine?.status === 'Done' ? 'That step is already done. Here is the one after it.' : `${mine?.name ?? 'That step'} opens after the one before it. Your goal now: ${P.current?.name.toLowerCase() ?? 'none'}.`; go('path'); }, 'primary') : null, signed ? null : btn('Save it on every device', () => go('me'), G ? 'slim' : 'primary'), h('a.st-btn.slim', { href: ui.from.page }, 'Back to the tool'))) : null,
    proof(),
    coach() ? h('div.st-note', { role: 'status' }, 'Coach view. This is a plan someone shared with you. Mark a number Exact once you have checked it.') : null,
    ui.changes.length ? h('div.st-card', { id: 'changed' }, h('div.st-eyebrow', {}, 'What changed since last time'), h('ul', { style: { margin: '0', paddingLeft: '20px' } }, ui.changes.slice(1).map(c => h('li', {}, c))), small(ui.changes[0].replace(':', '.'))) : null,
    win ? h('div.st-card', { id: 'win' }, h('div.st-eyebrow', {}, win.done ? 'Your first win' : `Your first win · ${win.daysLeft} ${win.daysLeft === 1 ? 'day' : 'days'} left this week`), h('p', { style: { fontWeight: 700, margin: '0 0 8px' } }, win.line), bar(win.have / win.of), small(`${win.have} of ${win.of} numbers in.`)) : null,
    h('div.st-card.hero', { id: 'next' }, h('div.st-eyebrow', {}, 'Your next step'), h('h1', { style: { fontSize: '1.5rem', margin: '0 0 8px' } }, next.line),
      next.kind === 'ask' ? (ui.ask ? null : h('div.st-row', {}, btn('Answer it', () => { ui.ask = next.ask; draw(); }, 'primary'))) : next.kind === 'goal' ? h('div', {}, bar(next.goal.progress), small([next.goal.left ? `${money(next.goal.left)} to go.` : null, next.goal.date ? `On pace for ${monthWords(next.goal.date)}.` : null].filter(Boolean).join(' ') || next.goal.get, false), h('div.st-row', { style: { marginTop: '10px' } }, h('a.st-btn.primary', { href: toolOf(next.tool).page }, `Open: ${toolOf(next.tool).q}`), btn('See my path', () => go('path'), 'slim'))) : null),
    ui.ask ? h('div.st-card', { id: 'ask' }, askBox(ui.ask)) : null,
    h('div.st-card', { id: 'onfile' }, h('h2', { style: { marginTop: 0 } }, 'Your numbers'), numbers.length ? h('ul.ac-list', {}, numbers.map(row)) : h('p', {}, 'No numbers yet. Each one you add opens more of your plan.'),
      missing.length ? h('div', { style: { marginTop: '10px' } }, h('div.st-flabel', {}, 'Add a number'), h('div.st-chips', {}, missing.map(id => chip(A.ASKS[id].label, ui.ask === id, () => { ui.ask = id; draw(); document.getElementById('ask')?.scrollIntoView({ block: 'center' }); })))) : null,
      numbers.length ? small('Guess, Close or Exact says how sure a number is. Tap it to change it.') : null, h('div.st-row', { style: { marginTop: '10px' } }, btn('See my ratios', () => go('numbers'), 'slim'))),
    h('div.st-card', { id: 'types' }, h('h2', { style: { marginTop: 0 } }, 'Your quiz types'), types.length ? h('ul.ac-list', {}, types) : h('p', {}, 'No quiz results yet. Two minutes finds your money type.'), h('div.st-row', { style: { marginTop: '10px' } }, S.personality ? null : h('a.st-btn.slim', { href: 'money-personality.html' }, 'Find my money type'), h('a.st-btn.slim', { href: 'quizzes.html' }, 'All quizzes'))),
    h('div.st-card', { id: 'more' }, h('h2', { style: { marginTop: 0 } }, 'Look back, look ahead'), h('div.st-row', {}, btn('Open my Wrapped', () => { ui.card = 0; go('wrapped'); }, 'slim'), btn('Open my life plan', () => go('life'), 'slim')), payday(), moneyDate()),
    h('div.st-card', { id: 'game' }, h('div.ac-line', {}, h('span', {}, h('b', {}, 'Game mode'), h('small', {}, 'Eras, quests, a skill tree, themes and rivals.')), h('button.st-btn.slim', { type: 'button', role: 'switch', 'aria-checked': site().game ? 'true' : 'false', id: 'gamemode', onClick: async () => { await keep({ game: !site().game }); draw(); } }, site().game ? 'On' : 'Off')),
      site().game ? h('div.st-row', { style: { marginTop: '10px' } }, h('a.st-btn.primary', { href: 'game/?play=1' }, 'Open the game')) : null),
    signed || !numbers.length ? null : h('p.st-small', { style: { textAlign: 'center' } }, 'Kept on this device. ', h('a', { href: '#me', onClick: e => { e.preventDefault(); go('me'); } }, 'Save it on every device')),
    !signed && !numbers.length && !ui.from ? signIn() : null,
  ];
}
// Proof, with consent (Run 7). The coach asks in one tap; the client answers by taps and decides what may be shown.
const PROOF_LINES = ['I feel clearer about my money', 'I finally have a plan I trust', 'I stopped avoiding my numbers', 'My partner and I are on the same page'];
function proof() {
  const ask = site().ask, P = site().proof, say = h('span.st-small', { role: 'status' }, '');
  if (coach()) { const C = progressCardOf(site().snap?.first, A.snapshotOf(store.doc, ref), P || {});
    return h('div.st-card', { id: 'proof' }, h('h2', { style: { marginTop: 0 } }, 'Proof'), P ? h('div', {}, h('p', { style: { fontWeight: 700 } }, `"${P.line}"`), small(P.name ? `${P.name} said you may share this with their first name.` : 'You may share this without a name.', false),
      C ? h('div', { style: { marginTop: '10px' } }, h('div.st-flabel', {}, C.title), h('ul', { style: { margin: '0 0 8px', paddingLeft: '20px' } }, C.lines.map(l => h('li', {}, l))), h('div.st-row', {}, btn('Save the card as a picture', async () => { const out = await sendCard(await shareCard({ title: C.title, big: C.lines[0], line: C.lines.slice(1).join(' · '), withNumbers: !!P.numbers }), { name: 'progress-card.png' }); say.textContent = out === 'saved' ? 'Picture saved.' : ''; }, 'slim'), say), small(P.numbers ? 'They said the amounts may be shown.' : 'Amounts are left out: they did not agree to show them.')) : null)
      : ask ? small(`Asked on ${ask.at}. Their answer shows here.`, false) : h('div', {}, h('p', {}, 'At a milestone, ask for one line about how it is going. They answer by taps and choose what you may show.'), h('div.st-row', {}, btn('Ask for a testimonial', async () => { await keep({ ask: { at: new Date().toISOString().slice(0, 10) } }); draw(); }, 'slim')))); }
  if (!ask || P) return null;
  return h('div.st-card.hero', { id: 'proofask' }, h('div.st-eyebrow', {}, 'Eli asked'), h('h2', { style: { margin: '0 0 8px' } }, 'How is it going? One tap.'), h('div.st-chips', {}, PROOF_LINES.map(l => chip(l, ui.proofLine === l, () => { ui.proofLine = l; draw(); }))),
    ui.proofLine ? h('div', { style: { marginTop: '10px' } }, h('label.st-check', {}, h('input', { type: 'checkbox', id: 'proofname', onChange: e => { ui.proofName = e.target.checked; } }), 'Eli may share this with my first name'), h('label.st-check', {}, h('input', { type: 'checkbox', id: 'proofnumbers', onChange: e => { ui.proofNumbers = e.target.checked; } }), 'A progress card may show my amounts (debt paid, cushion gained)'),
      small('Both are off unless you tick them. Without them, your line is shared with no name and no amounts.'), h('div.st-row', { style: { marginTop: '8px' } }, btn('Send it to Eli', async () => { await keep({ proof: { ok: true, line: ui.proofLine, name: ui.proofName ? device.loadAccount()?.name ?? null : null, numbers: !!ui.proofNumbers, at: new Date().toISOString().slice(0, 10) } }); ui.note = 'Sent. Thank you.'; draw(); }, 'primary'))) : null,
    h('div.st-row', { style: { marginTop: '8px' } }, btn('Not now', async () => { await keep({ ask: null }); draw(); }, 'slim text')));
}
// Three taps on payday, and the monthly money date as a calendar file.
function payday() {
  const P = A.paydayOf(store.doc, ref, { pay: ui.pay, share: ui.share }), last = (site().payday || []).at(-1);
  return h('details.st-fold', { id: 'payday' }, h('summary', {}, 'Payday check-in'), h('div', {},
    h('div.st-field', {}, h('div.st-flabel', {}, 'This paycheck was'), h('div.st-chips', {}, A.PAYDAY.pay.map(([label, v]) => chip(label, ui.pay === v, () => { ui.pay = v; ui.open = 'payday'; draw(); })))),
    h('div.st-field', {}, h('div.st-flabel', {}, 'How much of it goes to your goal'), h('div.st-chips', {}, A.PAYDAY.share.map(v => chip(`${Math.round(v * 100)}%`, ui.share === v, () => { ui.share = v; ui.open = 'payday'; draw(); })))),
    h('p', { style: { fontWeight: 700 } }, P.line), P.amount ? math(`Half of your monthly take-home is one paycheck. ${Math.round(ui.share * 100)}% of it, to the nearest $5, is ${money(P.amount)}.`) : null,
    h('div.st-row', {}, btn('Done for this payday', async () => { await keep({ payday: [...(site().payday || []), P].slice(-12) }); ui.open = 'payday'; draw(); }, 'slim')), last ? small(`Last check-in: ${last.at}.`) : null));
}
const moneyDate = () => h('details.st-fold', { id: 'moneydate' }, h('summary', {}, 'Monthly money date'), h('div', {}, h('p', {}, 'Fifteen minutes, once a month: open your path and check one number.'),
  h('div.st-row', {}, btn('Add it to my calendar', () => download('money-date.ics', A.moneyDateIcs({ url: new URL('account.html', location.href).href }), 'text/calendar'), 'slim')), small('It repeats on the 1st of each month. Your calendar sends the reminder.')));

// ---- My path ----
const STATUS = { Done: 'Done', Skipped: 'Skipped', Now: 'Your goal now', Next: 'Up next', Locked: 'Opens later' };
const BLOCKS = [['none', 'Nothing'], ['how', 'Not sure how'], ['fear', 'It scares me'], ['people', 'Someone else is involved']];
function path() {
  const P = A.pathOf(store.doc, ref), inv = A.inviteOf(P, site().log || []), skip = site().skip || {}, block = site().block?.id === P.current?.id ? site().block.kind : null;
  const flip = id => async () => { const s = { ...skip }; if (s[id]) delete s[id]; else s[id] = true; await keep({ skip: s }); draw(); };
  const goal = g => h(`div.st-card.ac-goal${g.status === 'Now' ? '.hero' : ''}`, { 'data-goal': g.id, 'data-status': g.status }, h('span.st-tag', {}, g.assumed ? 'Nothing on file' : STATUS[g.status]), h('h2', { style: { margin: '8px 0 4px' } }, g.name), small(g.get), h('details.st-fold', {}, h('summary', {}, 'What is this step?'), h('p.st-small', {}, g.sub)),
    g.status === 'Now' || (g.status === 'Next' && g.progress > 0) ? h('div', { style: { marginTop: '10px' } }, bar(g.progress), small([`${Math.round(g.progress * 100)}% done.`, g.left ? `${money(g.left)} to go.` : null, g.date ? `On pace for ${monthWords(g.date)}.` : null].filter(Boolean).join(' '), false)) : null,
    g.status === 'Locked' && g.why ? small(g.why, false) : null,
    g.assumed ? h('div.st-row', { style: { marginTop: '8px' } }, h('a.st-btn.slim', { href: toolOf(g.tool).page }, `Check it: ${toolOf(g.tool).q}`)) : null,
    g.status === 'Now' ? h('div.st-field', { style: { marginTop: '10px' } }, h('div.st-flabel', {}, 'Anything in the way?'), h('div.st-chips', {}, BLOCKS.map(([k, label]) => chip(label, block === k, async () => { await keep({ block: { id: g.id, kind: k } }); draw(); })))) : null,
    g.status === 'Now' && block && block !== 'none' ? h('div.st-note', { role: 'status' }, 'That is the kind of thing a call sorts out. ', human('roadblock')) : null,
    h('div.st-row', { style: { marginTop: '10px' } }, g.status === 'Now' ? h('a.st-btn.primary', { href: toolOf(g.tool).page }, `Work on it: ${toolOf(g.tool).q}`) : null,
      g.status === 'Next' ? btn('Make this my goal', async () => { await keep({ goal: g.id }); draw(); }, 'slim') : null,
      g.status === 'Skipped' ? btn('Bring it back', flip(g.id), 'slim') : g.status === 'Done' && !g.assumed ? null : btn('Doesn\'t apply to me', flip(g.id), 'slim text')));
  return [
    h('div.st-card', {}, h('div.st-eyebrow', {}, 'My path'), h('h1', { style: { fontSize: '1.5rem', margin: '0 0 8px' } }, `${P.done} of ${P.of} steps done`), bar(P.done / P.of), small('One step at a time, in the order that does the most good. Finishing one opens the next.')),
    inv ? h('div.st-note', { role: 'status', id: 'invite' }, inv.kind === 'stalled' ? 'This goal has not moved in a while. That is common, and usually one thing is in the way. ' : 'A step done. That is a real milestone. ', human(inv.kind)) : null,
    ...P.goals.map(goal),
    h('div.st-row', { style: { marginBottom: '12px' } }, btn('Open my life plan', () => go('life'), 'slim'), human('path')),
    h('p.st-small.st-soft', {}, 'The order is SLAM\'s own, built on the Money Guy Financial Order of Operations. Coaching and education, not investment advice.'),
  ];
}

// ---- My numbers ----
function numbers() {
  const R = A.ratiosOf(store.doc, ref), seen = site().seen || [], fresh = A.newlyOpen(R, seen);
  if (fresh.length) { ui.fresh = fresh; for (const id of fresh) track('ratio_unlocked', id, { once: false }); keep({ seen: [...seen, ...fresh] }); }
  const WHERE = { in: 'Inside the usual range', out: 'Outside the usual range' };
  const openCard = r => h(`div.st-card.ac-ratio${ui.fresh.includes(r.id) ? '.ac-new' : ''}`, { 'data-ratio': r.id }, ui.fresh.includes(r.id) ? h('span.st-tag', {}, 'Just unlocked') : null, h('div.st-eyebrow', {}, r.name), h('div.st-big', {}, show(r)),
    h('p.st-small', { style: { margin: '0 0 6px' } }, [r.where ? `${WHERE[r.where]}. ` : '', r.range].join('')), r.conf ? small(`Built on numbers marked ${r.conf}.`) : null, math(r.math));
  const locked = r => h('div.st-card.st-waiting.ac-ratio', { 'data-ratio': r.id, 'data-locked': '1' }, h('div.st-eyebrow', {}, r.name), h('p', { style: { fontWeight: 700, margin: '0 0 8px' } }, A.lockLine(r)),
    h('div.st-chips', {}, r.needs.filter(n => A.ASKS[n]).map(n => chip(A.ASKS[n].label, ui.ask === n, () => { ui.ask = n; draw(); document.getElementById('ask')?.scrollIntoView({ block: 'center' }); })), r.needs.includes('match') ? h('a.st-btn.slim', { href: '401k-match.html' }, 'Check my match') : null), small(r.range));
  const open = R.filter(r => r.value != null), shut = R.filter(r => r.value == null);
  return [
    h('div.st-card', {}, h('div.st-eyebrow', {}, 'My numbers'), h('h1', { style: { fontSize: '1.5rem', margin: '0 0 8px' } }, `${open.length} of ${R.length} unlocked`), bar(open.length / R.length), small('Each ratio opens when the numbers behind it are in. Ranges are guides, not grades.')),
    ui.fresh.length ? h('div.st-note.ac-pop', { role: 'status', id: 'unlocked' }, `Unlocked: ${R.filter(r => ui.fresh.includes(r.id)).map(r => r.name).join(', ')}.`) : null,
    ui.ask ? h('div.st-card', { id: 'ask' }, askBox(ui.ask)) : null,
    ...open.map(openCard), ...shut.map(locked),
    h('p.st-small.st-soft', {}, 'Ranges: the 28% housing line and the 36% debt line are the lenders\' own. The Rule of 5 is SLAM\'s. Coaching and education, not investment advice.'),
  ];
}

// ---- Wrapped ----
function wrapped() {
  const W = A.wrappedOf(store.doc, ref), n = W.cards.length, i = Math.min(ui.card, n - 1), c = W.cards[i], last = i === n - 1, say = h('span.st-small', { role: 'status' }, '');
  const turn = d => { ui.card = Math.max(0, Math.min(n - 1, i + d)); draw(); };
  let x0 = null;
  const text = `${W.summary.join('\n')}\n${new URL('./', location.href).href}`;
  return [h('div.st-card.hero.ac-wrap', { id: 'wrapcard', tabindex: '0', onTouchstart: e => { x0 = e.touches[0].clientX; }, onTouchend: e => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1); }, onKeydown: e => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); } },
    h('div.st-eyebrow', {}, `Wrapped · ${i + 1} of ${n}`), h('h2', { style: { margin: '0 0 4px' } }, c.title), h('div.st-big', {}, c.big), h('p', {}, c.line),
    c.ask ? h('div.st-row', {}, h('a.st-btn.slim', { href: c.ask }, 'Take the quiz')) : null,
    h('div.st-pips', { 'aria-hidden': 'true', style: { margin: '10px 0' } }, W.cards.map((_, k) => h(`i${k <= i ? '.on' : ''}`))),
    h('div.st-row', {}, i > 0 ? btn('Back', () => turn(-1), 'slim') : null, last ? null : btn('Next', () => turn(1), 'primary')),
    last ? h('div.st-share', { id: 'wrapshare' }, h('h2', { style: { marginTop: 0 } }, 'Share your summary'), h('ul.st-small', { style: { paddingLeft: '20px' } }, W.summary.slice(1).map(l => h('li', {}, l))), small('No dollar amounts are in it.'),
      h('div.st-row', { style: { marginTop: '8px' } }, btn('Share a picture', async () => { const out = await sendCard(await shareCard({ title: 'My money, wrapped', big: W.summary[1] ?? '', line: W.summary.slice(2, 4).join(' · ') }), { text: W.summary[0], url: SITE.ORIGIN }); say.textContent = out === 'saved' ? 'Picture saved.' : out === 'shared' ? 'Shared.' : ''; }, 'slim'),
        btn('Copy the summary', async () => { try { await navigator.clipboard.writeText(text); say.textContent = 'Copied.'; } catch { say.replaceChildren(h('textarea', { readonly: '', rows: '5', 'aria-label': 'Your summary', style: { width: '100%' } }, text)); } }, 'slim'), say),
      h('div.st-row', { style: { marginTop: '12px' } }, human('wrapped'), btn('Back to Home', () => go('home'), 'slim'))) : null)];
}

// ---- Life plan ----
function life() {
  const L = A.lifePlanOf(store.doc, ref), bucket = site().bucket || [];
  if (!L.ready) return [h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'Life plan'), h('h1', { style: { fontSize: '1.5rem', margin: '0 0 8px' } }, 'One number starts it: your age'), askBox('age'))];
  const set = async b => { await keep({ bucket: b }); draw(); };
  const item = it => { if (it.kind === 'goal') return h('li', {}, h('div.ac-line', {}, h('span', {}, h('b', {}, it.name), h('small', {}, `A step of your path · around age ${Math.round(it.atAge)}`))));
    const mv = y => A.moveOf(it, y, L.base), words = (y, m) => (m.days == null || m.days === 0 ? `A year ${y < 0 ? 'sooner' : 'later'}` : `A year ${y < 0 ? 'sooner' : 'later'}: ${Math.abs(m.days)} days ${m.days < 0 ? 'closer' : 'further'}`);
    return h('li', { 'data-bucket': it.id }, h('div.ac-line', {}, h('span', {}, h('b', {}, it.name), h('small', {}, `Age ${it.atAge} · ${money(it.cost)}${it.days != null ? ` · moves the day work is a choice by ${it.days} days` : ''}`))),
      h('div.st-row', { style: { marginTop: '6px' } }, it.atAge - 1 > L.age ? btn(words(-1, mv(-1)), () => set(bucket.map(b => (b.id === it.id ? { ...b, atAge: b.atAge - 1 } : b))), 'slim') : null, btn(words(1, mv(1)), () => set(bucket.map(b => (b.id === it.id ? { ...b, atAge: b.atAge + 1 } : b))), 'slim'), btn('Remove', () => set(bucket.filter(b => b.id !== it.id)), 'slim text'))); };
  const chapter = c => h('div.st-card', { 'data-chapter': c.from }, h('div.st-eyebrow', {}, `Age ${c.from} to ${c.to}`), c.items.length ? h('ul.ac-list', {}, c.items.map(item)) : h('p.st-soft', { style: { margin: 0 } }, 'Open. Add something from the list below.'));
  const free = A.BUCKET.filter(([id]) => !bucket.some(b => b.id === id));
  return [
    h('div.st-card.hero', {}, h('div.st-eyebrow', {}, 'Life plan'), h('h1', { style: { fontSize: '1.5rem', margin: '0 0 8px' } }, 'Your path and your list, on one line'), h('p', {}, L.totalDays ? `Your list moves the day work becomes a choice by ${L.totalDays.toLocaleString('en-US')} days in all. Moving an item shows what it costs in days.` : 'Add what you want from life. Each one shows its cost in dollars and in days of freedom.'),
      math(['Each item is taken out of your investments in the year it happens.', `Both paths then grow at ${Math.round(L.base.r * 1000) / 10}% a year after inflation with ${money(L.base.monthly)} a month added, until they reach ${money(L.base.need)}.`, 'The gap between the two dates is the cost in days.'])),
    ...L.chapters.map(chapter),
    free.length ? h('div.st-card', { id: 'bucket' }, h('h2', { style: { marginTop: 0 } }, 'Add to your list'), h('div.st-chips', {}, free.map(([id, name, cost]) => chip(`${name} · ${money(cost)}`, false, () => set([...bucket, { id, atAge: Math.floor(L.age) + 3 }])))), small('Typical costs. Each lands three years out. Move it from there.')) : null,
    h('div.st-row', {}, btn('Back to my path', () => go('path'), 'slim'), human('life')),
    h('p.st-small.st-soft', {}, 'The idea of spending on purpose across life\'s chapters is from Die With Zero by Bill Perkins. Coaching and education, not investment advice.'),
  ];
}

// ---- Me ----
function me() {
  const acct = device.loadAccount(), signed = !!cloud?.signedIn(), invite = `${location.origin}${location.pathname}${JOIN}${space?.id ?? ''}`, say = h('span.st-small', { role: 'status' }, '');
  const pick = async id => { device.saveAccount(switchTo(acct, id)); if (signed) await cloud.saveAccount(device.loadAccount()).catch(() => {}); await open(); draw(); };
  const everything = async () => { const out = { account: acct, email: cloud?.email() ?? null, plans: {} }; for (const s of acct?.spaces ?? []) { const p = device.loadSpace(s.id); if (p) { try { out.plans[s.name ?? s.kind] = await unpack(p); } catch { /* left out */ } } } return JSON.stringify(out, null, 2); };
  const erase = async () => { try { if (signed) { await cloud.rpc('delete_my_account'); cloud.signOut(); } wipeDevice(); location.href = './'; } catch { ui.note = 'That did not go through. Nothing was deleted. Try again, or write to us.'; ui.sureDelete = false; draw(); } };
  return [
    signIn(),
    acct && acct.spaces.length > 1 ? card(h('h2', { style: { marginTop: 0 } }, 'Whose plan'), h('div.st-chips', {}, acct.spaces.map(s => chip(s.kind === 'mine' ? 'Mine' : s.name, s.id === acct.active, () => pick(s.id)))),
      space?.kind === 'shared' ? h('div.st-row', { style: { marginTop: '10px' } }, btn('Leave this shared plan', async () => { device.saveAccount(removeSpace(acct, space.id)); if (signed) await cloud.saveAccount(device.loadAccount()).catch(() => {}); await open(); draw(); }, 'slim text')) : null) : null,
    h('div.st-card', { id: 'sharing' }, h('h2', { style: { marginTop: 0 } }, 'Share your plan'), h('p', {}, 'A partner, a household or your coach can see and fill in the same plan. Everyone you invite sees all of it.'),
      signed && space ? h('div.st-row', {}, btn('Copy an invite link', async () => { await keep(); try { await navigator.clipboard.writeText(invite); say.textContent = 'Copied. Whoever opens it and signs in shares this plan.'; } catch { say.replaceChildren(h('input', { readonly: '', value: invite, 'aria-label': 'The invite link', style: { width: '100%' } })); } }, 'slim'), say) : small('Sign in first. Sharing needs an account on both sides.', false),
      small('To stop sharing with everyone at once, write to us and we reset the link.')),
    h('div.st-card', { id: 'mydata' }, h('h2', { style: { marginTop: 0 } }, 'Your data'), h('div.st-row', {}, btn('Download my data', async () => download('my-slam-data.json', await everything(), 'application/json'), 'slim'),
      ui.sureDelete ? null : btn(signed ? 'Delete my account' : 'Forget this device', () => { ui.sureDelete = true; draw(); }, 'slim')),
      ui.sureDelete ? h('div.st-note', { role: 'alert' }, signed ? 'This removes your account and everything saved with it, for good. ' : 'This removes everything kept on this device. ', btn('Yes, delete it all', erase, 'slim'), btn('Keep it', () => { ui.sureDelete = false; draw(); }, 'slim text')) : null,
      small('The download is one file with everything you saved.')),
    h('p.st-small', {}, h('a', { href: 'privacy.html' }, 'Privacy'), ' · ', h('a', { href: 'faq.html' }, 'Help and contact'), ' · ', h('a', { href: `mailto:${SITE.COACH_EMAIL}` }, SITE.COACH_EMAIL)),
  ];
}

const SCREENS = { home, path, numbers, me, wrapped, life };
function draw() {
  const kids = SCREENS[ui.tab]().flat().filter(Boolean);
  main.replaceChildren(h('nav.ac-nav', { 'aria-label': 'Your account' }, TABS.map(([id, name]) => h('a.ac-tab', { href: `#${id}`, 'data-tab': id, 'aria-current': ui.tab === id ? 'page' : null, onClick: e => { e.preventDefault(); go(id); } }, name))),
    ...[ui.note ? h('p.st-note', { role: 'status', id: 'note' }, ui.note) : null, ...kids].filter(Boolean));
  ui.note = null;
  if (ui.open) { const d = document.getElementById(ui.open); if (d) d.open = true; ui.open = null; }
  if (ui.tab === 'numbers' && ui.fresh.length) setTimeout(() => { ui.fresh = []; }, 0); // the unlock moment shows once
  if (ui.tab === 'wrapped') track('wrapped_viewed', null);
}
addEventListener('hashchange', () => { if (location.hash.startsWith(JOIN)) return location.reload(); const t = location.hash.slice(1); if (VIEWS.includes(t) && t !== ui.tab) { ui.tab = t; ui.ask = null; draw(); } });

await sync(); await open(); await visit();
// "Sign out" in the menu of every page lands here. It only acts for someone who is signed in, whose numbers are in the account.
if (location.hash === '#signout') { let signedIn = false; try { signedIn = !!JSON.parse(localStorage.getItem('slam.session') || 'null')?.access_token; } catch { /* not signed in */ }
  if (signedIn && cloud) { cloud.signOut(); wipeDevice(); location.replace('./'); } else history.replaceState(null, '', location.pathname); }
ui.tab = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
document.title = `My account: ${SITE.NAME}`;
draw();
