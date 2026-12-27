// SPDX-License-Identifier: AGPL-3.0-only
// BL.10 (SLAM-APP-ALL-1, sitting 3, Dec 27 2026): two people at four stages (now, engaged, married, a house), and
// three ways to split what they share (one pot, half each, by share of pay). Pure, no DOM.
// One engine per idea: the federal income tax is the caller's taxOf(gross, status) (the same one married.html hands to
// esCompare in js/math/estate.js: single + single against joint), and "by share of pay" is the fairness rule of
// askCombine (js/math/ask.js). This file only lines the four stages up.
// What changes at each stage:
//   now      two single filers; the bills they share; the health cover they each have.
//   engaged  the same, plus the wedding saved for over the months to it.
//   married  one joint return; the bills; one health plan for both, when its price is known.
//   house    married, with the rent in the bills swapped for the house payment.
// Empty is not zero: a stage whose own number is missing (the wedding, the house payment) says so and has no total.
const csNum = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const csRound = v => Math.round(v * 100) / 100;
export const CS_STAGES = [['now', 'Now'], ['engaged', 'Engaged'], ['married', 'Married'], ['house', 'A house']];
export const CS_SPLITS = [['pot', 'One pot'], ['half', 'Half each'], ['pay', 'By share of pay']];

// x: { pay: [mine, theirs] gross a year, bills (shared, a month, rent included), rent (the rent inside the bills),
// wedding, weddingMonths, housePay (a month, all in), coverNow (the two health plans together, a month), coverOne (one
// plan for both, a month), split ('pot' | 'half' | 'pay') }.
// Returns { ready, needs, myShare, split, stages: [{ id, name, ready, needs, filing, tax (a year, the two together),
// taxLess (a year, against now), bills, extra, cover, shared (a month), mine, theirs }] }.
export function csStages({ pay = [], bills = null, rent = null, wedding = null, weddingMonths = null, housePay = null, coverNow = null, coverOne = null, split = 'pay' } = {}, { taxOf } = {}) {
  const p = [csNum(pay[0]), csNum(pay[1])], b = csNum(bills);
  const needs = [p[0] === null || p[0] < 0 ? 'your pay' : null, p[1] === null || p[1] < 0 ? 'your partner\'s pay' : null, b === null ? 'the bills you share' : null].filter(Boolean);
  if (needs.length || typeof taxOf !== 'function') return { ready: false, needs };
  const total = p[0] + p[1], myShare = split === 'half' ? 0.5 : total > 0 ? p[0] / total : 0.5;
  const apart = csRound(taxOf(p[0], 'single') + taxOf(p[1], 'single')), joint = csRound(taxOf(total, 'joint'));
  const r = csNum(rent), w = csNum(wedding), wm = csNum(weddingMonths), hp = csNum(housePay), c0 = csNum(coverNow), c1 = csNum(coverOne);
  const stage = (id, name, { filing, extra = 0, billsOf = b, cover = c0, miss = [] }) => {
    if (miss.length) return { id, name, ready: false, needs: miss, filing, tax: filing === 'joint' ? joint : apart, taxLess: filing === 'joint' ? csRound(apart - joint) : 0 };
    const shared = csRound(billsOf + extra + (cover ?? 0));
    return { id, name, ready: true, needs: [], filing, tax: filing === 'joint' ? joint : apart, taxLess: filing === 'joint' ? csRound(apart - joint) : 0, bills: csRound(billsOf), extra: csRound(extra), cover, shared,
      mine: split === 'pot' ? null : csRound(shared * myShare), theirs: split === 'pot' ? null : csRound(shared - csRound(shared * myShare)) };
  };
  const one = c1 ?? c0; // one plan for both when its price is known, else the cover stays as it is
  const stages = [
    stage('now', 'Now', { filing: 'single' }),
    stage('engaged', 'Engaged', { filing: 'single', extra: w > 0 && wm > 0 ? w / wm : 0, miss: [!(w > 0) ? 'what the wedding costs' : null, !(wm > 0) ? 'the months until it' : null].filter(Boolean) }),
    stage('married', 'Married', { filing: 'joint', cover: one }),
    stage('house', 'A house', { filing: 'joint', cover: one, billsOf: hp !== null && r !== null ? b - r + hp : b, miss: [hp === null ? 'the house payment' : null, r === null ? 'the rent inside your bills' : null].filter(Boolean) }),
  ];
  return { ready: true, needs: [], pay: p, total, myShare, split: CS_SPLITS.some(([k]) => k === split) ? split : 'pay', apart, joint, stages };
}
