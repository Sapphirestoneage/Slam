// SPDX-License-Identifier: AGPL-3.0-only
// Written by tools/app_payref.cjs from app/data/payroll-2026.json. Do not edit by hand: change the number there
// (with its source and date) and run the tool. The sources for every number are in that file.
export const PAY = {
  year: 2026,
  periods: {
    week: 52,
    two_weeks: 26,
    twice: 24,
    month: 12,
  },
  withholding: {
    step2Halves: 2,
    extraMedicareOver: 200000,
  },
  pretax: {
    lines: {
      k401: {
        name: '401(k), before tax',
        income: true,
        payroll: false,
        box12: 'D',
      },
      hsa: {
        name: 'HSA',
        income: true,
        payroll: true,
        box12: 'W',
      },
      health: {
        name: 'Health insurance',
        income: true,
        payroll: true,
      },
      dental: {
        name: 'Dental',
        income: true,
        payroll: true,
      },
      vision: {
        name: 'Vision',
        income: true,
        payroll: true,
      },
      fsa: {
        name: 'FSA',
        income: true,
        payroll: true,
      },
      commuter: {
        name: 'Commuter',
        income: true,
        payroll: true,
      },
    },
    afterTax: {
      roth401k: {
        name: 'Roth 401(k)',
        box12: 'AA',
      },
      garnishment: {
        name: 'Garnishment',
      },
      other: {
        name: 'Other, after tax',
      },
    },
  },
  statePrograms: {
    NY: [
      {
        id: 'sdi',
        name: 'New York disability (SDI)',
        rate: 0.005,
        maxWeek: 0.6,
      },
      {
        id: 'pfl',
        name: 'New York Paid Family Leave',
        rate: 0.00432,
        maxYear: 411.91,
      },
    ],
    CA: [
      {
        id: 'sdi',
        name: 'California disability (SDI)',
        rate: 0.013,
      },
    ],
  },
  salt: {
    phaseOver: 505000,
    phaseRate: 0.3,
    floor: 10000,
  },
  dependentStandard: {
    floor: 1350,
    add: 450,
  },
  qbi: {
    rate: 0.2,
    fullUnder: {
      single: 201775,
      joint: 403500,
      head: 201775,
    },
  },
  education: {
    aotc: {
      full: 2000,
      nextRate: 0.25,
      next: 2000,
      refundable: 0.4,
    },
    llc: {
      rate: 0.2,
      max: 10000,
    },
    phase: {
      single: [80000, 90000],
      joint: [160000, 180000],
    },
  },
  iraDeduction: {
    covered: {
      single: [81000, 91000],
      joint: [129000, 149000],
    },
    spouseCovered: [242000, 252000],
  },
  premium: {
    poverty: {
      base: 15650,
      perPerson: 5500,
    },
    cliff: 4,
    applicable: [
      [1.33, 0.021, 0.021],
      [1.5, 0.0314, 0.0419],
      [2, 0.0419, 0.066],
      [2.5, 0.066, 0.0844],
      [3, 0.0844, 0.0996],
      [4, 0.0996, 0.0996],
    ],
  },
  rmd: {
    startAge: 73,
    startAge1960: 75,
    uniform: {
      from: 72,
      factors: [
        27.4, 26.5, 25.5, 24.6, 23.7, 22.9, 22, 21.1, 20.2, 19.4, 18.5, 17.7, 16.8, 16, 15.2, 14.4, 13.7, 12.9, 12.2,
        11.5, 10.8, 10.1, 9.5, 8.9, 8.4, 7.8, 7.3, 6.8, 6.4,
      ],
    },
  },
  NY: {
    dependentStandard: 3100,
    recapture: {
      over: 107650,
      span: 50000,
    },
    pensionExclusion: {
      amount: 20000,
      age: 60,
    },
    childCredit: {
      each: 500,
      phaseOver: {
        single: 75000,
        joint: 110000,
        head: 75000,
      },
      per1000: 16.5,
    },
    careShare: 0.2,
    schoolTax: {
      fixed: {
        single: 63,
        joint: 125,
        head: 63,
      },
      fixedUpTo: 250000,
      reduction: {
        single: [21, 12000],
        joint: [37, 21600],
        head: [30, 14400],
      },
      rate: 0.00228,
      lowRate: 0.00171,
      reductionUpTo: 500000,
    },
    dependentExemption: 1000,
  },
};
