// SPDX-License-Identifier: AGPL-3.0-only
// Rows from the text of a PDF statement (js/import/pdf-text.js gives the pieces of each page with where they sit):
// a printed line that starts with a date and ends with an amount is a row. A year the line leaves out is the first
// year printed on the statement. A minus, or CR after the amount, marks the other direction.
const DATE = '\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?',
  MONEY = '-?\\$?[\\d,]+\\.\\d{2}';
// A date, perhaps a second date (the day it posted), the words, the amount, and perhaps a running balance.
const PDF_LINE = new RegExp(
  `^(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{2,4}))?\\s+(?:${DATE}\\s+)?(.+?)\\s+(-?)\\$?([\\d,]+\\.\\d{2})(-|\\s?CR)?(?:\\s+${MONEY})?$`
);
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
      const y = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : (said ?? year);
      rows.push({
        date: `${y}-${two(m[1])}-${two(m[2])}`,
        description: m[4],
        amount: +m[6].replace(/,/g, '') * (m[5] || m[7] ? -1 : 1),
      });
    }
  }
  return rows;
}
