// SPDX-License-Identifier: AGPL-3.0-only
// Levels and skills, from the game, on the app's plan. Your level is your place on the path; the skills offered are
// the ones from the skill tree (game/data/skills.js, the one copy) that fit the step you are on. Pure.
import { path, currentStep } from './path.js?v=93cb3678';
import { usableCash } from './picture.js?v=93cb3678';
/** @typedef {import('../types.js').Plan} Plan */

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
};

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
    out = [];
  for (const g of SKILLS_FOR[level(p).step] ?? [])
    (SKILLS[g]?.skills ?? []).forEach(([name, how, proof, why], i) => {
      if (!did[`${g}:${i}`] && !BEHIND[`${g}:${i}`]?.(p))
        out.push({ id: `${g}:${i}`, group: SKILLS[g].name, name, how, proof, why });
    });
  // one from each group in turn, so the list is not all one topic
  const by = {};
  out.forEach(s => (by[s.group] ??= []).push(s));
  const mix = [];
  for (let i = 0; mix.length < n && i < 25; i += 1)
    for (const g of Object.values(by)) if (g[i] && mix.length < n) mix.push(g[i]);
  return mix;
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
