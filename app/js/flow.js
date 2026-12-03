// SPDX-License-Identifier: AGPL-3.0-only
// Turns data/questions.json and the plan into the list of screens to ask, in order. Pure: no screen code here.
// A question shows when its "if" holds. A question with "each": "debt" becomes one screen per debt.
import { DEBT_KINDS, ACCOUNT_KINDS, PAYS_A_MONTH } from './math/rules.js?v=b2dd94c0';

const someone = v => Array.isArray(v) && v.some(x => !['none', 'pet'].includes(x));

export function holds(cond, p) {
  if (!cond) return true;
  const [key, op, arg] = cond;
  if (key === 'debts') return (p.debts || []).some(d => (d.bal ?? 1) > 0);
  if (key === 'accounts') return (p.accounts || []).some(x => (ACCOUNT_KINDS[x.kind] ?? {}).bucket === arg && (x.bal ?? 0) > 0);
  const v = p.a[key];
  if (op === 'in') return arg.includes(v);
  if (op === 'notin') return v !== undefined ? !arg.includes(v) : key.startsWith('p_') ? p.a.couple === 'yes' : true;
  if (op === 'gt') return typeof v === 'number' && v > arg;
  if (op === 'someone') return someone(v);
  return true;
}

// A debt or account's display name: what the player called it, else the institution and kind.
export const itemName = (x, kinds) => x.name || [x.inst, (kinds[x.kind] ?? Object.values(kinds).pop()).name].filter(Boolean).join(' ');
export const debtName = (p, d) => itemName(d, DEBT_KINDS);

export function steps(p, data) {
  return data.questions.filter(q => holds(q.if, p)).map(q => ({ key: q.id, q, round: q.round, ask: q.askBy?.[p.a[q.askKey]] ?? q.ask }));
}

// Chips for an amount question, scaled to a paycheck when asked ("perPay").
export function chipsOf(step, p) {
  const k = step.q.scale === 'perPay' ? PAYS_A_MONTH[p.a.pay_every] ?? 1 : step.q.scale === 'perPayP' ? PAYS_A_MONTH[p.a.p_pay_every] ?? 1 : 1;
  return (step.q.chips || []).map(([v, label, range]) => [k === 1 ? v : Math.round(v / k / 50) * 50, label, range]);
}

// A step is answered when it has a value, the player chose its skip, or (a list page) they said they're done.
export function answered(step, p) {
  if (step.q.type === 'ledger') return p.a[`${step.q.list}_done`] === true;
  const v = p.a[step.key];
  return (v !== undefined && v !== null && !(Array.isArray(v) && !v.length)) || p.st?.[step.key] === 'skip';
}

export function nextOpen(p, data, afterKey = null) {
  const list = steps(p, data);
  const from = afterKey ? list.findIndex(s => s.key === afterKey) + 1 : 0;
  return list.slice(from).find(s => !answered(s, p)) ?? list.slice(0, from).find(s => !answered(s, p)) ?? null;
}

export function progress(p, data, key) {
  const rounds = data.rounds, list = steps(p, data), step = list.find(s => s.key === key);
  const r = rounds.findIndex(x => x.id === step?.round);
  const inRound = list.filter(s => s.round === step?.round);
  return { round: rounds[r], roundNo: r + 1, rounds: rounds.length, at: inRound.indexOf(step) + 1, of: inRound.length, left: list.filter(s => !answered(s, p)).length };
}

// The round bubbles: one per round, filled by how much of it is answered. Tapping one opens its first question.
export function roundMap(p, data, key) {
  const list = steps(p, data), here = list.find(s => s.key === key)?.round;
  return data.rounds.map((r, i) => {
    const mine = list.filter(s => s.round === r.id), got = mine.filter(s => answered(s, p)).length;
    return { id: r.id, no: i + 1, title: r.title, short: r.short ?? r.title, first: mine[0]?.key ?? null, of: mine.length, got,
      fill: mine.length ? got / mine.length : 1, here: r.id === here };
  }).filter(r => r.of);
}

// Why a question is showing: the earlier answer that opened it ("Because you picked: Between jobs").
export function because(step, p, data) {
  const [key, op] = step.q.if ?? [];
  if (!['in', 'someone'].includes(op) || key === 'debts' || key === 'accounts') return null;
  const src = data.questions.find(q => q.id === key), picked = [].concat(p.a?.[key] ?? []);
  const names = picked.map(v => src?.options?.find(o => o[0] === v)?.[1]).filter(Boolean);
  return names.length ? `Because you picked: ${names.join(', ')}` : null;
}

// The sub-tabs: one per question in the current round, answered or not, the current one marked.
export function subMap(p, data, key) {
  const list = steps(p, data), here = list.find(s => s.key === key);
  return list.filter(s => s.round === here?.round).map((s, i) => ({ key: s.key, no: i + 1, ask: s.ask, done: answered(s, p), here: s.key === key }));
}
