// SPDX-License-Identifier: AGPL-3.0-only
// The answer to "What brought you here today?": one line, from the same math as the rest of the plan, that opens the
// plan and the reveal. Pure: no screen code here.
import { leftOver, cushion, bigE, toPay, takeHome, couple } from '../core/picture.js?v=7736e8d6';
import { notCounted, gapFirst, ageWaits } from '../core/waits.js?v=7736e8d6';
import { goalPlan } from '../plan/goalplans.js?v=7736e8d6';
import { retirement, paceLine, drawOf } from '../retire/retire.js?v=7736e8d6';
import { forecast, timeOff } from '../plan/forecast.js?v=7736e8d6';
import { path, currentStep } from './path.js?v=7736e8d6';
import { nextMoves, debtPlan, candidates } from './moves.js?v=7736e8d6';
import { thingsToDo } from './todo.js?v=7736e8d6';
import { debtDates, HEAVY_GONE } from '../plan/outlook.js?v=7736e8d6';
import { retiredDraw, incomeCovers } from '../core/flow.js?v=7736e8d6';
import { money, num, pct, cap, monthYear, addMonths } from '../core/fmt.js?v=7736e8d6';
import { isRetired } from '../core/income.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

export const CAME_FOR = {
  okay: 'A check on where you stand',
  debt: 'Getting out of debt',
  cushion: 'Having an emergency fund',
  work: 'Making work optional',
  job: 'A job change',
  goal: 'Something big coming up',
  together: 'Getting on the same page',
  stress: 'A place to start',
};

// What each want waits on: the steps of the road that answer it. A want whose step is the one you are on leads.
const STEPS_OF = {
  job: ['cover'],
  okay: ['cover'],
  stress: ['cover'],
  cushion: ['littlee', 'bige'],
  debt: ['heavy'],
  goal: ['bige'],
  together: [],
  work: ['match', 'invest', 'quiet', 'coast', 'fi'],
};

// The wants they picked. The order of the taps means nothing. Until the person ranks them (after the first plan,
// p.a.why_ranked), they come in the order the numbers say matters most: the want the current step of the road
// answers first, then the ones the steps after it answer.
/** @param {Plan} p */
export function wants(p) {
  const picked = [].concat(p.a?.why ?? []).filter(w => CAME_FOR[w]);
  if (p.a?.why_ranked || picked.length < 2) return picked;
  const road = path(p).map(s => s.id),
    at = Math.max(0, road.indexOf(currentStep(path(p))?.id));
  const when = w => {
    const ahead = STEPS_OF[w].map(id => road.indexOf(id)).filter(i => i >= at);
    return ahead.length ? Math.min(...ahead) : road.length;
  };
  return picked
    .map((w, i) => [when(w), Object.keys(CAME_FOR).indexOf(w), i, w])
    .sort((x, y) => x[0] - y[0] || x[1] - y[1])
    .map(x => x[3]);
}

// Every reason they picked, each with its own line. (An older single answer still works.)
/** @param {Plan} p */
export function focusAll(p, now = new Date()) {
  return wants(p).map(why => focus(p, now, why));
}

/** @param {Plan} p */
export function focus(p, now = new Date(), why = wants(p)[0]) {
  if (!CAME_FOR[why]) return null;
  const left = leftOver(p).v,
    off = timeOff(p, now), // a pay that stopped this month: what is said about now counts without it
    nowLeft = leftOver(off?.plan ?? p).v,
    cu = cushion(p).v,
    step = currentStep(path(p, now)),
    nc = notCounted(p),
    first = nextMoves(p, now, 1)[0];
  const next = off?.short
    ? ` Next: cover the months until pay is back in ${off.back}.`
    : step
      ? ` Next: ${(step.said ?? step.act).replace(/^./, c => c.toLowerCase())}.`
      : '';
  // head: the one sentence that answers it (the plan page leads with it). rest: what follows. more: what follows
  // without the "Next: ..." sentence, for Today, where the step of the road is named right under it.
  const say = line => {
    const [head, ...rest] = line.split(/(?<=[.!?]) /);
    const more = rest.filter(s => !s.startsWith('Next: ')).join(' ');
    return { why, came: CAME_FOR[why], line, head, rest: rest.join(' '), more };
  };
  if (why === 'debt') {
    const debts = toPay(p);
    // A debt on the list with no balance yet: say what is needed, never "you owe nothing" and never a date.
    if (nc.needs('paid')) {
      const owed = debts.reduce((t, d) => t + d.bal, 0);
      return say(`${owed ? `You owe ${nc.total('owed', owed)}. ` : ''}Your debt-free date ${nc.needs('paid')}.`);
    }
    if (!debts.length) return say(`You don't owe anything that counts here.${next}`);
    // A month that is short closes its gap first: until then no debt has a date (waits.js gapFirst).
    if (gapFirst(p, now))
      return say(
        `Your debt-free date comes once the ${money(-left)} monthly gap closes: for now more goes out than comes in.`
      );
    const plan = debtPlan(p, now);
    // Your 3 things to do get you there: said only when one of them pays debt down.
    const todo = thingsToDo(p, now);
    const dd = debtDates(p, now, plan),
      two = dd.two && dd.all != null,
      dates = two ? 'These dates' : 'This date';
    const tail = todo.some(m => m.pays)
      ? todo.length === 3
        ? ' Your 3 things to do get you there.'
        : ' Your things to do get you there.'
      : left > 0
        ? ` ${dates} already ${two ? 'count' : 'counts'} your left-over money, after the steps that come first.`
        : ` On minimums for now. ${dates} ${two ? 'move' : 'moves'} up as soon as money is left over.`;
    if (two)
      return say(
        `${HEAVY_GONE} by ${monthYear(addMonths(now, dd.heavy))}. All debt gone by ` +
          `${monthYear(addMonths(now, dd.all))}.${tail}`
      );
    return say(
      plan.months != null
        ? `Debt free by ${monthYear(addMonths(now, plan.months))}, with ${money(plan.interest)} in ` +
            `interest on the way.${tail}`
        : `At today's numbers the debt doesn't get paid off. The first move frees up money so it can.`
    );
  }
  if (why === 'cushion' || why === 'job') {
    const be = bigE(p);
    if (why === 'job' && first?.until) {
      const mo = n => `${n} ${n === 1 ? 'month' : 'months'}`;
      return say(
        `Your cash lasts ${first.n} months, and the next job is about ${mo(first.until)} ` +
          `away. ${first.short > 0 ? `Move 1 finds the ${money(first.short)} in between.` : 'That covers the gap.'}`
      );
    }
    if (cu == null) return say(`Your emergency fund needs your accounts to measure.${next}`);
    if (nc.needs('cash')) return say(`Your emergency fund ${nc.needs('cash')} before it can be measured.${next}`);
    // Between jobs: one sentence with both numbers, with what still comes in and if that stops (moves.js).
    const rw = candidates(p, now).find(m => m.id === 'runway');
    return say(
      (rw ? rw.line : `Your cash covers about ${num(cu)} ${num(cu) === '1' ? 'month' : 'months'} without pay.`) +
        (be.v != null ? ` Your full emergency fund is ${num(be.monthsOf)} months, ${money(be.v)}.` : '')
    );
  }
  // Already retired: the answer is what covers the month (the end of this function), not an age to get to.
  if (why === 'work' && !isRetired(p)) {
    const ret = retirement(p, now),
      fc = forecast(p, now);
    if (nc.n) return say(ageWaits(p) + next);
    if (gapFirst(p, now)) return say(`The age work becomes optional shows ${gapFirst(p, now)}.${next}`);
    return say(
      fc?.fi === 0
        ? `Money that comes for life covers what goes out, so work is a choice now.${next}`
        : fc?.fiAge
          ? `Follow your plan and work becomes optional around age ${Math.round(fc.fiAge)}, at ${money(fc.fi)} invested.` +
            paceLine(ret, fc.fiAge) +
            next
          : `Work optional isn't in view yet. Each step on your path brings it closer.${next}`
    );
  }
  const gp = goalPlan(p, now);
  // The goal's own monthly amount, the month it starts and its date (math/plan/goalplans.js), as on its card and on the one-page
  // plan. Today leads with the first sentence alone, so that one says it all.
  if (why === 'goal' && gp) {
    const price = money(gp.price),
      line =
        gp.at == null
          ? `${price}. ${gp.say}`
          : gp.monthly
            ? `${off && gp.starts ? 'once pay is back, ' : ''}${gp.each} gets you ${price} by ${gp.by}. ${gp.say}`
            : `what you have covers ${price} by ${gp.by}.`;
    return say(`${cap(gp.name)}: ${line}`);
  }
  if (why === 'goal')
    return say(
      nowLeft > 0
        ? `${money(nowLeft)} a month is free for it. Your emergency fund steps come first, so a surprise ` +
            `doesn't land on the goal.`
        : off
          ? `${off.say}, so nothing is set aside for it until then.`
          : `Right now nothing is left over each month, so the first move makes room for it.`
    );
  if (why === 'together' && couple(p) && left == null)
    return say(
      `One plan, both of you in it.${nc.why('left') && ` ${nc.why('left')}, so what you keep is not shown yet.`}`
    );
  if (why === 'together')
    return couple(p)
      ? say(
          `Together you bring in ${money(takeHome(p).v)} a month and ` +
            `${left < 0 ? `${money(-left)} more than that goes out` : `keep ${money(left)}`}` +
            `${off ? ` once pay is back in ${off.back}` : ''}. One plan, both of you in it.`
        )
      : say(`This plan is just you for now. Pick "The two of us" in your answers to plan together.`);
  if (why === 'stress')
    return say(
      first
        ? `One thing this week: ${first.title.charAt(0).toLowerCase()}${first.title.slice(1)}. That's it for now.`
        : `Nothing urgent. Your path below shows what's next.`
    );
  const rd = retiredDraw(p),
    cover = incomeCovers(p);
  if (off)
    return say(`${off.say}.${off.short ? '' : ` It covers the month, with ${money(nowLeft)} left over.`}${next}`);
  if (cover) return say(`${cover.say}${next}`);
  if (rd && Number.isFinite(rd.share))
    return say(
      rd.ok
        ? `Your savings cover the ${money(-left)} a month that income does not. That is ${pct(rd.share, 1)} of them ` +
            `a year, inside the share that lasts.${next}`
        : `${money(-left)} a month comes out of savings: ${pct(rd.share, 1)} of them a year, above the ` +
            `${pct(drawOf(p), 1)} your plan is built on.${next}`
    );
  return say(
    left == null
      ? next.trim()
      : left < 0
        ? `${money(-left)} more goes out than comes in each month.${next}`
        : `You keep ${money(left)} a month.${next}`
  );
}
