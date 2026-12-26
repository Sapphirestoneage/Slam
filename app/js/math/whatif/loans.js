// SPDX-License-Identifier: AGPL-3.0-only
// How a loan is paid back: a level payment, a federal student loan month by month, and what each income-driven plan
// asks for. Numbers in, numbers out.
import { REF } from '../core/ref.js?v=b047a86d';

// A level payment that clears an amount at a yearly rate over so many months.
export const levelPayment = (amount, rate, n) =>
  rate ? (amount * rate) / 12 / (1 - (1 + rate / 12) ** -n) : amount / n;

// A federal student loan, month by month at one payment for up to so many months. Interest is simple: what a
// payment leaves unpaid waits beside the principal. On RAP that unpaid interest is waived, and a payment that
// takes less than $50 off the principal gets up to $50 more taken off. What is left at the end is forgiven.
// Same rules as repay in js/math/studentloan.js.
export function repay({ balance, rate, payment, months, rap = false }) {
  const match = REF.loans.rap.principalMatch;
  let owed = balance,
    waiting = 0,
    paid = 0,
    n = 0;
  while (owed + waiting > 0.005 && n < months) {
    n += 1;
    const interest = (owed * rate) / 12,
      pay = Math.min(payment, owed + waiting + interest);
    paid += pay;
    if (rap) {
      const toInterest = Math.min(pay, interest),
        toOwed = pay - toInterest;
      owed = Math.max(0, owed - toOwed - (toOwed < match ? Math.min(match, toInterest) : 0));
    } else {
      waiting += interest;
      const toInterest = Math.min(pay, waiting);
      waiting -= toInterest;
      owed = Math.max(0, owed - (pay - toInterest));
    }
  }
  return { months: n, paid, forgiven: owed + waiting > 0.005 ? owed + waiting : 0 };
}

// The payments the income-driven plans ask for. income: pay for the year less pre-tax saving.
export function planPayments({ income, family, kids, old, balance, rate }) {
  const L = REF.loans,
    poverty = L.poverty.base + L.poverty.perPerson * Math.max(0, family - 1),
    standard = levelPayment(balance, rate, L.standardYears * 12),
    share = old ? L.ibr.oldPct : L.ibr.newPct,
    band = L.rap.bands.reduce((r, [over, x]) => (income > over ? x : r), 0);
  return {
    standard,
    // IBR: a share of income over 150% of the poverty line, never more than the standard payment.
    ibr: Math.min(standard, Math.max(0, share * (income - L.ibr.povertyMultiple * poverty)) / 12),
    // RAP: a share of all income by band, less $50 a child, never under $10.
    rap: Math.max(L.rap.minimum, (income * band) / 12 - L.rap.perDependent * kids),
  };
}
