// SPDX-License-Identifier: AGPL-3.0-only
// Reading a bank or card file, however the bank wrote it. What the rows mean (groups, pay, repeats) is actual.js.
import { outAsMinus } from './actual.js?v=cd4cef84';

// A bank or card file as text, however the bank wrote it: commas, tabs or semicolons between the columns; summary
// lines above the header; a column named "Details" or "Account Name" beside the real description; no header at all.
// csv is js/import/csv.js. Returns the rows sortOut reads: { date, description, amount }, money out as minus.
export function readBank(text, csv) {
  const t = String(text ?? ''),
    head = t.split(/\r?\n/, 12).join('\n'),
    count = c => head.split(c).length,
    sep = count('\t') > count(',') ? '\t' : count(';') > count(',') ? ';' : ',';
  // 1.600,00 and 03.10.2026 (a semicolon file) become 1600.00 and 2026-10-03.
  const plain = c =>
    /^-?\d{1,3}(\.\d{3})*,\d{2}$|^-?\d+,\d{2}$/.test(c)
      ? c.replace(/\./g, '').replace(',', '.')
      : c.replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, '$3-$2-$1');
  const table =
    sep === ','
      ? csv.parseCsv(t)
      : t
          .split(/\r?\n/)
          .filter(l => l.trim())
          .map(l => l.split(sep).map(c => plain(c.trim().replace(/^"|"$/g, ''))));
  // The header: the first of the top lines that names a date and an amount.
  const maps = table.slice(0, 15).map(r => bankMap(r, csv)),
    at = maps.findIndex(m => m.date != null && (m.amount != null || m.debit != null || m.credit != null));
  if (at >= 0) return outAsMinus(csv.toTransactions(table.slice(at), maps[at]));
  // No header: find the columns by what is in them.
  const cols = Math.max(0, ...table.slice(0, 10).map(r => r.length)),
    most = test =>
      [...Array(cols).keys()].find(
        c => table.slice(0, 10).filter(r => test(r[c] ?? '')).length > table.slice(0, 10).length / 2
      ),
    date = most(c => csv.isoDate(c) != null),
    amount = most(c => /^[-(]?\$?[\d,]+\.\d{2}\)?$/.test(c.trim())),
    len = c => table.slice(0, 10).reduce((n, r) => n + (r[c] ?? '').length, 0),
    description = [...Array(cols).keys()].filter(c => c !== date && c !== amount).sort((x, y) => len(y) - len(x))[0];
  if (date == null || amount == null) return [];
  return outAsMinus(
    csv.toTransactions(
      table,
      { date, description: description ?? null, amount, debit: null, credit: null },
      { hasHeader: false }
    )
  );
}
// The columns of a header line. The description is the column named exactly for it before one that only contains the
// word: Chase's "Details" (DEBIT, CREDIT) and Rocket Money's "Account Name" are not what was bought.
function bankMap(headers, csv) {
  const map = csv.guessMap(headers),
    names = headers.map(x => String(x).trim().toLowerCase()),
    exact = ['description', 'name', 'payee', 'merchant', 'memo', 'beschreibung']
      .map(w => names.indexOf(w))
      .find(i => i >= 0);
  if (exact != null) map.description = exact;
  if (map.date == null) map.date = names.findIndex(x => x === 'datum') >= 0 ? names.indexOf('datum') : null;
  if (map.amount == null) map.amount = names.indexOf('betrag') >= 0 ? names.indexOf('betrag') : null;
  return map;
}
