// SPDX-License-Identifier: AGPL-3.0-only
// A statement file read into three numbers for the spending map (where-does-my-money-go.html): needs, wants and pay in
// an average month. It reuses the importers the coach side already has (js/import/apps.js: Rocket Money, Monarch, a
// bank CSV; js/import/csv.js for a header nobody knows) and the same merchant words. Rows are read and dropped: only
// the three numbers leave this file. Pure.
import { parseCsv, guessMap } from '../import/csv.js';
import { readFile, readTransactions, matchOne } from '../import/apps.js';
import { RULES } from '../registry/assumptions.js';

const DAY = 86400000, MONTH = 30.44;
const round = v => Math.round(v);

// The rows of a CSV, money out as a minus. A header no app writes is guessed from its words (date, description, amount).
export function rowsOfCsv(text, ref) {
  const read = readFile(text, ref);
  if (read.problem) return { problem: read.problem };
  if (read.fmt.id) return { name: read.fmt.id === 'bank' ? 'your bank file' : read.fmt.name, fmt: read.fmt, list: read.transactions };
  const map = guessMap(read.headers);
  if (map.date == null || map.description == null || (map.amount == null && map.debit == null && map.credit == null)) return { problem: 'This file needs a date, a description and an amount column. Export a CSV of transactions from your bank or card and try that one.' };
  const fmt = { id: 'bank', name: 'Bank CSV', map: { ...map, merchant: [map.description] }, sign: 'out-negative' };
  return { name: 'your bank file', fmt, list: outAsMinus(readTransactions(parseCsv(text), fmt, ref)) };
}
// Banks write money out as a minus, many cards as a plus. The side with more rows is money out (a statement is mostly spending).
export function outAsMinus(list) {
  return list.filter(t => t.amount > 0).length > list.length / 2 ? list.map(t => ({ ...t, amount: -t.amount })) : list;
}
// Rows of a PDF statement (app/js/math/money/pdf.js pdfRows) in the same shape.
export const rowsOfPdf = rows => ({ name: 'your PDF statement', fmt: { id: null, name: 'PDF' }, list: outAsMinus(rows.map(r => ({ ...r, merchant: r.description, appCategory: null, account: null, ignored: false }))) });

// Needs, wants and pay in an average month. A spending row with no match counts as a want, and the answer says how much.
export function splitFromRows({ list, fmt, name }, ref) {
  const good = (list || []).filter(t => t.date && Number.isFinite(t.amount) && t.amount !== 0);
  if (!good.length) return { problem: 'No rows with a date and an amount were found in that file.' };
  const times = good.map(t => Date.parse(`${t.date}T12:00:00Z`)), days = (Math.max(...times) - Math.min(...times)) / DAY + 1, months = Math.max(1, days / MONTH);
  const wantSet = new Set(RULES.splitWants.map(s => s.toLowerCase()));
  let needs = 0, wants = 0, loose = 0, pay = 0, left = 0; const by = {};
  for (const t of good) {
    const m = matchOne(t, { doc: { settings: {} }, ref, lines: [], incomes: [], debts: [], fmt });
    if (m.kind === 'income') { if (m.sure !== 'Not matched') pay += Math.abs(t.amount); else left++; continue; }
    if (m.kind !== 'spend') { left++; continue; }
    const out = -t.amount; // a refund comes back off its own side
    const cat = m.newCategory ?? null, want = !cat || wantSet.has(cat.toLowerCase());
    if (want) wants += out; else needs += out;
    if (!cat) loose += out;
    by[cat ?? 'No match'] = (by[cat ?? 'No match'] ?? 0) + out;
  }
  const per = v => round(Math.max(0, v) / months), spent = needs + wants;
  return {
    name, rows: good.length, days: round(days), months: Math.round(months * 10) / 10, leftOut: left,
    needs: per(needs), wants: per(wants), takeHome: pay > 0 ? per(pay) : null,
    looseShare: spent > 0 ? Math.max(0, loose) / spent : 0,
    tops: Object.entries(by).map(([label, v]) => ({ label, value: per(v), want: label === 'No match' || wantSet.has(label.toLowerCase()) })).filter(x => x.value > 0).sort((a, b) => b.value - a.value).slice(0, 8),
  };
}
export const splitFromCsv = (text, ref) => { const r = rowsOfCsv(text, ref); return r.problem ? r : splitFromRows(r, ref); };
