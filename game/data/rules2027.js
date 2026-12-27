/* ============================================================================
   SLAM the Game: data/rules2027.js
   PURPOSE     Data only. The 2027 federal figures that the tax-path chains (features/chains.js) and the
               strategy library (features/prolib.js) show, each with its source and the day it was checked.
   INPUT       None.
   OUTPUT      Constant: TAX27 = { year, src: { key: { cite, url, checked, again } }, rows: { id: { v, src,
               sec } } }. v is a number, or one number for each filing status (single, joint, head).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is data/reference-2026.json of the main SLAM app
               (rules2027, limits2027), and READ_ROWS of the tool for the rows of the library that the
               reference does not hold. A source with standing: true is a page that is not for one tax year.
               To change a figure, change it there with its source, then run: node tools/game_rules27_build.mjs. The tests fail when this copy is stale. Prettier does
               not format this file (.prettierignore).
   ========================================================================= */
const TAX27 = {
 "year": 2027,
 "src": {
  "limits": {
   "cite": "IRS Notice 2026-66 and news release IR-2026-136 (Nov 12 2026)",
   "url": "https://www.irs.gov/pub/irs-drop/n-26-66.pdf",
   "checked": "2026-12-19",
   "again": "2026-12-27"
  },
  "tax": {
   "cite": "IRS Rev. Proc. 2026-35",
   "url": "https://www.irs.gov/pub/irs-drop/rp-26-35.pdf",
   "checked": "2026-12-26"
  },
  "ira": {
   "cite": "IRS Notice 2026-66",
   "url": "https://www.irs.gov/pub/irs-drop/n-26-66.pdf",
   "checked": "2026-12-26"
  },
  "limitsRead": {
   "cite": "IRS Notice 2026-66",
   "url": "https://www.irs.gov/pub/irs-drop/n-26-66.pdf",
   "checked": "2026-12-27"
  },
  "taxRead": {
   "cite": "IRS Rev. Proc. 2026-35",
   "url": "https://www.irs.gov/pub/irs-drop/rp-26-35.pdf",
   "checked": "2026-12-27"
  },
  "hsa": {
   "cite": "IRS Rev. Proc. 2026-24",
   "url": "https://www.irs.gov/pub/irs-drop/rp-26-24.pdf",
   "checked": "2026-12-27"
  },
  "tc409": {
   "cite": "IRS Topic no. 409, Capital gains and losses (page of Nov 9 2026)",
   "url": "https://www.irs.gov/taxtopics/tc409",
   "checked": "2026-12-27",
   "standing": true
  },
  "p550": {
   "cite": "IRS Publication 550 (page of Apr 30 2026)",
   "url": "https://www.irs.gov/publications/p550",
   "checked": "2026-12-27",
   "standing": true
  },
  "p590b": {
   "cite": "IRS Publication 590-B (page of Apr 30 2026)",
   "url": "https://www.irs.gov/publications/p590b",
   "checked": "2026-12-27",
   "standing": true
  },
  "p969": {
   "cite": "IRS Publication 969 (page of Apr 30 2026)",
   "url": "https://www.irs.gov/publications/p969",
   "checked": "2026-12-27",
   "standing": true
  },
  "tc551": {
   "cite": "IRS Topic no. 551, Standard deduction",
   "url": "https://www.irs.gov/taxtopics/tc551",
   "checked": "2026-12-27",
   "standing": true
  },
  "early": {
   "cite": "IRS, Exceptions to tax on early distributions (page of Nov 13 2026)",
   "url": "https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-exceptions-to-tax-on-early-distributions",
   "checked": "2026-12-27",
   "standing": true
  },
  "solo": {
   "cite": "IRS, One-participant 401(k) plans (page of Apr 9 2026)",
   "url": "https://www.irs.gov/retirement-plans/one-participant-401k-plans",
   "checked": "2026-12-27",
   "standing": true
  },
  "cashGift": {
   "cite": "IRS, Working families tax cuts (page of Nov 10 2026), \"beginning with tax year 2026\"",
   "url": "https://www.irs.gov/newsroom/working-families-tax-cuts",
   "checked": "2026-12-27",
   "standing": true
  },
  "match": {
   "cite": "IRS Notice 2026-48 (Saver's Match)",
   "url": "https://www.irs.gov/pub/irs-drop/n-26-48.pdf",
   "checked": "2026-12-27"
  },
  "hsaPlans": {
   "cite": "IRS, Working families tax cuts (page of Nov 10 2026), bronze and catastrophic plans",
   "url": "https://www.irs.gov/newsroom/working-families-tax-cuts",
   "checked": "2026-12-27",
   "standing": true
  },
  "child": {
   "cite": "IRS page Child Tax Credit (page of Dec 15 2026)",
   "url": "https://www.irs.gov/credits-deductions/individuals/child-tax-credit",
   "checked": "2026-12-27",
   "standing": true
  },
  "p590a": {
   "cite": "IRS Publication 590-A (page of Apr 30 2026)",
   "url": "https://www.irs.gov/publications/p590a",
   "checked": "2026-12-27",
   "standing": true
  },
  "p915": {
   "cite": "IRS Publication 915 (page of Nov 20 2026)",
   "url": "https://www.irs.gov/publications/p915",
   "checked": "2026-12-27",
   "standing": true
  },
  "tc559": {
   "cite": "IRS Topic no. 559, Net investment income tax (page of Sep 24 2026)",
   "url": "https://www.irs.gov/taxtopics/tc559",
   "checked": "2026-12-27",
   "standing": true
  }
 },
 "rows": {
  "k401": {
   "v": 25500,
   "src": "limits"
  },
  "k401CatchUp": {
   "v": 8500,
   "src": "limits"
  },
  "k401CatchUpHigher": {
   "v": 11750,
   "src": "limits"
  },
  "catchUpAge": {
   "v": 50,
   "src": "limits"
  },
  "catchUpHigherFrom": {
   "v": 60,
   "src": "limits"
  },
  "catchUpHigherTo": {
   "v": 63,
   "src": "limits"
  },
  "ira": {
   "v": 7500,
   "src": "limits"
  },
  "iraCatchUp": {
   "v": 1100,
   "src": "limits"
  },
  "rothFrom": {
   "v": {
    "single": 158000,
    "joint": 250000,
    "head": 158000
   },
   "src": "limits"
  },
  "rothTo": {
   "v": {
    "single": 173000,
    "joint": 260000,
    "head": 173000
   },
   "src": "limits"
  },
  "iraDeductFrom": {
   "v": {
    "single": 83000,
    "joint": 133000,
    "head": 83000
   },
   "src": "ira"
  },
  "iraDeductTo": {
   "v": {
    "single": 93000,
    "joint": 153000,
    "head": 93000
   },
   "src": "ira"
  },
  "standardDeduction": {
   "v": {
    "single": 16600,
    "joint": 33200,
    "head": 24925
   },
   "src": "tax",
   "sec": "Sec. 3.15"
  },
  "gainsZeroTo": {
   "v": {
    "single": 51050,
    "joint": 102100,
    "head": 68350
   },
   "src": "tax",
   "sec": "Sec. 3.03"
  },
  "gainsFifteenTo": {
   "v": {
    "single": 563200,
    "joint": 633600,
    "head": 598400
   },
   "src": "tax",
   "sec": "Sec. 3.03"
  },
  "loanInterestFrom": {
   "v": {
    "single": 90000,
    "joint": 180000,
    "head": 90000
   },
   "src": "tax",
   "sec": "Sec. 3.31"
  },
  "loanInterestTo": {
   "v": {
    "single": 105000,
    "joint": 210000,
    "head": 105000
   },
   "src": "tax",
   "sec": "Sec. 3.31"
  },
  "qbiFullUnder": {
   "v": {
    "single": 208300,
    "joint": 416600,
    "head": 208300
   },
   "src": "tax",
   "sec": "Sec. 3.28"
  },
  "ctcPerChild": {
   "v": 2300,
   "src": "tax",
   "sec": "Sec. 3.05"
  },
  "ctcPaidBack": {
   "v": 1800,
   "src": "tax",
   "sec": "Sec. 3.05"
  },
  "eitcMost": {
   "v": {
    "one": 4573,
    "two": 7552,
    "three": 8496
   },
   "src": "tax",
   "sec": "Sec. 3.06"
  },
  "eitcEndsOther": {
   "v": {
    "one": 53277,
    "two": 60519,
    "three": 65002
   },
   "src": "tax",
   "sec": "Sec. 3.06"
  },
  "eitcEndsJoint": {
   "v": {
    "one": 60787,
    "two": 68029,
    "three": 72512
   },
   "src": "tax",
   "sec": "Sec. 3.06"
  },
  "twelveTo": {
   "v": {
    "single": 52025,
    "joint": 104050,
    "head": 69650
   },
   "src": "tax",
   "sec": "Sec. 3.01"
  },
  "planTotal": {
   "v": 75000,
   "src": "limitsRead"
  },
  "rothCatchUpWage": {
   "v": 155000,
   "src": "limitsRead"
  },
  "spouseDeductFrom": {
   "v": 250000,
   "src": "limitsRead"
  },
  "spouseDeductTo": {
   "v": 260000,
   "src": "limitsRead"
  },
  "qcdMost": {
   "v": 114000,
   "src": "limitsRead"
  },
  "fsaMost": {
   "v": 3500,
   "src": "taxRead",
   "sec": "Sec. 3.16"
  },
  "fsaCarry": {
   "v": 700,
   "src": "taxRead",
   "sec": "Sec. 3.16"
  },
  "schoolHelp": {
   "v": 5400,
   "src": "taxRead",
   "sec": "Sec. 3.17"
  },
  "transitMonth": {
   "v": 350,
   "src": "taxRead",
   "sec": "Sec. 3.18"
  },
  "parkingMonth": {
   "v": 350,
   "src": "taxRead",
   "sec": "Sec. 3.18"
  },
  "giftYear": {
   "v": 20000,
   "src": "taxRead",
   "sec": "Sec. 3.46"
  },
  "hsaSelf": {
   "v": 4500,
   "src": "hsa",
   "sec": "Sec. 3.01(1)"
  },
  "hsaFamily": {
   "v": 9000,
   "src": "hsa",
   "sec": "Sec. 3.01(1)"
  },
  "hsaDeductSelf": {
   "v": 1750,
   "src": "hsa",
   "sec": "Sec. 3.01(3)"
  },
  "hsaDeductFamily": {
   "v": 3500,
   "src": "hsa",
   "sec": "Sec. 3.01(3)"
  },
  "hsaOlder": {
   "v": 1000,
   "src": "p969"
  },
  "hsaOlderAge": {
   "v": 55,
   "src": "p969"
  },
  "lossMost": {
   "v": 3000,
   "src": "tc409"
  },
  "washDays": {
   "v": 30,
   "src": "p550"
  },
  "convertYears": {
   "v": 5,
   "src": "p590b"
  },
  "freeAge": {
   "v": 59.5,
   "src": "p590b"
  },
  "earlyTax": {
   "v": 10,
   "src": "p590b"
  },
  "qcdAge": {
   "v": 70.5,
   "src": "p590b"
  },
  "leaveAge": {
   "v": 55,
   "src": "early"
  },
  "soloShare": {
   "v": 25,
   "src": "solo"
  },
  "cashGift": {
   "v": {
    "single": 1000,
    "joint": 2000,
    "head": 1000
   },
   "src": "cashGift"
  },
  "matchFrom": {
   "v": {
    "single": 20500,
    "joint": 41000,
    "head": 30750
   },
   "src": "match",
   "sec": "page 5"
  },
  "matchTo": {
   "v": {
    "single": 35500,
    "joint": 71000,
    "head": 53250
   },
   "src": "match",
   "sec": "page 5"
  },
  "matchRate": {
   "v": 50,
   "src": "match",
   "sec": "page 18"
  },
  "matchUpTo": {
   "v": 2000,
   "src": "match",
   "sec": "page 18"
  },
  "matchAge": {
   "v": 18,
   "src": "match",
   "sec": "page 6"
  },
  "matchAddBack": {
   "v": {},
   "src": "match",
   "sec": "Q&A B-3, page 16"
  },
  "matchCash": {
   "v": 100,
   "src": "match",
   "sec": "Q&A D-2, page 22"
  },
  "matchPlace": {
   "v": {},
   "src": "match",
   "sec": "Q&A D-1, page 22"
  },
  "stdOlder": {
   "v": {
    "single": 2100,
    "joint": 1700,
    "head": 2100
   },
   "src": "taxRead",
   "sec": "Sec. 3.15(3)"
  },
  "stdOlderAge": {
   "v": 65,
   "src": "tc551"
  },
  "washIra": {
   "v": {},
   "src": "p550",
   "sec": "Wash Sales"
  },
  "soloPay": {
   "v": 100,
   "src": "solo"
  },
  "hsaPlansYear": {
   "v": 2026,
   "src": "hsaPlans"
  },
  "hsaOtherTax": {
   "v": 20,
   "src": "p969"
  },
  "hsaFreeAge": {
   "v": 65,
   "src": "p969"
  },
  "childUnder": {
   "v": 17,
   "src": "child"
  },
  "childEarned": {
   "v": 2500,
   "src": "child"
  },
  "eitcInvest": {
   "v": 12600,
   "src": "taxRead",
   "sec": "Sec. 3.06(2)"
  },
  "lossApart": {
   "v": 1500,
   "src": "tc409"
  },
  "safetyAge": {
   "v": 50,
   "src": "early"
  },
  "gainExtra": {
   "v": 3.8,
   "src": "tc559"
  },
  "gainExtraFrom": {
   "v": {
    "single": 200000,
    "joint": 250000,
    "head": 200000
   },
   "src": "tc559"
  },
  "rothAddBack": {
   "v": {},
   "src": "p590a",
   "sec": "Worksheet 2-1"
  },
  "newClock": {
   "v": {},
   "src": "p550"
  },
  "noUndo": {
   "v": {},
   "src": "p590b"
  },
  "ssTaxed": {
   "v": {},
   "src": "p915"
  }
 }
};
