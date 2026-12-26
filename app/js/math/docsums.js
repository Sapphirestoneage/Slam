// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: the numbers of one paper, checked against each other. A paper adds up: gross pay minus
// what comes out is the take-home pay, a statement's start plus money in minus money out is its end, and the
// boxes of a W-2 follow from each other. numberChecks marks the values that break a check as "Check this one",
// with the reason; inOrder gives the fields of a paper from its top to its bottom, for "Read it to me".
// The same checks run on a picture just read and on numbers said aloud on a call. Pure.
import { FIELDS } from './doclist.js?v=21f3c9a5';
import { REF } from './ref.js?v=21f3c9a5';
import { cents, pct } from './fmt.js?v=21f3c9a5';

const T = REF.tax,
  SS = T.socialSecurityRate,
  MED = T.medicareRate,
  MED_TOP = MED + T.additionalMedicareRate;
// What comes out of a paycheck, and the part of it that Social Security and Medicare are not worked out on.
const OUT = 'federal ss medicare state city k401 roth401k health dental vision hsa fsa'.split(' '),
  BEFORE_FICA = OUT.slice(7);
const near = (a, b, by = 1) => Math.abs(a - b) <= by + 1e-9;
const AMOUNT = /\d[\d,]*\.\d+/g,
  n = s => Number(String(s).replace(/,/g, '')),
  amounts = line => (String(line ?? '').match(AMOUNT) ?? []).map(n);
// The amount printed right after this one on its line (the year so far), with no word between the two.
function rightAfter(line, v) {
  const found = [...String(line ?? '').matchAll(AMOUNT)],
    at = found.findIndex(m => n(m[0]) === v),
    next = found[at + 1];
  return at >= 0 && next && !/[a-z]/i.test(line.slice(found[at].index, next.index)) ? n(next[0]) : null;
}

// A pay stub. lines: its printed lines, when there are some (the year so far and the hours are read from them).
function stub(v, has, mark, values, lines) {
  const outs = OUT.filter(k => has(k)),
    sum = k => k.reduce((s, x) => s + (v[x] ?? 0), 0),
    left = v.gross - sum(outs),
    off = `Gross pay minus what comes out is ${cents(left)}, and the take-home pay here is ${cents(v.net)}.`;
  if (has('gross', 'net') && !near(left, v.net)) mark(['gross', ...outs, 'net'], off);
  // The year so far stands right after this paycheck's amount on the same line. It is never the smaller one.
  for (const x of values) {
    const year = typeof x.v === 'number' ? rightAfter(x.line, x.v) : null;
    if (year != null && year < x.v) mark([x.k], 'The year so far is below this paycheck.');
  }
  if (has('gross', 'ytd_gross') && v.ytd_gross < v.gross)
    mark(['gross', 'ytd_gross'], 'Gross pay so far this year is below this one paycheck.');
  // An earnings line prints hours, a rate and the pay: the first two multiply to the third. (Two small numbers
  // and then the pay: a line with no rate on it prints the pay second, and is left alone.)
  for (const line of lines.filter(l => /\b(?:regular|hourly|overtime|holiday)\b/i.test(l))) {
    const [a, b, pay] = amounts(line);
    if (pay != null && a < 1000 && b < 1000 && pay >= Math.max(a, b) && !near(a * b, pay, Math.max(1, pay * 0.005)))
      mark(['gross'], `Hours times rate is ${cents(a * b)}, and the pay on that line is ${cents(pay)}.`);
  }
  const base = has('gross') ? v.gross - sum(BEFORE_FICA) : 0,
    fica = (k, name, rate, top) => {
      if (has('gross', k) && v[k] > 0 && (v[k] > top * v.gross + 1 || v[k] < rate * base * 0.9 - 1))
        mark([k, 'gross'], `${name} is near ${pct(rate, 2)} of pay: about ${cents(rate * base)} here.`);
    };
  fica('ss', 'Social Security', SS, SS);
  fica('medicare', 'Medicare', MED, MED_TOP);
}

// A W-2: Social Security and Medicare tax follow from their wages, and no tax is more than the pay it is on.
function w2(v, has, mark) {
  if (has('w2_3', 'w2_4') && !near(v.w2_4, v.w2_3 * SS))
    mark(['w2_3', 'w2_4'], `Box 4 is ${pct(SS, 1)} of box 3: ${cents(v.w2_3 * SS)}.`);
  if (has('w2_5', 'w2_6') && (v.w2_6 < v.w2_5 * MED - 1 || v.w2_6 > v.w2_5 * MED_TOP + 1))
    mark(['w2_5', 'w2_6'], `Box 6 is ${pct(MED, 2)} of box 5: ${cents(v.w2_5 * MED)}.`);
  if (has('w2_3', 'w2_5') && v.w2_3 > v.w2_5 + 1) mark(['w2_3', 'w2_5'], 'Box 3 is never more than box 5.');
  for (const [tax, pay] of ['2 1', '17 16', '19 18'].map(x => x.split(' ').map(box => `w2_${box}`)))
    if (has(tax, pay) && v[tax] >= v[pay]) mark([tax, pay], 'The tax is as big as the pay it was taken from.');
}

// The values of one paper that break a check: { k: [reason] }. values: [{ k, v, line }] as a reader gives them
// (line may be missing). lines: the printed lines of the paper, when there are some.
export function numberChecks(kind, values, lines = []) {
  const v = Object.fromEntries(values.map(x => [x.k, x.v])),
    has = (...keys) => keys.every(k => typeof v[k] === 'number'),
    out = {},
    mark = (keys, why) => keys.filter(k => k in v).forEach(k => (out[k] = [...new Set([...(out[k] ?? []), why])]));
  if (kind === 'stub') stub(v, has, mark, values, lines);
  if (kind === 'w2') w2(v, has, mark);
  const BANK = ['bank_begin', 'bank_in', 'bank_out', 'bank_end'],
    end = v.bank_begin + v.bank_in - v.bank_out;
  if (kind === 'bank' && has(...BANK) && !near(end, v.bank_end))
    mark(BANK, `The start plus money in minus money out is ${cents(end)}, and the end here is ${cents(v.bank_end)}.`);
  if (kind === 'card' && has('card_min', 'card_bal') && v.card_min > v.card_bal + 1)
    mark(['card_min', 'card_bal'], 'The minimum payment is more than the balance.');
  if (kind === 'loan' && has('loan_escrow', 'loan_pay') && v.loan_escrow > v.loan_pay)
    mark(['loan_escrow', 'loan_pay'], 'The escrow part is more than the whole payment.');
  if (kind === 'return') {
    if (has('f_11', 'f_12', 'f_15') && v.f_15 > Math.max(0, v.f_11 - v.f_12) + 1)
      mark(['f_11', 'f_12', 'f_15'], 'Line 15 is line 11 minus line 12, or less.');
    if (has('f_34', 'f_37') && v.f_34 > 0 && v.f_37 > 0)
      mark(['f_34', 'f_37'], 'A return has a refund or an amount you owe, not both.');
  }
  return out;
}

// A pay stub from its top to its bottom: how often, the earnings, the taxes, what else comes out, the take-home pay.
const STUB = ['every', 'gross', 'ytd_gross', ...OUT, 'net'];
/** The fields of one kind of paper in the order the paper prints them. */
export const inOrder = kind =>
  kind === 'stub' ? STUB.map(k => FIELDS.stub.find(f => f.k === k)) : (FIELDS[kind] ?? []).filter(f => !f.quiet);
