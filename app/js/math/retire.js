// SPDX-License-Identifier: AGPL-3.0-only
// Retirement: the FI number, when you get there at today's pace, Coast FI, and what a month it takes to be on track.
// All in today's dollars with a return already after inflation (rules.js). Same formulas as fiNumber, fiDate, coastFi
// and solveMonthlySaving in js/math/fi.js (checked in app/test/parity.test.js).
import { RULES } from './rules.js?v=c5e86d91';
import { val, bucket, spending } from './picture.js?v=c5e86d91';
import { money, pct, num } from './fmt.js?v=c5e86d91';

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
  const monthly = (val(p, 'retire_monthly') ?? 0) + (val(p, 'match_amt') ?? 0), stop = val(p, 'retire_age') ?? RULES.retireAge;
  const invested = ret + inv, fi = (s * 12) / RULES.withdrawal;
  const n = monthsTo(invested, monthly, fi);
  const fiAge = n == null ? null : age + n / 12;
  const yearsLeft = Math.max(0, stop - age);
  const coast = fi / (1 + RULES.realReturn) ** yearsLeft;
  const need = monthlyFor(invested, fi, yearsLeft * 12);
  const onTrack = fiAge != null && fiAge <= stop;
  const how = [
    `FI number: ${money(s * 12)} a year / ${pct(RULES.withdrawal)} = ${money(fi)}.`,
    `Starting at ${money(invested)}, adding ${money(monthly)} a month (your part plus any match) and growing ${pct(RULES.realReturn)} a year after inflation, ` +
      (n == null ? 'it does not get there within 70 years.' : `you get there in ${num(n / 12)} years, at about age ${Math.round(fiAge)}.`),
    `Coast FI: ${money(fi)} / (1 + ${pct(RULES.realReturn)}) for each of the ${yearsLeft} years to ${stop} = ${money(coast)}.`,
    `To get there by ${stop}: ${money(need)} a month.`,
  ].join(' ');
  return { v: fiAge, fi, invested, monthly, fiAge, onTrack, coast, coastDone: invested >= coast, need, gap: Math.max(0, (need ?? 0) - monthly), stop, how };
}
