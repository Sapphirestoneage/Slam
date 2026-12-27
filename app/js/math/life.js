// SPDX-License-Identifier: AGPL-3.0-only
// The life view (ticket 24): every milestone with two dates. Can is when the numbers say it is possible; Want is
// when the person would like it. When Want is sooner, the gap is said in plain words, with the one change that
// closes it most. Goals are ranked: the rank decides which goal gets spare money first. Pure.
import { money, addMonths, monthYear } from './fmt.js?v=65040bb3';
import { val, leftOver, netWorth, toPay, spending, minimums } from './picture.js?v=65040bb3';
import { goalPlans } from './goalplans.js?v=65040bb3';
import { forecast } from './forecast.js?v=65040bb3';
import { debtPlan } from './moves.js?v=65040bb3';
import { pathView } from './today.js?v=65040bb3';
import { guesses } from './sharpen.js?v=65040bb3';
/** @typedef {import('../types.js').Plan} Plan */

export const VIEWS = ['Timeline', 'List', 'Road'];
// The one line under the Can dates (Eli, Dec 12 2026): the rule they follow, said plainly.
export const CAN_NOTE = 'This assumes your left-over money goes to your goals.';
// The taps for a Want date. A month can be picked too ("2028-06").
export const wantTaps = p => {
  const age = val(p, 'age'),
    by = age == null ? null : Math.ceil((age + 1) / 10) * 10;
  return [
    ['asap', 'As soon as I can'],
    ['y1', 'In 1 year'],
    ['y2', 'In 2 years'],
    ['y5', 'In 5 years'],
    ...(by ? [[`age:${by}`, `By age ${by}`]] : []),
  ];
};
const YEARS = { y1: 12, y2: 24, y3: 36, y5: 60 };
// A Want as months from now. null: no pick, or "as soon as I can" (which is the Can date itself).
function wantMonths(p, w, now) {
  if (YEARS[w]) return YEARS[w];
  const age = /^age:(\d+)$/.exec(w ?? ''),
    month = /^(\d{4})-(\d\d)$/.exec(w ?? '');
  if (age && val(p, 'age') != null) return Math.max(0, Math.round((Number(age[1]) - val(p, 'age')) * 12));
  if (month) return Math.max(0, (Number(month[1]) - now.getFullYear()) * 12 + Number(month[2]) - 1 - now.getMonth());
  return null;
}
// The goals in rank order (p.life.rank holds the ids; a goal not in it yet comes after, in the order added).
/** @param {Plan} p */
export function rankedGoals(p, now = new Date()) {
  const rank = p.life?.rank ?? [],
    at = g => (rank.includes(g.id) ? rank.indexOf(g.id) : rank.length);
  return goalPlans(p, now)
    .map((g, i) => ({ g, i }))
    .sort((a, b) => at(a.g) - at(b.g) || a.i - b.i)
    .map(x => x.g);
}

// When each milestone can happen, in months from now (null: not in view). The steps of the road that are still
// ahead; net worth at zero (only when it is below zero now) and at $100,000; halfway to debt-free and debt-free
// (only with debt); and each goal, funded one after the other in rank order from what is left over each month.
/** @param {Plan} p */
function cans(p, now) {
  /** @type {any[]} */
  const out = [],
    fc = forecast(p, now),
    age = val(p, 'age'),
    plan = debtPlan(p, now),
    nw = netWorth(p).v,
    left = leftOver(p).v;
  const until = d => (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
  for (const s of pathView(p, now)) {
    const m = s.when ? until(s.when) : s.age != null && age != null ? Math.round((s.age - age) * 12) : null;
    if (m != null && m > 0) out.push({ id: s.id, label: s.act, kind: 'road', can: m });
  }
  const owed = plan.owed ?? [0];
  if (fc && nw != null) {
    // Net worth month by month: today's, plus what cash and investments grow by, plus what the debts come down by.
    const worth = m => nw + fc.liquid[m] - fc.liquid[0] + owed[0] - owed[Math.min(m, owed.length - 1)],
      first = mark => fc.liquid.findIndex((_, m) => worth(m) >= mark);
    for (const [id, mark, label] of [
      ['nw0', 0, 'Net worth reaches zero'],
      ['nw100', 100000, 'Net worth reaches $100,000'],
    ])
      if (nw < mark && (id !== 'nw0' || nw < 0))
        out.push({ id, label, kind: 'worth', can: first(mark) > 0 ? first(mark) : null });
  }
  if (toPay(p).length && owed[0] > 0) {
    const half = owed.findIndex(v => v <= owed[0] / 2);
    out.push({ id: 'half', label: 'Halfway to debt-free', kind: 'debt', can: half > 0 ? half : null });
    out.push({ id: 'debtfree', label: 'All debt gone', kind: 'debt', can: plan.months });
  }
  let t = 0;
  for (const g of rankedGoals(p, now)) {
    t = left > 0 && t != null ? t + Math.ceil(g.cost / left) : null;
    out.push({
      id: g.id,
      label: `Money for ${g.name}: ${money(g.cost)}`,
      kind: 'goal',
      can: t,
      when: `y${g.months / 12}`,
    });
  }
  return out;
}

// A date in words. Resting on guesses it is a rough window ("Around mid 2028"); with numbers that are close or
// exact it is a month ("Jun 2028").
export function dateWords(m, rough, now = new Date()) {
  if (m == null) return 'Not in view yet';
  const d = addMonths(now, m);
  return rough ? `Around ${['early', 'mid', 'late'][Math.floor(d.getMonth() / 4)]} ${d.getFullYear()}` : monthYear(d);
}
const span = n => (n === 1 ? '1 month' : `${n} months`);
const EXTRA = [50, 100, 150, 250, 500];

// Every milestone, soonest first: Can and Want in words, the gap, and the one change that closes it most.
/** @param {Plan} p */
export function milestones(p, now = new Date()) {
  const rough = guesses(p).length > 0,
    age = val(p, 'age'),
    base = cans(p, now),
    wants = p.life?.wants ?? {};
  // What more a month would do: the same plan with that much less going out, worked out once for each amount.
  let tries = null;
  const withMore = () =>
    (tries ??= EXTRA.map(x => {
      const q = structuredClone(p);
      q.a.adj_out = (q.a.adj_out ?? 0) - x;
      return [x, cans(q, now)];
    }));
  return base
    .map(ms => {
      const pick = wants[ms.id] ?? ms.when ?? null,
        want = wantMonths(p, pick, now),
        gap = want != null && ms.can != null && want < ms.can ? ms.can - want : null;
      let fix = null;
      if (gap) {
        const back = withMore()
          .map(([x, list]) => [x, ms.can - (list.find(o => o.id === ms.id)?.can ?? ms.can)])
          .filter(([, b]) => b > 0);
        const best = back.find(([, b]) => b >= gap) ?? back.pop();
        fix = best
          ? `Putting ${money(best[0])} more a month toward it gets you ` +
            `${best[1] >= gap ? 'all' : best[1]} of those ${span(gap)} back.`
          : 'More money each month does not move this one on your plan: spare money goes to the steps of your road first.';
      }
      return {
        ...ms,
        age: age == null || ms.can == null ? null : Math.round(age + ms.can / 12),
        year: ms.can == null ? null : addMonths(now, ms.can).getFullYear(),
        canText: dateWords(ms.can, rough, now),
        pick,
        wantText: pick === 'asap' ? 'As soon as you can' : want == null ? null : monthYear(addMonths(now, want)),
        gap,
        gapLine: gap ? `You want this ${span(gap)} sooner than your current pace.` : null,
        fix,
      };
    })
    .sort((a, b) => (a.can ?? Infinity) - (b.can ?? Infinity));
}

// What a new order of the goals costs each one, in words: "The trip is 5 months sooner. A home is 8 months later."
/** @param {Plan} p @param {string[]} rank the goal ids in their new order */
export function rankCost(p, rank, now = new Date()) {
  const before = cans(p, now),
    after = cans({ ...p, life: { ...p.life, rank } }, now);
  return after
    .filter(a => a.kind === 'goal')
    .map(a => {
      const was = before.find(b => b.id === a.id)?.can,
        d = was == null || a.can == null ? 0 : a.can - was,
        name = a.label.replace(/^Money for (.*): .*$/, '$1');
      return d ? `${name[0].toUpperCase()}${name.slice(1)}: ${span(Math.abs(d))} ${d < 0 ? 'sooner' : 'later'}.` : null;
    })
    .filter(Boolean)
    .join(' ');
}

// The life changes saved in the plan (time off, a move, a kid), placed on the timeline: the month each starts, and for time
// off (a mini-retirement) what it costs, as the simulator counts it, and the month work starts again.
/** @param {Plan} p */
export function lifeMarks(p, now = new Date()) {
  const age = val(p, 'age'),
    out = spending(p).v == null || minimums(p).v == null ? null : spending(p).v + minimums(p).v,
    mark = (id, label, note, can) => ({
      ...{ id, label, note, kind: 'life', can },
      age: age == null ? null : Math.round(age + can / 12),
      year: addMonths(now, can).getFullYear(),
      canText: monthYear(addMonths(now, can)),
    });
  return (p.stretches ?? [])
    .flatMap(s => {
      const [y, m] = s.start.split('-').map(Number),
        at = (y - now.getFullYear()) * 12 + m - 1 - now.getMonth(),
        x = /** @type {any} */ (s.x);
      if (s.sim !== 'break') return [mark(s.id, s.title, 'Counted in your dates.', at)];
      const cost =
          out == null
            ? 'What it costs needs your spending and every debt.'
            : `It costs about ${money(out * x.months)}, with no pay coming in.`,
        pay = x.back ? `At ${x.back > 0 ? 'more' : 'less'} pay than today.` : 'At the same pay.';
      return [
        mark(s.id, s.title, `${span(x.months)} off. ${cost}`, at),
        mark(`${s.id}-back`, 'Back at work', pay, at + x.months),
      ];
    })
    .filter(m => m.can >= 0);
}
