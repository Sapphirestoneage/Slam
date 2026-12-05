// SPDX-License-Identifier: AGPL-3.0-only
// Number words used by the math explanations and the screens. No math lives here.

export const money = n => {
  if (n == null || !Number.isFinite(n)) return '?';
  const s = '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
  return n < 0 ? '-' + s : s;
};
// Money for a chart's axis: $870k, $2.5M.
export const short = v =>
  Math.abs(v) >= 1e6 ? `$${num(v / 1e6)}M` : Math.abs(v) >= 1e3 ? `$${Math.round(v / 1e3)}k` : money(v);
export const pct = (n, d = 0) => (n == null ? '?' : (n * 100).toFixed(d) + '%');
export const num = (n, d = 1) => (n == null ? '?' : Number(n.toFixed(d)).toLocaleString('en-US'));

// A date n months (or days) from now, as "Mar 2027" or "Jan 15".
export const addMonths = (now, n) => new Date(now.getFullYear(), now.getMonth() + n, Math.min(now.getDate(), 28));
export const addDays = (now, n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
export const monthYear = d => d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
export const dayMonth = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export const months = n => {
  if (n == null) return '?';
  if (n < 12) return `${n} ${n === 1 ? 'month' : 'months'}`;
  const y = Math.floor(n / 12),
    m = n % 12;
  return `${y} ${y === 1 ? 'year' : 'years'}${m ? ` ${m} ${m === 1 ? 'month' : 'months'}` : ''}`;
};
