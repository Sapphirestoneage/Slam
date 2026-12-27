/* ============================================================================
   SLAM the Game: data/rules2027.js
   PURPOSE     Data only. The 2027 federal figures that the tax-path chains (features/chains.js) and the
               strategy library (features/prolib.js) show, each with its source and the day it was checked.
   INPUT       None.
   OUTPUT      Constant: TAX27 = { year, src: { key: { cite, url, checked, again } }, rows: { id: { v, src,
               sec } } }. v is a number, or one number for each filing status (single, joint, head).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The source is data/reference-2026.json of the main SLAM app
               (rules2027, limits2027). To change a figure, change the reference with its source, then run:
               node tools/game_rules27_build.mjs. The tests fail when this copy is stale. Prettier does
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
  }
 }
};
