// SPDX-License-Identifier: AGPL-3.0-only
// Bring your documents: from the text of a file to the values on it. The file is read in the browser and never
// leaves the device. The order is always the same:
//   1. linesOf   the printed lines of a PDF, as plain text (a CSV, or text from a photo later, is lines already)
//   2. scrub     every Social Security number is taken out and every account number is cut to its last 4
//   3. kindOf    which document this is, from the words on it
//   4. readDoc   the reader for that kind (docpaper.js, docstatement.js) finds the values
// Nothing reads a line before scrub has run on it, so no Social Security number can reach a value, the screen or
// the plan. What is done with the values (where they go, what they replace) is docfields.js. Pure.
import { readStub, readW2, readReturn } from './docpaper.js?v=0479a4fe';
import { readBank, readCard, readInvest, readLoan, readBenefits } from './docstatement.js?v=0479a4fe';
import { fieldOf } from './doclist.js?v=0479a4fe';
export { DOCS, FIELDS, SOURCE, KIND_NAME } from './doclist.js?v=0479a4fe';

// A Social Security number: 123-45-6789 or 123 45 6789 (digits or a mask), or 9 digits after the words.
const SSN_NAME = String.raw`\b(ssn|ss#|ss no\.?|social security(?: (?:number|no\.?|#))?|soc\.? sec\.?(?: (?:number|no\.?|#))?)`,
  SSN_WORDS = new RegExp(SSN_NAME + String.raw`([^\d\n]{0,30}?)\d{3}[-. ]?\d{2}[-. ]?\d{4}(?!\d)`, 'gi'),
  SSN_SHAPE = /(?<![\w-])[\dxX*#]{3}[-. ][\dxX*#]{2}[-. ]\d{4}(?![\w-])/g;
// An account number: the digits after the word account, acct, card number, loan number and the like, in one run or
// in groups (1234-5678-9012, 600412-778-0931). A group that is the start of an amount (5,000.00) is not part of it.
// With no word in front: a card number in groups (3 or 4 groups, 12 digits or more), 9 or more digits in groups joined
// by dashes, or 8 or more in one run.
const ACCT_NAME =
    String.raw`\b((?:account|acct|card|loan|member|policy|routing)\b` +
    String.raw`(?:\s*(?:number|no\.?|#|nbr|num|ending(?: in)?))?[\s:#.]*)`,
  ACCT_DIGITS = String.raw`((?:[xX*\u2022.]+[ -]?)*\d+(?:-\d{2,}(?![.,]?\d)| \d{4,}(?![.,]?\d))*)(?!\d|[.,]\d)`,
  ACCT_WORDS = new RegExp(ACCT_NAME + ACCT_DIGITS, 'gi'),
  CARD_SHAPE = /(?<![\d.,])\d{4,6}(?:[ -]\d{4,6}){1,2}[ -]\d{1,6}(?![\d.,])/g,
  DASHED = /(?<![\d.,$/-])\d+(?:-\d+)+(?![\d/-]|[.,]\d)/g,
  LONG = /(?<![\d.,$])\d{8,}(?!\d|,\d{3}(?!\d)|\.\d)/g;
const tail = digits => `****${digits.slice(-4)}`;

// The text with no Social Security number in it, and with only the last 4 digits of any account number.
// Running it twice changes nothing more.
export function scrub(text) {
  return String(text ?? '')
    .replace(SSN_WORDS, '$1$2')
    .replace(SSN_SHAPE, '')
    .replace(ACCT_WORDS, (all, words, number) => {
      const digits = number.replace(/\D/g, '');
      return digits.length > 4 ? words + tail(digits) : all;
    })
    .replace(CARD_SHAPE, all => (all.replace(/\D/g, '').length >= 12 ? tail(all.replace(/\D/g, '')) : all))
    .replace(DASHED, all => (all.replace(/\D/g, '').length >= 9 ? tail(all.replace(/\D/g, '')) : all))
    .replace(LONG, tail);
}

// The printed lines of a PDF, top to bottom, scrubbed. pages: what js/import/pdf-text.js returns, one list of
// pieces { str, x, y } for each page. Pieces at the same height are one line, read left to right (as pdfRows does).
export function linesOf(pages) {
  const out = [];
  for (const items of pages ?? []) {
    const rows = new Map();
    for (const i of items) rows.set(Math.round(i.y / 3), [...(rows.get(Math.round(i.y / 3)) ?? []), i]);
    const down = [...rows.entries()].sort((a, b) => b[0] - a[0]);
    for (const [, parts] of down) {
      const text = parts
        .sort((a, b) => a.x - b.x)
        .map(i => String(i.str).trim())
        .filter(Boolean)
        .join(' ');
      if (text) out.push(scrub(text));
    }
  }
  return out;
}

// The lines of a text file (a CSV), scrubbed. Commas, tabs and quotes between the columns become spaces. Each
// line is scrubbed once more after that, so a number that stood between two commas is cut too.
export const linesOfText = text =>
  scrub(String(text ?? ''))
    .split(/\r?\n/)
    .map(l => scrub(l.replace(/[",;\t]+/g, ' ').trim()))
    .filter(Boolean);

// True when the file has almost no text in it: a scan or a photo. Takes the pages of a PDF, lines, or text.
const FEW = 25;
export function unreadable(file) {
  const text = Array.isArray(file)
    ? file
        .flat()
        .map(i => (typeof i === 'string' ? i : (i?.str ?? '')))
        .join(' ')
    : String(file ?? '');
  return text.replace(/[^a-z0-9]/gi, '').length < FEW;
}

// The words each kind of document prints. Each one found adds its points; the kind with the most points wins.
/** @type {Record<string, [number, RegExp][]>} */
const WORDS = {
  stub: [
    [3, /\b(?:pay stub|check stub|earnings statement|pay statement|pay(?:roll)? advice|statement of earnings)\b/i],
    [3, /\bnet (?:pay|check)\b|\btake[- ]home pay\b/i],
    [1, /\b(?:fed(?:eral)? (?:w\/h|withholding)|oasdi|fica)\b/i],
    [1, /\b(?:pay period|period ending|pay date|check date)\b/i],
    [1, /\b(?:ytd|year to date)\b/i],
    [1, /\bgross (?:pay|earnings)\b/i],
  ],
  w2: [
    [5, /\b(?:form )?w-2\b|\bwage and tax statement\b/i],
    [2, /\bwages, tips, other comp/i],
    [1, /\bsocial security wages\b/i],
  ],
  return: [
    [5, /\bform 1040\b|\bindividual income tax return\b/i],
    [2, /\badjusted gross income\b/i],
    [1, /\b(?:taxable income|total tax|filing status)\b/i],
  ],
  bank: [
    [2, /\b(?:beginning|opening) balance\b/i],
    [2, /\bending balance\b/i],
    [1, /\b(?:deposits|withdrawals)\b/i],
    [1, /\b(?:checking|savings) (?:account|summary|statement)\b/i],
  ],
  card: [
    [3, /\bminimum payment\b/i],
    [2, /\bnew balance\b/i],
    [2, /\bcredit (?:limit|line)\b/i],
    [1, /\b(?:annual percentage rate|apr)\b/i],
    [1, /\bpayment due date\b/i],
  ],
  invest: [
    [2, /\b(?:ending|closing|account|portfolio|market) value\b/i],
    [2, /\b(?:vested balance|retirement savings statement|investment (?:summary|statement))\b/i],
    [3, /\b(?:401\s?\(?k\)?|403\s?\(?b\)?|ira\b|brokerage\b|vested\b)/i],
    [1, /\b(?:employer|employee|your) contributions?\b/i],
    [2, /\b(?:account balance|deferrals?|participant)\b/i],
    [1, /\b(?:shares|holdings|asset allocation|change in value)\b/i],
  ],
  loan: [
    [3, /\bprincipal balance\b/i],
    [2, /\b(?:loan statement|mortgage statement|loan number|escrow)\b/i],
    [1, /\binterest rate\b/i],
    [1, /\b(?:monthly payment|amount due|payment amount)\b/i],
  ],
  benefits: [
    [4, /\b(?:benefits summary|benefits statement|open enrollment|benefit elections|total rewards)\b/i],
    [2, /\b(?:employer|company) match\b|\bmatch(?:es)? \d/i],
    [1, /\bper (?:paycheck|pay period)\b/i],
    [1, /\b(?:medical|dental|vision)\b/i],
  ],
};
const ENOUGH = 3;

// How strongly the words say each kind of document: [{ kind, n }], the most points first.
export function kindPoints(lines) {
  const text = (lines ?? []).map(scrub).join('\n');
  return Object.entries(WORDS)
    .map(([kind, list]) => ({ kind, n: list.reduce((sum, [worth, re]) => sum + (re.test(text) ? worth : 0), 0) }))
    .sort((a, b) => b.n - a.n);
}
// Which document these lines are: 'stub', 'w2', 'return', 'bank', 'card', 'invest', 'loan' or 'benefits'.
// null when the words do not say.
export function kindOf(lines) {
  const points = kindPoints(lines);
  return points[0].n >= ENOUGH && points[0].n > points[1].n ? points[0].kind : null;
}

const READERS = {
  stub: readStub,
  w2: readW2,
  return: readReturn,
  bank: readBank,
  card: readCard,
  invest: readInvest,
  loan: readLoan,
  benefits: readBenefits,
};

// The values on a document of this kind: [{ k, label, v, line }]. The lines are scrubbed first, so the printed
// line that comes back with each value is safe to show.
export function readDoc(lines, kind) {
  const read = READERS[kind];
  if (!read) return [];
  return read((lines ?? []).map(scrub)).map(x => ({ ...x, label: fieldOf(kind, x.k)?.label ?? x.k }));
}
