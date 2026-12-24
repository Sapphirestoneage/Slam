// SPDX-License-Identifier: AGPL-3.0-only
// What a dollar buys in shekels: the newest rate, and the average of the past year and the past ten years, from a list of
// daily rates. Anything odd in the list throws, so the caller keeps the last good answer.
const back = (iso, years) => `${Number(iso.slice(0, 4)) - years}${iso.slice(4)}`;
const r3 = v => Math.round(v * 1000) / 1000;
const sum = rows => ({ average: r3(rows.reduce((a, r) => a + r[1], 0) / rows.length), low: r3(Math.min(...rows.map(r => r[1]))), high: r3(Math.max(...rows.map(r => r[1]))), days: rows.length });

// rates: { '2026-12-24': { ILS: 3.3 }, ... }; today: the day of the run; last: the file as it is now, or null.
export function shekelOf(rates, today, last = null) {
  const rows = Object.entries(rates).map(([d, v]) => [d, v?.ILS]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (!rows.length || rows.some(([d, v]) => !/^\d{4}-\d\d-\d\d$/.test(d) || !(v > 1 && v < 10))) throw new Error('a rate is missing or out of range');
  const [date, rate] = rows.at(-1), age = (Date.parse(today) - Date.parse(date)) / 864e5;
  if (age > 7) throw new Error(`the newest rate is ${age} days old`);
  if (last && last.date <= date && Math.abs(rate / last.rate - 1) > 0.15) throw new Error(`the rate moved from ${last.rate} to ${rate}: look at it by hand`);
  const year = rows.filter(r => r[0] > back(date, 1)), decade = rows.filter(r => r[0] > back(date, 10));
  if (year.length < 200 || decade.length < 2300) throw new Error('too few days for an average');
  const byYear = [...new Set(decade.map(r => r[0].slice(0, 4)))].map(y => [Number(y), decade.filter(r => r[0].startsWith(y))]).filter(([, v]) => v.length > 100).map(([y, v]) => ({ year: y, average: sum(v).average }));
  return { date, rate: r3(rate), year: sum(year), decade: sum(decade), byYear,
    source: 'European Central Bank reference rates, through frankfurter.dev' };
}
