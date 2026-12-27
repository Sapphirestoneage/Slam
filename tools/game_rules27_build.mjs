#!/usr/bin/env node
// SPDX-License-Identifier: AGPL-3.0-only
// The 2027 federal figures are written once, in data/reference-2026.json (rules2027 and limits2027), each with its
// source and the day it was checked. SLAM the Game has plain scripts and no reference file, so this tool copies the
// rows the game's tax-path chains and its strategy library read, as data: game/data/rules2027.js. Each row keeps
// the name of its source (the document, its address on irs.gov, its section when the reference names one) and the
// day the reference says it was checked. No figure is typed in the game: a chain or a strategy names a row, and
// the row gives the figure and the source.
// Usage: node tools/game_rules27_build.mjs          write the copy
//        node tools/game_rules27_build.mjs --check  change nothing; exit 1 when the copy is stale
// game/tests/tax-path-chains.js runs the check.
//
// READ AGAIN. limits2027 says its figures were given by the owner and that the notice was not opened on the build
// machine on Dec 19 2026. On Dec 27 2026 Notice 2026-66 was opened on www.irs.gov from the build machine
// (https://www.irs.gov/pub/irs-drop/n-26-66.pdf, 6 pages) and each figure of SEEN below was read off it. The tool
// compares SEEN with the reference: a row that still agrees carries "again" (the day it was read again); when the
// reference changes, the tool stops, so nobody ships a figure under a reading that no longer covers it.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = p => new URL(`../${p}`, import.meta.url);
const to = at('game/data/rules2027.js');
const AGAIN = '2026-12-27';
const SEEN = {
  k401: 25500, k401CatchUp: 8500, k401CatchUpHigher: 11750, k401CatchUpHigherFrom: 60, k401CatchUpHigherTo: 63,
  ira: 7500, iraCatchUp: 1100, rothSingleFrom: 158000, rothSingleTo: 173000, rothJointFrom: 250000, rothJointTo: 260000,
};
// READ ON IRS.GOV ON DEC 27 2026, for the strategy library (game/features/prolib.js). data/reference-2026.json does not
// hold these rows, so they are written here, once, each with its document, its section and the day it was opened on the
// build machine. The first group is for tax year 2027 by name. The second group is a standing rule on an IRS page that
// is not for one tax year: its source says so ("standing"). When the reference gets one of these rows, read it from
// there and take it out of here.
const READ = '2026-12-27';
const READ_SRC = {
  limitsRead: { cite: 'IRS Notice 2026-66', url: 'https://www.irs.gov/pub/irs-drop/n-26-66.pdf', checked: READ },
  taxRead: { cite: 'IRS Rev. Proc. 2026-35', url: 'https://www.irs.gov/pub/irs-drop/rp-26-35.pdf', checked: READ },
  hsa: { cite: 'IRS Rev. Proc. 2026-24', url: 'https://www.irs.gov/pub/irs-drop/rp-26-24.pdf', checked: READ },
  tc409: { cite: 'IRS Topic no. 409, Capital gains and losses (page of Nov 9 2026)', url: 'https://www.irs.gov/taxtopics/tc409', checked: READ, standing: true },
  p550: { cite: 'IRS Publication 550 (page of Apr 30 2026)', url: 'https://www.irs.gov/publications/p550', checked: READ, standing: true },
  p590b: { cite: 'IRS Publication 590-B (page of Apr 30 2026)', url: 'https://www.irs.gov/publications/p590b', checked: READ, standing: true },
  p969: { cite: 'IRS Publication 969 (page of Apr 30 2026)', url: 'https://www.irs.gov/publications/p969', checked: READ, standing: true },
  tc551: { cite: 'IRS Topic no. 551, Standard deduction', url: 'https://www.irs.gov/taxtopics/tc551', checked: READ, standing: true },
  early: { cite: 'IRS, Exceptions to tax on early distributions (page of Nov 13 2026)', url: 'https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-exceptions-to-tax-on-early-distributions', checked: READ, standing: true },
  solo: { cite: 'IRS, One-participant 401(k) plans (page of Apr 9 2026)', url: 'https://www.irs.gov/retirement-plans/one-participant-401k-plans', checked: READ, standing: true },
  cashGift: { cite: 'IRS, Working families tax cuts (page of Nov 10 2026), "beginning with tax year 2026"', url: 'https://www.irs.gov/newsroom/working-families-tax-cuts', checked: READ, standing: true },
  match: { cite: "IRS Notice 2026-48 (Saver's Match)", url: 'https://www.irs.gov/pub/irs-drop/n-26-48.pdf', checked: READ },
  hsaPlans: { cite: 'IRS, Working families tax cuts (page of Nov 10 2026), bronze and catastrophic plans', url: 'https://www.irs.gov/newsroom/working-families-tax-cuts', checked: READ, standing: true },
  child: { cite: 'IRS page Child Tax Credit (page of Dec 15 2026)', url: 'https://www.irs.gov/credits-deductions/individuals/child-tax-credit', checked: READ, standing: true },
  p590a: { cite: 'IRS Publication 590-A (page of Apr 30 2026)', url: 'https://www.irs.gov/publications/p590a', checked: READ, standing: true },
  p915: { cite: 'IRS Publication 915 (page of Nov 20 2026)', url: 'https://www.irs.gov/publications/p915', checked: READ, standing: true },
  tc559: { cite: 'IRS Topic no. 559, Net investment income tax (page of Sep 24 2026)', url: 'https://www.irs.gov/taxtopics/tc559', checked: READ, standing: true },
};
// A row with no figure (v: {}) is a rule in words: a link or a card names it so that its source is on the screen.
const READ_ROWS = {
  // Notice 2026-66
  planTotal: { v: 75000, src: 'limitsRead' }, // section 415(c)(1)(A): all money into one plan in the year
  rothCatchUpWage: { v: 155000, src: 'limitsRead' }, // section 414(v)(7)(A): pay of 2026, for catch-ups of 2027
  spouseDeductFrom: { v: 250000, src: 'limitsRead' }, spouseDeductTo: { v: 260000, src: 'limitsRead' }, // section 219(g)(7)(A)
  qcdMost: { v: 114000, src: 'limitsRead' }, // section 408(d)(8)(A)
  // Rev. Proc. 2026-35
  fsaMost: { v: 3500, src: 'taxRead', sec: 'Sec. 3.16' }, fsaCarry: { v: 700, src: 'taxRead', sec: 'Sec. 3.16' },
  schoolHelp: { v: 5400, src: 'taxRead', sec: 'Sec. 3.17' },
  transitMonth: { v: 350, src: 'taxRead', sec: 'Sec. 3.18' }, parkingMonth: { v: 350, src: 'taxRead', sec: 'Sec. 3.18' },
  giftYear: { v: 20000, src: 'taxRead', sec: 'Sec. 3.46' },
  // Rev. Proc. 2026-24
  hsaSelf: { v: 4500, src: 'hsa', sec: 'Sec. 3.01(1)' }, hsaFamily: { v: 9000, src: 'hsa', sec: 'Sec. 3.01(1)' },
  hsaDeductSelf: { v: 1750, src: 'hsa', sec: 'Sec. 3.01(3)' }, hsaDeductFamily: { v: 3500, src: 'hsa', sec: 'Sec. 3.01(3)' },
  // standing rules
  hsaOlder: { v: 1000, src: 'p969' }, hsaOlderAge: { v: 55, src: 'p969' },
  lossMost: { v: 3000, src: 'tc409' }, washDays: { v: 30, src: 'p550' },
  convertYears: { v: 5, src: 'p590b' }, freeAge: { v: 59.5, src: 'p590b' }, earlyTax: { v: 10, src: 'p590b' }, qcdAge: { v: 70.5, src: 'p590b' },
  leaveAge: { v: 55, src: 'early' },
  soloShare: { v: 25, src: 'solo' },
  cashGift: { v: { single: 1000, joint: 2000, head: 1000 }, src: 'cashGift' },
  // Notice 2026-48, the Saver's Match of 2027: the table of the first and the last dollar of the range, the share and
  // the most it counts (both also in rules2027.saversMatch; built() stops when they differ), and the age
  matchFrom: { v: { single: 20500, joint: 41000, head: 30750 }, src: 'match', sec: 'page 5' },
  matchTo: { v: { single: 35500, joint: 71000, head: 53250 }, src: 'match', sec: 'page 5' },
  matchRate: { v: 50, src: 'match', sec: 'page 18' }, matchUpTo: { v: 2000, src: 'match', sec: 'page 18' },
  matchAge: { v: 18, src: 'match', sec: 'page 6' },
  matchAddBack: { v: {}, src: 'match', sec: 'Q&A B-3, page 16' }, // pre-tax money into a plan at work and a deducted IRA go back in
  matchCash: { v: 100, src: 'match', sec: 'Q&A D-2, page 22' }, // a smaller match can be a refund instead
  matchPlace: { v: {}, src: 'match', sec: 'Q&A D-1, page 22' }, // never straight into a Roth account
  // the larger standard deduction from 65 (or blind): Rev. Proc. 2026-35, Sec. 3.15(3); the age is in Topic 551
  stdOlder: { v: { single: 2100, joint: 1700, head: 2100 }, src: 'taxRead', sec: 'Sec. 3.15(3)' }, stdOlderAge: { v: 65, src: 'tc551' },
  washIra: { v: {}, src: 'p550', sec: 'Wash Sales' }, // the loss is not added to the price when an IRA bought the new one
  soloPay: { v: 100, src: 'solo' }, // the worker's part: up to 100% of what the business paid you
  // the exceptions that the fourth sitting asked for (docs/krug-game-all-1/SITTING-4.md, Part B)
  hsaPlansYear: { v: 2026, src: 'hsaPlans' }, // "Starting Jan. 1, 2026", bought through an exchange or not
  hsaOtherTax: { v: 20, src: 'p969' }, hsaFreeAge: { v: 65, src: 'p969' },
  childUnder: { v: 17, src: 'child' }, childEarned: { v: 2500, src: 'child' },
  eitcInvest: { v: 12600, src: 'taxRead', sec: 'Sec. 3.06(2)' },
  lossApart: { v: 1500, src: 'tc409' }, safetyAge: { v: 50, src: 'early' },
  gainExtra: { v: 3.8, src: 'tc559' }, gainExtraFrom: { v: { single: 200000, joint: 250000, head: 200000 }, src: 'tc559' },
  rothAddBack: { v: {}, src: 'p590a', sec: 'Worksheet 2-1' }, // lines 4 and 5: the IRA deduction and loan interest go back in
  newClock: { v: {}, src: 'p550' }, // the holding period begins the day after the day you bought
  noUndo: { v: {}, src: 'p590b' }, // a conversion after 2017 cannot be recharacterized
  ssTaxed: { v: {}, src: 'p915' }, // other income is part of the test of how much Social Security is taxed
};
const HEAD = `/* ============================================================================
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
`;
const fail = m => { throw new Error('game_rules27_build: ' + m); };
// "2026-12-26: ..." gives "2026-12-26"
const day = (text, what) => { const m = /^(\d{4}-\d{2}-\d{2})\b/.exec(text || ''); if (!m) fail(`${what} does not start with the day it was checked.`); return m[1]; };
// The first address on www.irs.gov that the source names.
const url = (text, what) => { const m = /https:\/\/www\.irs\.gov\/[^\s;)]+/.exec(text || ''); if (!m) fail(`${what} names no address on www.irs.gov.`); return m[0]; };
// "Sec. 3.03: the most taxable income at which long-term gains ..." gives "Sec. 3.03" for the words asked for.
const sec = (text, words) => { const m = new RegExp(`(Sec\\. \\d+\\.\\d+): [^.]*${words}`).exec(text); if (!m) fail(`the tax source names no section for "${words}".`); return m[1]; };
const num = (v, what) => { if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) fail(`${what} is not a figure.`); return v; };
const by = (o, what, keys = ['single', 'joint', 'head']) => { const r = {}; for (const k of keys) r[k] = num(o && o[k], `${what}.${k}`); return r; };

export function built() {
  const ref = JSON.parse(readFileSync(at('data/reference-2026.json'), 'utf8'));
  const R = ref.rules2027, L = ref.limits2027;
  if (!R || !L || R.year !== 2027 || L.year !== 2027) fail('rules2027 or limits2027 is missing, or is not for 2027.');
  for (const s of ['taxSource', 'iraDeductionSource', 'saversSource']) if (!/Read on irs\.gov on Dec 26 2026/.test(R[s])) fail(`${s} no longer says it was read on irs.gov.`);
  const seenNow = {
    k401: L.k401, k401CatchUp: L.k401CatchUp, k401CatchUpHigher: L.k401CatchUpHigher, k401CatchUpHigherFrom: L.k401CatchUpHigherFrom,
    k401CatchUpHigherTo: L.k401CatchUpHigherTo, ira: L.ira, iraCatchUp: L.iraCatchUp, rothSingleFrom: L.rothIncomeSingle.from,
    rothSingleTo: L.rothIncomeSingle.to, rothJointFrom: L.rothIncomeJoint.from, rothJointTo: L.rothIncomeJoint.to,
  };
  for (const k of Object.keys(SEEN)) if (seenNow[k] !== SEEN[k]) fail(`limits2027 ${k} is ${seenNow[k]}; on ${AGAIN} the notice said ${SEEN[k]}. Read the notice again and change SEEN and AGAIN.`);
  if (!/Notice 2026-66/.test(L.source) || !/Notice 2026-66/.test(R.iraDeductionSource)) fail('limits2027 and the IRA deduction no longer name Notice 2026-66.');
  const checked = day(R.checked, 'rules2027.checked');
  const src = {
    limits: { cite: 'IRS Notice 2026-66 and news release IR-2026-136 (Nov 12 2026)', url: url(R.iraDeductionSource, 'iraDeductionSource'), checked: day(L.checked, 'limits2027.checked'), again: AGAIN },
    tax: { cite: 'IRS Rev. Proc. 2026-35', url: url(R.taxSource, 'taxSource'), checked },
    ira: { cite: 'IRS Notice 2026-66', url: url(R.iraDeductionSource, 'iraDeductionSource'), checked },
  };
  if (!/IR-2026-136 \(Nov 12 2026\)/.test(L.source)) fail('limits2027.source no longer names news release IR-2026-136 (Nov 12 2026).');
  if (!/^IRS Rev\. Proc\. 2026-35 /.test(R.taxSource) || !/^IRS Notice 2026-66 /.test(R.iraDeductionSource)) fail('a source no longer starts with the name of its document.');
  const T = R.taxSource, e = R.eitc && R.eitc.rows;
  if (!Array.isArray(e) || e.length !== 4 || e.some((r, i) => r[0] !== i || r.length !== 7)) fail('the earned income credit table is not four rows of seven.');
  const rows = {
    // limits2027: the retirement accounts
    k401: { v: num(L.k401, 'k401'), src: 'limits' },
    k401CatchUp: { v: num(L.k401CatchUp, 'k401CatchUp'), src: 'limits' },
    k401CatchUpHigher: { v: num(L.k401CatchUpHigher, 'k401CatchUpHigher'), src: 'limits' },
    catchUpAge: { v: num(L.catchUpAge, 'catchUpAge'), src: 'limits' },
    catchUpHigherFrom: { v: num(L.k401CatchUpHigherFrom, 'k401CatchUpHigherFrom'), src: 'limits' },
    catchUpHigherTo: { v: num(L.k401CatchUpHigherTo, 'k401CatchUpHigherTo'), src: 'limits' },
    ira: { v: num(L.ira, 'ira'), src: 'limits' },
    iraCatchUp: { v: num(L.iraCatchUp, 'iraCatchUp'), src: 'limits' },
    // a head of household uses the single range (rules2027.iraDeductionSource says so, from the notice)
    rothFrom: { v: { single: num(L.rothIncomeSingle.from, 'rothFrom'), joint: num(L.rothIncomeJoint.from, 'rothFrom'), head: L.rothIncomeSingle.from }, src: 'limits' },
    rothTo: { v: { single: num(L.rothIncomeSingle.to, 'rothTo'), joint: num(L.rothIncomeJoint.to, 'rothTo'), head: L.rothIncomeSingle.to }, src: 'limits' },
    // rules2027: the IRA deduction with a plan at work
    iraDeductFrom: { v: { single: num(R.iraDeduction.covered.single[0], 'iraDeductFrom'), joint: num(R.iraDeduction.covered.joint[0], 'iraDeductFrom'), head: R.iraDeduction.covered.single[0] }, src: 'ira' },
    iraDeductTo: { v: { single: num(R.iraDeduction.covered.single[1], 'iraDeductTo'), joint: num(R.iraDeduction.covered.joint[1], 'iraDeductTo'), head: R.iraDeduction.covered.single[1] }, src: 'ira' },
    // rules2027: the revenue procedure
    standardDeduction: { v: by(R.standardDeduction, 'standardDeduction'), src: 'tax', sec: sec(T, 'the standard deduction') },
    gainsZeroTo: { v: by(R.capitalGains.zeroTo, 'gainsZeroTo'), src: 'tax', sec: sec(T, 'long-term gains') },
    gainsFifteenTo: { v: by(R.capitalGains.fifteenTo, 'gainsFifteenTo'), src: 'tax', sec: sec(T, 'long-term gains') },
    // the source gives one pair for single and one for joint; a head of household is not joint
    loanInterestFrom: { v: { single: num(R.loanInterest.singleFrom, 'loanInterestFrom'), joint: num(R.loanInterest.jointFrom, 'loanInterestFrom'), head: R.loanInterest.singleFrom }, src: 'tax', sec: sec(T, 'student loan interest') },
    loanInterestTo: { v: { single: num(R.loanInterest.singleTo, 'loanInterestTo'), joint: num(R.loanInterest.jointTo, 'loanInterestTo'), head: R.loanInterest.singleTo }, src: 'tax', sec: sec(T, 'student loan interest') },
    qbiFullUnder: { v: by(R.qbiFullUnder, 'qbiFullUnder'), src: 'tax', sec: sec(T, 'the business income deduction') },
    ctcPerChild: { v: num(R.ctc.perChild, 'ctc.perChild'), src: 'tax', sec: sec(T, 'the Child Tax Credit') },
    ctcPaidBack: { v: num(R.ctc.refundableMax, 'ctc.refundableMax'), src: 'tax', sec: sec(T, 'the Child Tax Credit') },
    // the earned income credit: the most for 1, 2 and 3 children, and the income where it ends (all other, joint)
    eitcMost: { v: { one: num(e[1][2], 'eitc'), two: num(e[2][2], 'eitc'), three: num(e[3][2], 'eitc') }, src: 'tax', sec: sec(T, 'the earned income credit') },
    eitcEndsOther: { v: { one: num(e[1][5], 'eitc'), two: num(e[2][5], 'eitc'), three: num(e[3][5], 'eitc') }, src: 'tax', sec: sec(T, 'the earned income credit') },
    eitcEndsJoint: { v: { one: num(e[1][6], 'eitc'), two: num(e[2][6], 'eitc'), three: num(e[3][6], 'eitc') }, src: 'tax', sec: sec(T, 'the earned income credit') },
  };
  // the top of the 10% and of the 12% band of taxable income, from the brackets of the reference
  const top = i => by(Object.fromEntries(['single', 'joint', 'head'].map(k => [k, R.brackets[k][i] && R.brackets[k][i][0]])), 'brackets');
  if (['single', 'joint', 'head'].some(k => R.brackets[k][1][1] !== 0.12 || R.brackets[k][2][1] !== 0.22)) fail('the second and third brackets are no longer 12% and 22%.');
  rows.twelveTo = { v: top(2), src: 'tax', sec: sec(T, 'the tax rate tables') };
  if (!R.saversMatch || R.saversMatch.upTo !== READ_ROWS.matchUpTo.v || R.saversMatch.rate * 100 !== READ_ROWS.matchRate.v) fail("rules2027.saversMatch no longer agrees with Notice 2026-48.");
  for (const k of Object.keys(READ_ROWS)) if (rows[k]) fail(`${k} is in the reference and in READ_ROWS.`); else rows[k] = READ_ROWS[k];
  Object.assign(src, READ_SRC);
  return `${HEAD}const TAX27 = ${JSON.stringify({ year: 2027, src, rows }, null, 1)};\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = built();
  if (process.argv.includes('--check')) {
    let now = ''; try { now = readFileSync(to, 'utf8'); } catch { now = ''; }
    if (now !== text) { console.log('game/data/rules2027.js is stale. Run: node tools/game_rules27_build.mjs'); process.exit(1); }
    console.log('game/data/rules2027.js matches data/reference-2026.json.');
  } else { writeFileSync(to, text); console.log('game/data/rules2027.js written.'); }
}
