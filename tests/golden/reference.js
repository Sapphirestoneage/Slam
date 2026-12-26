// SPDX-License-Identifier: AGPL-3.0-only
// Reference answers for features that are not built yet (SLAM-NIGHT-1, Task 8, Dec 26 2026). Each case holds the
// inputs, the answer Eli stated, and hand math that works the answer out again. Like expected.js, this file never
// imports the app's code. run.js prints every row as TODO until the app has the function the case is waiting for;
// a TODO row is counted and never fails the run. To switch a case on, add its function to BUILT in run.js.
// "stated" is the reference. "hand" is this file's own number. Where the two differ, the stated answer stays and the
// case says why under "gap".

// Eli's planning rules used here.
const REAL = 0.07; // 7% a year after inflation
const MONTH = (1 + REAL) ** (1 / 12); // the same growth, one month at a time
const BIG_E_DIVISOR = 5; // full emergency fund: (age / 5) months of what goes out
const STARTER = 1000; // starter emergency fund
const HEAVY = 0.08; // heavy debt: 8% or more

// Money paid in at the end of each month for `months`, then left alone for `rest` more months.
const grown = (aMonth, months, rest = 0) => ((aMonth * (MONTH ** months - 1)) / (MONTH - 1)) * MONTH ** rest;

// ---- 1. Opportunity cost: what the same dollars become, invested at 7% real and grown by the month ----
// $1,000 once, 31 years: 1,000 x 1.07^31 = 8,145.11.
// $100 a month, 31 years: 372 payments, each at month end = 126,369.46.
// $300 a month for 5 years (60 payments = 21,358.09), then left 26 more years (x 1.07^26) = 124,037.84.
// All three agree with the stated answers to the dollar.
const opportunity = {
  id: 'opportunity',
  title: 'Opportunity cost',
  waitingFor: 'opportunityCost in app/js/math (not built yet)',
  inputs: {
    real: REAL,
    paidAt: 'month end',
    cases: [
      { once: 1000, years: 31 },
      { aMonth: 100, years: 31 },
      { aMonth: 300, years: 5, thenLeftYears: 26 },
    ],
  },
  rows: [
    { key: '$1,000 once, 31 years', kind: 'cash', stated: 8145, hand: 1000 * MONTH ** (31 * 12) },
    { key: '$100 a month, 31 years', kind: 'cash', stated: 126369, hand: grown(100, 31 * 12) },
    { key: '$300 a month for 5 years, left 26 more', kind: 'cash', stated: 124038, hand: grown(300, 60, 26 * 12) },
  ],
};

// ---- 2. Windfall: where each dollar of extra money goes, in the order of the road ----
// The Task 1 client (age 28) with both cards filled in. Eli's figures: $500 saved, $5,004 out a month, $1,279 left.
// Order: starter emergency fund up to $1,000, then heavy debt (8% and up), then the full emergency fund, then invest.
//   Starter fund: 1,000 - 500 saved = 500.
//   Heavy debt: 5,000 at 25% + 2,000 at 22% = 7,000.
//   Full fund: 28 / 5 = 5.6 months x 5,004 = 28,022.40, counted on top of the starter fund.
//   Invested: what is left.
// $12,870: 500, 7,000, 5,370, 0. Agrees with the stated answer.
// $40,000: 500, 7,000, 28,022, 4,478. Agrees within $1: the stated 28,023 is 5.6 x 5,004.17, the amount before
// rounding (2,900 x 26 / 12 = 6,283.33 in, less 1,279.17 left).
function windfall({ amount, age, saved, out, debts }) {
  let left = amount;
  const take = want => {
    const got = Math.max(0, Math.min(left, want));
    left -= got;
    return got;
  };
  const starter = take(STARTER - saved),
    debt = take(debts.filter(d => d.rate >= HEAVY).reduce((sum, d) => sum + d.bal, 0)),
    full = take((age / BIG_E_DIVISOR) * out);
  return { starter, debt, full, invested: left };
}
const client = {
  age: 28,
  saved: 500,
  out: 5004,
  left: 1279,
  debts: [
    { kind: 'card', bal: 5000, rate: 0.25 },
    { kind: 'card', bal: 2000, rate: 0.22 },
  ],
};
const small = windfall({ ...client, amount: 12870 }),
  large = windfall({ ...client, amount: 40000 });
const windfallCase = {
  id: 'windfall',
  title: 'Windfall',
  waitingFor: 'windfall in app/js/math (not built yet)',
  inputs: { client, amounts: [12870, 40000] },
  rows: [
    { key: '$12,870: starter fund', kind: 'cash', stated: 500, hand: small.starter },
    { key: '$12,870: debt', kind: 'cash', stated: 7000, hand: small.debt },
    { key: '$12,870: full emergency fund', kind: 'cash', stated: 5370, hand: small.full },
    { key: '$12,870: invested', kind: 'cash', stated: 0, hand: small.invested },
    { key: '$40,000: starter fund', kind: 'cash', stated: 500, hand: large.starter },
    { key: '$40,000: debt', kind: 'cash', stated: 7000, hand: large.debt },
    { key: '$40,000: full emergency fund', kind: 'cash', stated: 28023, hand: large.full },
    { key: '$40,000: invested', kind: 'cash', stated: 4477, hand: large.invested },
  ],
  // Open, for Eli. The stated answers stay the reference until he says otherwise.
  gap: [
    'The $40,000 split only works out when the full fund is counted on top of the $1,000 starter fund. The app today ' +
      'counts the starter fund as the first part of the full fund (app/js/math/flow.js, ladder). That way the split ' +
      'is 500, 7,000, 27,022, 5,478.',
    '$5,004 out and $1,279 left are this client with only card 1 filled in. With card 2 ($2,000 at 22%) its minimum ' +
      'adds about $57: $5,061 out, $1,222 left, a full fund of 28,341, and 4,159 invested.',
    'Once the cards are paid, their minimums (about $211 a month) stop going out. Whether the full fund is sized ' +
      'before or after that is not stated. Here it is sized before.',
  ],
};

// ---- 3. Rent or buy, version 2: month by month, whoever pays less invests the difference ----
// Stated rules: the difference invested at 9% a year, rent and the home both rise 3% a year, selling costs 6%.
// $400,000 home, 10% down, 6.5% for 30 years: the loan is 360,000 and the payment is
// 360,000 x (0.065 / 12) / (1 - (1 + 0.065 / 12)^-360) = 2,275.44. Agrees with the stated answer.
// The year buying pulls ahead is the first year the owner (home less 6% to sell, less the loan, plus what they
// invested) has at least what the renter has (the cash up front and every month's difference, invested).
// The stated rules do not list what owning costs beyond the loan. With the loan payment alone, buying is ahead in
// year 2 at both rents, which is not the stated answer. With the costs of the app's first version added (property
// tax 1.1%, insurance 0.5% and upkeep 1% of the home's value a year, mortgage insurance of 0.5% of the loan a year
// while more than 80% of the price is owed, and 3% of the price to buy) the hand math gives the stated answers:
// not ahead in 30 years at $2,300 rent, ahead in year 5 at $3,000 rent.
const OWNING = { carry: 0.011 + 0.005 + 0.01, pmi: 0.005, buy: 0.03 };
function rentOrBuy({ price, down, rate, rent, invest, up, sell }, cost = OWNING) {
  const cash = price * down,
    loan = price - cash,
    r = rate / 12,
    g = (1 + invest) ** (1 / 12),
    payment = (loan * r) / (1 - (1 + r) ** -360);
  let owed = loan,
    owner = 0,
    renter = cash + price * cost.buy, // the renter keeps the cash up front, invested
    ahead = null;
  for (let m = 0; m < 360 && ahead == null; m += 1) {
    const rise = (1 + up) ** Math.floor(m / 12), // rent and costs step up once a year
      owning = payment + ((cost.carry * price) / 12) * rise + (owed > 0.8 * price ? (loan * cost.pmi) / 12 : 0),
      renting = rent * rise;
    owner *= g;
    renter *= g;
    if (owning > renting) renter += owning - renting;
    else owner += renting - owning;
    owed -= payment - owed * r;
    if ((m + 1) % 12 === 0) {
      const year = (m + 1) / 12,
        sale = price * (1 + up) ** year;
      if (sale * (1 - sell) - owed + owner >= renter) ahead = year;
    }
  }
  return { payment, ahead: ahead ?? 'not in 30 years' };
}
const home = { price: 400000, down: 0.1, rate: 0.065, invest: 0.09, up: 0.03, sell: 0.06 };
const low = rentOrBuy({ ...home, rent: 2300 }),
  high = rentOrBuy({ ...home, rent: 3000 });
const rentBuyCase = {
  id: 'rentbuy2',
  title: 'Rent or buy v2',
  waitingFor: 'rent or buy, version 2, in app/js/math (not built yet; MONEY.rentbuy is the first version)',
  inputs: { home, rents: [2300, 3000], owningCostsAssumed: OWNING },
  rows: [
    { key: 'Payment a month', kind: 'cent', stated: 2275.44, hand: low.payment },
    { key: 'Rent $2,300: year buying is ahead', kind: 'exact', stated: 'not in 30 years', hand: low.ahead },
    { key: 'Rent $3,000: year buying is ahead', kind: 'exact', stated: 5, hand: high.ahead },
  ],
  gap: [
    'The two years only work out with owning costs the stated rules do not list. This file adds the ones from the ' +
      'app\u2019s first version: property tax 1.1%, insurance 0.5%, upkeep 1%, mortgage insurance 0.5% of the loan ' +
      'under 20% yours, 3% to buy. With the loan payment alone, buying is ahead in year 2 at both rents.',
  ],
};

export const REFERENCE = [opportunity, windfallCase, rentBuyCase];

// Does a number match the stated answer? Cash within $1, a payment within a cent, a year or a word exactly.
export const agrees = (kind, got, want) =>
  kind === 'exact' ? got === want : typeof got === 'number' && Math.abs(got - want) <= (kind === 'cent' ? 0.005 : 1);
