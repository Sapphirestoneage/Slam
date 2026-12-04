// SPDX-License-Identifier: AGPL-3.0-only
// Every assumption the app uses, in one place, with where it comes from. Change a number here and every screen follows.

export const RULES = {
  realReturn: 0.07,      // a year, after inflation. Eli's client default (Oct 28 2026); same as data/reference-2026.json.
  withdrawal: 0.04,      // the 4% rule (Trinity Study). FI number = yearly spending / 0.04 = 25 times spending.
  retireAge: 65,         // the age "on track" is measured against until the player picks their own.
  littleE: 1000,         // little e: $1,000 for small emergencies (Eli, Nov 3 2026; RULES.littleE in js/registry/assumptions.js).
  bigEDivisor: 5,        // Rule of 5: age / 5 = months of spending for big e (Eli, Nov 5 2026).
  heavyApr: 0.08,        // heavy debt: 8% APR or more (Eli, Nov 3 2026), plus payday-type loans. 0% debts are not heavy.
  cardMinPct: 0.01,      // card minimum: 1% of the balance plus a month of interest, at least $25 (common issuer formula).
  cardMinFloor: 25,
  iraLimit: 7500,        // 2026 IRA limit (data/reference-2026.json, IRS Notice 2025-67). Quiet Quitting FI's yearly minimum.
  maxMonths: 70 * 12,    // projections stop after 70 years.
};

// Debt kinds. heavy: heavy at any rate (payday-type loans). rate: a typical APR to start from. minPct: a typical
// minimum as a share of the balance when the player does not know it (cards use the formula above). inSpending: the
// payment is already in a spending group (a mortgage is in Home), so it is not added again.
export const DEBT_KINDS = {
  card:     { name: 'Credit card',   rate: 0.24,  minPct: null },
  student:  { name: 'Student loan',  rate: 0.065, minPct: 0.011 },
  car:      { name: 'Car loan',      rate: 0.08,  minPct: 0.02 },
  mortgage: { name: 'Mortgage',      rate: 0.065, minPct: 0.006, inSpending: true },
  personal: { name: 'Personal loan', rate: 0.14,  minPct: 0.03 },
  payday:   { name: 'Payday or cash advance', heavy: true, rate: 3.0, minPct: 0.5 },
  medical:  { name: 'Medical bill',  rate: 0,     minPct: 0.04 },
  bnpl:     { name: 'Buy now, pay later', rate: 0, minPct: 0.25 },
  family:   { name: 'Family or friends', rate: 0, minPct: 0.03 },
  other:    { name: 'Other debt',    rate: 0.1,   minPct: 0.03 },
};

// Account kinds and which bucket each one counts in: cash (cushion), retire, invest, or home (net worth only).
export const ACCOUNT_KINDS = {
  checking:  { name: 'Checking',              bucket: 'cash' },
  savings:   { name: 'Savings',               bucket: 'cash', sub: 'A regular savings account' },
  hysa:      { name: 'High-yield savings',    bucket: 'cash', sub: 'Online savings that pays more' },
  cashhome:  { name: 'Cash on hand',          bucket: 'cash' },
  k401:      { name: '401(k) or 403(b)',      bucket: 'retire' },
  ira:       { name: 'Traditional IRA',       bucket: 'retire' },
  roth:      { name: 'Roth IRA',              bucket: 'retire' },
  hsa:       { name: 'HSA',                   bucket: 'invest', sub: 'Health savings account' },
  brokerage: { name: 'Brokerage',             bucket: 'invest', sub: 'Stocks and funds outside retirement' },
  crypto:    { name: 'Crypto',                bucket: 'invest' },
  home:      { name: 'Home value',            bucket: 'home', sub: 'What it would sell for' },
  otheracct: { name: 'Something else',        bucket: 'invest' },
};

// Statuses a line can have. gone: drops out of the math. noPayment: still owed, no payment due right now.
export const STATUSES = {
  card:     [['using', 'Using it'], ['paydown', 'Paying it down, not adding'], ['frozen', "Can't spend on it (frozen or maxed)"], ['idle', 'Open, not using'], ['paid', 'Paid off'], ['closed', 'Closed']],
  debt:     [['paying', 'Paying it'], ['deferred', 'Paused or deferred'], ['paid', 'Paid off']],
  accounts: [['active', 'Active'], ['idle', 'Not using'], ['locked', "Locked (can't reach it fast)"], ['closed', 'Closed']],
};
export const GONE = ['paid', 'closed'];

// Jobs a line can have (Eli, Dec 2 2026). One main hub and one main card at most. The list order is the ranking.
export const JOBS = {
  accounts: [['hub', 'Main hub', 'Pay lands here, bills come out'], ['spend', 'Everyday spending', 'Day-to-day buying'], ['save', 'Savings bucket', 'Little e, big e or a goal'], ['backup', 'Backup', 'Open, kept just in case']],
  card: [['main', 'Main card', 'Everyday buying'], ['bills', 'Bills card', 'Subscriptions and bills'], ['backup', 'Backup', 'Kept open, rarely used']],
};
export const ONE_ONLY = ['hub', 'main'];
export const BUCKETS = [['littlee', 'Little e'], ['bige', 'Big e'], ['goal', 'A goal']];
export const JOB_KINDS = ['checking', 'savings', 'hysa', 'cashhome', 'card'];

// Paychecks a month for each pay rhythm.
export const PAYS_A_MONTH = { week: 52 / 12, two_weeks: 26 / 12, twice: 2, month: 1, varies: 1 };

// Level 2: spending once work is optional, compared with today.
export const RETIRE_SPEND = { less30: 0.7, less15: 0.85, same: 1, more15: 1.15 };
