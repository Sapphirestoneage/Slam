// SPDX-License-Identifier: AGPL-3.0-only
// Plan, Goals on the lifetime engine: what the Social Security answer changes (spec F222), what a pension changes
// (F209), the life simulator (F233, F210) and the best case (F235). The input is planInputOf (the one the Lifetime plan is built from); the
// comparing is js/math/lifechange.js and js/math/lifesim.js. Each returns { needs } when the file is missing a number
// (never a zero in its place), else its result with ready: true and notes, and left: the accounts with no
// balance that are not counted, to be said beside the age. Pure: no DOM, no storage.
import { planInputOf, lifeInputOf, lifeSettingsOf, freedomOf, DEFAULTS } from './inputs.js';
import { lcSocialSecurity, lcPension, lcDream, lcDreamPicks, lcUntil, LC_SS } from '../math/lifechange.js';
import { lsRun } from '../math/lifesim.js';
import { pensionOf, pensionOn } from '../math/pension.js';

const withAnswers = (doc, patch) => ({ ...doc, assumptions: { ...(doc.assumptions || {}), ...patch } });
const pickOf = doc => LC_SS.find(([c]) => c === doc.assumptions?.socialSecurity)?.[0] ?? null;

// The three answers side by side, on the rest of the plan as it is (a typed pension stays in all three).
export function socialSecurityChange(doc, ref, m, { now = new Date() } = {}) {
  const at = choice => planInputOf(withAnswers(doc, { socialSecurity: choice }), ref, m, { now }), first = at('Full scheduled');
  if (first.needs.length) return { ready: false, needs: first.needs };
  return { ready: true, needs: [], notes: first.notes, left: first.left, ...lcSocialSecurity({ full: first.x, cut: at('Reduced %').x, none: at('None').x }, ref, { picked: pickOf(doc) ?? 'Full scheduled', retired: first.retired }) };
}
// The pension left out and in, on the person's own Social Security answer. null: no pension typed.
export function pensionChange(doc, ref, m, { now = new Date() } = {}) {
  if (!pensionOn(pensionOf(doc.assumptions || {}))) return null;
  const on = planInputOf(doc, ref, m, { now });
  if (on.needs.length) return { ready: false, needs: on.needs };
  const off = planInputOf(withAnswers(doc, { pensionMonthly: null }), ref, m, { now });
  return { ready: true, needs: [], notes: on.notes, left: on.left, ...lcPension(off.x, on.x, ref, { retired: on.retired }) };
}
// The life events the person is trying (settings.lifeSim), on the plan as it is.
export function lifeSimChange(doc, ref, m, events, { now = new Date() } = {}) {
  const at = planInputOf(doc, ref, m, { now });
  if (at.needs.length) return { ready: false, needs: at.needs };
  return { ready: true, needs: [], notes: at.notes, left: at.left, ...lsRun(at.x, ref, events, { retired: at.retired }) };
}
// The best case (spec F235): profile.dreamLife { text, cost a month }, on the plan as it is. No cost yet: ready is false and
// monthly and picks are what the plan counts now and three amounts to tap, so nothing is worked out from a blank.
export function dreamLifeChange(doc, ref, m, { now = new Date() } = {}) {
  const at = planInputOf(doc, ref, m, { now }), cost = doc.profile?.dreamLife?.cost ?? null;
  if (at.needs.length) return { ready: false, needs: at.needs, monthly: null, picks: [] };
  const monthly = at.x.spendingAfter / 12, more = { needs: [], monthly, picks: lcDreamPicks(monthly), retired: at.retired, month: { left: m.surplus?.value ?? null, counted: !!m.investing?.investSurplus } };
  return cost > 0 ? { ready: true, ...more, notes: at.notes, left: at.left, ...lcDream(at.x, ref, { cost, retired: at.retired }) } : { ready: false, ...more };
}
// The two ages of the Lifetime plan, for the line under the date at the top of Goals (lcTopLine): { steady, history, last }.
// The Lifetime plan's own input and search, so the ages are the ones it shows. hist null: history is left out. null when
// a number is missing (nothing is guessed here) or the person has stopped work (there is no age to give).
export function topAges(doc, ref, m, hist, { now = new Date() } = {}) {
  const at = planInputOf(doc, ref, m, { now });
  if (at.needs.length || at.retired) return null;
  const s = { ...DEFAULTS, ...lifeSettingsOf(doc), retireAge: null }, x = lifeInputOf({ m, age: m.inputs.age, filled: doc }, doc, ref, s, { now }).x, { smooth, safe } = freedomOf(x, ref, hist, s, false);
  return { steady: smooth.age, history: safe.age, last: lcUntil(x).text };
}
