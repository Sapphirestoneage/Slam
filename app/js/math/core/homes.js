// SPDX-License-Identifier: AGPL-3.0-only
// Home amounts to tap (Eli, Dec 12 2026): from $100,000 to $2,000,000, with bigger jumps at the top, starting from
// the typical price where the person lives. Where they live is where they pay state tax, once that is answered.
// Pure.
import { REF } from './ref.js?v=7736e8d6';
import { money } from './fmt.js?v=7736e8d6';
import { taxes } from '../tax/tax.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

const STEPS = [100, 150, 200, 250, 300, 400, 500, 600, 750, 1000, 1250, 1500, 2000].map(k => k * 1000),
  WHERE = { NYC: 'in New York City', NY: 'in New York State' };

// The typical price where the person lives, to the nearest $5,000 so it is a round amount to tap.
/** @param {Plan} p */
export function typicalHome(p) {
  const place = WHERE[p.a?.state] ? p.a.state : 'us';
  return { v: Math.round(REF.typicalHome[place] / 5000) * 5000, where: WHERE[place] ?? 'in the United States' };
}

// The amounts, each with its words. typical: lead with the typical price (a home's value, a price to try); without
// it the plain ladder (what is left on a mortgage has no typical).
/** @param {Plan} p */
export function homeAmounts(p, typical = true) {
  const t = typicalHome(p),
    rest = STEPS.filter(v => !typical || v !== t.v).map(v => [v, money(v)]);
  return typical ? [[t.v, `${money(t.v)}, typical ${t.where}`], ...rest] : rest;
}

// What a move does to a year's tax, as a month: the same pay taxed there less taxed here (Geographic arbitrage). to: 'same',
// 'none', 'NY', 'NYC', or another state's rate. null: how you file or where you live now is not known yet.
/** @param {Plan} p @param {string | number} [to] */
export function moveTax(p, to = 'same') {
  if (to === 'same') return 0;
  const t = taxes(p);
  if (!t) return null;
  const place = typeof to === 'number' ? { state: 'other', state_rate: to } : { state: to },
    there = taxes({ ...p, a: { ...p.a, ...place, gross: t.pay || undefined } });
  return Math.round((there.total - t.total) / 12);
}
