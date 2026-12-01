// SPDX-License-Identifier: AGPL-3.0-only
// Where you stand: take-home, spending, minimums, left over, net worth, cushion. Every number comes with the words
// that show how it was worked out ("Show the math"). A missing input gives null, never a made-up number.
import { RULES, DEBT_KINDS, PAYS_A_MONTH } from './rules.js';
import { money, num } from './fmt.js';

export const SPEND_KEYS = ['spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun'];
export const val = (p, k) => (p.a && typeof p.a[k] === 'number' ? p.a[k] : null);
const r = (v, how) => ({ v, how });

export function takeHome(p) {
  const amt = val(p, 'pay_amt'), every = p.a?.pay_every;
  if (p.a?.work === 'none') return r(0, 'No income coming in right now.');
  if (amt == null || !every) return r(null, 'Needs your pay and how often it lands.');
  const k = PAYS_A_MONTH[every] ?? 1;
  return r(amt * k, `${money(amt)} a paycheck x ${num(k, 2)} paychecks a month = ${money(amt * k)}.`);
}

export function spending(p) {
  const parts = SPEND_KEYS.map(k => val(p, k));
  if (parts.some(x => x == null)) return r(null, 'Needs all five spending groups.');
  const v = parts.reduce((s, x) => s + x, 0);
  return r(v, `${parts.map(money).join(' + ')} = ${money(v)} a month.`);
}

// A debt's minimum: what the player typed, else a typical one for that kind.
export function minimumOf(d) {
  if (typeof d.min === 'number') return d.min;
  const bal = d.bal ?? 0, kind = DEBT_KINDS[d.kind] ?? DEBT_KINDS.other;
  if (bal <= 0) return 0;
  if (d.kind === 'card') return Math.min(bal, Math.max(RULES.cardMinFloor, bal * RULES.cardMinPct + bal * rateOf(d) / 12));
  return Math.min(bal, Math.max(RULES.cardMinFloor, bal * kind.minPct));
}
export const rateOf = d => (typeof d.rate === 'number' ? d.rate : (DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).rate);
export const isHeavy = d => (d.bal ?? 0) > 0 && ((DEBT_KINDS[d.kind] ?? {}).heavy || rateOf(d) >= RULES.heavyApr);
export const realDebts = p => (p.debts || []).filter(d => (d.bal ?? 0) > 0);

export function minimums(p) {
  const ds = realDebts(p);
  if (ds.some(d => d.bal == null)) return r(null, 'Needs each debt balance.');
  const v = ds.reduce((s, d) => s + minimumOf(d), 0);
  return r(v, ds.length ? `${ds.map(d => `${money(minimumOf(d))} ${(DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).name}`).join(' + ')} = ${money(v)} a month.` : 'No debt payments.');
}

export function leftOver(p) {
  const t = takeHome(p).v, s = spending(p).v, m = minimums(p).v;
  if ([t, s, m].includes(null)) return r(null, 'Needs pay, spending and debts.');
  const v = t - s - m;
  return r(v, `${money(t)} take-home - ${money(s)} spending - ${money(m)} debt minimums = ${money(v)} a month.`);
}

export function netWorth(p) {
  const cash = val(p, 'cash'), ret = val(p, 'retire'), inv = val(p, 'invest');
  if ([cash, ret, inv].includes(null)) return r(null, 'Needs cash, retirement and other investments.');
  const owe = realDebts(p).reduce((s, d) => s + d.bal, 0);
  const v = cash + ret + inv - owe;
  return r(v, `${money(cash)} cash + ${money(ret)} retirement + ${money(inv)} other investments - ${money(owe)} owed = ${money(v)}.`);
}

// Months your cash covers spending plus minimums.
export function cushion(p) {
  const cash = val(p, 'cash'), s = spending(p).v, m = minimums(p).v;
  if ([cash, s, m].includes(null) || s + m <= 0) return r(null, 'Needs cash and spending.');
  const v = cash / (s + m);
  return r(v, `${money(cash)} cash / ${money(s + m)} going out each month = ${num(v)} months.`);
}

// Big e target (Rule of 5): age / 5 months of what goes out each month.
export function bigE(p) {
  const age = val(p, 'age'), s = spending(p).v, m = minimums(p).v;
  if ([age, s, m].includes(null)) return r(null, 'Needs age and spending.');
  const mo = age / RULES.bigEDivisor, v = mo * (s + m);
  return { v, monthsOf: mo, how: `Age ${age} / 5 = ${num(mo)} months x ${money(s + m)} a month = ${money(v)}.` };
}
