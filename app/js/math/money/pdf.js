// SPDX-License-Identifier: AGPL-3.0-only
// Rows from the text of a PDF statement (js/import/pdf-text.js gives the pieces of each page with where they sit):
// a printed line that starts with a date and ends with an amount is a row. A year the line leaves out is the first
// year printed on the statement. A minus, or CR after the amount, marks the other direction.
const MONEY = '-?\\$?[\\d,]+\\.\\d{2}';
// A date, perhaps a second date (the day it posted), the words, the amount, and perhaps a running balance. The date
// is 10/03, 10/03/26, 10-03, or the month by name (Oct 3, 03 Oct), and may carry a mark (10/03/26*).
const MON = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec',
  NAMED = `(?:(?:${MON})[a-z]*\\.?\\s+\\d{1,2}|\\d{1,2}\\s+(?:${MON})[a-z]*\\.?)(?:,?\\s+\\d{4})?`,
  ANY = `(?:\\d{1,2}[\\/-]\\d{1,2}(?:[\\/-]\\d{2,4})?|${NAMED})\\*?`;
const PDF_LINE = new RegExp(
  `^(${ANY})\\s+(?:${ANY}\\s+)?(.+?)\\s+(-?)\\$?([\\d,]+\\.\\d{2})(-|\\s?CR)?(?:\\s+${MONEY})?$`,
  'i'
);
// The month, day and year (when printed) of a date as a statement writes it.
function dayOf(text) {
  const t = text.replace('*', '').toLowerCase(),
    n = /^(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?$/.exec(t);
  if (n) return { m: +n[1], d: +n[2], y: n[3] };
  const mon = new RegExp(MON).exec(t)?.[0],
    nums = t.match(/\d+/g) ?? [];
  return { m: MON.split('|').indexOf(mon) + 1, d: +nums[0], y: nums.find(x => x.length === 4) };
}
export function pdfRows(pages, year = new Date().getFullYear()) {
  const rows = [],
    two = s => s.padStart(2, '0'),
    said = /\b(20\d\d)\b/.exec(
      pages
        .flat()
        .map(i => i.str)
        .join(' ')
    )?.[1];
  for (const items of pages) {
    const lines = new Map();
    for (const i of items) lines.set(Math.round(i.y / 3), [...(lines.get(Math.round(i.y / 3)) ?? []), i]);
    for (const parts of lines.values()) {
      const text = parts
          .sort((a, b) => a.x - b.x)
          .map(i => i.str.trim())
          .filter(Boolean)
          .join(' '),
        m = PDF_LINE.exec(text);
      if (!m) continue;
      const on = dayOf(m[1]),
        y = on.y ? (on.y.length === 2 ? `20${on.y}` : on.y) : (said ?? year);
      rows.push({
        date: `${y}-${two(String(on.m))}-${two(String(on.d))}`,
        description: m[2],
        amount: +m[4].replace(/,/g, '') * (m[3] || m[5] ? -1 : 1),
      });
    }
  }
  return rows;
}
