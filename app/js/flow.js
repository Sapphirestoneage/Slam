// SPDX-License-Identifier: AGPL-3.0-only
// Turns data/questions.json and the plan into the list of screens to ask, in order. Pure: no screen code here.
// A question shows when its "if" holds. A question with "each": "debt" becomes one screen per debt.
import { DEBT_KINDS, PAYS_A_MONTH } from './math/rules.js';

const someone = v => Array.isArray(v) && v.some(x => !['none', 'pet'].includes(x));

export function holds(cond, p) {
  if (!cond) return true;
  const [key, op, arg] = cond;
  if (key === 'debts') return (p.debts || []).length > 0;
  const v = p.a[key];
  if (op === 'in') return arg.includes(v);
  if (op === 'notin') return !arg.includes(v);
  if (op === 'gt') return typeof v === 'number' && v > arg;
  if (op === 'someone') return someone(v);
  return true;
}

export const debtName = (p, d) => {
  const base = (DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).name.toLowerCase();
  const same = p.debts.filter(x => x.kind === d.kind);
  return same.length > 1 ? `${base} #${same.indexOf(d) + 1}` : base;
};

export function steps(p, data) {
  const out = [];
  for (const q of data.questions) {
    if (!holds(q.if, p)) continue;
    if (q.each === 'debt') {
      for (const d of p.debts) out.push({ key: `debt:${d.id}:${q.id}`, q, round: q.round, ask: q.ask.replace('{debt}', debtName(p, d)), debt: d });
    } else out.push({ key: q.id, q, round: q.round, ask: q.ask });
  }
  // keep each debt's three questions together
  const debtSteps = out.filter(s => s.debt), first = out.findIndex(s => s.debt);
  if (first >= 0) {
    const grouped = p.debts.flatMap(d => debtSteps.filter(s => s.debt === d));
    out.splice(first, debtSteps.length, ...grouped);
  }
  return out;
}

// Chips for an amount question, scaled to a paycheck when asked ("perPay").
export function chipsOf(step, p) {
  const k = step.q.scale === 'perPay' ? PAYS_A_MONTH[p.a.pay_every] ?? 1 : 1;
  return (step.q.chips || []).map(([v, label]) => [k === 1 ? v : Math.round(v / k / 50) * 50, label]);
}

// A step is answered when it has a value (or the player chose its skip).
export function answered(step, p) {
  if (step.q.type === 'debts') return Array.isArray(p.a.debt_kinds);
  const v = step.debt ? step.debt[step.q.id] : p.a[step.key];
  return v !== undefined && v !== null && !(Array.isArray(v) && !v.length) || (step.debt && step.debt.st?.[step.q.id] === 'skip');
}

export function nextOpen(p, data, afterKey = null) {
  const list = steps(p, data);
  const from = afterKey ? list.findIndex(s => s.key === afterKey) + 1 : 0;
  return list.slice(from).find(s => !answered(s, p)) ?? list.slice(0, from).find(s => !answered(s, p)) ?? null;
}

// Debt kinds picked: keep the debts of kinds still picked, add a debt for each new kind, drop the rest.
export function syncDebts(p, kinds, counts = {}) {
  const want = kinds.filter(k => k !== 'none');
  const keep = p.debts.filter(d => want.includes(d.kind));
  for (const k of want) {
    const n = Math.max(1, counts[k] ?? 1);
    while (keep.filter(d => d.kind === k).length < n) keep.push({ id: `${k}${Date.now().toString(36)}${keep.length}`, kind: k });
    const mine = keep.filter(d => d.kind === k);
    while (mine.length > n) keep.splice(keep.indexOf(mine.pop()), 1);
  }
  p.debts = keep;
  p.a.debt_kinds = kinds;
}

export function progress(p, data, key) {
  const rounds = data.rounds, list = steps(p, data), step = list.find(s => s.key === key);
  const r = rounds.findIndex(x => x.id === step?.round);
  const inRound = list.filter(s => s.round === step?.round);
  return { round: rounds[r], roundNo: r + 1, rounds: rounds.length, at: inRound.indexOf(step) + 1, of: inRound.length, left: list.filter(s => !answered(s, p)).length };
}
