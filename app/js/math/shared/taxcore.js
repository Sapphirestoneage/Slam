// SPDX-License-Identifier: AGPL-3.0-only
// DO NOT EDIT. A copy of js/math/taxcore.js, made by tools/app_engine.mjs, so the SLAM app works this out with the
// same functions as the web app and the game. Change the source, then run: node tools/app_engine.mjs
// SOURCE-HASH 73a27c5a840bd90c
// The tax kernels every part of SLAM shares: tax by brackets, what New York takes back of its lower rates, the Child
// Tax Credit, and the earned income credit.
// SHARED CORE: no imports, plain numbers in and out, the rates passed in (data/reference-2026.json). The web app
// reads it through js/math/income.js and js/math/cliff.js; the SLAM app reads a copy (app/js/math/shared/,
// made by tools/app_engine.mjs). A rule changed here changes everywhere. ENGINE.md has the map.

// Tax on an amount by brackets: [[from, rate], ...]. Gives the tax and the rate on the last dollar.
export const byBrackets = (taxable, brackets) => {
  let tax = 0, marginal = brackets[0][1];
  for (let i = 0; i < brackets.length; i++) {
    const [floor, rate] = brackets[i];
    const ceil = brackets[i + 1]?.[0] ?? Infinity;
    if (taxable > floor) { tax += (Math.min(taxable, ceil) - floor) * rate; marginal = rate; }
  }
  return { tax, marginal };
};

// What New York takes back of the lower rates at higher income (Tax Law 601(d); the tax computation worksheets of Form
// IT-201-I). Over rule.over of New York adjusted gross income (agi) the lower rates stop counting: across the next
// rule.span of income the taxable income moves to one flat rate, the rate of the bracket that line falls in. Each
// higher bracket the taxable income reaches then takes back its own step (its rate less the one before, times its
// start) across the first rule.span of income above that start. Below the line, or with no rule: nothing.
export function takenBack(taxable, agi, brackets, rule) {
  if (!rule || agi <= rule.over) return 0;
  let back = 0;
  for (let i = 1; i < brackets.length; i++) {
    const [start, rate] = brackets[i], low = start <= rule.over;
    if (!low && taxable <= start) break;
    const share = Math.min(1, (agi - Math.max(start, rule.over)) / rule.span);
    back += Math.min(taxable, start) * (rate - brackets[i - 1][1]) * Math.max(0, share);
  }
  return back;
}

// The Child Tax Credit for one return (IRC 24 as the 2025 law left it; the 2026 amounts from Rev. Proc. 2025-32):
// so much a child under 17 plus an amount for each other dependent, less $50 for each $1,000 (or part) of income
// over the line. What the income tax cannot use comes back as a refund, up to a cap, at 15% of pay over a floor.
export function childTaxCredit({ kids = 0, others = 0, magi = 0, incomeTax = 0, earned = 0, joint = false }, ref) {
  const C = ref.tax.ctc;
  const phaseStart = joint ? C.phaseOutJoint : C.phaseOutSingle;
  const most = kids * C.perChild + others * C.otherDependent;
  const cut = Math.ceil(Math.max(0, magi - phaseStart) / 1000) * C.phaseOutPer1000;
  const credit = Math.max(0, most - cut);
  const nonrefundable = Math.min(credit, Math.max(0, incomeTax));
  const refundable = Math.max(0, Math.min(credit - nonrefundable, kids * C.refundableMax, C.refundableRate * Math.max(0, earned - C.earnedFloor)));
  return { kids, others, most, cut, credit, nonrefundable, refundable, total: nonrefundable + refundable, phaseStart, phasedOut: cut > 0, joint };
}

// The earned income credit (the federal amount, and New York's share of it): it grows with pay to a top, then
// fades. Without children it is for ages 25 to 64. H: { kids, joint, age, state, earned, magi }.
export function eitcOf(H, ref, { earned = H.earned, agi = H.magi } = {}) {
  const E = ref.cliff.eitc, n = Math.min(3, H.kids);
  const [, earnedAmount, max, thrS, thrJ, endS, endJ] = E.rows[n];
  const thr = H.joint ? thrJ : thrS, end = H.joint ? endJ : endS;
  const tooYoung = n === 0 && H.age !== null && (H.age < E.childlessAgeMin || H.age > E.childlessAgeMax);
  if (tooYoung || earned <= 0) return { federal: 0, state: 0, total: 0, end, thr, kids: n, ageOut: tooYoung };
  const phased = Math.min(max, earned * max / earnedAmount);
  const federal = Math.max(0, phased - Math.max(0, Math.max(earned, agi) - thr) * max / (end - thr));
  const state = H.state === 'NY' ? federal * E.nyShare : 0;
  return { federal, state, total: federal + state, end, thr, kids: n, ageOut: false };
}
