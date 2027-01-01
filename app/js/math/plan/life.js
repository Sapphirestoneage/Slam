// SPDX-License-Identifier: AGPL-3.0-only
// The life view (ticket 24): every milestone with two dates. Can is when the numbers say it is possible; Want is
// when the person would like it. When Want is sooner, the gap is said in plain words, with the one change that
// closes it most. Goals are ranked: the rank decides which goal gets spare money first. Pure.
import { money, cap, addMonths, monthYear, months as span } from '../core/fmt.js?v=3ab1b293';
import { val, netWorth, toPay, spending, minimums, leftOver, bucket, usableCash } from '../core/picture.js?v=3ab1b293';
import { goalPlans, afterGoals, wantMonths } from './goalplans.js?v=3ab1b293';
import { forecast, worthAt } from './forecast.js?v=3ab1b293';
import { isRetired } from '../core/income.js?v=3ab1b293';
import { debtPlan } from '../today/moves.js?v=3ab1b293';
import { pathView } from '../today/today.js?v=3ab1b293';
import { breakMonth } from '../whatif/timeoff.js?v=3ab1b293';
import { eventCost } from './map.js?v=3ab1b293';
import { moveTax } from '../core/homes.js?v=3ab1b293';
import { guesses } from '../today/sharpen.js?v=3ab1b293';
import { noDate, DATE_READS } from '../core/waits.js?v=3ab1b293';
import { drawTax } from '../core/debt.js?v=3ab1b293';
/** @typedef {import('../../types.js').Plan} Plan */

export const VIEWS = ['Timeline', 'List', 'Steps'];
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
// The goals in rank order (p.life.rank holds the ids; a goal not in it yet comes after: what the person said is firm,
// then what matters most to them, then the order added). The order is goalPlans' own (math/plan/goalplans.js).
/** @param {Plan} p */
export const rankedGoals = (p, now = new Date()) => goalPlans(p, now).sort((a, b) => a.rank - b.rank);
// Every goal in the one order each screen lists them in: the ranked ones, then those after work stops (paid at their
// age from the retirement money, so they wait for no other goal).
/** @param {Plan} p */
export const goalsInOrder = (p, now = new Date()) => [...rankedGoals(p, now), ...afterGoals(p)];

// When each milestone can happen, in months from now (null: not in view). The steps of the road that are still
// ahead; net worth at zero (only when it is below zero now) and at $100,000; halfway to debt-free and debt-free
// (only with debt); and each goal, the month the goal calendar has its money in place (goalplans.js), so both say one date.
/** @param {Plan} p */
function cans(p, now) {
  /** @type {any[]} */
  const out = [],
    fc = forecast(p, now),
    age = val(p, 'age'),
    plan = debtPlan(p, now),
    nw = netWorth(p).v;
  const until = d => (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
  for (const s of pathView(p, now)) {
    const m = s.when ? until(s.when) : s.age != null && age != null ? Math.round((s.age - age) * 12) : null;
    const note = s.needs && `You get there ${s.needs}.`;
    if (m > 0 || s.gap) out.push({ id: s.id, label: s.act, note, kind: 'road', can: m });
  }
  const owed = plan.owed ?? [0];
  if (fc && nw != null) {
    const first = mark => fc.liquid.findIndex((_, m) => worthAt(nw, fc, owed, m) >= mark);
    for (const [id, mark, label] of [
      ['nw0', 0, 'Net worth reaches zero'],
      ['nw100', 100000, 'Net worth reaches $100,000'],
    ])
      if (nw < mark && (id !== 'nw0' || nw < 0))
        out.push({ id, label, kind: 'worth', can: first(mark) > 0 ? first(mark) : null });
  }
  if (toPay(p).length && (owed[0] > 0 || plan.waits)) {
    const half = owed.findIndex(v => v <= owed[0] / 2);
    out.push({ id: 'half', label: 'Halfway to debt-free', kind: 'debt', can: half > 0 ? half : null });
    out.push({ id: 'debtfree', label: 'All debt gone', kind: 'debt', can: plan.months });
  }
  for (const g of rankedGoals(p, now))
    out.push({
      ...{ id: g.id, label: `Money for ${g.name}: ${money(g.price)}` },
      note: [g.priceSay, g.price !== g.rise.today && g.rise.short].filter(Boolean).join(' ') || null,
      ...{ kind: 'goal', can: g.at, when: g.when },
    });
  // A line it reads has no amount yet, or the month is short: that is what each one says in place of a date.
  return out.map(o => {
    const waits = noDate(p, DATE_READS[o.id] ?? 'full', now);
    return waits ? { ...o, can: null, canText: cap(waits) } : o;
  });
}

// A date in words. Resting on guesses it is a rough window ("Around mid 2028"); with numbers that are close or
// exact it is a month ("Jun 2028").
export function dateWords(m, rough, now = new Date()) {
  if (m == null) return 'Not in view yet';
  const d = addMonths(now, m);
  return rough ? `Around ${['early', 'mid', 'late'][Math.floor(d.getMonth() / 4)]} ${d.getFullYear()}` : monthYear(d);
}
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
      // When work is optional is an answer of its own (retire_age), read and changed here as on After work stops.
      const own = ms.id === 'fi' ? val(p, 'retire_age') : null,
        pick = ms.id === 'fi' ? (own == null ? null : `age:${own}`) : (wants[ms.id] ?? ms.when ?? null),
        want = wantMonths(p, pick, now),
        day = want == null ? null : monthYear(addMonths(now, want)),
        gap = want != null && ms.can != null && want < ms.can ? ms.can - want : null;
      let fix = null;
      if (gap) {
        const back = withMore()
          .map(([x, list]) => [x, ms.can - (list.find(o => o.id === ms.id)?.can ?? ms.can)])
          .filter(([, b]) => b > 0);
        const best = back.find(([, b]) => b >= gap) ?? back.pop();
        fix = best
          ? `Putting ${money(best[0])} more a month toward it gets you ` +
            `${best[1] >= gap ? 'all' : gap < 12 ? best[1] : span(best[1])} of those ${span(gap)} back.`
          : `Up to ${money(EXTRA.at(-1))} more a month does not bring this one a month closer: the steps before it come first.`;
      }
      return {
        ...ms,
        age: age == null || ms.can == null ? null : Math.round(age + ms.can / 12),
        year: ms.can == null ? null : addMonths(now, ms.can).getFullYear(),
        canText: ms.canText ?? dateWords(ms.can, rough, now),
        pick,
        wantText: pick === 'asap' ? 'As soon as you can' : own != null ? `At ${own}, ${day}` : day,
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

// Why the life view has no dates, and so no place for time off, in one line.
/** @param {Plan} p */
export const noDates = p =>
  isRetired(p)
    ? 'You have stopped work, so there is no date to work toward here and no time off to place.'
    : leftOver(p).v < 0
      ? 'More goes out than comes in each month, so no date is in view yet. Time off can be placed once there is one.'
      : 'Your milestones show here once your numbers are in, and time off can be placed between them.';

// The life changes saved in the plan (time off, a move, a kid), placed on the timeline: the month each starts, and for time
// off (a mini-retirement) what it costs, as the simulator counts it, and the month work starts again.
/** @param {Plan} p */
export function lifeMarks(p, now = new Date()) {
  const age = val(p, 'age'),
    known = spending(p).v != null && minimums(p).v != null,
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
        x = /** @type {any} */ (s.x),
        first = eventCost(p, s);
      if (s.sim === 'city' && moveTax(p, x.tax) == null)
        return [mark(s.id, s.title, 'The income tax change is not known yet, so your dates do not count it.', at)];
      if (s.sim !== 'break') {
        const note = `${first ? `About ${money(first)} in its first year. ` : ''}Counted in your dates.`;
        return [mark(s.id, s.title, note, at)];
      }
      const { pay: stops, stays, from, out } = breakMonth(p, x);
      if (known && !stops) return [mark(s.id, s.title, 'No pay from work is coming in, so it has none to stop.', at)];
      const cost = !known
          ? 'What it costs needs your spending and every debt.'
          : `It costs about ${money(out * x.months)}, with ` +
            (stays > 0 ? `the ${money(stays)} a month of ${from} still coming in.` : 'no pay coming in.'),
        // What it takes past cash and investments, to the nearest $100: this plan next to the same plan without it.
        without = { ...p, stretches: p.stretches.filter(o => o !== s) },
        gap = Math.round(((forecast(p, now)?.missing ?? 0) - (forecast(without, now)?.missing ?? 0)) / 100) * 100,
        find =
          gap > 0
            ? ` About ${money(gap)} of that is more than your cash and investments, so it would have to be borrowed or ` +
              'found. Your dates count paying it back first, with no interest.'
            : '',
        // Cash first, then investments: what comes out of those can be taxed.
        sold = out * x.months > (usableCash(p) ?? 0) && bucket(p, 'retire') + bucket(p, 'invest') > 0 ? drawTax(p) : '',
        pay = x.back ? `At ${x.back > 0 ? 'more' : 'less'} pay than today.` : 'At the same pay.';
      return [
        mark(s.id, s.title, `${span(x.months)} off. ${cost}${find}${sold}`, at),
        mark(`${s.id}-back`, 'Back at work', pay, at + x.months),
      ];
    })
    .filter(m => m.can >= 0);
}
