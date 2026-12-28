// SPDX-License-Identifier: AGPL-3.0-only
// Which account the next dollar of investing goes to. The order follows the tax: the match first (it is pay), then
// each account by the tax a dollar skips now less the tax it meets later. So the order changes with the person's
// own rates. Pure.
import { REF } from '../core/ref.js?v=fdb502f6';
import { val, both } from '../core/picture.js?v=fdb502f6';
import { path } from '../today/path.js?v=fdb502f6';
import { taxes } from '../tax/tax.js?v=fdb502f6';
import { money, pct } from '../core/fmt.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

// Pre-tax or Roth: the rate you save at now against the rate you would pay on the way out.
/** @param {Plan} p */
export function rothLean(p) {
  const t = taxes(p);
  if (!t) return null;
  const lean = t.marginal > t.laterMarginal + 0.005 ? 'pretax' : t.marginal < t.laterMarginal - 0.005 ? 'roth' : 'even';
  return {
    lean,
    now: t.marginal,
    later: t.laterMarginal,
    line:
      lean === 'pretax'
        ? `Pre-tax leans ahead: you skip ${pct(t.marginal, 1)} now and would pay about ${pct(t.laterMarginal, 1)} later.`
        : lean === 'roth'
          ? `Roth leans ahead: you pay ${pct(t.marginal, 1)} now and would pay about ${pct(t.laterMarginal, 1)} later.`
          : `It is close: about ${pct(t.marginal, 1)} now and later. Roth keeps more choices open.`,
  };
}

// The accounts in order, with this year's room in each and what a dollar there saves in tax. Starts once the path
// reaches investing (little e, heavy debt and big e come first).
// The most that can go into an HSA this year: the family limit when the plan covers more than one, and more from 55.
/** @param {Plan} p */
export function hsaLimit(p) {
  const L = REF.limits.hsa,
    family = p.a?.couple === 'yes' || [].concat(p.a?.dependents ?? []).includes('kids');
  return { family, most: (family ? L.family : L.self) + ((val(p, 'age') ?? 30) >= 55 ? L.catchUp55 : 0) };
}

/** @param {Plan} p */
export function nextDollar(p) {
  const t = taxes(p);
  if (!t) return null;
  const a = p.a ?? {},
    age = val(p, 'age') ?? 30,
    two = a.couple === 'yes' ? 2 : 1,
    L = REF.limits,
    lean = rothLean(p),
    now = t.marginal,
    later = t.laterMarginal,
    payroll = t.facts.selfEmployed ? 0 : REF.tax.socialSecurityRate + REF.tax.medicareRate;
  const hsa = hsaLimit(p).most,
    ira = (L.ira.base + (age >= 50 ? L.ira.catchUp50 : 0)) * two,
    k401 = L.k401.base + (age >= 60 && age <= 63 ? L.k401.catchUp60to63 : age >= 50 ? L.k401.catchUp50 : 0),
    put = both(p, 'retire_monthly') * 12,
    rothLimit = L.rothIncome[t.filing === 'joint' ? 'joint' : 'single'],
    overRoth = t.gross > rothLimit,
    atWork = a.work === 'job',
    solo = t.facts.selfEmployed;
  // saves: the tax a dollar skips now, less the tax it meets on the way out. Growth is not taxed in any of these.
  const options = [
    a.hsa_ok === 'yes' && {
      id: 'hsa',
      label: 'Health savings account (HSA)',
      room: Math.max(0, hsa - (val(p, 'hsa_put') ?? 0)),
      saves: now + payroll,
      note:
        `Skips ${pct(now + payroll, 1)} now (income tax${payroll ? ' and, taken from pay, payroll tax' : ''}). ` +
        `No tax coming out for health costs.`,
    },
    (atWork || solo) &&
      lean.lean === 'pretax' && {
        id: 'k401',
        label: solo ? 'Solo 401(k) or SEP IRA, pre-tax' : 'Your plan at work, pre-tax',
        room: Math.max(0, k401 - put),
        saves: now - later,
        note: `Skips ${pct(now, 1)} now, taxed about ${pct(later, 1)} coming out. You put in ${money(put)} a year now.`,
      },
    {
      id: 'ira',
      label: overRoth ? 'IRA (Roth through the "backdoor")' : 'Roth IRA',
      room: ira,
      saves: 0,
      note: overRoth
        ? `Your pay is past the Roth IRA limit (${money(rothLimit)}). Ask a tax pro about the backdoor.`
        : 'Taxed now, never again. You pick the funds, and what you put in can come back out.',
    },
    (atWork || solo) &&
      lean.lean !== 'pretax' && {
        id: 'k401',
        label: solo ? 'Solo 401(k), Roth' : 'Your plan at work, Roth',
        room: Math.max(0, k401 - put),
        saves: 0,
        note: `${lean.line} You put in ${money(put)} a year now.`,
      },
    {
      id: 'brokerage',
      label: 'A regular investing account',
      room: null,
      saves: -0.15,
      note: 'No limit, no lock. Growth is taxed when you sell, 0% to 20%.',
    },
  ].filter(Boolean);
  // Highest tax saved first. Ties keep the order above (an IRA before the plan at work: lower fees, your funds).
  const ranked = options.map((o, i) => ({ ...o, i })).sort((x, y) => y.saves - x.saves || x.i - y.i);
  const match = ['partly', 'unsure'].includes(a.match) && {
    id: 'match',
    label: 'Get the full employer match',
    room: null,
    note: 'It is part of your pay. Nothing else returns this much.',
  };
  const started = ['done', 'now'].includes(path(p).find(s => s.id === 'invest')?.state);
  return {
    started,
    steps: [match, ...ranked].filter(Boolean).map(({ id, label, room, note }) => ({ id, label, room, note })),
  };
}
