// SPDX-License-Identifier: AGPL-3.0-only
// "Turn it" on the growth chart: the plan as layers, one behind the other. Main, each Sim that holds something,
// and the plan with every goal and life change priced Lean, Usual and Comfortable (WAYS in rules.js). Each layer is
// the growth chart's own run (math/plan/outlook.js growth) on that version of the plan: nothing new is worked out. Pure.
import { growth } from './outlook.js?v=7736e8d6';
import { SLOTS, simPlan, what } from '../whatif/scen.js?v=7736e8d6';
import { everyGoal } from './goalplans.js?v=7736e8d6';
import { WAYS } from '../core/rules.js?v=7736e8d6';
import { joy } from '../money/joy.js?v=7736e8d6';
import { notCounted, gapFirst } from '../core/waits.js?v=7736e8d6';
import { money, num, cap } from '../core/fmt.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

// The plan with every goal and every life change on one way (the id of a row of WAYS).
/** @param {Plan} p */
export function allOneWay(p, way, now = new Date()) {
  const ids = [...everyGoal(p, now), ...(p.stretches ?? [])].map(x => [x.id, way]);
  return { ...p, life: { ...p.life, ways: { ...p.life?.ways, ...Object.fromEntries(ids) } } };
}

// { layers, ages, top, lifeTop, say, how }. A layer: name, vals (invested money at each age of ages, null past its
// end), stop (the age work stops on it), goals (the growth chart's marks, each with sum: life at that age), life
// (what the goals reached by each age cost, added up), joy (the joy of an average dollar, 1 to 5, or null) and the
// words for its readout. No layers with a blank balance (say tells why). No ways until something has a price.
/** @param {Plan} p */
export function layers(p, now = new Date()) {
  const needs = notCounted(p).needs('fi'),
    priced = everyGoal(p, now).length + (p.stretches ?? []).length,
    sims = SLOTS.map((name, i) => ({ name, s: p.scen?.[i] })).filter(x => x.s && what(x.s).length),
    versions = [
      { name: 'Main', note: 'Your saved plan', q: p },
      ...sims.map(x => ({ name: x.name, note: what(x.s).join(', '), q: simPlan(p, x.s) })),
      ...(priced ? WAYS : []).map(w => ({ name: w.name, note: w.say, q: allOneWay(p, w.id, now) })),
    ];
  // Lean, Usual and Comfortable stop work at the age Main does: a cheaper plan that stopped sooner would draw on
  // its money longer and end with less, which compares two things at once (a planner compares like with like).
  const main = needs ? null : growth(p, now),
    ways = WAYS.map(w => w.name),
    runs = !main
      ? []
      : versions.map(v => ({ ...v, g: growth(v.q, now, ways.includes(v.name) ? main.stop : null) })).filter(v => v.g);
  // A blank amount is never counted as zero. With no age or spending yet there is no growth chart to turn.
  if (!runs.length) return { layers: [], say: needs ? `Turn it ${needs} first.` : 'Turn it needs your age first.' };
  const ages = runs.map(r => r.g.ages).sort((a, b) => b.length - a.length)[0];
  const list = runs.map(({ name, note, q, g }) => {
    const vals = ages.map((_, i) => g.plan[i] ?? null),
      life = ages.map(a => g.marks.filter(m => m.age <= a).reduce((sum, m) => sum + m.cost, 0)),
      j = joy(q),
      goals = g.marks.map(m => `${m.n}. ${cap(m.name)}, age ${m.age}: ${money(m.cost)}`).join('. '),
      gap = gapFirst(q, now); // short each month: the age is only the one they hope for, so the layer names none
    return {
      name,
      vals,
      life,
      goals: g.marks.map(m => ({ ...m, sum: life[m.age - ages[0]] })),
      stop: g.stop,
      joy: j.ready ? j.dollarJoy : null,
      say:
        (gap
          ? `${name}: the age work can stop shows ${gap}. `
          : `${name}: ${g.retired ? '' : `${money(vals[g.stop - ages[0]])} at ${g.stop}, when work can stop, and `}` +
            `${money(g.plan.at(-1))} at ${g.end}. `) + `${note}.`,
      lifeSay:
        (goals ? `Goals: ${goals}.` : 'No goal with a cost and a date yet.') +
        (j.ready ? ` An average dollar brings you ${num(j.dollarJoy)} of 5.` : ''),
    };
  });
  return {
    layers: list,
    ages,
    top: Math.max(...list.flatMap(l => l.vals)), // the layers' own top: no line is cut, so the layers can be told apart
    lifeTop: Math.max(1000, ...list.map(l => l.life.at(-1))), // with no goal the life face still has a scale
    how:
      'Each layer is the growth chart\u2019s own count on that version of the plan: Main is your saved plan, a Sim is ' +
      `Main with what you tried on, and ${WAYS.map(w => w.name).join(', ')} price every goal and life change the same ` +
      `way (${WAYS.map(w => w.share * 100).join(', ')} percent of the usual price, SLAM\u2019s own guess), once one has ` +
      `a price. Those three stop work at the age Main does${gapFirst(p, now) ? '' : ` (${main.stop})`}, so they differ ` +
      'only by what things cost. ' +
      'The life face adds up what the goals cost as each is reached.',
  };
}
