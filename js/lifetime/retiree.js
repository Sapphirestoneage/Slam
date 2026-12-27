// SPDX-License-Identifier: AGPL-3.0-only
// What the start pages (Plan, See, One page) show someone who has stopped work: how long the money lasts, where a
// month comes from, and the step that is really next. Everything is read off the Lifetime plan's own run (lifeOf), so
// the pages and the Lifetime plan give one answer. Pure: no DOM, no storage.
import { leastOf } from './inputs.js';
import { lcUntil } from '../math/lifechange.js';
import { fmt } from '../math/result.js';

const near = v => fmt.money(Math.round(v / 1000) * 1000);
const ACTS = {
  1: 'Move a first amount from your savings plan into a savings account you can reach the same day.',
  3: 'Set up an automatic extra payment on your highest-rate debt, for the day after your benefit arrives.',
  9: 'Look at what is still owed and pick the one you would most like gone.',
};
const WHY = {
  1: 'A small cushion in cash means one surprise bill does not land on a credit card, or force a sale on a bad day.',
  3: 'Debt at a high rate costs more than your money earns. Clearing it makes the rest last longer.',
  9: 'With no debt payment, less has to come out of your savings each month.',
};

// L: lifeOf(...); pl: planOf(...). null for someone who works, or with no spending on file.
// Returns { age, ok, short (the age it runs short), last, until: lcUntil, success (share of market history it lasted in),
//   have, least, month: { spend, tax, benefit, savings, other }, flow: { total, from, parts, split } (js/start/charts-ui.js flowChart),
//   step: { id, name, why, act, left, date }, assumed: true when nothing on file says they are retired }.
export function retireeOf(L, pl, ref, { profile = null } = {}) {
  if (!L?.ready || !L.retired || !L.run) return null;
  const y = L.run.years[0], m = v => (v ?? 0) / 12, until = lcUntil(L.x), least = leastOf(L, ref);
  const month = { spend: m(y.spend), tax: m(y.tax) + m(y.penalty) + m(y.medicare), benefit: m(y.ss), savings: m(y.withdraw), other: 0 };
  month.other = Math.max(0, month.spend + month.tax - month.benefit - month.savings - m(y.short)); // rent, a pension, part-time work
  const parts = [{ id: 'benefit', label: 'Social Security', amount: month.benefit, kind: 'save' }, { id: 'other', label: 'Rent, pension and other', amount: month.other, kind: 'rest' }, { id: 'savings', label: 'From your savings', amount: month.savings, kind: 'need' }].filter(p => p.amount > 0.5);
  const s = pl.step, owes = (pl.priors || []).find(p => p.key === 'card') ?? null; // the debt question has no answer yet
  const step = s ? { id: s.id, name: s.name, why: WHY[s.id] ?? 'This is where your next dollar does the most.', act: ACTS[s.id] ?? null, left: s.left ?? null, date: s.date ?? null }
    : !L.run.ok ? { id: 'lasts', name: 'Make your money last longer', why: `On a steady market your money runs short at ${L.run.ranOutAge}.${least == null ? '' : ` Lasting to ${until.text} takes about ${near(least)} today, and you have about ${near(L.need)}.`} Spending less each month, or money from part-time work or rent, moves that age.`, act: 'Open your Lifetime plan and try "Part-time work", or the way you take money out.', left: null, date: null }
      : { id: 'done', name: 'You are past every step that fits you', why: `A match at work, a job-loss fund and a Roth IRA are for people with pay from work. Your cushion is in place${owes == null ? ', and no high-rate debt is left' : '. Whether you owe anything has no answer yet, so no debt is counted'}.`, act: 'Look at what you took out next to this plan.', left: null, date: null };
  return { age: L.age, ok: L.run.ok, short: L.run.ranOutAge, last: until.age, until, success: L.safe?.replay?.success ?? null, have: L.need, least, month,
    flow: { total: parts.reduce((t, p) => t + p.amount, 0), from: 'What a month takes', parts, split: true }, step, assumed: profile ? profile.workSituation !== 'Retired' : false };
}
// A year of it, for "One year at a glance": what comes in, what is taken out, and what it pays for. V: retireeOf.
export function yearRows(V) {
  const y = v => fmt.money(Math.round(v * 12)), M = V.month;
  return [
    M.benefit > 0.5 ? { label: 'Social Security', value: y(M.benefit), kind: 'line' } : null,
    M.other > 0.5 ? { label: 'Rent, pension and other', value: y(M.other), kind: 'line' } : null,
    { label: 'From your savings', value: y(M.savings), kind: 'line' },
    { label: 'Spending', value: y(M.spend), kind: 'total' },
    M.tax > 0.5 ? { label: 'Income tax and Medicare extras', value: y(M.tax), kind: 'line' } : null,
  ].filter(Boolean);
}
