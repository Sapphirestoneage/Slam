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
const HEAD = `/* ============================================================================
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
