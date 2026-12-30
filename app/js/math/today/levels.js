// SPDX-License-Identifier: AGPL-3.0-only
// Levels and skills, from the game, on the app's plan. Your level is your place on the path; the skills offered are
// the ones from the skill tree (game/data/skills.js, the one copy) that fit the step you are on. Pure.
import { path, currentStep } from './path.js?v=7736e8d6';
import { learnsToSpend } from '../retire/spendlearn.js?v=7736e8d6';
import { usableCash, realDebts, isHeavy, bucket } from '../core/picture.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

// Which skill groups fit each step of the path.
export const SKILLS_FOR = {
  cover: ['deals-smart-buying', 'financial-ops-tooling', 'income-career'],
  littlee: ['cash-safety-net', 'money-psychology'],
  match: ['main-path', 'income-career'],
  heavy: ['debt-leverage', 'credit-cards'],
  bige: ['cash-safety-net', 'insurance-protection'],
  invest: ['main-path', 'portfolio-design', 'tax-strategy'],
  quiet: ['main-path', 'tax-strategy', 'side-hustles'],
  coast: ['time-capital', 'pre-retirement-design', 'portfolio-design'],
  fi: ['withdrawal-decumulation', 'the-long-game', 'pre-retirement-design'],
};

// Skills the plan itself shows are behind this person, or not theirs to do. They stay in the whole tree, to tick;
// they are just not offered as one of the next three.
const BEHIND = {
  'cash-safety-net:0': p => usableCash(p) >= 1000, // "Save your first $1,000" with more than that in cash
  'insurance-protection:0': p => p.a?.home === 'free', // renters or home insurance, living with family for free
  'debt-leverage:0': p => !!p.a?.debts_done, // "List every debt on one page": the plan is that page
  'debt-leverage:1': p => p.a?.autopay === 'yes',
  'main-path:0': p => invested(p) > 0,
  'main-path:1': p => invested(p) <= 0, // nothing to switch yet
};
const invested = p => (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0);

// The skill that is the step itself goes first.
const FIRST = { match: 'main-path:2' };
// With high-interest debt, investing past the job's match and chasing card offers wait until it is gone.
const WAITS = /^(main-path:(?!2$)|portfolio-design:|alternatives-speculation:|credit-cards:([5-9]|\d\d)$)/;

/** @param {Plan} p */
export function level(p) {
  const steps = path(p),
    cur = currentStep(steps);
  return {
    no: cur ? steps.indexOf(cur) + 1 : steps.length,
    of: steps.length,
    name: cur?.name ?? 'Financial independence',
    act: cur?.act ?? null,
    step: cur?.id ?? 'fi',
    skills: Object.keys(p.skills ?? {}).length,
  };
}

// The next few skills for the step you are on: first the ones not done, in the tree's own order.
/** @param {Plan} p */
export function skillsFor(p, SKILLS, n = 3) {
  const did = p.skills ?? {},
    out = [],
    step = level(p).step,
    heavy = realDebts(p).some(isHeavy),
    groups = [...(SKILLS_FOR[step] ?? []), ...(heavy && step === 'match' ? ['debt-leverage'] : [])];
  for (const g of groups)
    (SKILLS[g]?.skills ?? []).forEach(([name, how, proof, why], i) => {
      if (!did[`${g}:${i}`] && !BEHIND[`${g}:${i}`]?.(p) && !(heavy && WAITS.test(`${g}:${i}`)))
        out.push({ id: `${g}:${i}`, group: SKILLS[g].name, name, how, proof, why });
    });
  out.sort((a, b) => Number(b.id === FIRST[step]) - Number(a.id === FIRST[step]));
  // one from each group in turn, so the list is not all one topic
  const by = {};
  out.forEach(s => (by[s.group] ??= []).push(s));
  const mix = [];
  for (let i = 0; mix.length < n && i < 25; i += 1)
    for (const g of Object.values(by)) if (g[i] && mix.length < n) mix.push(g[i]);
  return mix;
}

// The calculators worth opening now, out of the whole library: what the person came for or owes first, then the ones
// for their step. Each is the address of its screen.
const TOOLS_FOR = {
  cover: ['deck/csp', 'sims/side', 'sims/split'],
  littlee: ['sims/joblost', 'deck/csp', 'sims/side'],
  match: ['deck/benefits', 'sims/becomes', 'sims/roth'],
  heavy: ['sims/order', 'sims/refi', 'deck/hassle'],
  bige: ['sims/joblost', 'deck/gates-bige', 'sims/afford'],
  invest: ['sims/roth', 'sims/becomes', 'deck/tax'],
  quiet: ['sims/stop', 'sims/fees', 'deck/gates-coast'],
  coast: ['sims/stop', 'sims/break', 'sims/fees'],
  fi: ['later', 'deck/retire', 'sims/stop'],
};
/** @param {Plan} p */
export function toolsFor(p, n = 4) {
  const debts = realDebts(p),
    own = [
      learnsToSpend(p) ? 'deck/spend' : null,
      p.a?.goal_kind === 'home' || (p.goals ?? []).some(g => g.kind === 'home') ? 'sims/rentbuy' : null,
      p.a?.goal_kind === 'car' || (p.goals ?? []).some(g => g.kind === 'car') ? 'sims/car' : null,
      debts.filter(isHeavy).length > 1 ? 'sims/order' : null,
      debts.some(d => d.kind === 'student') ? 'sims/loans' : null,
    ].filter(Boolean);
  return [...new Set([...own, ...(TOOLS_FOR[level(p).step] ?? [])])].slice(0, n);
}

// One line a coach reads for each client.
/** @param {Plan} p */
export function brief(p) {
  const L = level(p),
    feel = p.feels?.length
      ? ['Scared', 'Worried', 'Getting by', 'Okay', 'Confident'][p.feels[p.feels.length - 1].v - 1]
      : null;
  return { level: `Level ${L.no} of ${L.of}: ${L.name}`, feel, skills: L.skills };
}
