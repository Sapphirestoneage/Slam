// SPDX-License-Identifier: AGPL-3.0-only
// Plan versus what happened. Takes the rows of a bank or card file (already read into date, description, amount),
// sorts each one into a spending group by the words in its description, and sets a month of real spending next to
// the plan. Only the totals are kept; the rows never leave the screen. Pure.
import { val, spending } from './picture.js?v=1275ea8b';
import { money, monthYear } from './fmt.js?v=1275ea8b';

export const GROUPS = [
  ['spend_home', 'Home'],
  ['spend_food', 'Food'],
  ['spend_move', 'Getting around'],
  ['spend_bills', 'Bills and subscriptions'],
  ['spend_fun', 'Fun and everything else'],
];
export const SKIP = 'skip';

const clean = s =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
// The name a place goes by from month to month: no store numbers, dates or card digits.
export const placeOf = d =>
  clean(d)
    .replace(/[#*]?\d[\d\-/.#*]*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);

const plain = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The group for one description: the person's own choice for that place, else the first word that matches (a whole
// word or the start of one), else "Fun and everything else".
export function groupOf(description, words, mine = {}) {
  const d = clean(description);
  return mine[placeOf(d)] ?? words.find(([w]) => new RegExp(`(^|[^a-z0-9])${plain(w)}`).test(d))?.[1] ?? 'spend_fun';
}

// One file's rows with money out as a minus. Banks write it that way; many cards write it as a plus. The side with
// more rows is taken as money out (a statement is mostly spending).
export function outAsMinus(rows) {
  const plus = rows.filter(r => r.amount > 0).length > rows.length / 2;
  return plus ? rows.map(r => ({ ...r, amount: -r.amount })) : rows;
}

// Sort the rows. rows: [{ date: 'YYYY-MM-DD', description, amount }], money out as a minus. Money in is left out.
export function sortOut(rows, words, mine = {}) {
  const good = rows.filter(r => r.date && Number.isFinite(r.amount) && r.amount !== 0);
  if (!good.length) return null;
  const days = good.map(r => Date.parse(r.date)),
    months = Math.max(1, Math.round((Math.max(...days) - Math.min(...days)) / 86400000 / 30.44));
  const groups = Object.fromEntries(GROUPS.map(([k]) => [k, 0])),
    places = {};
  let left = 0;
  for (const r of good) {
    const out = -r.amount;
    if (out <= 0) continue;
    const g = groupOf(r.description, words, mine),
      name = placeOf(r.description) || 'no name';
    if (g === SKIP) left += out;
    else groups[g] += out;
    places[name] ??= { name, group: g, total: 0, count: 0 };
    places[name].total += out;
    places[name].count += 1;
  }
  for (const k of Object.keys(groups)) groups[k] = Math.round((groups[k] / months) * 100) / 100;
  const dates = good.map(r => r.date).sort();
  return {
    months,
    from: dates[0],
    to: dates.at(-1),
    count: good.length,
    groups,
    leftOut: Math.round((left / months) * 100) / 100,
    // The biggest places, so a wrong group is easy to spot and move.
    places: Object.values(places)
      .sort((a, b) => b.total - a.total)
      .slice(0, 12),
  };
}

// The plan next to what happened, a month. got: the saved totals (p.actual) or a fresh sortOut.
export function versus(p, got) {
  if (!got) return null;
  const rows = GROUPS.map(([k, label]) => ({ k, label, plan: val(p, k) ?? 0, actual: got.groups[k] ?? 0 })),
    yearly = (val(p, 'yearly') ?? 0) / 12,
    plan = spending(p).v ?? 0,
    actual = rows.reduce((n, r) => n + r.actual, 0);
  return {
    rows,
    yearly,
    plan,
    actual,
    diff: actual - plan,
    // The months the files cover: "Oct 2026", or "Oct 2026 to Dec 2026".
    when: [...new Set([got.from, got.to].map(d => monthYear(new Date(`${d}T12:00`))))].join(' to '),
    how:
      `${got.count} rows from ${got.from} to ${got.to}, counted as ${got.months} ${got.months === 1 ? 'month' : 'months'}. ` +
      `Each row is sorted by the words in its description. Paychecks, transfers, card and loan payments are left out ` +
      `(${money(got.leftOut)} a month). Money coming in is left out too, so a refund does not lower a group. ` +
      (yearly
        ? `Your plan also spreads ${money(yearly)} a month of yearly things; here they show in the month they land.`
        : ''),
  };
}
