// SPDX-License-Identifier: AGPL-3.0-only
// The spreadsheet for Google Sheets: a copy of the laid-out workbook (js/sheet/planbook.js) that keeps only
// formulas Google works out too. Pure.

// The functions Excel and Google Sheets both work out the same way. The workbook uses seven of them today.
export const BOTH_KNOW = [
  ...['IF', 'AND', 'OR', 'NOT', 'IFERROR', 'SUM', 'MIN', 'MAX', 'ABS', 'ROUND', 'ROUNDUP', 'ROUNDDOWN', 'INT'],
  ...['AVERAGE', 'COUNT', 'FV', 'PV', 'PMT', 'NPER', 'RATE', 'INDEX', 'MATCH', 'YEAR', 'MONTH'],
];
export const functionsIn = f => [...String(f).matchAll(/([A-Z][A-Z0-9.]*)\s*\(/g)].map(m => m[1]);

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
