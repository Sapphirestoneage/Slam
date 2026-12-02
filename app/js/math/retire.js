// SPDX-License-Identifier: AGPL-3.0-only
// Retirement: the FI number, when you get there at today's pace, Coast FI, and what a month it takes to be on track.
// All in today's dollars with a return already after inflation (rules.js). Same formulas as fiNumber, fiDate, coastFi
// and solveMonthlySaving in js/math/fi.js (checked in app/test/parity.test.js).
import { RULES } from './rules.js?v=8d16545a';
import { val, bucket, both, spending } from './picture.js?v=8d16545a';
import { money, pct, num } from './fmt.js?v=8d16545a';

const g = () => (1 + RULES.realReturn) ** (1 / 12);

// Months until invested reaches target: each month it grows, then the month's investing goes in.
export function monthsTo(invested, monthly, target) {
  let b = invested, n = 0;
  while (b < target && n < RULES.maxMonths) { b = b * g() + monthly; n += 1; }
  return b >= target ? n : null;
}

// The monthly amount that reaches target in n months.
export function monthlyFor(invested, target, n) {
  if (n <= 0) return null;
  const G = g(), grown = invested * G ** n;
  if (grown >= target) return 0;
  return ((target - grown) * (G - 1)) / (G ** n - 1);
}

export function retirement(p) {
  const age = val(p, 'age'), s = spending(p).v, ret = bucket(p, 'retire'), inv = bucket(p, 'invest');
  if ([age, s, ret, inv].includes(null)) return { v: null, how: 'Needs age, spending and what you have invested.' };
  const monthly = both(p, 'retire_monthly') + both(p, 'match_amt'), stop = val(p, 'retire_age') ?? RULES.retireAge;
  const invested = ret + inv, fi = (s * 12) / RULES.withdrawal;
  const n = monthsTo(invested, monthly, fi);
  const fiAge = n == null ? null : age + n / 12;
  const yearsLeft = Math.max(0, stop - age);
  const coast = fi / (1 + RULES.realReturn) ** yearsLeft;
  const need = monthlyFor(invested, fi, yearsLeft * 12);
  const onTrack = fiAge != null && fiAge <= stop;
  // Quiet Quitting FI (Eli, Nov 3 2026): invested enough today that only the yearly minimum (a full Roth IRA, plus the
  // match if there is a job) still gets you to FI by your age. Same formula as quietQuittingFi in js/math/foo.js.
  const minYear = RULES.iraLimit * (p.a?.couple === 'yes' ? 2 : 1) + both(p, 'match_amt') * 12, G = (1 + RULES.realReturn) ** yearsLeft;
  const quiet = Math.max(0, (fi - (RULES.realReturn ? (minYear * (G - 1)) / RULES.realReturn : minYear * yearsLeft)) / G);
  const how = [
    `FI number: ${money(s * 12)} a year / ${pct(RULES.withdrawal)} = ${money(fi)}.`,
    `Starting at ${money(invested)}, adding ${money(monthly)} a month (your part plus any match) and growing ${pct(RULES.realReturn)} a year after inflation, ` +
      (n == null ? 'it does not get there within 70 years.' : `you get there in ${num(n / 12)} years, at about age ${Math.round(fiAge)}.`),
    `Coast FI: ${money(fi)} / (1 + ${pct(RULES.realReturn)}) for each of the ${yearsLeft} years to ${stop} = ${money(coast)}.`,
    `To get there by ${stop}: ${money(need)} a month.`,
    `Quiet Quitting FI: with ${money(quiet)} invested today, a full Roth IRA each year (${money(minYear)}) gets you there by ${stop}.`,
  ].join(' ');
  return { v: fiAge, quiet, quietDone: invested >= quiet, fi, invested, monthly, fiAge, onTrack, coast, coastDone: invested >= coast, need, gap: Math.max(0, (need ?? 0) - monthly), stop, how };
}
