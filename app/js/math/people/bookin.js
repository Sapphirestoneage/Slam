// SPDX-License-Identifier: AGPL-3.0-only
// The spreadsheet, out and back. Out: the laid-out workbook (js/sheet/planbook.js) gets one more column on the tab
// "My plan" that names each row, and a copy for Google Sheets keeps only formulas Google works out too. Back: a
// changed file is compared with the plan as it is now, one line for each number that differs. Only a plain number
// in a row the person gave comes in; a cell that holds a formula never does. Pure: the screen reads the file.
import { book } from './book.js?v=b047a86d';
import { money, pct } from '../core/fmt.js?v=b047a86d';
/** @typedef {import('../../types.js').Plan} Plan */

export const PLAN_TAB = 'My plan',
  ID_HEAD = 'SLAM id (leave as is)',
  ID_COL = 5;

// The functions Excel and Google Sheets both work out the same way. The workbook uses seven of them today.
export const BOTH_KNOW = [
  ...['IF', 'AND', 'OR', 'NOT', 'IFERROR', 'SUM', 'MIN', 'MAX', 'ABS', 'ROUND', 'ROUNDUP', 'ROUNDDOWN', 'INT'],
  ...['AVERAGE', 'COUNT', 'FV', 'PV', 'PMT', 'NPER', 'RATE', 'INDEX', 'MATCH', 'YEAR', 'MONTH'],
];
export const functionsIn = f => [...String(f).matchAll(/([A-Z][A-Z0-9.]*)\s*\(/g)].map(m => m[1]);

// The row names, as the last column of "My plan". laid: planBookPlan(data); data: book(p).
export function withIds(laid, data) {
  const tab = laid.sheets.find(s => s.name === PLAN_TAB);
  tab.rows[0][ID_COL] = { v: ID_HEAD, s: 'head' };
  data.rows.forEach(
    (r, i) => (tab.rows[i + 1][ID_COL] = { v: r.id ?? null, s: r.section !== undefined ? 'band' : 'key' })
  );
  tab.widths[ID_COL] = 22;
  return laid;
}

// The same workbook for Google Sheets: a formula that uses a function Google does not have becomes its value.
// swapped counts them (none today; the test holds it there).
export function forGoogle(laid) {
  let swapped = 0;
  const safe = c => {
    if (!c?.f || functionsIn(c.f).every(fn => BOTH_KNOW.includes(fn))) return c;
    swapped++;
    return { v: c.cached ?? null, s: 'app', fmt: c.fmt };
  };
  return { ...laid, sheets: laid.sheets.map(s => ({ ...s, rows: s.rows.map(row => (row || []).map(safe)) })), swapped };
}

// How a number reads in a line, and what fits in its place.
const SHAPES = {
  money: { say: money, ok: v => v >= 0 },
  age: { say: v => String(v), ok: v => v >= 0 && v <= 120 },
  rate: { say: v => pct(v, 1), ok: v => v >= 0 && v <= 0.5 }, // 0.04 is 4%: a 4 typed there does not fit
  share: { say: v => pct(v), ok: v => v > 0 && v <= 5 },
  joy: { say: v => String(v), ok: v => Number.isInteger(v) && v >= 1 && v <= 5 },
};
const same = (a, b) => Math.abs(a - b) < 0.00005; // a rate of 0.035 is not 0.04; a balance is the same to the cent

// grid: the file as readWorkbook gives it ({ tab: rows }, grid._formulas[tab] the cells that hold a formula).
// Returns { ok: false, why } for a file that is not a SLAM export, else
// { ok, rows: [{ id, label, was, now, to, say }] to tick, left: [words] for what changed and stays as it is }.
/** @param {Plan} p */
export function sheetDiff(p, grid, opts = {}, at = new Date()) {
  const file = grid?.[PLAN_TAB];
  if (!file || file[0]?.[ID_COL] !== ID_HEAD)
    return { ok: false, why: 'That file is not a spreadsheet exported from SLAM, so nothing was changed.' };
  const formulas = grid._formulas?.[PLAN_TAB] ?? new Set(),
    mine = new Map(
      book(p, opts, at)
        .rows.filter(r => r.id)
        .map(r => [r.id, r])
    ),
    rows = [],
    left = [];
  file.forEach((cells, i) => {
    const r = mine.get(cells?.[ID_COL]),
      now = cells?.[2];
    if (!r || i === 0) return;
    const holds = formulas.has(`${i}:2`),
      shape = SHAPES[r.shape ?? 'money'];
    if (r.f) {
      if (!holds) left.push(`${r.label} is worked out from the other numbers, so it stays as it is.`);
    } else if (holds) left.push(`${r.label} holds a formula now, so it stays as it is. A plain number comes in.`);
    else if (typeof now !== 'number' || !Number.isFinite(now)) {
      if (now != null && now !== '') left.push(`${r.label}: "${now}" is not a number, so it stays as it is.`);
    } else if (same(now, r.v ?? 0)) return;
    else if (!r.to) left.push(`${r.label} comes from other answers, so change it in the app.`);
    else if (!shape.ok(now)) left.push(`${r.label}: ${now} does not fit there, so it stays as it is.`);
    else
      rows.push({
        id: r.id,
        label: r.label,
        was: r.v ?? 0,
        now,
        to: r.to,
        say: `${r.label}: ${shape.say(r.v ?? 0)} to ${shape.say(now)}`,
      });
  });
  return { ok: true, rows, left };
}

// Puts the ticked lines into the plan. Called inside one store.change, so one Undo brings the old plan back.
/** @param {Plan} p */
export function bringIn(p, picks) {
  for (const { to, now } of picks) {
    const [where, key, field] = to.split(':');
    if (where === 'a') {
      p.a[key] = now;
      (p.st ??= {})[key] = 'close';
    } else if (where === 'accounts' || where === 'debts') {
      const x = (p[where] ?? []).find(y => String(y.id) === key);
      if (!x) continue;
      x[field] = now;
      x.st = { ...(x.st || {}), [field]: 'close' };
    } else if (where === 'joy') (p.joy ??= {})[key] = now;
    else p[where] = { ...p[where], [key]: now }; // assume, later
  }
  return p;
}
