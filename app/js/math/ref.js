// SPDX-License-Identifier: AGPL-3.0-only
// Written by tools/app_reference.cjs from data/reference-2026.json. Do not edit by hand: change the number there
// (with its source and date) and run the tool. The sources for every number are in that file.
export const REF = {
  year: 2026,
  tax: {
    standardDeduction: { single: 16100, joint: 32200, head: 24150 },
    brackets: {
      single: [[0, 0.1], [12400, 0.12], [50400, 0.22], [105700, 0.24], [201775, 0.32], [256225, 0.35], [640600, 0.37]],
      joint: [[0, 0.1], [24800, 0.12], [100800, 0.22], [211400, 0.24], [403550, 0.32], [512450, 0.35], [768700, 0.37]],
      head: [[0, 0.1], [17700, 0.12], [67450, 0.22], [105700, 0.24], [201750, 0.32], [256200, 0.35], [640600, 0.37]],
    },
    socialSecurityWageBase: 184500, socialSecurityRate: 0.062, medicareRate: 0.0145, additionalMedicareRate: 0.009,
    additionalMedicareOver: { single: 200000, joint: 250000, head: 200000 }, selfEmployedBase: 0.9235, saltCap: 40400,
    ctc: {
      perChild: 2200, otherDependent: 500, refundableMax: 1700, earnedFloor: 2500, refundableRate: 0.15,
      phaseOutSingle: 200000, phaseOutJoint: 400000, phaseOutPer1000: 50, ageUnder: 17,
    },
    seniorExtra: { single: 2050, married: 1650, age: 65 },
    seniorBonus: { amount: 6000, phaseOutSingle: 75000, phaseOutJoint: 150000, phaseOutRate: 0.06, through: 2028 },
    saver: {
      maxContribution: 2000, rates: [0.5, 0.2, 0.1], joint: [48500, 52500, 80500], head: [36375, 39375, 60375],
      single: [24250, 26250, 40250],
    },
    care: {
      top: 0.5, middle: 0.35, floor: 0.2, firstOver: 15000, secondOverSingle: 75000, secondOverJoint: 150000,
      stepSingle: 2000, stepJoint: 4000, expensesOne: 3000, expensesTwo: 6000, ageUnder: 13,
    },
    giving: { noItemize: { single: 1000, joint: 2000, head: 1000 }, floor: 0.005 },
    loanInterest: { max: 2500, singleFrom: 85000, singleTo: 100000, jointFrom: 175000, jointTo: 205000 },
    eitc: {
      rows: [
        [0, 8680, 664, 10860, 18140, 19540, 26820], [1, 13020, 4427, 23890, 31160, 51593, 58863],
        [2, 18290, 7316, 23890, 31160, 58629, 65899], [3, 18290, 8231, 23890, 31160, 62974, 70224],
      ],
      childlessAgeMin: 25, childlessAgeMax: 64, nyShare: 0.3,
    },
    gains: {
      zeroTo: { single: 49450, joint: 98900, head: 66200 }, fifteenTo: { single: 545500, joint: 613700, head: 579600 },
    },
    NY: {
      standardDeduction: { single: 8000, joint: 16050, head: 11200 },
      brackets: {
        single: [
          [0, 0.039], [8500, 0.044], [11700, 0.0515], [13900, 0.054], [80650, 0.059], [215400, 0.0685],
          [1077550, 0.0965], [5000000, 0.103], [25000000, 0.109],
        ],
        joint: [
          [0, 0.039], [17150, 0.044], [23600, 0.0515], [27900, 0.054], [161550, 0.059], [323200, 0.0685],
          [2155350, 0.0965], [5000000, 0.103], [25000000, 0.109],
        ],
        head: [
          [0, 0.039], [12800, 0.044], [17650, 0.0515], [20900, 0.054], [107650, 0.059], [269300, 0.0685],
          [1616450, 0.0965], [5000000, 0.103], [25000000, 0.109],
        ],
      },
    },
    NYC: {
      brackets: {
        single: [[0, 0.03078], [12000, 0.03762], [25000, 0.03819], [50000, 0.03876]],
        joint: [[0, 0.03078], [21600, 0.03762], [45000, 0.03819], [90000, 0.03876]],
        head: [[0, 0.03078], [14400, 0.03762], [30000, 0.03819], [60000, 0.03876]],
      },
    },
  },
  limits: {
    k401: { base: 24500, catchUp50: 8000, catchUp60to63: 11250 }, ira: { base: 7500, catchUp50: 1100 },
    hsa: { self: 4400, family: 8750, catchUp55: 1000 }, rothIncome: { single: 153000, joint: 242000 },
    unemploymentWeekNY: 869,
  },
  typicalPay: { weekly: 1232 },
  typicalInvested: { byAge: [[0, 21000], [35, 61200], [45, 133000], [55, 239000], [65, 257000]] },
  socialSecurity: {
    bendPoint1: 1286, bendPoint2: 7749, piaRate1: 0.9, piaRate2: 0.32, piaRate3: 0.15, awi2024: 69846.57,
    computationYears: 35, careerStartAge: 22, earliestAge: 62, latestAge: 70, earlyFirst36: 0.005555555555555556,
    earlyBeyond: 0.004166666666666667, delayedPerYear: 0.08,
    fra: [
      [0, 780], [1938, 782], [1939, 784], [1940, 786], [1941, 788], [1942, 790], [1943, 792], [1955, 794], [1956, 796],
      [1957, 798], [1958, 800], [1959, 802], [1960, 804],
    ],
    spousalShare: 0.5, spousalFirst36: 0.006944444444444444, spousalBeyond: 0.004166666666666667, survivorFloor: 0.825,
    trustFund: { year: 2034, payable: 0.83 },
    taxation: { single: [25000, 34000], joint: [32000, 44000], rate1: 0.5, rate2: 0.85 },
    earningsTest: { exempt: 24480, held: 0.5 },
  },
  loans: {
    poverty: { base: 15960, perPerson: 5680 },
    ibr: { newPct: 0.1, newYears: 20, oldPct: 0.15, oldYears: 25, povertyMultiple: 1.5 },
    rap: {
      bands: [
        [0, 0], [10000, 0.01], [20000, 0.02], [30000, 0.03], [40000, 0.04], [50000, 0.05], [60000, 0.06],
        [70000, 0.07], [80000, 0.08], [90000, 0.09], [100000, 0.1],
      ],
      minimum: 10, perDependent: 50, principalMatch: 50, years: 30,
    },
    standardYears: 10, pslfPayments: 120, idrForgivenessTaxed: 1,
  },
  health: {
    us: 703, NY: 1041, planYear: 2027,
    curve: {
      from: 21,
      ratios: [
        1, 1, 1, 1, 1.004, 1.024, 1.048, 1.087, 1.119, 1.135, 1.159, 1.183, 1.198, 1.214, 1.222, 1.23, 1.238, 1.246,
        1.262, 1.278, 1.302, 1.325, 1.357, 1.397, 1.444, 1.5, 1.563, 1.635, 1.706, 1.786, 1.865, 1.952, 2.04, 2.135,
        2.23, 2.333, 2.437, 2.548, 2.603, 2.714, 2.81, 2.873, 2.952, 3,
      ],
      noAgeRating: ["NY", "VT"],
    },
  },
};
