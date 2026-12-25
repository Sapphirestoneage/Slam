// SPDX-License-Identifier: AGPL-3.0-only
// The tax facts of the 24 made-up households (app/test/clients.js), in plain terms, for tax year 2026. Every amount
// is for the whole year unless its name says otherwise. No real person's numbers are here.
// Two readers use this file and neither reads the other's work:
//   1. The proof writer (app/test/proof/expected.js and WORKED.md) works out each answer from public IRS, SSA and
//      state rules. It does not read app/js/math.
//   2. app/test/proof.test.js gives the same facts to the app's math and compares.
// state: 'NYC' (New York City resident), 'NY' (New York State, outside the city), 'none' (a state with no income
// tax), or { lives, works } for two states.
// pay: the paycheck of the person's job today. every: 'week' (52), 'two_weeks' (26), 'twice' (24), 'month' (12).
// w4: the 2020 or later Form W-4. step2: the box in Step 2(c). step3: the dollar amount in Step 3. a, b, c: Step 4.
// pretax: money taken from pay before tax. k401 is a traditional 401(k). The rest are cafeteria plan lines
// (section 125), and commuter is a qualified transit benefit.
// Every W-2 job is covered by a retirement plan at work when k401 or roth401k is above 0.
const w4 = (more = {}) => ({ step2: false, step3: 0, a: 0, b: 0, c: 0, ...more });
const pre = (more = {}) => ({ k401: 0, hsa: 0, health: 0, dental: 0, vision: 0, fsa: 0, commuter: 0, ...more });

export const HOUSEHOLDS = [
  {
    id: 'cards',
    filing: 'single',
    state: 'NYC',
    age: 28,
    wages: 78000,
    pay: { every: 'two_weeks', gross: 3000, w4: w4(), pretax: pre({ health: 1560 }), roth401k: 0 },
    studentLoanInterest: 1155,
    assets: 2700,
    debts: 30700,
  },
  { id: 'family-home', filing: 'single', state: 'NY', age: 23, selfEmployment: 27600, assets: 1400, debts: 4000 },
  {
    id: 'home-buyer',
    filing: 'single',
    state: 'NYC',
    age: 27,
    wages: 165000,
    pay: {
      every: 'two_weeks',
      gross: 6346.15,
      w4: w4(),
      pretax: pre({ k401: 13200, health: 2080, commuter: 1560 }),
      roth401k: 0,
    },
    assets: 104000,
    debts: 0,
  },
  {
    id: 'part-time',
    filing: 'single',
    state: 'none',
    age: 26,
    wages: 12500,
    pay: { every: 'two_weeks', gross: 480.77, w4: w4(), pretax: pre(), roth401k: 0 },
    // A parent can claim this person as a dependent: no. They support themselves.
    // Assets were 8,100 at first. The $2,000 in the side business's checking account is theirs too (a sole owner),
    // so it is counted (see the mismatch log in WORKED.md).
    assets: 10100,
    debts: 0,
  },
  {
    id: 'between',
    filing: 'single',
    state: 'NY',
    age: 25,
    // Laid off in 2025. Unemployment for 13 weeks of 2026 at $504 a week, then a job from April to December.
    unemployment: 6552,
    wages: 54000,
    pay: { every: 'two_weeks', gross: 2769.23, w4: w4(), pretax: pre({ health: 1300 }), roth401k: 0 },
    assets: 38700,
    debts: 0,
  },
  {
    id: 'freelancer',
    filing: 'single',
    state: 'NYC',
    age: 34,
    selfEmployment: 74400,
    // Buys a marketplace plan alone. The benchmark (second lowest cost silver) plan costs $9,360 for the year.
    marketplace: { people: 1, benchmarkYear: 9360 },
    assets: 25200,
    debts: 3200,
  },
  {
    id: 'couple-kids',
    filing: 'joint',
    state: 'NY',
    age: 38,
    spouseAge: 36,
    wages: 122000,
    spouseWages: 76000,
    pay: {
      every: 'two_weeks',
      gross: 4692.31,
      w4: w4({ step2: true, step3: 4400 }),
      pretax: pre({ k401: 7200, health: 5200, dental: 520, fsa: 2600 }),
      roth401k: 0,
    },
    spousePretax: pre({ k401: 3000 }),
    kidsUnder17: 2,
    careCost: 9000,
    careKids: 1,
    mortgageInterest: 20100,
    propertyTax: 9800,
    giving: 1500,
    assets: 702500,
    debts: 369500,
  },
  {
    id: 'one-income',
    filing: 'joint',
    state: 'none',
    age: 32,
    spouseAge: 30,
    wages: 92000,
    pay: {
      every: 'twice',
      gross: 3833.33,
      w4: w4({ step3: 4400 }),
      pretax: pre({ health: 6000, dental: 480, vision: 120 }),
      roth401k: 0,
    },
    kidsUnder17: 2,
    assets: 5600,
    debts: 15200,
  },
  {
    id: 'spark',
    filing: 'single',
    state: 'none',
    age: 25,
    wages: 105000,
    pay: {
      every: 'two_weeks',
      gross: 4038.46,
      w4: w4(),
      pretax: pre({ k401: 8400, hsa: 2400, health: 1040 }),
      roth401k: 8400,
    },
    assets: 80000,
    debts: 0,
  },
  {
    id: 'negative',
    filing: 'single',
    state: 'NYC',
    age: 31,
    wages: 46800,
    pay: {
      every: 'week',
      gross: 900,
      w4: w4(),
      pretax: pre(),
      roth401k: 0,
      // A court order takes $75 from each paycheck, after tax.
      afterTax: { garnishment: 75 },
    },
    studentLoanInterest: 2040,
    assets: 140,
    debts: 53400,
  },
  {
    id: 'single-parent',
    filing: 'head',
    state: 'NY',
    age: 41,
    wages: 71000,
    pay: {
      every: 'two_weeks',
      gross: 2730.77,
      w4: w4({ step3: 2700 }),
      pretax: pre({ k401: 1440, health: 3120 }),
      roth401k: 0,
    },
    // One child aged 9. The parent they help qualifies as a dependent (under the income line, more than half
    // support). One child under 17 and one other dependent.
    kidsUnder17: 1,
    otherDependents: 1,
    careCost: 4200,
    careKids: 1,
    assets: 23300,
    debts: 3900,
  },
  {
    id: 'near-retired',
    filing: 'single',
    state: 'NY',
    age: 61,
    wages: 112000,
    pay: {
      every: 'two_weeks',
      gross: 4307.69,
      w4: w4(),
      pretax: pre({ k401: 14400, health: 2600 }),
      roth401k: 0,
    },
    mortgageInterest: 2170,
    propertyTax: 7400,
    // Social Security: the statement says $2,700 a month at full retirement age. Born in 1965.
    socialSecurity: { pia: 2700, born: 1965, claimAges: [62, 67, 70] },
    assets: 1010000,
    debts: 62000,
  },
  {
    id: 'retired',
    filing: 'single',
    state: 'none',
    age: 78,
    // Social Security benefits $25,200 for the year. Takes $18,000 from a traditional IRA.
    socialSecurityBenefits: 25200,
    iraWithdrawals: 18000,
    // The required withdrawal for 2026: the IRA held $265,000 on December 31 2025. Born in 1948.
    rmd: { balancePriorYearEnd: 265000, ageThisYear: 78 },
    assets: 694000,
    debts: 0,
  },
  {
    id: 'student',
    filing: 'single',
    state: 'NY',
    age: 20,
    // A campus job. Parents claim this student as a dependent.
    wages: 6200,
    dependentOfAnother: true,
    pay: { every: 'two_weeks', gross: 238.46, w4: w4(), pretax: pre(), roth401k: 0 },
    assets: 1200,
    debts: 18000,
  },
  {
    id: 'high-spender',
    filing: 'single',
    state: 'NYC',
    age: 35,
    wages: 190000,
    pay: {
      every: 'two_weeks',
      gross: 7307.69,
      w4: w4(),
      pretax: pre({ k401: 12000, health: 1820 }),
      roth401k: 0,
    },
    assets: 119000,
    // Debts were 0 at first. The card is paid in full each month, but today's $4,100 balance is still owed (see
    // the mismatch log in WORKED.md).
    debts: 4100,
  },
  {
    id: 'unsure',
    filing: 'single',
    state: 'none',
    age: 30,
    wages: 56000,
    pay: { every: 'month', gross: 4666.67, w4: w4(), pretax: pre(), roth401k: 0 },
    assets: 2000,
    debts: 9000,
  },
  {
    id: 'three-adults',
    filing: 'joint',
    state: 'NY',
    age: 44,
    spouseAge: 43,
    wages: 88000,
    spouseWages: 64000,
    pay: {
      every: 'two_weeks',
      gross: 3384.62,
      w4: w4({ step2: true }),
      pretax: pre({ k401: 3600, health: 4160 }),
      roth401k: 0,
    },
    spousePretax: pre(),
    // The brother pays $700 a month toward the home's costs. It is his share of costs, not rent for profit, and
    // is not income here. He is not a dependent.
    mortgageInterest: 16700,
    propertyTax: 8200,
    assets: 520200,
    debts: 268000,
  },
  {
    id: 'no-income',
    filing: 'single',
    state: 'none',
    age: 52,
    // No pay this year. Takes nothing from the IRA. Interest on savings: $1,640.
    interest: 1640,
    assets: 132100,
    debts: 0,
  },
  {
    id: 'high-income',
    filing: 'joint',
    state: 'NYC',
    age: 45,
    spouseAge: 44,
    wages: 480000,
    spouseWages: 240000,
    pay: {
      every: 'twice',
      gross: 20000,
      w4: w4({ step2: true }),
      pretax: pre({ k401: 24500, health: 6000 }),
      roth401k: 0,
    },
    spousePretax: pre({ k401: 24500 }),
    kidsUnder17: 2,
    // The mortgage was taken out in 2021 for $1,200,000 to buy the home. Interest paid in 2026: $63,250 on an
    // average balance of $1,150,000.
    mortgageInterest: 63250,
    mortgageAverageBalance: 1150000,
    propertyTax: 31000,
    giving: 12000,
    assets: 4194000,
    debts: 1150000,
  },
  {
    id: 'two-states',
    filing: 'single',
    // Lives in New Jersey, works every day at an office in New York State (not a city resident).
    state: { lives: 'NJ', works: 'NY' },
    age: 36,
    wages: 104000,
    pay: {
      every: 'two_weeks',
      gross: 4000,
      w4: w4(),
      pretax: pre({ k401: 4800, health: 1560 }),
      roth401k: 0,
    },
    assets: 68800,
    debts: 17500,
  },
  {
    id: 'job-change',
    filing: 'single',
    state: 'NYC',
    age: 33,
    // Two jobs in 2026, one after the other. Job A, January to June: $48,000 of wages in 13 biweekly paychecks.
    // Job B, July to December: $66,000 in 13 biweekly paychecks of $5,076.92. Each employer withheld as if its
    // pay ran all year. The 401(k) is at job B only.
    wages: 114000,
    jobs: [
      { months: 'Jan to Jun', wages: 48000, paychecks: 13, grossEach: 3692.31, pretax: pre({ health: 780 }) },
      {
        months: 'Jul to Dec',
        wages: 66000,
        paychecks: 13,
        grossEach: 5076.92,
        pretax: pre({ k401: 5280, health: 780 }),
      },
    ],
    pay: {
      every: 'two_weeks',
      gross: 5076.92,
      w4: w4(),
      // For one paycheck of job B: 5280 / 13 of 401(k) and 780 / 13 of health.
      pretaxEach: pre({ k401: 406.15, health: 60 }),
      roth401k: 0,
    },
    studentLoanInterest: 563,
    assets: 84100,
    debts: 12500,
  },
  {
    id: 'variable',
    filing: 'single',
    state: 'none',
    age: 29,
    // Base pay $52,000 and commission $26,000 for the year. One usual paycheck has base pay only.
    wages: 78000,
    pay: {
      every: 'two_weeks',
      gross: 2000,
      w4: w4(),
      pretax: pre({ k401: 1920, health: 1300 }),
      roth401k: 0,
    },
    assets: 21900,
    debts: 15800,
  },
  {
    id: 'retired-couple',
    filing: 'joint',
    state: 'NY',
    age: 68,
    spouseAge: 66,
    // Social Security $51,600 for the two. A private employer's pension $15,000. From a traditional IRA $30,000.
    socialSecurityBenefits: 51600,
    pension: 15000,
    iraWithdrawals: 30000,
    assets: 1395000,
    debts: 0,
  },
  {
    id: 'head-hsa',
    filing: 'head',
    state: 'none',
    age: 34,
    wages: 58000,
    pay: {
      every: 'two_weeks',
      gross: 2230.77,
      w4: w4({ step3: 2200 }),
      pretax: pre({ k401: 2160, hsa: 1300, health: 2080 }),
      roth401k: 0,
    },
    kidsUnder17: 1,
    careCost: 7800,
    careKids: 1,
    // Evening classes toward a first degree (year 3 of 4, at least half time): $3,000 of tuition paid.
    tuition: 3000,
    tuitionFirstFourYears: true,
    assets: 15400,
    debts: 1900,
  },
];
