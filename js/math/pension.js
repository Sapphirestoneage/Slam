// SPDX-License-Identifier: AGPL-3.0-only
// A pension someone still working expects (spec F209): a monthly amount from a start age, for life. Pure, no DOM.
// One rule, the same as the SLAM app's (app/js/math/retire/after.js pensionAt; test/pension.test.js holds the two together):
//   a year of it at an age = the monthly amount x 12, in today's dollars, and nothing before the start age.
//   One that rises with prices keeps its buying power. One that does not buys less each whole year after it starts,
//   by the plan's inflation: x (1 + inflation) ^ -(whole years since the start age).
// The amount is the person's own, read from the pension statement. Nothing is estimated: no amount, no pension.
export const PENSION_AGES = [55, 60, 62, 65, 67];
export const pensionOn = x => !!x && Number(x.monthly) > 0;
export function pensionYear({ monthly = null, startAge = null, rises = false, inflation = 0 } = {}, age = null, { defaultAge = 65 } = {}) {
  const from = startAge ?? defaultAge;
  if (!(Number(monthly) > 0) || age == null || age < from) return 0;
  return monthly * 12 * (rises ? 1 : (1 + inflation) ** -Math.floor(age - from));
}
export const pensionMonth = (x, age, o) => pensionYear(x, age, o) / 12;
// What the plan's answers say (doc.assumptions), with the inflation the plan uses.
export const pensionOf = (a = {}, inflation = 0) => ({ monthly: a.pensionMonthly ?? null, startAge: a.pensionStartAge ?? null, rises: a.pensionRises === 'Yes' || a.pensionRises === true, inflation });
// The pension as the lifetime engine's blocks (js/math/lifetime.js): income from its start age for life, taxed (on top
// of pay while still working). One that rises with prices is one block; one that does not is a block a year, each at
// what that year of it buys in today's money (pensionYear). One already being paid is today's amount today: it loses
// ground from now on, not from the day it started.
export function pensionBlocks(x, { age, lastAge, defaultAge = 65 }) {
  const out = [], from = Math.max(age, Math.ceil(x?.startAge ?? defaultAge)), y = { ...x, startAge: Math.max(x?.startAge ?? defaultAge, age) }, row = (a, b) => ({ id: 'pension', name: 'Pension', fromAge: a, toAge: b, income: pensionYear(y, a, { defaultAge }), taxed: true });
  if (!pensionOn(x) || from > lastAge) return out;
  if (x.rises || !(x.inflation > 0)) return [row(from, lastAge)];
  for (let a = from; a <= lastAge; a++) out.push(row(a, a));
  return out;
}
// Plain words and the math, for Plan. money: a formatter.
export function pensionWords(x, money, { defaultAge = 65, toAge = 95, age = null } = {}) {
  if (!pensionOn(x)) return null;
  const paid = age != null && age > (x.startAge ?? defaultAge); if (paid) x = { ...x, startAge: age };
  const from = x.startAge ?? defaultAge, first = pensionYear(x, from, { defaultAge }), last = pensionYear(x, toAge, { defaultAge }), pct = `${+(x.inflation * 100).toFixed(1)}%`;
  return { from, first, last,
    text: `Your pension: ${money(x.monthly)} a month ${paid ? 'already being paid' : `from ${from}`}, ${money(first)} a year. It is income for life${paid ? '' : ' from that age'}.${x.rises || !(x.inflation > 0) || toAge <= from ? '' : ` It does not rise with prices, so by ${toAge} it buys what ${money(Math.round(last / 12))} a month buys today.`}`,
    math: [`${money(x.monthly)} a month x 12 = ${money(first)} a year${paid ? ', from today' : `, from age ${from}. Nothing before then`}.`,
      x.rises ? 'It rises with prices, so it buys the same every year.'
        : `It does not rise with prices, so each year it buys less: at ${pct} a year, by ${toAge} it buys what ${money(Math.round(last))} a year buys today.`,
      `In today's dollars, like the rest of the plan: the amount you typed is read as what it buys today${paid ? '' : `, at age ${from}`}.`] };
}
