// SPDX-License-Identifier: AGPL-3.0-only
// The shell of a standalone page: it opens the answers carried in the address (or starts empty), keeps the address up to
// date as answers change (so the address IS the save: refresh it, bookmark it, send it), and hands them to the next page.
import { h } from '../ui/dom.js';
import { boxClean, boxNumber, chipOn } from './box.js';
import { trustFoot } from '../trust.js';
import { fmt } from '../math/result.js';
import { Store, newHousehold } from '../records.js';
import { pack, unpack } from '../start/link.js';
import { soloOf, carryUrl, SOLO } from '../solo.js';
import { deviceAdapter, activeSpace, newAccount } from '../accounts.js';
import { cloudConfig, cloudOf } from '../cloud.js';
import { pusher } from '../sync.js';
import { keptOnly, hardOf, HARD_PART } from '../hard.js';
import { signal } from '../profile.js';
export const device = deviceAdapter();
// signed in: every save on the device follows to the server a beat later
let up = null; cloudConfig().then(cfg => { const cloud = cloudOf(cfg); if (cloud?.signedIn()) up = pusher(device, cloud); }).catch(() => {});

export { h };
export const money = v => fmt.money(v);
export const btn = (label, onClick, kind = '') => h(`button.st-btn${kind ? '.' + kind.split(' ').join('.') : ''}`, { type: 'button', onClick }, label);
export const chip = (label, on, onClick) => h('button.st-chip', { type: 'button', 'aria-pressed': on ? 'true' : 'false', onClick }, label);
export const DAILY = true; // this copy can read the day's shekel rate (aliyah.html)
export const KEEP = 'Your link keeps these answers.';
const HERE = '#/d/';
// A guest's answers are kept on this device from the first one: a plan of their own, with no name, email or sign-in.
// Signing up later moves it into the account (js/sync.js foldGuest).
const guest = () => { const a = newAccount('Me'); return device.saveAccount(a) ? a : null; };

// A quiz result is kept in the same plan on this device, beside the numbers (js/profile.js signal). A guest's plan is
// made here at the first result. Returns false when this browser keeps nothing.
export async function keepSignal(quiz, result, extra = {}) {
  const sp = activeSpace(device.loadAccount() ?? guest()); if (!sp) return false;
  let doc = null; const kept = device.loadSpace(sp.id); if (kept) { try { doc = await unpack(kept); } catch { doc = null; } }
  const store = new Store(doc ?? newHousehold({ name: 'My plan' }));
  signal(store, quiz, result, extra);
  device.saveSpace(sp.id, await pack(keptOnly(store.doc))); up?.push(sp.id);
  return true;
}

// opts.private (the hard-moment pages, js/solo/hard.js): the page's answers live in settings.hard[id], and nothing is
// written (not the address, not this device) until the person turns on Keep this; every save and every link carries
// only the tools that are kept (keptOnly, js/hard.js), so turning it off takes the kept copy away again.
export async function boot(id, draw, opts = {}) {
  // a page off the path (cards.html) boots the same way: the plan in the address, no next step
  const me = soloOf(id) ?? { id, title: document.title.split(':')[0].trim(), next: null }, ref = await fetch('data/reference-2026.json').then(r => r.json());
  let doc = null;
  if (location.hash.startsWith(HERE)) { try { doc = await unpack(location.hash.slice(HERE.length)); } catch { doc = null; } }
  // with an account, a page opened bare picks up where you left off; without one, the address is the only save
  const acct = device.loadAccount(), space = activeSpace(acct);
  if (!doc && space) { const kept = device.loadSpace(space.id); if (kept) { try { doc = await unpack(kept); } catch { doc = null; } } }
  const store = new Store(doc ?? newHousehold({ name: 'My plan' }));
  const priv = !!opts.private;
  const mine = priv ? () => hardOf(store.doc, id) : () => store.doc.settings?.start || {};
  const remember = priv ? patch => store.setDoc('settings', { [HARD_PART]: { ...(store.doc.settings?.[HARD_PART] || {}), [id]: { ...mine(), ...patch } } }) : patch => store.setDoc('settings', { start: { ...mine(), ...patch } });
  const blank = () => !store.doc.records.length && !Object.keys(mine()).length; // nothing answered yet: no plan is made on the device for a page that was only opened
  let timer = null, packed = null, wrote = priv && mine().keep === true; // a private page writes nothing until something is kept
  const out = () => pack(keptOnly(store.doc));
  // the address follows the answers, a beat behind the typing
  const save = () => { if (priv && !wrote && mine().keep !== true) return; wrote = true; clearTimeout(timer); timer = setTimeout(async () => { packed = await out(); history.replaceState(null, '', `${location.pathname}${location.search}${HERE}${packed}`); const sp = activeSpace(device.loadAccount() ?? (blank() ? null : guest())); if (sp) { device.saveSpace(sp.id, packed); up?.push(sp.id); } }, 250); };
  const link = async () => { packed = await out(); return `${location.origin}${location.pathname}${HERE}${packed}`; };
  const nextUrl = async () => carryUrl(me.next, await out());
  const api = { store, ref, me, mine, remember, save, link, nextUrl, packed: out, private: priv, render: () => { draw(api); save(); } };
  store.subscribe?.(() => save());
  document.title = `${me.title}: Stress Less About Money`;
  api.render();
  return api;
}
// "Copy my link": the page's own address with every answer in it. Falls back to showing the link when copying is blocked.
export function copyLink(api, label = 'Copy my link') {
  const out = h('span.st-small', { role: 'status', style: { marginLeft: '8px' } }, '');
  return h('span', {}, btn(label, async () => { const url = await api.link(); try { await navigator.clipboard.writeText(url); out.textContent = 'Copied. Anyone with the link sees these numbers.'; } catch { out.replaceChildren(h('input', { readonly: '', value: url, 'aria-label': 'Your link', style: { width: '100%' }, onFocus: e => e.target.select() })); } }, 'slim'), out);
}

// One number: a box, and amounts to tap under it. onSet(value or null) on every change; picks are plain numbers.
// unit: a box for a count, not money (hours, uses, square feet): no $ in front, the unit after, picks as plain numbers.
// scale: the box shows the kept value times this (unit '%' with scale 100: the box takes 7.5, the value kept is 0.075).
// plain: the picks show as bare numbers (an age reads 30, not "30 years"); the unit still sits after the box.
export function numBox(label, value, picks, onSet, { id = null, help = null, unit = null, scale = 1, plain = false } = {}) {
  const out = v => +(Number(v) * scale).toFixed(4), back = n => Math.round(n / scale * 1e8) / 1e8; // no 7.000000000000001
  const show = v => (unit === '%' ? `${out(v)}%` : plain ? out(v).toLocaleString('en-US') : unit ? `${out(v).toLocaleString('en-US')} ${out(v) === 1 ? unit.replace(/s$/, '') : unit}` : money(v));
  const input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '0', id, 'aria-label': label, value: value == null ? '' : out(value).toLocaleString('en-US'),
    // typing: no zero is kept in front ("05" reads "5"), and the chips follow the box at once: one is lit only when the
    // box holds exactly its value (js/solo/box.js). The page is drawn again when the box is left; until then this keeps them true.
    onInput: e => { const clean = boxClean(e.target.value); if (clean !== e.target.value) e.target.value = clean;
      const n = boxNumber(clean), v = n == null ? null : back(n);
      chips.forEach((c, i) => c.setAttribute('aria-pressed', chipOn(picks[i], v) ? 'true' : 'false'));
      onSet(v, true); }, onKeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
  const chips = picks.map(v => chip(show(v), chipOn(v, value), () => onSet(v, false)));
  return h('div.st-field', {}, h('div.st-flabel', {}, label), h('div.st-box.narrow', {}, h('div.in', {}, unit ? null : h('span', {}, '$'), input, unit ? h('span', { style: { whiteSpace: 'nowrap', flexShrink: 0, fontSize: '15px' } }, unit) : null)),
    h('div.st-chips', { style: { marginTop: '8px' } }, chips), help ? h('div.st-small.st-soft', { style: { marginTop: '4px' } }, help) : null);
}
export function stepLine(api) { const at = SOLO.findIndex(s => s.id === api.me.id), el = document.getElementById('step'); if (el) el.textContent = `Step ${at + 1} of ${SOLO.length}`; }
// The last card on every page: one button to the next page with the answers in it, and the page's own link.
export function carryCard(api, { ready = true, pulse = true } = {}) {
  const next = btn(`Next: ${api.me.nextLabel} ›`, async () => { location.href = await api.nextUrl(); }, 'primary big');
  next.disabled = !ready; if (ready && pulse) next.classList.add('st-pulse');
  const card = h('div.st-card', { id: 'carry' }, h('h2', { style: { marginTop: 0 } }, 'Take it with you'), h('p.st-small', {}, 'The next step opens with these answers already in it. Nothing to type twice.'),
    h('div.st-row', {}, next), h('div.st-row', { style: { marginTop: '10px' } }, copyLink(api), btn('All the steps', async () => { location.href = `one.html${HERE}${await api.packed()}`; }, 'slim')));
  card.setReady = on => { next.disabled = !on; next.classList.toggle('st-pulse', on && pulse); };
  return card;
}
// The game's "Game words" switch (Me, in SLAM the Game: G.gamer, saved on this device under slamgame4). A page that
// has a playful extra (runway.html: Zombie mode) shows it only with game words on. The page's own tap (settings.start.gamer)
// wins over the game's switch; neither one is written to the other.
export function gameWords(api) {
  const own = api.mine().gamer;
  if (own != null) return own === true;
  try { return JSON.parse(localStorage.getItem('slamgame4') || 'null')?.gamer === true; } catch { return false; }
}
export const foot = () => document.getElementById('foot')?.replaceChildren(trustFoot('Your answers stay in your browser and in the link you choose to share.'));
