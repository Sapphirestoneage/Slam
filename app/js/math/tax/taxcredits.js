// SPDX-License-Identifier: AGPL-3.0-only
// The credits, one function each: children, earned income, care, education, saving, and the premium credit for a
// marketplace health plan. The amounts come from ref.js and payref.js. Used by tax.js and stopwork.js. Pure.
import { REF } from '../core/ref.js?v=3ab1b293';
import { PAY } from '../core/payref.js?v=3ab1b293';
import { childTaxCredit, eitcOf } from '../shared/taxcore.js?v=3ab1b293';

// The Child Tax Credit and the earned income credit come from the shared core (shared/taxcore.js): one function each
// for the web app, the game and this app. These lines only hand them this app's numbers (t: the year's tax rules).
const shared = t => ({ tax: t, cliff: { eitc: t.eitc } });
export const childCredit = ({ kids, others, income, incomeTax, earned, joint }, t) =>
  childTaxCredit({ kids, others, magi: income, incomeTax, earned, joint }, shared(t)).total;
export const earnedCredit = ({ kids, earned, income, joint, age }, t) =>
  eitcOf({ kids, joint, age: age ?? null, state: null, earned, magi: income }, shared(t)).federal;

// The child and dependent care credit: a share of what care costs so you can work, for children under 13. The
// share starts at 50% and steps down as income rises, in two stretches, to 20%.
export function careCredit({ care, careKids, income, earned, joint }) {
  const c = REF.tax.care;
  if (!(care > 0) || !(careKids > 0) || earned <= 0) return 0;
  const first = Math.min(c.top - c.middle, Math.ceil(Math.max(0, income - c.firstOver) / c.stepSingle) / 100),
    over = Math.max(0, income - (joint ? c.secondOverJoint : c.secondOverSingle)),
    second = Math.min(c.middle - c.floor, Math.ceil(over / (joint ? c.stepJoint : c.stepSingle)) / 100);
  return (c.top - first - second) * Math.min(care, careKids > 1 ? c.expensesTwo : c.expensesOne, earned);
}

// The education credit for one student. early: one of the first four years of college (the American Opportunity
// credit, part of it paid back even with no tax owed). Otherwise the Lifetime Learning credit. Both fade over a
// range of income. Returns the part that can only lower tax (off) and the part that is paid back (back).
export function educationCredit({ tuition, early, income, joint }) {
  const e = PAY.education,
    [from, to] = joint ? e.phase.joint : e.phase.single,
    kept = Math.min(1, Math.max(0, (to - income) / (to - from)));
  if (!(tuition > 0) || kept <= 0) return { off: 0, back: 0 };
  if (!early) return { off: e.llc.rate * Math.min(tuition, e.llc.max) * kept, back: 0 };
  const a = e.aotc,
    full = (Math.min(tuition, a.full) + a.nextRate * Math.min(Math.max(0, tuition - a.full), a.next)) * kept;
  return { off: full * (1 - a.refundable), back: full * a.refundable };
}

// The saver's credit: 50%, 20% or 10% of up to $2,000 a person put in a retirement account, at lower incomes. From
// 2027 it is for ABLE accounts only (the Saver's Match takes its place): retirement money gets none.
export function saverCredit({ saved, savers, income, filing }, c) {
  const lines = c[filing] ?? c.single,
    rate = c.rates[lines.findIndex(top => income <= top)] ?? 0;
  return c.retirement === false ? 0 : rate * Math.min(saved, c.maxContribution * savers);
}

// The premium credit: the price of the benchmark marketplace plan for a year, less the share of income the rules
// say a household pays itself. None over 4 times the poverty line. size: the people on the tax return.
export function premiumCredit({ income, size, benchmark }) {
  const P = PAY.premium,
    line = P.poverty.base + P.poverty.perPerson * (size - 1),
    ratio = income / line;
  if (!(benchmark > 0) || ratio > P.cliff || ratio < 1) return { v: 0, share: null, ratio };
  // The share rises in straight lines between the steps of the table.
  let low = 1,
    share = P.applicable[0][1];
  for (const [top, from, to] of P.applicable) {
    if (ratio <= top) {
      share = from + ((to - from) * (ratio - low)) / (top - low || 1);
      break;
    }
    low = top;
    share = to;
  }
  return { v: Math.max(0, benchmark - share * income), share, ratio };
}
