// SPDX-License-Identifier: AGPL-3.0-only
// One record type for every money item (R115), dated history on every change (R123),
// undo and redo over every change (R086), snapshots (R083, R085, R167), export and import.
// Pure: no DOM, no storage. js/storage.js saves it; the screens read it.

import { moveFieldIds, FIELDS_VERSION } from './fields-map.js';
import { migrateInstitutions } from './institutions.js';
export const SCHEMA_VERSION = 1;
export const APP_ID = 'SLAM';

// R053. 'Not sure' shows as Guess once the app fills a typical value (R055).
export const STATUSES = ['Know it', 'Roughly', 'Not sure', 'Will email', 'Not now', 'Not for me', 'Computed'];
const DONE = new Set(['Know it', 'Roughly', 'Not sure', 'Not for me', 'Computed']); // R054, R055, R058
// One sureness system (polish pass item 1): every number shows Know it, Rough or Missing on its face. Display only:
// the stored statuses stay as they are. Rough holds Roughly and Not sure (shown as Guess, a typical value is used);
// Missing holds Not now and Will email (shown as I'll find it later), and any blank number. Not for me is its own hide action.
export const SURE = { 'Know it': ['Know it'], Rough: ['Roughly', 'Not sure'], Missing: ['Not now', 'Will email'] };
export function sureOf(status, hasValue = true) {
  if (status === 'Not for me') return 'Not for me';
  if (SURE.Rough.includes(status)) return 'Rough';
  if (SURE.Missing.includes(status)) return 'Missing';
  return hasValue ? 'Know it' : 'Missing';
}
export const PERIODS = ['paycheck', 'week', '2 weeks', 'twice a month', 'month', 'quarter', 'year'];
export const SOURCES = ['manual', 'statement', 'bank', 'spreadsheet', 'intake', 'tool', 'coach']; // R116, R118; spreadsheet: brought back from Open the books; intake: the pre-session form
// Where a number came from, in the user's words.
export const SOURCE_WORDS = { manual: 'Typed in', tool: 'From a tool', coach: 'From your coach', statement: 'From a statement', bank: 'From the bank', spreadsheet: 'From your spreadsheet', intake: 'From the intake form', holdings: 'From the holdings' };

const UNDO_LIMIT = 200;
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
let counter = 0;
export const makeId = () => `r${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// A blank record. Every box starts empty, never 0 (R024).
export function blankRecord(kind, type = null) {
  return {
    id: null, kind, type,
    name: null, amount: null, per: 'month', owner: null,
    status: null, fieldStatus: {},
    paidWith: null, linkedTo: null, source: 'manual',
    covers: null, // { datePaid: 'YYYY-MM-DD', months: n } when paid in advance (R119)
    values: {},   // type-specific numbers: balance, apr, payment, value ...
    notes: null, privateNote: null, stress: null,
    createdAt: null, updatedAt: null,
  };
}

export function newHousehold({ name = null, now = new Date().toISOString(), id = makeId() } = {}) {
  return {
    app: APP_ID, schema: SCHEMA_VERSION, id,
    client: { name, couple: false },
    profile: {},
    assumptions: {}, // blank: defaults come from Reference data (R025)
    settings: { timeView: '$', phase4: true }, // R154, remembered per client; batch 21: Phase 4 previews (Life Transitions) on for a new household in this build
    records: [], history: [], snapshots: [], parking: [],
    spending: {}, // budget passes by month, calendar marks, start balance (build phase 6)
    session: {},  // session count, agenda, notes, one-pager (build phases 8 to 10)
    program: {},  // the 12-session program: the coach's checklist ticks, the hole each session pulled, the game plan (Phase 3)
    scorecard: {}, // the coach's ratings, reasons, efforts, typed payoffs, chosen holes, the next chapter (Phase 3, batch 2)
    createdAt: now, updatedAt: now, lastBackupAt: null, fieldsVersion: FIELDS_VERSION,
  };
}

// Status of one field: its own, else the row's (R059), else Know it once typed (R052).
export function statusOf(record, field) {
  const own = record.fieldStatus?.[field];
  if (own) return own;
  if (record.status) return record.status;
  const v = field in record ? record[field] : record.values?.[field];
  return v === null || v === undefined || v === '' ? null : 'Know it';
}
export const countsAsDone = status => DONE.has(status);

const isRecordField = f => ['name', 'amount', 'per', 'owner', 'status', 'paidWith', 'linkedTo', 'source',
  'covers', 'notes', 'privateNote', 'stress', 'type'].includes(f);

export class Store {
  constructor(doc, { now = () => new Date().toISOString(), id = makeId } = {}) {
    this.doc = doc;
    this.now = now;
    this.makeId = id;
    this.undoStack = [];
    this.redoStack = [];
    this.listeners = new Set();
    this._tx = null;
    this.source = null;
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _emit(change) { for (const fn of this.listeners) fn(change, this); }

  get records() { return this.doc.records; }
  get(id) { return this.doc.records.find(r => r.id === id) || null; }
  find(pred) { return this.doc.records.filter(pred); }

  // Every change runs inside one transaction: one undo step, one save, one history batch.
  transaction(label, fn) {
    if (this._tx) return fn();
    const before = this._state();
    const logged = this.doc.history?.length ?? 0;
    this._tx = { label, at: this.now() };
    let result;
    try { result = fn(); }
    finally { this._tx = null; }
    const after = this._state();
    // Batch 33 (QUESTIONS 287): a read-only view (Living together's Both preview) puts the change back, history too.
    if (this.readOnly && JSON.stringify(before) !== JSON.stringify(after) && this.readOnly(before, after)) {
      const timeView = this.doc.settings?.timeView;
      Object.assign(this.doc, clone(before));
      if (timeView !== undefined) this.doc.settings.timeView = timeView;
      if (this.doc.history) this.doc.history.length = logged;
      this._emit({ type: 'readonly', label });
      return result;
    }
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      this.doc.updatedAt = this.now();
      this.doc._rev = (this.doc._rev || 0) + 1; // a change counter for caches (not history)
      this.undoStack.push({ label, before, after });
      if (this.undoStack.length > UNDO_LIMIT) this.undoStack.shift();
      this.redoStack = [];
      this._emit({ type: 'change', label });
    }
    return result;
  }

  // Settings that change the numbers (debt order, cash layers, today's or future dollars ...) save and undo like the
  // rest; the $ / Hours / FI days view is a screen preference and stays out of undo.
  _state() {
    const { timeView, ...settings } = this.doc.settings || {};
    return clone({ records: this.doc.records, parking: this.doc.parking, profile: this.doc.profile,
      assumptions: this.doc.assumptions, client: this.doc.client, spending: this.doc.spending, session: this.doc.session, program: this.doc.program, scorecard: this.doc.scorecard, settings });
  }
  // store.source, while set, marks every history entry with where the change came from (the spreadsheet import).
  // who (F6): Coach, or Client when Client view is on (the client at the keyboard); every entry carries it.
  _log(entry) { this.doc.history.push({ at: this._tx?.at || this.now(), ...entry, who: this.who ?? 'Coach', ...(this.source ? { source: this.source } : {}) }); }

  // after: put the new row right below that one (Enter in a row, R168).
  add(kind, fields = {}, { type = fields.type ?? null, after = null } = {}) {
    return this.transaction(`Add ${kind}`, () => {
      const r = blankRecord(kind, type);
      const { values = {}, ...top } = fields;
      Object.assign(r, clone(top), { values: { ...clone(values) } });
      r.id = this.makeId();
      r.createdAt = r.updatedAt = this.now();
      const at = after ? this.doc.records.findIndex(x => x.id === after) : -1;
      if (at >= 0) this.doc.records.splice(at + 1, 0, r); else this.doc.records.push(r);
      this._log({ op: 'add', id: r.id, kind });
      for (const [f, v] of Object.entries({ ...top, ...values })) if (v !== null && v !== undefined) this._log({ op: 'set', id: r.id, field: f, from: null, to: clone(v) });
      return r;
    });
  }

  // Set one or more fields. Old values stay in history with their date (R123).
  update(id, patch) {
    return this.transaction('Edit', () => {
      const r = this.get(id);
      if (!r) throw new Error(`No record ${id}`);
      let moved = false;
      for (const [field, value] of Object.entries(patch)) {
        const top = isRecordField(field);
        const from = top ? r[field] : r.values[field];
        if (JSON.stringify(from) === JSON.stringify(value)) continue;
        if (top) r[field] = clone(value); else r.values[field] = clone(value);
        this._log({ op: 'set', id, field, from: clone(from ?? null), to: clone(value ?? null) });
        moved = true;
      }
      // The same value again is no change: a box sends it a second time when the list is redrawn, and that made an undo
      // step with nothing in it, which Undo took back in place of the real one (sitting 4, major 18).
      if (moved) r.updatedAt = this.now();
      return r;
    });
  }

  setFieldStatus(id, field, status) {
    if (status !== null && !STATUSES.includes(status)) throw new Error(`Unknown status ${status}`);
    return this.transaction('Set status', () => {
      const r = this.get(id);
      const from = r.fieldStatus[field] ?? null;
      if (status === null) delete r.fieldStatus[field]; else r.fieldStatus[field] = status;
      this._log({ op: 'status', id, field, from, to: status });
    });
  }

  // R114: one status for many rows.
  setStatus(ids, status) {
    if (status !== null && !STATUSES.includes(status)) throw new Error(`Unknown status ${status}`);
    return this.transaction(`Set status: ${status}`, () => {
      for (const id of [].concat(ids)) this.update(id, { status });
    });
  }

  duplicate(ids) {
    return this.transaction('Duplicate', () => [].concat(ids).map(id => {
      const src = this.get(id);
      const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = clone(src);
      return this.add(src.kind, { ...rest, name: src.name ? `${src.name} (copy)` : null });
    }));
  }

  // R080: removed, with an undo toast. withLinked also removes what it links to (R087).
  remove(ids, { withLinked = false } = {}) {
    const list = [].concat(ids);
    return this.transaction(list.length > 1 ? `Deleted ${list.length}` : 'Deleted', () => {
      const gone = new Set(list);
      if (withLinked) for (const id of list) { const r = this.get(id); if (r?.linkedTo) gone.add(r.linkedTo); }
      for (const id of gone) {
        const r = this.get(id);
        if (!r) continue;
        this._log({ op: 'remove', id, kind: r.kind, was: clone(r) });
      }
      this.doc.records = this.doc.records.filter(r => !gone.has(r.id));
      // Anything that pointed at a removed record now points nowhere.
      for (const r of this.doc.records) {
        if (gone.has(r.linkedTo)) this.update(r.id, { linkedTo: null });
        if (gone.has(r.paidWith)) this.update(r.id, { paidWith: null });
      }
      return gone.size;
    });
  }

  // Records linked to this one in either direction (car loan and car, R047).
  linked(id) {
    const r = this.get(id);
    return this.doc.records.filter(x => x.id !== id && (x.linkedTo === id || r?.linkedTo === x.id));
  }

  // R081: every box blank, status cleared, row kept.
  reset(ids) {
    const list = [].concat(ids);
    return this.transaction(list.length > 1 ? `Reset ${list.length}` : 'Reset', () => {
      for (const id of list) {
        const r = this.get(id);
        const blank = blankRecord(r.kind, r.type);
        const patch = {};
        for (const f of ['name', 'amount', 'owner', 'status', 'paidWith', 'covers', 'notes', 'stress']) patch[f] = blank[f];
        patch.per = blank.per;
        for (const f of Object.keys(r.values)) patch[f] = null;
        this.update(id, patch);
        r.fieldStatus = {};
        r.values = {};
      }
    });
  }

  // R082: a whole section, by kind (and type).
  resetSection(pred) {
    const ids = this.find(pred).map(r => r.id);
    return this.transaction('Cleared section', () => this.remove(ids));
  }

  setDoc(part, patch) { // profile, assumptions, client, settings, spending, session, program
    this.doc[part] ??= {};
    return this.transaction(`Edit ${part}`, () => {
      for (const [k, v] of Object.entries(patch)) {
        const from = this.doc[part][k];
        if (JSON.stringify(from) === JSON.stringify(v)) continue;
        this.doc[part][k] = clone(v);
        if (part !== 'settings') this._log({ op: 'set', part, field: k, from: clone(from ?? null), to: clone(v ?? null) });
      }
    });
  }

  // One value deep inside spending or session, e.g. setIn('spending', ['months', '2026-11', 'lines', id, 'actual'], 412).
  setIn(part, path, value, label = 'Edit') {
    return this.transaction(label, () => {
      this.doc[part] ??= {};
      let o = this.doc[part];
      for (const k of path.slice(0, -1)) o = (o[k] ??= {});
      const k = path[path.length - 1];
      const from = o[k];
      if (JSON.stringify(from) === JSON.stringify(value)) return;
      if (value === undefined) delete o[k]; else o[k] = clone(value);
      this._log({ op: 'set', part, field: path.join('.'), from: clone(from ?? null), to: clone(value ?? null) });
    });
  }
  getIn(part, path) {
    let o = this.doc[part];
    for (const k of path) { if (o == null) return undefined; o = o[k]; }
    return o;
  }

  // Parking lot (R051): a quick note, later filed to a field.
  addNote(text) {
    return this.transaction('Note', () => {
      const n = { id: this.makeId(), text, at: this.now(), filedTo: null };
      this.doc.parking.push(n);
      return n;
    });
  }
  fileNote(noteId, fieldRef) {
    return this.transaction('Filed note', () => { this.doc.parking.find(n => n.id === noteId).filedTo = fieldRef; });
  }
  // Batch 7, item 9: a note can be resolved without a field (doneAt), or by the homework made from it (doneAs).
  // A note without doneAt is open, which is what every note meant before.
  resolveNote(noteId, on = true, { as = null } = {}) {
    return this.transaction(on ? 'Resolved note' : 'Reopened note', () => {
      const n = this.doc.parking.find(x => x.id === noteId);
      if (!n) return;
      if (on) { n.doneAt = this.now(); if (as) n.doneAs = as; } else { delete n.doneAt; delete n.doneAs; }
    });
  }
  // Open notes: not filed and not resolved.
  openNotes() { return (this.doc.parking || []).filter(n => !n.filedTo && !n.doneAt); }
  // A row nothing was ever typed in goes away on its own, and is no undo step of its own: Undo then takes back the last
  // real change (the amount typed before Enter opened this row). It is taken out of every kept step where it looks the
  // way it does now, and a step with nothing left in it goes too. A row that once held a value keeps that step.
  discard(id) {
    const r = this.get(id);
    if (!r) return false;
    const face = q => { const { updatedAt, ...rest } = q; return JSON.stringify(rest); }, same = face(r), top = this.undoStack.at(-1);
    this.remove([id]);
    if (this.undoStack.at(-1) !== top) this.undoStack.pop();
    const without = state => ({ ...state, records: state.records.filter(q => q.id !== id || face(q) !== same) });
    const steps = this.undoStack.map(s => ({ ...s, before: without(s.before), after: without(s.after) }));
    if (steps.length) steps.at(-1).after = this._state();
    this.undoStack = steps.filter(s => JSON.stringify(s.before) !== JSON.stringify(s.after));
    return true;
  }
  removeNote(noteId) {
    return this.transaction('Deleted', () => { this.doc.parking = this.doc.parking.filter(n => n.id !== noteId); });
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }

  undo() { return this._travel(this.undoStack, this.redoStack, 'before', 'undo'); }
  redo() { return this._travel(this.redoStack, this.undoStack, 'after', 'redo'); }
  _travel(from, to, side, op) {
    const step = from.pop();
    if (!step) return null;
    const current = this._state();
    this._restore(step[side], op, current);
    to.push(step);
    this.doc.updatedAt = this.now();
    this.doc._rev = (this.doc._rev || 0) + 1;
    this._emit({ type: op, label: step.label });
    return step.label;
  }
  _restore(state, op, current) {
    // History keeps the undo too: what each value went back to, and when.
    const byId = new Map(current.records.map(r => [r.id, r]));
    const at = this.now();
    for (const r of state.records) {
      const was = byId.get(r.id);
      if (!was) { this.doc.history.push({ at, op: `${op}:add`, id: r.id, kind: r.kind }); continue; }
      for (const f of new Set([...Object.keys(r.values), ...Object.keys(was.values)])) {
        if (JSON.stringify(r.values[f]) !== JSON.stringify(was.values[f])) this.doc.history.push({ at, op: `${op}:set`, id: r.id, field: f, from: was.values[f] ?? null, to: r.values[f] ?? null });
      }
      for (const f of ['name', 'amount', 'per', 'status', 'owner', 'paidWith', 'linkedTo']) {
        if (JSON.stringify(r[f]) !== JSON.stringify(was[f])) this.doc.history.push({ at, op: `${op}:set`, id: r.id, field: f, from: was[f] ?? null, to: r[f] ?? null });
      }
      byId.delete(r.id);
    }
    for (const id of byId.keys()) this.doc.history.push({ at, op: `${op}:remove`, id });
    const view = this.doc.settings?.timeView;
    Object.assign(this.doc, clone(state));
    if (state.settings && view !== undefined) this.doc.settings.timeView = view;
  }

  // Dated history of one field, oldest first.
  historyOf(id, field) {
    return this.doc.history.filter(h => h.id === id && h.field === field && (h.op === 'set' || h.op.endsWith(':set')))
      .map(h => ({ at: h.at, from: h.from, to: h.to }));
  }

  // Value of a field on a date, from history (null if it did not exist yet).
  valueAt(id, field, isoDate) {
    let v = null;
    for (const h of this.historyOf(id, field)) if (h.at <= isoDate) v = h.to;
    return v;
  }

  // Snapshots freeze the records (and any numbers worked out from them) for later comparison. extra marks one
  // (day0: true on the Day 0 snapshot, the session it ended).
  snapshot(label, metrics = null, extra = {}) {
    const s = { id: this.makeId(), at: this.now(), label, records: clone(this.doc.records),
      profile: clone(this.doc.profile), assumptions: clone(this.doc.assumptions), metrics: clone(metrics), ...clone(extra) };
    this.doc.snapshots.push(s);
    this._emit({ type: 'snapshot', label });
    return s;
  }
  lastSnapshot() { return this.doc.snapshots[this.doc.snapshots.length - 1] || null; }
}

// R167: the difference under key numbers. No snapshot, or either side missing: nothing.
export function changeSince(current, snapshot, key) {
  const then = snapshot?.metrics?.[key];
  const now = current?.[key];
  if (then === null || then === undefined || now === null || now === undefined) return null;
  const diff = now - then;
  return { diff, direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same', since: snapshot.at };
}

// Versioned export file.
export function exportFile(doc, now = new Date().toISOString()) {
  return { app: APP_ID, format: SCHEMA_VERSION, exportedAt: now, household: clone(doc) };
}

export function importFile(file) {
  const data = typeof file === 'string' ? JSON.parse(file) : file;
  if (!data || data.app !== APP_ID || !data.household) throw new Error('This is not a SLAM backup file.');
  if (data.format > SCHEMA_VERSION) throw new Error('This backup was made by a newer SLAM. Update first.');
  return migrate(clone(data.household));
}

export function migrate(doc) {
  // Version 1 is the first shape; later versions add steps here, oldest first.
  for (const k of ['records', 'history', 'snapshots', 'parking']) doc[k] ??= [];
  for (const k of ['profile', 'assumptions', 'settings', 'client', 'spending', 'session', 'program', 'scorecard']) doc[k] ??= {};
  moveFieldIds(doc); // field IDs renumbered when fields.json was rebuilt from the spec (js/fields-map.js)
  migrateInstitutions(doc); // batch 6: typed institution names become rows on the Institutions list (deduped), pointed at by id
  // Batch 55 (QUESTIONS 400): the account type "Savings or HYSA" split into Savings and High-yield savings (often
  // online). Every older row becomes Savings, so no number moves; a coach picks the second type by a tap.
  for (const r of doc.records) if (r.kind === 'account' && r.type === 'Savings or HYSA') r.type = 'Savings';
  // Batch 5 (Nov 6): "Splitting shared bills with N" (people besides you) became "Split N ways" (you included), so N + 1.
  if (doc.profile.splitWith != null && doc.profile.splitWays == null) doc.profile.splitWays = doc.profile.splitWith + 1;
  delete doc.profile.splitWith;
  // Batch 5 (Nov 6): the one "a shared bill is usually given as" became a per-bill choice (profile.sharedAs[group]). A
  // ticked bill with no choice keeps the old meaning (blank was the whole bill), and every box is written out so the
  // roommate defaults never move under a ticked file.
  if (doc.profile.shared) {
    doc.profile.sharedAs ??= {};
    for (const k of ['rent', 'utilities', 'internet', 'renters', 'groceries', 'household']) {
      doc.profile.shared[k] = doc.profile.shared[k] === true;
      if (doc.profile.shared[k] && !doc.profile.sharedAs[k]) doc.profile.sharedAs[k] = doc.profile.billsGivenAs ?? 'The whole bill';
    }
  }
  delete doc.profile.billsGivenAs;
  doc.schema = SCHEMA_VERSION;
  return doc;
}

// R085: snapshot first, then replace, so an import can be undone.
export function importInto(store, file) {
  const incoming = importFile(file);
  store.snapshot('Before import');
  store.transaction('Import', () => {
    for (const k of ['records', 'parking', 'profile', 'assumptions', 'client', 'spending', 'session', 'program', 'scorecard']) store.doc[k] = incoming[k] ?? {};
    // Format 11 (batch 5): the money feeling became Confidence; an older file's feelings become this client's Confidence per session.
    const fe = store.doc.session?.feelings; if (fe && !store.doc.session.confidence) { store.doc.session.confidence = Object.fromEntries(Object.entries(fe).filter(([, v]) => v != null).map(([n, v]) => [n, { at: null, Me: v }])); delete store.doc.session.feelings; }
    store.doc.history.push(...incoming.history.filter(h => !store.doc.history.some(x => x.at === h.at && x.id === h.id && x.field === h.field)));
    // The file's snapshots (Day 0, each session's end) come along; ones already here stay once.
    store.doc.snapshots.push(...(incoming.snapshots || []).filter(s => !store.doc.snapshots.some(x => x.id === s.id)));
    store.doc.snapshots.sort((a, b) => a.at.localeCompare(b.at));
  });
  return store.doc;
}

// R149: older than 7 days, or never.
export function backupDue(doc, now = new Date().toISOString()) {
  if (!doc.lastBackupAt) return { due: true, days: null };
  const days = Math.floor((Date.parse(now) - Date.parse(doc.lastBackupAt)) / 86400000);
  return { due: days > 7, days };
}
