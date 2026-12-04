// SPDX-License-Identifier: AGPL-3.0-only
// The ratios a planner looks at, each with a benchmark range and where it comes from. Two sets: Traditional (the usual
// personal-finance rules of thumb) and FIRE (financial independence, retire early). Words stay neutral: "In range"
// or "Room to grow", never a verdict.
import { val, takeHome, leftOver, savingsRate, cushion, netWorth, utilization, minimums, both, realDebts } from './picture.js?v=1551202c';
import { DEBT_KINDS } from './rules.js?v=1551202c';
import { retirement } from './retire.js?v=1551202c';
import { money, pct, num } from './fmt.js?v=1551202c';

// Fidelity's savings-by-age guideline (times salary), filled in between the points.
const BY_AGE = [[22, 0], [30, 1], [40, 3], [50, 6], [60, 8], [67, 10]];
export function timesByAge(age) {
  if (age <= BY_AGE[0][0]) return 0;
  for (let i = 1; i < BY_AGE.length; i++) {
    const [a0, v0] = BY_AGE[i - 1], [a1, v1] = BY_AGE[i];
    if (age <= a1) return v0 + ((age - a0) / (a1 - a0)) * (v1 - v0);
  }
  return 10;
}

const row = (id, label, v, show, ok, target, source, how) => ({ id, label, v, show: v == null && String(show).includes('?') ? 'Needs numbers' : show, ok: v == null ? null : ok, target, source, how });

export function ratios(p, mode = 'traditional') {
  const t = takeHome(p).v, age = val(p, 'age'), sr = savingsRate(p), cu = cushion(p), ut = utilization(p), ret = retirement(p), nw = netWorth(p);
  const home = val(p, 'spend_home'), yearPay = t == null ? null : (t + both(p, 'retire_monthly')) * 12;
  const debtPay = realDebts(p).filter(d => !(DEBT_KINDS[d.kind] ?? {}).inSpending).length ? minimums(p).v : 0;
  const housing = t && home != null ? home / t : null, dti = t && debtPay != null ? debtPay / t : null;
  const util = ut.v == null ? [] : [row('util', 'Credit used', ut.v, pct(ut.v), ut.v <= 0.3, '30% or less (under 10% scores best)', 'Credit scoring guidance (FICO)', ut.how)];
  if (mode === 'fire') {
    const prog = ret.fi ? ret.invested / ret.fi : null, years = ret.fiAge != null && age != null ? ret.fiAge - age : null, months = age ? age / 5 : null;
    return [
      row('save', 'Savings rate', sr.v, pct(sr.v), sr.v >= 0.5, '50% or more (about 17 years to FI)', 'Mr. Money Mustache, The Shockingly Simple Math', sr.how),
      row('fi', 'FI progress', prog, pct(prog), prog >= 1, `100% = ${money(ret.fi)} invested (25 times spending)`, 'The 4% rule (Trinity Study)', ret.how),
      row('years', 'Years to FI at today’s pace', years, years == null ? 'Not in view' : `${num(years)} years`, years != null && years <= 15, '15 years or less', 'Common FIRE target', ret.how),
      row('coast', 'Coast FI progress', ret.coast ? ret.invested / ret.coast : null, pct(ret.coast ? ret.invested / ret.coast : null), ret.coastDone, `100% = ${money(ret.coast)} invested`, 'Coast FI', ret.how),
      row('housing', 'Housing', housing, pct(housing), housing <= 0.25, '25% of take-home or less', 'Common FIRE target', `${money(home)} / ${money(t)} take-home.`),
      row('cushion', 'Cushion', cu.v, `${num(cu.v)} months`, months != null && cu.v >= months, `Rule of 5: ${num(months)} months at your age`, 'SLAM Rule of 5', cu.how),
      ...util];
  }
  const byAge = age ? timesByAge(age) : null, saved = yearPay ? ret.invested / yearPay : null;
  const expected = age && yearPay ? (age * yearPay) / 10 : null, nwr = expected && nw.v != null ? nw.v / expected : null;
  return [
    row('save', 'Savings rate', sr.v, pct(sr.v), sr.v >= 0.2, '20% or more (15% for retirement)', 'The 50/30/20 rule; Fidelity', sr.how),
    row('housing', 'Housing', housing, pct(housing), housing <= 0.3, '30% of income or less', 'HUD cost-burden line (on gross pay; this uses take-home)', `${money(home)} / ${money(t)} take-home.`),
    row('debt', 'Debt payments (not the mortgage)', dti, pct(dti), dti <= 0.1, '10% of take-home or less', 'The 20/10 rule', `${money(debtPay)} / ${money(t)} take-home.`),
    row('cushion', 'Emergency fund', cu.v, `${num(cu.v)} months`, cu.v >= 3, '3 to 6 months of spending', 'Common planner guidance', cu.how),
    row('retire', 'Retirement saved for your age', saved, saved == null ? '?' : `${num(saved)}x yearly pay`, saved != null && byAge != null && saved >= byAge, `${num(byAge)}x yearly pay by age ${age}`, 'Fidelity savings-by-age guideline (uses take-home as pay)', ret.how),
    row('nw', 'Net worth for your age and income', nwr, pct(nwr), nwr >= 1, `100% = ${money(expected)} (age x yearly pay / 10)`, 'The Millionaire Next Door (uses take-home as pay)', nw.how),
    ...util];
}
