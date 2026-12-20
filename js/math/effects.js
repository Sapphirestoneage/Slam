// SPDX-License-Identifier: AGPL-3.0-only
// The effects contract (NEXTQ-1, step 1). A tool's answer says what it does to a person's money over time as a short
// list of effects, so any tool can be set beside any other (js/math/stack.js). A tool's spec may give
// effects(values, result) returning a list of { kind, amount, start, end, growth, label }:
//   monthly  `amount` a month from month `start` up to month `end` (null: for good), stepping up `growth` once a year.
//            Plus is money in, minus is money out.
//   oneTime  `amount` once, in month `start`. Plus is money in, minus is money out.
//   debt     `amount` owed from month `start` at `growth` a year (its APR), paid down by one level payment to zero by
//            month `end` (null: it stays as it is). The payments themselves are a monthly effect of their own.
//   asset    worth `amount` from month `start`, growing `growth` a year, until month `end` (null: kept).
// Months count from the day the piece starts: 0 is the first month. Rates are shares (0.03 is 3% a year).
// One optional word, `as`: 'income' on a monthly effect that is pay (not a change in spending), 'cash' on an asset
// that is cash set aside (an emergency fund). Pure: no DOM, no storage.
export const EFFECT_KINDS = ['monthly', 'oneTime', 'debt', 'asset'];
const fin = v => typeof v === 'number' && Number.isFinite(v);

// One effect, checked and filled in: null when it is not one.
export function effect(e) {
  if (!e || !EFFECT_KINDS.includes(e.kind) || !fin(e.amount)) return null;
  const start = fin(e.start) && e.start > 0 ? Math.round(e.start) : 0, end = fin(e.end) ? Math.max(start, Math.round(e.end)) : null;
  if (e.kind !== 'monthly' && e.kind !== 'oneTime' && e.amount < 0) return null; // a debt or an asset is an amount, never a minus
  return { kind: e.kind, amount: e.amount, start, end: e.kind === 'oneTime' ? null : end, growth: fin(e.growth) ? e.growth : 0, label: String(e.label ?? ''), ...(e.as === 'income' || e.as === 'cash' ? { as: e.as } : {}) };
}
// A tool's list, with anything that is not an effect or is worth nothing left out.
export const effectsOf = list => (Array.isArray(list) ? list.map(effect).filter(e => e && e.amount !== 0) : []);

// What one effect is in month m: the cash it moves (monthly, oneTime), what is still owed (debt), what it is worth (asset).
export function effectAt(e, m) {
  if (m < e.start || (e.end != null && m >= e.end)) return 0;
  const k = m - e.start;
  if (e.kind === 'oneTime') return k === 0 ? e.amount : 0;
  if (e.kind === 'monthly') return e.amount * (1 + e.growth) ** Math.floor(k / 12);
  if (e.kind === 'asset') return e.amount * (1 + e.growth) ** (k / 12);
  if (e.end == null) return e.amount; // a debt with no end stays as it is
  const n = e.end - e.start, i = e.growth / 12;
  if (i === 0) return e.amount * (1 - k / n);
  const g = (1 + i) ** k, pay = e.amount * i / (1 - (1 + i) ** -n);
  return Math.max(0, e.amount * g - pay * (g - 1) / i);
}

// A list of effects, month by month: cash moved, debt owed and assets held, each a list `months` long.
export function timelineOf(list, months = 120) {
  const es = effectsOf(list), sum = (m, pick) => es.filter(pick).reduce((t, e) => t + effectAt(e, m), 0);
  const cash = [], debt = [], asset = [];
  for (let m = 0; m < months; m++) { cash.push(sum(m, e => e.kind === 'monthly' || e.kind === 'oneTime')); debt.push(sum(m, e => e.kind === 'debt')); asset.push(sum(m, e => e.kind === 'asset' && e.as !== 'cash')); }
  return { months, cash, debt, asset };
}
// The cash a piece needs on its first day: its one-time amounts of month 0, when they come to money out.
export const upFrontOf = list => Math.max(0, -effectsOf(list).filter(e => e.kind === 'oneTime' && e.start === 0).reduce((t, e) => t + e.amount, 0));
// The cash a piece asks to keep set aside (its assets marked as cash, at their start).
export const setAsideOf = list => effectsOf(list).filter(e => e.kind === 'asset' && e.as === 'cash').reduce((t, e) => t + e.amount, 0);
