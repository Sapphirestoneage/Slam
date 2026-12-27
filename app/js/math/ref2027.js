// SPDX-License-Identifier: AGPL-3.0-only
// Written by tools/app_reference.cjs from data/reference-2026.json. Do not edit by hand: change the number there
// (with its source and date) and run the tool. The sources for every number are in that file.
export const NEXT = {
  year: 2027,
  tax: {
    standardDeduction: {
      single: 16600,
      joint: 33200,
      head: 24925,
    },
    brackets: {
      single: [
        [0, 0.1],
        [12800, 0.12],
        [52025, 0.22],
        [109125, 0.24],
        [208325, 0.32],
        [264550, 0.35],
        [661375, 0.37],
      ],
      joint: [
        [0, 0.1],
        [25600, 0.12],
        [104050, 0.22],
        [218250, 0.24],
        [416650, 0.32],
        [529100, 0.35],
        [793650, 0.37],
      ],
      head: [
        [0, 0.1],
        [18250, 0.12],
        [69650, 0.22],
        [109100, 0.24],
        [208300, 0.32],
        [264550, 0.35],
        [661350, 0.37],
      ],
    },
    ctc: {
      perChild: 2300,
      refundableMax: 1800,
    },
    socialSecurityWageBase: 192300,
    seniorExtra: {
      single: 2100,
      married: 1700,
    },
    loanInterest: {
      singleFrom: 90000,
      singleTo: 105000,
      jointFrom: 180000,
      jointTo: 210000,
    },
    gains: {
      zeroTo: {
        single: 51050,
        joint: 102100,
        head: 68350,
      },
      fifteenTo: {
        single: 563200,
        joint: 633600,
        head: 598400,
      },
    },
    eitc: {
      rows: [
        [0, 8960, 685, 11210, 18730, 20164, 27684],
        [1, 13450, 4573, 24660, 32170, 53277, 60787],
        [2, 18880, 7552, 24660, 32170, 60519, 68029],
        [3, 18880, 8496, 24660, 32170, 65002, 72512],
      ],
    },
    saver: {
      retirement: false,
    },
    saverMatch: {
      rate: 0.5,
      upTo: 2000,
    },
    NY: {
      brackets: {
        single: [
          [0, 0.038],
          [8500, 0.043],
          [11700, 0.0505],
          [13900, 0.053],
          [80650, 0.058],
          [215400, 0.0685],
          [1077550, 0.0965],
          [5000000, 0.103],
          [25000000, 0.109],
        ],
        joint: [
          [0, 0.038],
          [17150, 0.043],
          [23600, 0.0505],
          [27900, 0.053],
          [161550, 0.058],
          [323200, 0.0685],
          [2155350, 0.0965],
          [5000000, 0.103],
          [25000000, 0.109],
        ],
        head: [
          [0, 0.038],
          [12800, 0.043],
          [17650, 0.0505],
          [20900, 0.053],
          [107650, 0.058],
          [269300, 0.0685],
          [1616450, 0.0965],
          [5000000, 0.103],
          [25000000, 0.109],
        ],
      },
    },
  },
  pay: {
    dependentStandard: {
      floor: 1400,
      add: 500,
    },
    qbi: {
      fullUnder: {
        single: 208300,
        joint: 416600,
        head: 208300,
      },
    },
    iraDeduction: {
      covered: {
        single: [83000, 93000],
        joint: [133000, 153000],
      },
    },
    withholding: {
      line1gJoint: 12900,
      line1gOther: 8600,
    },
  },
  limits: {
    k401: {
      base: 25500,
      catchUp50: 8500,
      catchUp60to63: 11750,
    },
    ira: {
      base: 7500,
      catchUp50: 1100,
    },
    hsa: {
      self: 4500,
      family: 9000,
      catchUp55: 1000,
    },
    rothIncome: {
      single: 158000,
      joint: 250000,
    },
    rothIncomeTo: {
      single: 173000,
      joint: 260000,
    },
  },
  socialSecurity: {
    earningsTest: {
      exempt: 25560,
    },
  },
};
