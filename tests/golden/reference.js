// SPDX-License-Identifier: AGPL-3.0-only
// Reference answers for features that are not built yet (SLAM-NIGHT-1, Task 8, Dec 26 2026). Each case holds the
// inputs, the answer Eli stated, and hand math that works the answer out again. Like expected.js, this file never
// imports the app's code. run.js prints every row as TODO until the app has the function the case is waiting for;
// a TODO row is counted and never fails the run. To switch a case on, add its function to BUILT in run.js.
// "stated" is the reference. "hand" is this file's own number. What is still open for a case is listed under "gap".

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

// ---- 2. Windfall: where each dollar of extra money would go, in the order of the road ----
// A what-if on the client as they stand today (Eli, Dec 26 2026: "something that hasn't happened yet but might
// happen. Use industry standard."). The Task 1 client, age 28, with both cards filled in and $500 saved.
//   In a month: 2,900 x 26 / 12 = 6,283.33.
//   Out a month: 4,850 of spending + card minimums (1% of the balance plus a month of interest:
//   5,000 x (0.01 + 0.25 / 12) = 154.17 and 2,000 x (0.01 + 0.22 / 12) = 56.67) = 5,060.83. Left: 1,222.50.
// The rule (standard practice, and the app's own ladder in app/js/math/core/flow.js):
//   1. Starter emergency fund up to $1,000: 1,000 - 500 saved = 500.
//   2. Heavy debt (8% and up): 5,000 + 2,000 = 7,000.
//   3. The rest of the full emergency fund. The full fund is months of the expenses that remain, in total, and the
//      starter fund is its first part. The windfall has paid the cards, so their minimums are no longer going out:
//      28 / 5 = 5.6 months x 4,850 = 27,160 in all, so 27,160 - 1,000 = 26,160 still to fill.
//   4. Invested: what is left.
// $12,870: 500, 7,000, 5,370, 0.
// $40,000: 500, 7,000, 26,160, 6,340.
// First stated, before the rule was set: $12,870 goes 500, 7,000, 5,370, 0 (the same) and $40,000 goes 500, 7,000,
// 28,023, 4,477. That 28,023 was 5.6 x 5,004.17 (out with only card 1 filled in, its minimum included), counted on
// top of the starter fund.
function windfall({ amount, age, saved, spending, debts }) {
  let left = amount;
  const take = want => {
    const got = Math.max(0, Math.min(left, want));
    left -= got;
    return got;
  };
  const starter = take(STARTER - saved),
    debt = take(debts.filter(d => d.rate >= HEAVY).reduce((sum, d) => sum + d.bal, 0)),
    full = take((age / BIG_E_DIVISOR) * spending - Math.max(STARTER, saved));
  return { starter, debt, full, invested: left };
}
const cardMinimum = d => d.bal * (0.01 + d.rate / 12);
const debts = [
  { kind: 'card', bal: 5000, rate: 0.25 },
  { kind: 'card', bal: 2000, rate: 0.22 },
];
const client = {
  age: 28,
  saved: 500,
  in: (2900 * 26) / 12,
  spending: 4850, // the five spending groups, no debt payments
  out: 4850 + debts.reduce((sum, d) => sum + cardMinimum(d), 0), // 5,060.83
  debts,
};
client.left = client.in - client.out; // 1,222.50
const small = windfall({ ...client, amount: 12870 }),
  large = windfall({ ...client, amount: 40000 });
const windfallCase = {
  id: 'windfall',
  title: 'Windfall',
  waitingFor: 'windfall in app/js/math (not built yet)',
  inputs: { client, amounts: [12870, 40000] },
  rows: [
    { key: 'Out a month today', kind: 'cash', stated: 5061, hand: client.out },
    { key: 'Left a month today', kind: 'cash', stated: 1222, hand: client.left },
    { key: '$12,870: starter fund', kind: 'cash', stated: 500, hand: small.starter },
    { key: '$12,870: debt', kind: 'cash', stated: 7000, hand: small.debt },
    { key: '$12,870: full emergency fund', kind: 'cash', stated: 5370, hand: small.full },
    { key: '$12,870: invested', kind: 'cash', stated: 0, hand: small.invested },
    { key: '$40,000: starter fund', kind: 'cash', stated: 500, hand: large.starter },
    { key: '$40,000: debt', kind: 'cash', stated: 7000, hand: large.debt },
    { key: '$40,000: full emergency fund', kind: 'cash', stated: 26160, hand: large.full },
    { key: '$40,000: invested', kind: 'cash', stated: 6340, hand: large.invested },
  ],
  // Still open.
  gap: [
    'The client\u2019s student loan has no amount yet, so no payment for it is in the $4,850. Once it is filled in, ' +
      'its payment is an expense that remains and the full fund grows by 5.6 times it.',
    'The $4,850 of spending is worked back from Eli\u2019s first figures ($5,004 out less card 1\u2019s minimum of ' +
      '$154.17). The five groups that make it up are not stated.',
  ],
};

// ---- 3. Rent or buy, version 2: month by month, whoever pays less invests the difference ----
// Stated rules: the difference invested at 9% a year, rent and the home both rise 3% a year, selling costs 6%.
// $400,000 home, 10% down, 6.5% for 30 years: the loan is 360,000 and the payment is
// 360,000 x (0.065 / 12) / (1 - (1 + 0.065 / 12)^-360) = 2,275.44. Agrees with the stated answer.
// The year buying pulls ahead is the first year the owner (home less 6% to sell, less the loan, plus what they
// invested) has at least what the renter has (the cash up front and every month's difference, invested).
// Owning costs are counted (Eli, Dec 26 2026: "use industry standard"): property tax 1.1%, home insurance 0.5% and
// upkeep 1% of the home's value that year, so they rise with the home; mortgage insurance of 0.5% of the loan a year
// until 20% of the price is paid down (80% owed); 3% of the price to buy. With them the hand math gives the stated
// answers: not ahead in 30 years at $2,300 rent, ahead in year 5 at $3,000 rent. (With the loan payment alone,
// buying would be ahead in year 2 at both rents.)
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
  inputs: { home, rents: [2300, 3000], owningCosts: OWNING },
  rows: [
    { key: 'Payment a month', kind: 'cent', stated: 2275.44, hand: low.payment },
    { key: 'Rent $2,300: year buying is ahead', kind: 'exact', stated: 'not in 30 years', hand: low.ahead },
    { key: 'Rent $3,000: year buying is ahead', kind: 'exact', stated: 5, hand: high.ahead },
  ],
  gap: [],
};

export const REFERENCE = [opportunity, windfallCase, rentBuyCase];

// Does a number match the stated answer? Cash within $1, a payment within a cent, a year or a word exactly.
export const agrees = (kind, got, want) =>
  kind === 'exact' ? got === want : typeof got === 'number' && Math.abs(got - want) <= (kind === 'cent' ? 0.005 : 1);
