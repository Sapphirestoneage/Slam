// SPDX-License-Identifier: AGPL-3.0-only
// The one plan object, saved on every change: in this browser right away, and to the account (if signed in) a second
// later. Screens read it with get() and change it with change(fn). Nothing else holds plan data.

const KEY = 'slam_plan_v1';
const blank = () => ({ v: 1, a: {}, st: {}, debts: [], accounts: [], done: {}, log: [], started: null });
let plan = blank(), cloudSave = null, timer = null, own = null;
// Undo and redo: snapshots of the plan before each change (the last 50). said(label) shows a toast for a named change.
const past = [], future = [];
let said = () => {}, afterHistory = () => {};
export const onSaid = fn => { said = fn; };
export const onHistory = fn => { afterHistory = fn; };
export const canUndo = () => past.length > 0 && !own;
export const canRedo = () => future.length > 0 && !own;
export function undo() { if (!canUndo()) return; future.push(JSON.stringify(plan)); plan = JSON.parse(past.pop()); persist(true); afterHistory('Undone'); }
export function redo() { if (!canRedo()) return; past.push(JSON.stringify(plan)); plan = JSON.parse(future.pop()); persist(true); afterHistory('Redone'); }
const listeners = new Set();

export function load(storage = globalThis.localStorage) {
  try { const raw = storage?.getItem(KEY); if (raw) plan = { ...blank(), ...JSON.parse(raw) }; } catch { plan = blank(); }
  return plan;
}

export const get = () => plan;
export const onChange = fn => listeners.add(fn);
export const useCloud = fn => { cloudSave = fn; };

export function replace(next, { cloud = false } = {}) {
  plan = { ...blank(), ...next };
  persist(cloud);
}

export function change(fn, label = null) {
  if (own) return; // looking at a client's plan: read only
  past.push(JSON.stringify(plan)); if (past.length > 50) past.shift(); future.length = 0;
  fn(plan);
  plan.at = new Date().toISOString();
  persist(true);
  if (label) said(label);
}

function persist(cloud) {
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(plan)); } catch { /* private mode: the plan still works this visit */ }
  listeners.forEach(fn => fn(plan));
  if (cloud && cloudSave) { clearTimeout(timer); timer = setTimeout(() => cloudSave(plan), 800); }
}

// A coach looks at a client's plan without touching their own.
export function peek(data) { own = own ?? plan; plan = { ...blank(), ...data }; }
export function unpeek() { if (own) { plan = own; own = null; } }
export const peeking = () => !!own;

export function reset() { change(p => { for (const k of Object.keys(p)) delete p[k]; Object.assign(p, blank()); }, 'Started over'); }

// Answers. status: guess (a tapped chip), close (typed), exact (typed and checked against a statement).
export function answer(key, value, status) {
  change(p => {
    const m = /^(debts|accounts):(.+):(\w+)$/.exec(key);
    if (m) { const d = (p[m[1]] || []).find(x => x.id === m[2]); if (d) { d[m[3]] = value; d.st = { ...(d.st || {}), [m[3]]: status }; } return; }
    p.a[key] = value;
    if (status) p.st[key] = status;
  });
}

export function statusOf(key) {
  const m = /^(debts|accounts):(.+):(\w+)$/.exec(key);
  if (m) return (plan[m[1]] || []).find(x => x.id === m[2])?.st?.[m[3]] ?? null;
  return plan.st[key] ?? null;
}

export function valueOf(key) {
  const m = /^(debts|accounts):(.+):(\w+)$/.exec(key);
  if (m) return (plan[m[1]] || []).find(x => x.id === m[2])?.[m[3]];
  return plan.a[key];
}
