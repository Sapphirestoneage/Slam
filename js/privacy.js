// SPDX-License-Identifier: AGPL-3.0-only
// Who sees this (batch 28, Phase 4 Track 2, wave 1). Any row, and separately its notes, can be marked:
//   Everyone          the default
//   Me and my coach   kept from a partner's view and from anything shared (the one-pager, Send summary, the Life
//                     Transitions share view, a shared copy of the spreadsheet or backup)
//   Coach only        kept from the client's screen too (Client view)
// A row an audience may not see is folded: its name becomes a neutral word (the coach's
// pick for a private income line: Other income, Self-employment, Consulting), its notes and the details that say what
// it is (the platform, the institution, the last 4 digits) go, and every number the math reads stays. So every total
// an audience sees is the coach's total, to the cent (test/privacy.test.js), and lists show one calm line instead of
// the row: "Includes amounts kept private". The one exception is a partner's view: the other partner's private rows
// are left out of it altogether (rowLeftOut), as that partner's own numbers never counted them.
// This is the one layer data passes through on its way out of the coach's view: the app's ctx reads its doc through
// viewStore (Client view and the couple views), and shareDoc / shareCtx feed every shared output.
import { LISTS } from './registry/assumptions.js';
import { MODES, modeOf, ownerOf, bothPreviewOn, validPerson, extraAdults, EXTRA_IDS, listsFollowView } from './registry/couples.js';
import { platformOf } from './math/earnings.js';
import { CONTROL_KEYS } from './math/control.js';
import { sharedExercises } from './exercises/calm-letter.js';
import { sharedLenses, lensesForOthers } from './quiz/store.js';
import { hardForAudience } from './hard.js';
import { hhCanLeave, hhDraft } from './math/hhold.js';

export const SEEN = LISTS.privacy.seen;
export const SHARE_NAMES = LISTS.privacy.shareNames;
export const SEEN_WORDS = {
  Everyone: 'Everyone in the plan',
  'Me and my coach': 'Me and my coach',
  'Coach only': 'Coach only',
};
export const SEEN_TIPS = {
  Everyone: 'Shows everywhere: client view, a partner\'s view, the one-pager and anything shared',
  'Me and my coach': 'Kept from a partner\'s view and from anything shared (the one-pager, Send summary, share views, a shared copy). The totals still count it',
  'Coach only': 'Kept from the client\'s screen too: for coach notes and sensitive context. The totals still count it',
};
const rank = s => SEEN.indexOf(s);
const stricter = (a, b) => (rank(a) >= rank(b) ? a : b);

export const seenOf = r => (SEEN.includes(r?.values?.seen) ? r.values.seen : 'Everyone');
// A row's notes are at least as private as the row; they can be more.
export const notesSeenOf = r => stricter(SEEN.includes(r?.values?.notesSeen) ? r.values.notesSeen : 'Everyone', seenOf(r));
export const isMarked = r => seenOf(r) !== 'Everyone' || notesSeenOf(r) !== 'Everyone';

const kindKey = r => (r?.kind === 'account' ? `account:${r.values?.group === 'investment' ? 'investment' : 'cash'}` : r?.kind);
// The word a folded row shows: the coach's pick, else the neutral word for its kind.
export const neutralName = r => r?.values?.shareName || LISTS.privacy.neutral[kindKey(r)] || 'Other';

// The person view a couple is in (All, Me or Partner): settings.person, else the mode's default. The same rule as the
// Whose numbers switch (js/screens.js personOf).
export function personView(doc) {
  const mode = modeOf(doc?.profile), p = doc?.settings?.person;
  const v = p ?? (mode ? MODES[mode].view : 'all');
  return v === 'all' && mode && !MODES[mode].together && !bothPreviewOn(doc) ? 'Me' : validPerson(doc, v); // batch 33: Living together's Both preview; batch 49: any adult in the plan
}
// Batch 58 (QUESTIONS 413): the adult whose rows the lists show (null: every row, as the household's books). One
// adult's view, in a household whose lists follow the switch (listsFollowView); Everyone and a couple read null.
export function listPersonOf(doc) {
  if (!listsFollowView(doc)) return null;
  const v = personView(doc);
  return v && v !== 'all' ? v : null;
}
// Batch 49: a couple, or any household with more than one adult in the plan (each adult has a view of their own).
const isCouple = doc => { const mode = modeOf(doc?.profile); return !!(mode && MODES[mode].couple) || extraAdults(doc).length > 0; };

// Who is looking. who: coach (Client view off), client (Client view on) or share (anything that leaves the session).
export function audienceOf(doc, { clientView = false, share = false } = {}) {
  return { who: share ? 'share' : clientView ? 'client' : 'coach', person: isCouple(doc) ? personView(doc) : 'all', couple: isCouple(doc) };
}
export const SHARE = { who: 'share', person: 'all', couple: false };
const audKey = a => `${a.who}:${a.person}:${a.couple ? 1 : 0}`;

// Whose private row it is: its owner; a Joint row marked private is this client's.
const privOwner = (r, mode) => (ownerOf(r, mode) === 'Partner' ? 'Partner' : EXTRA_IDS.includes(ownerOf(r, mode)) ? ownerOf(r, mode) : 'Me'); // batch 49: any adult's
// Can this audience see a row (or its notes) marked `seen`?
function sees(seen, r, aud, mode) {
  if (seen === 'Everyone') return true;
  if (aud.who === 'share') return false;
  if (seen === 'Coach only') return aud.who === 'coach';
  // Me and my coach: never in the other partner's view; in the household view only the coach sees it by name.
  if (!aud.couple) return true;
  if (aud.person === 'all') return aud.who === 'coach';
  return aud.person === privOwner(r, mode);
}
export const rowHidden = (r, aud, mode = null) => !sees(seenOf(r), r, aud, mode);
// In one partner's view (batch 49: one adult's, in a household of any size), a row of another adult's that is not for everyone is left out altogether, not folded:
// a folded line there would still carry its amount into the household lines (the cash layers, the charts), and that
// partner's own numbers never counted it. A Joint row is never left out (it counts at half in each person's view).
export const rowLeftOut = (r, aud, mode = null) => aud.who !== 'share' && aud.couple && (['Me', 'Partner'].includes(aud.person) || EXTRA_IDS.includes(aud.person))
  && rowHidden(r, aud, mode) && ownerOf(r, mode) !== 'Joint' && ownerOf(r, mode) !== aud.person;
export const notesHidden = (r, aud, mode = null) => !sees(notesSeenOf(r), r, aud, mode);

// What says what a row is, beyond its name and notes: taken off a folded row (nothing the math reads).
const IDENTIFYING = ['institution', 'institutionId', 'last4', 'equity', 'what', 'coveredBy', 'website', 'whose', 'serves']; // whose value a Budget line is and what it serves can say what it is; need or want stays, so those totals match the coach's
// An opaque key for an institution (a short hash of its id): equal for rows at one bank, and it names no bank.
export const bankKeyOf = id => `bank${[...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)}`;
// Batch 45 (QUESTIONS 353): a private platform row shows its net only. A 20% fee and a 7-day hold say which platform it
// is to someone who knows, so a folded row carries the payout after the fee and chargebacks as its amount, with no fee
// and no chargebacks (the same net, so the same tax and every total). The hold stays in the math on the coach's own
// screens' folded views (the calendar lands each payout as late as before; nothing on screen says how late) and is left
// out of anything shared (a file), where the payout lands on its payout dates.
function foldRecord(r, ref, { share = false } = {}) {
  const values = { ...r.values };
  const bank = values.institutionId ?? null;
  for (const k of IDENTIFYING) delete values[k];
  if (bank) values.bankKey = bankKeyOf(bank); // batch 44: the fire drill still knows which rows share a bank, not which bank
  let amount = r.amount, per = r.per;
  if (r.type === 'Platform' || values.platform) {
    const p = platformOf(r, ref || {});
    if (p.net != null) { amount = Math.round(p.net * 100) / 100; per = 'month'; }
    values.feePct = 0; values.chargebacks = null; values.payFrequency = p.payout;
    values.holdDays = share ? 0 : p.holdDays;
    values.platform = null;
  }
  return { ...r, amount, per, name: neutralName(r), notes: null, privateNote: null, values, folded: seenOf(r) }; // folded: the mark it was folded for
}

// The household as this audience sees it. The same object when nothing changes (the coach, nothing marked).
// Records are folded (left out only in the other partner's view); for a share the coach's notes (parking lot, session notes) and the history of
// folded rows go too, and imported transactions (bank descriptions) stay home.
export function foldDoc(doc, aud, ref = null) {
  if (!doc?.records) return doc;
  const mode = modeOf(doc.profile);
  const coach = aud.who === 'coach';
  let changed = false, folded = new Set();
  const kept = doc.records.filter(r => !rowLeftOut(r, aud, mode));
  if (kept.length !== doc.records.length) changed = true;
  const records = kept.map(r => {
    if (rowHidden(r, aud, mode)) { changed = true; folded.add(r.id); return foldRecord(r, ref, { share: aud.who === 'share' }); }
    const dropNotes = r.notes && notesHidden(r, aud, mode), dropCoach = !coach && r.privateNote;
    if (!dropNotes && !dropCoach) return r;
    changed = true;
    return { ...r, notes: dropNotes ? null : r.notes, privateNote: coach ? r.privateNote : null };
  });
  if (aud.who !== 'share') {
    let out = changed ? { ...doc, records } : doc;
    // the money sins read is the client's own: in the coach's screens and a partner's view only when the client turned it on
    // (Part 2: a partner's own read, 'sinsPartner', is theirs in their own view; each read follows its own switch)
    const own = aud.who !== 'client' ? null : !aud.couple || aud.person === 'Me' ? 'sins' : aud.person === 'Partner' ? 'sinsPartner' : null, start = out.settings?.start, kept = lensesForOthers(start, own);
    if (kept !== start) out = { ...out, settings: { ...out.settings, start: kept } };
    // the hard-moment tools (js/hard.js): the person's own; a coach sees one only when the person turned that on
    const hard = hardForAudience(out.settings, aud);
    if (hard !== out.settings) out = { ...out, settings: hard };
    return controlSeen(aud) ? out : withoutControl(out);
  }
  const { privateNotes, feedback, timer, ...session } = doc.session || {};
  const spending = { ...(doc.spending || {}) }; delete spending.transactions;
  const settings = { ...(doc.settings || {}) }; delete settings.csvRules; delete settings.merchantRules;
  if (settings.recalc?.audit) settings.recalc = { ...settings.recalc, audit: null }; // the opt-in audit that looks back is the person's own
  if (settings.start?.lenses) settings.start = { ...settings.start, lenses: sharedLenses(settings.start.lenses) }; // a quiz result marked Me only (the default) stays home
  if (settings.exercises) settings.exercises = sharedExercises(settings.exercises); // an exercise answer marked Me only (the letter from your calm self) stays home
  delete settings.hard; // the hard-moment tools never leave in anything shared (js/hard.js)
  // Batch 55: a snapshot keeps a copy of every row, so a shared copy folds those too (a private row by its neutral name).
  const snapshots = (doc.snapshots || []).map(sn => (sn.records ? { ...sn, records: sn.records.filter(r => !rowLeftOut(r, aud, mode)).map(r => (rowHidden(r, aud, mode) ? foldRecord(r, ref, { share: true }) : { ...r, notes: notesHidden(r, aud, mode) ? null : r.notes, privateNote: null })) } : sn));
  return withoutControl({ ...doc, records, session, spending, settings, parking: [], sharedCopy: true, snapshots,
    history: (doc.history || []).filter(e => !folded.has(e.id) && !['privateNote', 'notes', 'exercises'].includes(e.field)) });
}

// Batch 55: the money-control map (js/math/control.js) is this client's alone, so private by design. Who sees it: the
// coach (in every view but the partner's), and in Client view only the client it belongs to (this client's own view,
// or a household of one). Never a partner's view, the household view in Client view, or anything shared.
export const controlSeen = aud => (aud.who === 'coach' ? ['all', 'Me'].includes(aud.person) : aud.who === 'client' ? !aud.couple || aud.person === 'Me' : false); // batch 49: any other adult's view is a partner's view here
const stripControl = r => (r?.values && CONTROL_KEYS.some(k => k in r.values) ? { ...r, values: Object.fromEntries(Object.entries(r.values).filter(([k]) => !CONTROL_KEYS.includes(k))) } : r);
const controlEntry = e => CONTROL_KEYS.includes(e.field) || (e.part === 'program' && /^control\b/.test(e.field ?? ''));
// The household with the map taken out: every control tap on every row, program.control, the change log's control
// entries (and the taps inside a removed row the log keeps) and the snapshots' copies. controlHidden tells the shell
// the screen does not exist here (no sub-tab, no Find result, the route lands on Assets).
function withoutControl(doc) {
  const { control, ...program } = doc.program || {};
  return { ...doc, controlHidden: true, records: doc.records.map(stripControl), program,
    history: (doc.history || []).filter(e => !controlEntry(e)).map(e => (e.was ? { ...e, was: stripControl(e.was) } : e)),
    snapshots: (doc.snapshots || []).map(s => (s.records ? { ...s, records: s.records.map(stripControl) } : s)) };
}

// Memo: one folded doc per household revision and audience, so screens and caches see one stable object.
const MEMO = new WeakMap();
export function foldFor(doc, aud, ref = null) {
  if (!doc) return doc;
  let m = MEMO.get(doc);
  if (!m || m.rev !== doc._rev || m.n !== doc.records?.length) { m = { rev: doc._rev, n: doc.records?.length, by: new Map() }; MEMO.set(doc, m); }
  const k = audKey(aud);
  if (!m.by.has(k)) m.by.set(k, foldDoc(doc, aud, ref));
  return m.by.get(k);
}
export const shareDoc = (doc, ref = null) => foldFor(doc, SHARE, ref);

// A shared copy of the backup: folded, with an id of its own, so opening it never writes over the real client.
export function sharedBackup(doc, ref = null) {
  const d = foldDoc(doc, SHARE, ref);
  return { ...d, id: `${doc.id}-shared`, sharedCopy: true };
}

// A line of its own for a row (a calendar chip, a month-end line, a payoff row, an Overview row) shows for every row
// the viewer may see, and for a private row only by its neutral name; a coach-only row has no line of its own in Client
// view at all (its amount stays in every total). ids: record ids on the line.
export const ownLineHidden = (doc, id) => { const r = id && doc?.records?.find(x => x.id === id); return !!r && r.folded === 'Coach only'; };
// How many rows of a list this audience does not see (they still count in its totals).
export const hiddenCount = recs => recs.filter(r => r.folded).length;
// Batch 45 (QUESTIONS 356): what a count says in Client view: a coach-only row has no line of its own, so it is left out
// of a list's row count and a Budget category's line count too (its amount stays in every total).
export const countable = recs => recs.filter(r => r.folded !== 'Coach only');
export const PRIVATE_LINE = 'Includes amounts kept private';
// Batch 51 (QUESTIONS 378): what a Budget category says about its lines: the lines this audience sees, else (when its
// only lines are coach-only, in Client view) that it holds amounts kept private, else its unused starter lines.
export function categoryLinesWords(lines = [], faded = 0) {
  const n = countable(lines).length;
  if (n) return `${n} ${n === 1 ? 'line' : 'lines'}`;
  if (lines.some(l => l.folded === 'Coach only')) return PRIVATE_LINE;
  return faded ? `${faded} starter lines, none used yet` : 'No lines: the amount alone counts';
}

// A store that reads the household as an audience sees it and writes to the real one. Every read (doc, get, find)
// goes through the fold; every write (update, add, setDoc, undo ...) goes to the real store, and the next read folds
// the new revision. With nothing to fold it is the real store itself.
const READS = new Set(['get', 'find', 'getIn', 'openNotes', 'lastSnapshot', 'historyOf', 'valueAt', 'linked', 'constructor']);
export function viewStore(store, aud, ref = null) {
  const doc = store._tx ? foldDoc(store.doc, aud, ref) : foldFor(store.doc, aud, ref); // inside a change, never a stale fold
  if (doc === store.doc) return store;
  const v = Object.create(store, { doc: { value: doc, enumerable: true } });
  for (let p = Object.getPrototypeOf(store); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
    for (const k of Object.getOwnPropertyNames(p)) {
      if (READS.has(k) || k in v && Object.prototype.hasOwnProperty.call(v, k)) continue;
      const d = Object.getOwnPropertyDescriptor(p, k);
      if (typeof d.value === 'function') Object.defineProperty(v, k, { value: (...a) => store[k](...a) });
    }
  }
  return v;
}

// Run "Finish everything partly built", Part 12 (Share by email, Nov 26 2026): one email draft for one person. The
// items come from the shared view (shareCtx: private rows already folded into neutral words), and this is the same
// rule for anything shared: only an item for everyone may leave (rowHidden with SHARE), and of those only the ones
// picked for this person go in. Nothing is sent: the draft is text and a mailto: link for the person's own mail app.
export const shareSees = seen => sees(SEEN.includes(seen) ? seen : 'Everyone', null, SHARE, null);
export function emailDraft(items, picks, opts = {}) {
  return hhDraft({ ...opts, items: (items || []).filter(it => it && shareSees(it.seen) && hhCanLeave(it.seen)), picks });
}
