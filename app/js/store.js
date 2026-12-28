// SPDX-License-Identifier: AGPL-3.0-only
// The one plan object, saved on every change: in this browser right away, and to the account (if signed in) a second
// later. Screens read it with get() and change it with change(fn). Nothing else holds plan data.
import { localDay } from './math/core/fmt.js?v=de841513';
import { settle as settleGuess } from './math/core/guess.js?v=de841513';
import { settleIncome } from './math/core/income.js?v=de841513';

// After every change: the main work state from the picks, and the part of a rough total no line accounts for.
const settle = p => settleGuess(settleIncome(p));

const KEY = 'slam_plan_v1';
const blank = () => ({ v: 1, a: {}, st: {}, debts: [], accounts: [], sources: [], done: {}, log: [], started: null });
let plan = blank(),
  cloudSave = null,
  timer = null,
  own = null;
// Undo and redo: snapshots of the plan before each change (the last 50). said(label) shows a toast for a named change.
const past = [],
  future = []; // each entry: { snap, label }
/** @type {(label?: string) => void} */
let said = () => {};
/** @type {(label?: string) => void} */
let afterHistory = () => {};
export const onSaid = fn => {
  said = fn;
};
export const onHistory = fn => {
  afterHistory = fn;
};
// A coach in a client's plan with a way to save it can undo their own edits there too (a history of its own).
const canEdit = () => !own || !!guest;
export const canUndo = () => past.length > 0 && canEdit();
export const canRedo = () => future.length > 0 && canEdit();
// After an undo or redo: a client's plan goes back to them, your own is kept here and in your account.
const restored = () => (guest ? sendGuest() : persist(true));
export function undo() {
  if (!canUndo()) return;
  const e = past.pop();
  future.push({ snap: JSON.stringify(plan), label: e.label });
  plan = JSON.parse(e.snap);
  restored();
  afterHistory(`Undone: ${e.label}`);
}
export function redo() {
  if (!canRedo()) return;
  const e = future.pop();
  past.push({ snap: JSON.stringify(plan), label: e.label });
  plan = JSON.parse(e.snap);
  restored();
  afterHistory(`Redone: ${e.label}`);
}
// What Undo and Redo would change, in words, for the buttons.
export const undoLabel = () => past[past.length - 1]?.label ?? null;
export const redoLabel = () => future[future.length - 1]?.label ?? null;
const listeners = new Set();

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    if (raw) plan = settle({ ...blank(), ...JSON.parse(raw) });
  } catch {
    plan = blank();
  }
  return plan;
}

export const get = () => plan;
export const onChange = fn => listeners.add(fn);
export const useCloud = fn => {
  cloudSave = fn;
};

export function replace(next, { cloud = false } = {}) {
  plan = settle({ ...blank(), ...next });
  persist(cloud);
}

export function change(fn, label = null, quiet = false, history = true) {
  if (own) return guest ? changeAsGuest(fn, label) : undefined; // looking at a client's plan: read only without a way to save
  const before = JSON.stringify(plan);
  if (history) past.push({ snap: before, label: label || 'last change' });
  if (past.length > 50) past.shift();
  if (history) future.length = 0;
  fn(plan);
  settle(plan); // the part of a rough total that no line accounts for yet
  plan.at = new Date().toISOString();
  if (me) plan.last = { by: me, what: label, at: plan.at }; // for the other person on the same file
  stamp(JSON.parse(before), localDay());
  persist(true);
  if (label && !quiet) said(label);
}

// For the audit: remember the day each answer and each balance last changed.
function stamp(was, day) {
  for (const k of Object.keys(plan.a ?? {}))
    if (JSON.stringify(plan.a[k]) !== JSON.stringify(was.a?.[k])) (plan.when ??= {})[k] = day;
  for (const list of ['debts', 'accounts'])
    for (const x of plan[list] ?? []) {
      const o = (was[list] ?? []).find(y => y.id === x.id);
      if (!o || o.bal !== x.bal) x.at = day;
    }
  // Every day an answer or a balance was given or changed is kept (plan.when keeps only the last day of each).
  const same = k => JSON.stringify(plan[k]) === JSON.stringify(was[k]);
  if (!['a', 'debts', 'accounts'].every(same) && !plan.days?.includes(day))
    plan.days = [...(plan.days ?? []), day].slice(-800);
}

function persist(cloud) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(plan));
  } catch {
    /* private mode: the plan still works this visit */
  }
  listeners.forEach(fn => fn(plan));
  if (cloud && cloudSave) {
    clearTimeout(timer);
    timer = setTimeout(() => cloudSave(plan), 800);
  }
}

// A coach looks at a client's plan without touching their own. With save (a shared plan in a session, or a file the
// coach started), the coach can change it too: each answer they enter is marked "filled in for you" until the person
// says it is right, the change carries who made it, and it is saved to that person's plan, never to this browser.
let guest = null, // { save(plan), by: the coach's name }
  me = null; // the name a change of mine carries (set once signed in)
export const setWho = name => {
  me = name;
};
let ownHistory = null; // your own undo history, put aside while you are in a client's plan
export function peek(data, save = null, by = 'Your coach') {
  if (!own) ownHistory = [past.splice(0), future.splice(0)];
  own = own ?? plan;
  plan = settle({ ...blank(), ...data });
  guest = save ? { save, by } : null;
}
export function unpeek() {
  if (own) {
    plan = own;
    own = guest = null;
    past.splice(0, past.length, ...(ownHistory?.[0] ?? []));
    future.splice(0, future.length, ...(ownHistory?.[1] ?? []));
    ownHistory = null;
  }
}
export const peeking = () => !!own;
// The keys that changed between two versions of a plan (answers by id, list lines as "debts:<id>").
function changedKeys(was, is) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
    out = Object.keys(is.a ?? {}).filter(k => !same(is.a[k], was.a?.[k]));
  for (const list of ['debts', 'accounts', 'sources', 'goals'])
    for (const x of is[list] ?? [])
      if (
        !same(
          x,
          (was[list] ?? []).find(y => y.id === x.id)
        )
      )
        out.push(`${list}:${x.id}`);
  return out;
}
function changeAsGuest(fn, label) {
  const was = JSON.parse(JSON.stringify(plan));
  past.push({ snap: JSON.stringify(was), label: label || 'last change' });
  if (past.length > 50) past.shift();
  future.length = 0;
  fn(plan);
  settle(plan);
  plan.at = new Date().toISOString();
  for (const k of changedKeys(was, plan)) (plan.filled ??= {})[k] = 'ask';
  plan.last = { by: guest.by, what: label, at: plan.at };
  sendGuest();
  if (label) said(label);
}
function sendGuest() {
  listeners.forEach(f => f(plan));
  clearTimeout(timer);
  timer = setTimeout(() => guest?.save(plan), 800);
}
// A change that came from the other person (a session on the same file): take it, and say who made it.
export function takeRemote(data) {
  if (own && !guest) return;
  plan = settle({ ...blank(), ...data });
  if (!own) {
    try {
      globalThis.localStorage?.setItem(KEY, JSON.stringify(plan));
    } catch {
      /* private mode */
    }
  }
  listeners.forEach(f => f(plan));
}

// Sign out and clear this device: the plan in this browser goes, its history too, and nothing is sent to the
// account (the plan saved there stays as it is).
export function clearDevice(storage = globalThis.localStorage) {
  clearTimeout(timer);
  past.length = future.length = 0;
  plan = blank();
  try {
    storage?.removeItem(KEY);
  } catch {
    /* storage blocked: there was nothing kept */
  }
  listeners.forEach(f => f(plan));
}

export function reset() {
  change(p => {
    for (const k of Object.keys(p)) delete p[k];
    Object.assign(p, blank());
  }, 'Started over');
}

// Answers. status: guess (a tapped chip), close (typed), exact (typed and checked against a statement).
export function answer(key, value, status, label = null) {
  change(
    p => {
      const m = /^(debts|accounts):(.+):(\w+)$/.exec(key);
      if (m) {
        const d = (p[m[1]] || []).find(x => x.id === m[2]);
        if (d) {
          d[m[3]] = value;
          d.st = { ...(d.st || {}), [m[3]]: status };
        }
        return;
      }
      p.a[key] = value;
      p.stop = key; // how far the person got: the last question answered (no value)
      if (status) p.st[key] = status;
      if (p.filled?.[key]) p.filled[key] = 'yes'; // their own answer now
      // How money feels is a measure over time: keep each answer with its date.
      if (key === 'feel') p.feels = [...(p.feels || []), { v: value, at: new Date().toISOString() }];
    },
    label,
    true
  );
}

export function statusOf(key) {
  const m = /^(debts|accounts):(.+):(\w+)$/.exec(key);
  if (m) return (plan[m[1]] || []).find(x => x.id === m[2])?.st?.[m[3]] ?? null;
  return plan.st[key] ?? null;
}

// Ctrl or Cmd with Z undoes, with Y (or Shift and Z) redoes, anywhere but inside a field being typed in.
export const keys = () =>
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || /** @type {any} */ (e.target).matches?.('input, textarea')) return;
    const k = e.key.toLowerCase();
    if (k !== 'y' && k !== 'z') return;
    e.preventDefault();
    if (k === 'z' && !e.shiftKey) undo();
    else redo();
  });
