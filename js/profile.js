// SPDX-License-Identifier: AGPL-3.0-only
// One profile (SLAM-LADDER-1, Run 2). Every quiz, tool, upload and coach edit reaches the plan's numbers through here.
// The profile is the household file (js/records.js): a number's source and how sure it is already live on its row
// (`source`, `status`), so this file adds no second store. It adds the rule for two answers to the same question:
//   more exact wins, then newer.
// Sureness in the user's words: Guess, Close, Exact (stored as Not sure, Roughly, Know it).
// A quiz answer is a soft signal: it is kept beside the numbers (profile.signals) and never becomes a money number.
// Pure: no DOM, no storage.
import { applyFastTrack, fastTrackAnswers, FT_DEBTS } from './fasttrack.js';
import { SAVINGS_TYPES } from './registry/fields.js';
import { RULES } from './registry/assumptions.js';

export const CONF = ['Guess', 'Close', 'Exact'];
const STATUS = { Guess: 'Not sure', Close: 'Roughly', Exact: 'Know it' };
export const statusOfConf = conf => STATUS[conf] ?? null;
export const confOfStatus = status => (status === 'Not sure' ? 'Guess' : status === 'Roughly' ? 'Close' : 'Exact');
// The four places a number comes from, and the row sources (js/records.js SOURCES) each one covers.
export const FROM = { quiz: 'quiz', tool: 'tool', manual: 'tool', coach: 'coach', statement: 'upload', bank: 'upload', spreadsheet: 'upload', intake: 'upload', holdings: 'upload', upload: 'upload' };
export const FROM_WORDS = { quiz: 'From a quiz', tool: 'From a tool', upload: 'From an upload', coach: 'From your coach' };
// How sure each source is when it does not say: a statement or a coach's edit is exact, a number typed in a tool is close.
const USUAL = { tool: 'Close', upload: 'Exact', coach: 'Exact' };

// The plan's shared numbers and the row each one lives on.
const debtKey = type => `debt:${type}`;
export const KEYS = ['takeHome', 'gut', 'checking', 'savings', 'invested', ...FT_DEBTS.map(([t]) => debtKey(t))];
const ROW = {
  takeHome: r => r.kind === 'income',
  gut: r => r.kind === 'spending' && r.type === 'All in',
  checking: r => r.kind === 'account' && r.type === 'Checking',
  savings: r => r.kind === 'account' && SAVINGS_TYPES.includes(r.type),
  invested: r => r.kind === 'account' && r.values?.group === 'investment',
};
const rowsOf = (doc, key) => (key.startsWith('debt:') ? doc.records.filter(r => r.kind === 'debt' && r.type === key.slice(5)) : doc.records.filter(ROW[key] ?? (() => false)));
function valueOf(doc, key) {
  const a = fastTrackAnswers(doc);
  if (key.startsWith('debt:')) { const d = a.debts[key.slice(5)]; return d?.rows ? d.balance : null; }
  return a[key] ?? null;
}

// What is on file for one number: { value, source, conf, at } or null when nothing is.
export function tagOf(doc, key) {
  const value = valueOf(doc, key), rows = rowsOf(doc, key);
  if (value == null || !rows.length) return null;
  // several rows (cards listed one by one): the total is only as sure as its least sure row, and as new as its newest
  const conf = rows.map(r => confOfStatus(r.status)).sort((x, y) => CONF.indexOf(x) - CONF.indexOf(y))[0];
  const newest = rows.reduce((best, r) => ((r.updatedAt || '') > (best.updatedAt || '') ? r : best), rows[0]);
  return { value, source: FROM[newest.source] ?? 'tool', conf, at: newest.updatedAt ?? null, rows: rows.length };
}
export const tagsOf = doc => Object.fromEntries(KEYS.map(k => [k, tagOf(doc, k)]).filter(([, t]) => t));

// More exact wins, then newer. True when the incoming answer takes the place of the one on file.
export function beats(incoming, onFile) {
  if (!onFile) return true;
  const a = CONF.indexOf(incoming.conf), b = CONF.indexOf(onFile.conf);
  if (a !== b) return a > b;
  return (incoming.at || '') >= (onFile.at || '');
}
// Only ask when the gap would change the plan: the two numbers are further apart than a rough number is allowed to be.
export function gapMatters(a, b, share = RULES.roughBalanceShare) {
  if (a == null || b == null) return false;
  const top = Math.max(Math.abs(a), Math.abs(b));
  return top > 0 && Math.abs(a - b) / top > share;
}

// Offer one number to the profile. Returns { wrote, kept, ask }:
//   wrote: the number is now on file; kept: the tag that stayed; ask: the two differ enough to ask the person.
export function offer(store, key, value, { source = 'tool', conf = null, at = null } = {}) {
  const from = FROM[source];
  if (!KEYS.includes(key)) throw new Error(`profile: no number called ${key}`);
  if (!from || from === 'quiz') throw new Error('profile: a quiz answer is a soft signal, never a money number');
  if (value == null || !Number.isFinite(Number(value))) return { wrote: false, kept: tagOf(store.doc, key), ask: false };
  const incoming = { value: Number(value), source: from, conf: conf ?? USUAL[from], at: at ?? store.now() };
  const onFile = tagOf(store.doc, key);
  if (onFile?.rows > 1) return { wrote: false, kept: onFile, ask: gapMatters(incoming.value, onFile.value) }; // listed row by row: a total never flattens it
  if (!beats(incoming, onFile)) return { wrote: false, kept: onFile, ask: gapMatters(incoming.value, onFile.value) };
  store.transaction('Profile', () => {
    if (key.startsWith('debt:')) applyFastTrack(store, { debts: { [key.slice(5)]: { balance: incoming.value } } }, { now: incoming.at });
    else applyFastTrack(store, { [key]: incoming.value, ...(key === 'takeHome' ? { takePer: 'month' } : {}) }, { now: incoming.at });
    const row = rowsOf(store.doc, key)[0];
    if (row) store.update(row.id, { status: STATUS[incoming.conf], source: source === 'upload' ? 'statement' : source }).updatedAt = incoming.at; // the answer's own date, so an older file moving in stays older
  });
  return { wrote: true, kept: tagOf(store.doc, key), ask: false };
}
// Mark a number on file as Guess, Close or Exact without changing it (the person's own tap, or the coach's "Exact").
export function setConf(store, key, conf, { source = null } = {}) {
  if (!STATUS[conf]) return false;
  const rows = rowsOf(store.doc, key);
  store.transaction('Profile', () => { for (const r of rows) store.update(r.id, { status: STATUS[conf], ...(source ? { source } : {}) }); });
  return rows.length > 0;
}

// A quiz result, kept as a soft signal: { [quiz]: { result, at, ...extra } }. The newest result of a quiz stands.
export function signal(store, quiz, result, { at = null, ...extra } = {}) {
  const was = store.doc.profile?.signals || {};
  store.setDoc('profile', { signals: { ...was, [quiz]: { result, at: at ?? store.now(), ...extra } } });
}
export const signalsOf = doc => doc.profile?.signals || {};

// A guest's file moves into an account: every number is offered by the same rule, quiz results the account does not
// hold (or holds an older one of) come over, and each tool's remembered boxes fill only the blanks.
// Returns { wrote: [keys], kept: [keys], ask: [keys] }.
export function moveIn(store, guest) {
  const out = { wrote: [], kept: [], ask: [] };
  if (!guest?.records) return out;
  store.transaction('Guest data', () => {
    for (const [key, tag] of Object.entries(tagsOf(guest))) {
      if (tag.rows > 1 && !tagOf(store.doc, key)) { // rows listed one by one come over as they are
        for (const { id: _i, createdAt: _c, updatedAt: _u, kind, ...rest } of rowsOf(guest, key)) store.add(kind, rest, { type: rest.type });
        out.wrote.push(key); continue;
      }
      const res = offer(store, key, tag.value, { source: tag.source, conf: tag.conf, at: tag.at });
      out[res.wrote ? 'wrote' : 'kept'].push(key); if (res.ask) out.ask.push(key);
    }
    const mine = signalsOf(store.doc), theirs = signalsOf(guest), signals = { ...mine };
    for (const [quiz, s] of Object.entries(theirs)) if (!mine[quiz] || (s.at || '') > (mine[quiz].at || '')) signals[quiz] = s;
    if (Object.keys(theirs).length) store.setDoc('profile', { signals });
    const start = { ...(guest.settings?.start || {}), ...(store.doc.settings?.start || {}) };
    if (Object.keys(guest.settings?.start || {}).length) store.setDoc('settings', { start });
  });
  return out;
}

// ---- My stack (NEXTQ-1, step 5): the answers set side by side, kept with the plan ----
// profile.stack = { main: [piece], sim1: [...], sim2: [...], sim3: [...] }. A piece is one tool's answer:
// { tool, name, page, values (the tool's own boxes), effects (js/math/effects.js), at }. Main is the stack the person
// means to live; Sim 1, 2 and 3 are for trying. A tool has one piece a slot: stacking it again takes the old one's place.
export const STACK_KEYS = ['main', 'sim1', 'sim2', 'sim3'];
export const stackOf = (doc, slot = 'main') => doc?.profile?.stack?.[slot] || [];
const stackSet = (store, slot, list) => { if (!STACK_KEYS.includes(slot)) throw new Error(`profile: no stack called ${slot}`); store.setDoc('profile', { stack: { ...(store.doc.profile?.stack || {}), [slot]: list } }); };
export function stackPut(store, slot, piece) {
  if (!piece?.tool || !Array.isArray(piece.effects)) return false;
  const list = stackOf(store.doc, slot), at = list.findIndex(p => p.tool === piece.tool), next = { ...piece, at: piece.at ?? store.now() };
  stackSet(store, slot, at < 0 ? [...list, next] : list.map((p, i) => (i === at ? next : p)));
  return true;
}
export const stackTake = (store, slot, tool) => stackSet(store, slot, stackOf(store.doc, slot).filter(p => p.tool !== tool));
export const stackOrder = (store, slot, list) => stackSet(store, slot, list);
