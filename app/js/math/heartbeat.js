// SPDX-License-Identifier: AGPL-3.0-only
// Life as a heartbeat (SLAM-VISION-1, part 5): what the smooth life line leaves out, for the next ten years. The
// life changes saved into the plan, the one-time spends (goals), the incomes that stop, and the typical bumps by age
// (data/heartbeat.json: every row there is a guess until checked against the table it names). This is a picture
// only: it changes no number of the plan. `counted` says the person asked for the bumps to count, which is one
// ordinary life change (math/sims.js EFFECTS event) with the id BUMPS. Pure.
import { val } from './picture.js?v=50790313';
import { sources, monthly, sourceName, tempLeft } from './income.js?v=50790313';
import { goalPlans } from './goalplans.js?v=50790313';
import { monthsUntil } from './forecast.js?v=50790313';
import { eventCost } from './map.js?v=50790313';
import { money, addMonths } from './fmt.js?v=50790313';
/** @typedef {import('../types.js').Plan} Plan */

export const BUMPS = 'bumps';
const YEARS = 10;
// The bumps that fall in each of the next ten years of age: a row counts in a year when the age is inside its range
// and divides by its "every" (a car repair every 2 years lands on the even ages).
const bumpsAt = (rows, age) => rows.filter(b => age >= b.from && age <= b.to && age % b.every === 0);

/** @param {Plan} p @param {any[]} rows data/heartbeat.json bumps */
export function realLife(p, rows, now = new Date()) {
  const age = val(p, 'age'),
    out = [];
  const add = (m, kind, label, text, more = {}) =>
    m >= 0 && m < YEARS * 12 && out.push({ m, year: addMonths(now, m).getFullYear(), kind, label, text, ...more });
  for (const s of /** @type {any[]} */ (p.stretches ?? []).filter(x => x.id !== BUMPS)) {
    const cost = eventCost(p, s);
    add(
      Math.max(0, monthsUntil(s.start, now)),
      'change',
      s.title ?? 'A life change',
      cost ? `About ${money(cost)} in its first year` : ''
    );
  }
  for (const g of goalPlans(p, now))
    add(g.months, 'spend', `${g.name[0].toUpperCase()}${g.name.slice(1)}`, `${money(g.price)} leaves at once`);
  for (const s of sources(p)) {
    const left = tempLeft(s, now);
    if (left != null && monthly(s) > 0)
      add(left, 'stop', `${sourceName(s)} stops`, `${money(monthly(s))} a month less coming in`);
  }
  let total = 0;
  if (age != null)
    for (let k = 0; k < YEARS; k++)
      for (const b of bumpsAt(rows, Math.floor(age) + k)) {
        total += b.cost;
        add(k * 12, 'bump', b.name, `About ${money(b.cost)}`, { guess: true });
      }
  const n = out.filter(b => b.kind === 'bump').length,
    month = Math.ceil(total / YEARS / 12 / 5) * 5;
  return {
    beats: out.map(b => ({ ...b, age: age == null ? null : Math.floor(age + b.m / 12) })).sort((a, b) => a.m - b.m),
    total,
    month,
    ask: `Count these bumps in my plan: ${money(month)} a month`,
    // Counting them is one ordinary life change, from this month on.
    change: {
      id: BUMPS,
      sim: 'event',
      title: 'Typical bumps by age',
      x: { once: 0, monthly: month },
      start: now.toISOString().slice(0, 7),
    },
    counted: (p.stretches ?? []).some(s => s.id === BUMPS),
    say:
      age == null
        ? 'Typical bumps show once your age is in.'
        : `Real life, the next ${YEARS} years: ${n} typical bumps, about ${money(total)} in all. That is ${money(month)} a month ` +
          'if you spread it. They are typical numbers, not yours, and each one is a guess.',
    how:
      `${money(total)} / ${YEARS} years / 12 = ${money(month)} a month, to the next $5. ` +
      rows
        .map(b => `${b.name}, ages ${b.from} to ${b.to}: ${money(b.cost)} about every ${b.every} years (${b.source}).`)
        .join(' '),
  };
}
