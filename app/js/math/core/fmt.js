// SPDX-License-Identifier: AGPL-3.0-only
// Number words used by the math explanations and the screens. No math lives here.

// A number that is not known is never printed as a mark or a zero: it says so in words.
export const UNKNOWN = 'not known yet';
export const money = n => {
  if (n == null || !Number.isFinite(n)) return UNKNOWN;
  const s = '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
  return n < 0 && s !== '$0' ? '-' + s : s;
};
// Dollars with cents, for a pay stub line: $1,234.50.
export const cents = n =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// Money for a chart's axis: $870k, $2.5M.
export const short = v =>
  Math.abs(v) >= 1e6 ? `$${num(v / 1e6)}M` : Math.abs(v) >= 1e3 ? `$${Math.round(v / 1e3)}k` : money(v);
export const cap = s => s[0].toUpperCase() + s.slice(1); // a capital first letter
export const pct = (n, d = 0) => (n == null ? UNKNOWN : (n * 100).toFixed(d) + '%');
export const num = (n, d = 1) => (n == null ? UNKNOWN : Number(n.toFixed(d)).toLocaleString('en-US'));

// A date n months (or days) from now, as "Mar 2027" or "Jan 15".
export const addMonths = (now, n) => new Date(now.getFullYear(), now.getMonth() + n, Math.min(now.getDate(), 28));
export const addDays = (now, n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
// The device's own day, 'YYYY-MM-DD': a day starts at local midnight, not at midnight in London.
export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Names in one sentence: "a", "a and b", "a, b and c".
export const listed = xs => [xs.slice(0, -1).join(', '), ...xs.slice(-1)].filter(Boolean).join(' and ');
export const monthYear = d => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
export const dayMonth = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
// A saved day ('YYYY-MM-DD') with its year: "Dec 26, 2026".
export const dayYear = iso =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// A count of months that may be a part of one: "1 month", "2.5 months".
export const mo = v => `${num(v)} ${num(v) === '1' ? 'month' : 'months'}`;

export const months = n => {
  if (n == null) return UNKNOWN;
  if (n < 12) return `${n} ${n === 1 ? 'month' : 'months'}`;
  const y = Math.floor(n / 12),
    m = n % 12;
  return `${y} ${y === 1 ? 'year' : 'years'}${m ? ` ${m} ${m === 1 ? 'month' : 'months'}` : ''}`;
};

// A number the way people type it: "1,800", "$1,800.50", "5k", "1.2m", "(500)", "1.800,00", "about 1800", "$2,400/mo".
// Two numbers with a dash ("1800-2000") are a range: the middle. Null when there is no number in it, or it is under 0.
export function typed(text) {
  const t = String(text ?? '')
    .trim()
    .toLowerCase()
    .replace(/(\d)\s(?=\d{3}\b)/g, '$1'); // "1 800" is 1800
  if (/^-\s*[\d$.]/.test(t)) return null;
  const one = m => {
    let d = m[1];
    // 1.800,00 (a comma for the cents) reads as 1800.00; otherwise a comma only groups thousands.
    d =
      /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(d) || /^\d+,\d{2}$/.test(d)
        ? d.replace(/\./g, '').replace(',', '.')
        : d.replace(/,/g, '');
    const times = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }[m[2]] ?? 1;
    return parseFloat(d) * times;
  };
  const found = [...t.matchAll(/(\d[\d.,]*)\s*(k|thousand|million|m(?![a-z]))?/g)].map(one).filter(Number.isFinite);
  if (!found.length) return null;
  return found.length >= 2 && /\d\s*(-|to)\s*\$?\d/.test(t) ? (found[0] + found[1]) / 2 : found[0];
}

// The app's own names in the words of someone who has never opened it: the page is often read by a parent, a partner
// or another adviser.
const PLAIN = [
  [/^Work optional \(FI\)$/, 'Work optional'],
  [/^High-interest debt \(8% and up\) gone$/, 'High-interest debt gone'],
  [/^Not yet accounted for paid off$/, 'The rest of what you owe paid off'],
  [/your retirement number/, 'the amount you need'],
];
export const plain = s => PLAIN.reduce((t, [a, b]) => t.replace(a, b), s);
