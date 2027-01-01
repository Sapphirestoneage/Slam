// SPDX-License-Identifier: AGPL-3.0-only
// The travel agent: three stops to suggest on Goals, from data/suggest.json. A row shows only when every one of its
// conditions holds for this plan, so nothing written for parents reaches someone without kids. The rows left are
// ranked by what matters to the person (math/plan/values.js), each with what it would move (math/plan/goalmoves.js). Pure.
import { val, leftOver } from '../core/picture.js?v=3ab1b293';
import { isRetired } from '../core/income.js?v=3ab1b293';
import { pathView } from '../today/today.js?v=3ab1b293';
import { notCounted } from '../core/waits.js?v=3ab1b293';
import { weights } from './values.js?v=3ab1b293';
import { everyGoal } from './goalplans.js?v=3ab1b293';
import { goalMoves } from './goalmoves.js?v=3ab1b293';
import { money, pct, cap } from '../core/fmt.js?v=3ab1b293';
import { thisMonth } from './forecast.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

// What the conditions are checked against. step: the step of the path the plan is on, 10 once all nine are done.
// A blank balance is not zero: while the step, or one before it, waits for one, the place on the path is not known.
// Then step is null and needs says what is missing ("needs 2 amounts").
/** @param {Plan} p */
export function factsOf(p, now = new Date()) {
  const view = /** @type {any[]} */ (pathView(p, now)),
    cur = view.find(s => s.state === 'now') ?? view.find(s => s.state === 'unknown'),
    i = view.indexOf(cur),
    nc = notCounted(p),
    lost = nc.n > 0 && !!cur && (!!cur.waits || view.slice(0, i).some(s => s.state === 'unknown'));
  return {
    age: val(p, 'age'),
    step: lost ? null : cur ? i + 1 : 10,
    needs: lost ? nc.needs('fi') : null,
    kids: [].concat(p.a?.dependents ?? []).includes('kids'),
    partner: p.a?.couple === 'yes',
    home: p.a?.home ?? null,
    retired: isRetired(p),
  };
}
// One condition: a range [low, high], a list of answers, or yes / no. A fact the plan does not hold yet fits nothing.
const holds = (want, have) => {
  if (have == null || !Array.isArray(want)) return have != null && want === have;
  return typeof have === 'number' ? have >= want[0] && have <= want[1] : want.includes(have);
};
export const fits = (row, facts) => Object.entries(row.if ?? {}).every(([k, want]) => holds(want, facts[k]));
// The kinds of goal a plan holds once: a second home, wedding or trip is not suggested.
const ONCE = ['home', 'wedding', 'baby', 'car', 'travel', 'school', 'tuition'];

// { list, say, how }. list: at most 3 rows, each with its title, the goal it becomes and what that goal moves.
// Rank: the mean weight of the areas a row serves, then a row that fits an ideal-life pick, then the row with the
// most conditions (written for a life like this one, before one for everybody), then the order of the file. A plan
// that is short each month, or before its starter emergency fund, gets the lowest cost first. The
// best row of each area comes first, so the three are three different things when there are that many.
/** @param {Plan} p @param {any[]} rows data/suggest.json rows */
export function suggest(p, rows, now = new Date()) {
  const facts = factsOf(p, now),
    w = weights(p),
    of = Object.fromEntries(w.rows.map(r => [r.id, r.w])),
    held = everyGoal(p, now),
    score = r => Math.round((r.areas.reduce((t, a) => t + of[a], 0) / r.areas.length) * 1e4),
    narrow = r => Object.keys(r.if ?? {}).length,
    liked = r => Number((r.ideal ?? []).some(i => (p.values?.ideal ?? []).includes(i))),
    // A month that comes up short, or a plan still before its starter emergency fund: what costs least comes first.
    tight = leftOver(thisMonth(p, now)).v < 0 || facts.step <= 2,
    open = rows
      .filter(r => facts.age != null && fits(r, facts) && !(p.values?.no ?? []).includes(r.id))
      .filter(r => !held.some(g => g.name === r.goal || (g.kind === r.kind && ONCE.includes(r.kind))))
      .sort(
        (a, b) => (tight && a.cost - b.cost) || score(b) - score(a) || liked(b) - liked(a) || narrow(b) - narrow(a)
      ),
    first = open.filter((r, i) => open.findIndex(o => o.areas[0] === r.areas[0]) === i),
    list = [...first, ...open.filter(r => !first.includes(r))].slice(0, 3).map(r => {
      const goal = { kind: r.kind, cost: r.cost, when: r.when, name: r.goal },
        trial = { ...p, goals: [...(p.goals ?? []), { id: 'trial', ...goal }] };
      return { ...r, title: cap(r.goal), goal, moves: goalMoves(trial, 'trial', now) };
    });
  return {
    list,
    say:
      facts.age == null
        ? 'Suggestions show once your age is in.'
        : list.length
          ? ''
          : 'Nothing more to suggest for now. What you marked "Not for me" stays off the list.',
    how:
      `Picked for age ${facts.age}, ` +
      (facts.needs
        ? `no step of the path yet (your place on it ${facts.needs} first), `
        : `step ${Math.min(9, facts.step)} of the path, `) +
      `${facts.kids ? 'kids' : 'no kids'}, ${facts.partner ? 'a partner' : 'no partner'}` +
      `${facts.retired ? ', retired' : ''}. Ranked by ` +
      (w.answered
        ? `what matters to you (${w.rows.map(r => `${r.name} ${pct(r.w)}`).join(', ')}). `
        : 'the six life areas counted the same, until you tap what matters to you. ') +
      'Each cost is a typical number and a guess. ' +
      list.map(r => `${r.title}, about ${money(r.cost)}: ${r.source}.`).join(' '),
  };
}
