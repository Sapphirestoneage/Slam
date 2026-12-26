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
    },
    ctc: {
      perChild: 2300,
      refundableMax: 1800,
    },
    socialSecurityWageBase: 192300,
    saverTop: {
      single: 41500,
      head: 62250,
      joint: 83000,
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
    rothIncome: {
      single: [158000, 173000],
      joint: [250000, 260000],
    },
  },
  earningsTest: {
    exempt: 25560,
  },
};
