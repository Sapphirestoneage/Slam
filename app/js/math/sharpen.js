// SPDX-License-Identifier: AGPL-3.0-only
// Which guesses to make exact first. Each guessed number is tried 25% lower and 25% higher; the ones that would change
// your step, your first move or your dates go to the top. A guess that changes nothing can stay a guess.
<<<<<<< HEAD
import { leftOver, realDebts, rateAssumed, rateOf } from './picture.js?v=2412c027';
import { retirement } from './retire.js?v=2412c027';
import { path, currentStep } from './path.js?v=2412c027';
import { nextMoves, debtPlan } from './moves.js?v=2412c027';
import { money, pct, months as mo } from './fmt.js?v=2412c027';
=======
import { leftOver, realDebts, rateAssumed, rateOf } from './picture.js?v=990e79a4';
import { retirement } from './retire.js?v=990e79a4';
import { path, currentStep } from './path.js?v=990e79a4';
import { nextMoves, debtPlan } from './moves.js?v=990e79a4';
import { money, pct, months as mo } from './fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

// Every guessed number in the plan, with a way to read and change it on a copy.
/** @param {Plan} p */
export function guesses(p) {
  const out = [];
  for (const [k, st] of Object.entries(p.st || {}))
    if (st === 'guess' && typeof p.a[k] === 'number') out.push({ key: k, path: ['a', k] });
  for (const [list, field] of [
    ['debts', 'bal'],
    ['debts', 'rate'],
    ['accounts', 'bal'],
  ])
    for (const x of p[list] || [])
      if (x.st?.[field] === 'guess' && typeof x[field] === 'number')
        out.push({ key: `${list}:${x.id}:${field}`, path: [list, x.id, field], item: x, field });
  // A rate nobody typed (the typical one stands in) is a guess too.
  for (const x of realDebts(p))
    if (rateAssumed(x) && rateOf(x) > 0)
      out.push({ key: `debts:${x.id}:rate`, path: ['debts', x.id, 'rate'], item: x, field: 'rate', assumed: true });
  return out;
}

const setOn = (q, g, f) => {
  if (g.path[0] === 'a') q.a[g.path[1]] = q.a[g.path[1]] * f || (f > 1 ? 1 : 0);
  else {
    const x = q[g.path[0]].find(y => y.id === g.path[1]);
    const v = g.assumed ? rateOf(x) : x[g.path[2]];
    x[g.path[2]] = v ? v * f : f > 1 ? (g.field === 'rate' ? 0.05 : 500) : 0;
  }
};

/** @param {Plan} p */
function snapshot(p, now) {
  const r = retirement(p);
  return {
    step: currentStep(path(p))?.id,
    first: nextMoves(p, now)[0]?.id,
    debtFree: debtPlan(p, now).months,
    fiAge: r.fiAge,
    need: r.need,
    left: leftOver(p).v,
  };
}

/** @param {Plan} p */
export function rankGuesses(p, now = new Date()) {
  const base = snapshot(p, now);
  return guesses(p)
    .map(g => {
      let score = 0,
        why = 'It barely moves your plan. A guess is fine here.';
      for (const f of [0.75, 1.25]) {
        const q = structuredClone(p);
        setOn(q, g, f);
        const s = snapshot(q, now);
        const dDebt = base.debtFree != null && s.debtFree != null ? Math.abs(s.debtFree - base.debtFree) : 0;
        const dFi = base.fiAge != null && s.fiAge != null ? Math.abs(s.fiAge - base.fiAge) : 0;
        const dLeft = base.left != null && s.left != null ? Math.abs(s.left - base.left) : 0;
        // What a month it takes to stop on time: the age you pick moves this, not the age you reach FI.
        const dNeed = base.need != null && s.need != null ? Math.abs(s.need - base.need) : 0;
        const sc =
          (s.step !== base.step ? 100 : 0) +
          (s.first !== base.first ? 50 : 0) +
          dDebt * 2 +
          dFi * 5 +
          dLeft / 50 +
          dNeed / 20;
        if (sc > score) {
          score = sc;
          why =
            s.step !== base.step
              ? 'It can change which step you are on.'
              : s.first !== base.first
                ? 'It can change your first move.'
                : dDebt >= 2
                  ? `It can move your debt-free date by ${mo(Math.round(dDebt))}.`
                  : dFi >= 1
                    ? `It can move your work-optional age by ${Math.round(dFi)} years.`
                    : dNeed >= 25
                      ? `It can change what you need to put in each month by ${money(dNeed)}.`
                      : dLeft >= 50
                        ? `It can change what's left each month by ${money(dLeft)}.`
                        : why;
        }
      }
      return { ...g, score, why: g.assumed ? `${pct(rateOf(g.item), 0)} assumed. ${why}` : why };
    })
    .sort((a, b) => b.score - a.score);
}

// For one date (a metric in months, like a debt's payoff month): which guesses move it most, and by how much.
/** @param {Plan} p */
export function rankFor(p, metric, now = new Date()) {
  const base = metric(p, now);
  return guesses(p)
    .map(g => {
      let swing = 0;
      for (const f of [0.75, 1.25]) {
        const q = structuredClone(p);
        setOn(q, g, f);
        const v = metric(q, now);
        if (base != null && v != null) swing = Math.max(swing, Math.abs(v - base));
      }
      return { ...g, swing };
    })
    .filter(g => g.swing > 0)
    .sort((a, b) => b.swing - a.swing);
}

// How sure a number is: each guess is tried 25% lower and 25% higher, and the swings are added the way independent
// errors add (the square root of the sum of squares). No guesses left means the range closes onto the number.
/** @param {Plan} p */
export function rangeFor(p, metric, now = new Date()) {
  const base = metric(p, now);
  if (base == null) return null;
  let below = 0,
    above = 0;
  for (const g of guesses(p)) {
    const moved = [0.75, 1.25].map(f => {
      const q = structuredClone(p);
      setOn(q, g, f);
      return (metric(q, now) ?? base) - base;
    });
    below += Math.min(0, ...moved) ** 2;
    above += Math.max(0, ...moved) ** 2;
  }
  return { base, low: base - Math.sqrt(below), high: base + Math.sqrt(above), guesses: guesses(p).length };
}
