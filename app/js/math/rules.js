// SPDX-License-Identifier: AGPL-3.0-only
// Every assumption the app uses, in one place, with where it comes from. Change a number here and every screen follows.

export const RULES = {
  realReturn: 0.07,      // a year, after inflation. Eli's client default (Oct 28 2026); same as data/reference-2026.json.
  withdrawal: 0.04,      // the 4% rule (Trinity Study). FI number = yearly spending / 0.04 = 25 times spending.
  retireAge: 65,         // the age "on track" is measured against until the player picks their own.
  littleE: 1000,         // little e: $1,000 for small emergencies (Eli, Nov 3 2026; RULES.littleE in js/registry/assumptions.js).
  bigEDivisor: 5,        // Rule of 5: age / 5 = months of spending for big e (Eli, Nov 5 2026).
  heavyApr: 0.08,        // heavy debt: 8% APR or more, or a heavy kind below (Eli, Nov 3 2026).
  cardMinPct: 0.01,      // card minimum: 1% of the balance plus a month of interest, at least $25 (common issuer formula).
  cardMinFloor: 25,
  maxMonths: 70 * 12,    // projections stop after 70 years.
};

// Debt kinds. heavy: counts as heavy debt at any rate. rate: a typical APR to start from. minPct: a typical minimum as
// a share of the balance when the player does not know it (cards use the formula above instead).
export const DEBT_KINDS = {
  card:     { name: 'Credit card',   heavy: true,  rate: 0.24,  minPct: null },
  student:  { name: 'Student loan',  heavy: false, rate: 0.065, minPct: 0.011 },
  car:      { name: 'Car loan',      heavy: false, rate: 0.08,  minPct: 0.02 },
  personal: { name: 'Personal loan', heavy: true,  rate: 0.14,  minPct: 0.03 },
  medical:  { name: 'Medical bill',  heavy: true,  rate: 0,     minPct: 0.04 },
  bnpl:     { name: 'Buy now, pay later', heavy: true, rate: 0, minPct: 0.25 },
  family:   { name: 'Money owed to family or friends', heavy: false, rate: 0, minPct: 0.03 },
  other:    { name: 'Other debt',    heavy: false, rate: 0.1,   minPct: 0.03 },
};

// Paychecks a month for each pay rhythm.
export const PAYS_A_MONTH = { week: 52 / 12, two_weeks: 26 / 12, twice: 2, month: 1, varies: 1 };
