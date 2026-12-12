// SPDX-License-Identifier: AGPL-3.0-only
// The answer to "What brought you here today?": one line, from the same math as the rest of the plan, that opens the
// plan and the reveal. Pure: no screen code here.
import { leftOver, cushion, bigE, realDebts, takeHome, couple, isHeavy, goalPlan } from './picture.js?v=2b119371';
import { retirement, paceLine } from './retire.js?v=2b119371';
import { forecast } from './forecast.js?v=2b119371';
import { path, currentStep } from './path.js?v=2b119371';
import { nextMoves, debtPlan, candidates } from './moves.js?v=2b119371';
import { money, num, monthYear, addMonths } from './fmt.js?v=2b119371';
/** @typedef {import('../types.js').Plan} Plan */

export const CAME_FOR = {
  okay: 'A check on where you stand',
  debt: 'Getting out of debt',
  cushion: 'Having a cushion',
  work: 'Making work optional',
  job: 'A job change',
  goal: 'Something big coming up',
  together: 'Getting on the same page',
  stress: 'A place to start',
};

// Every reason they picked, in the order picked, each with its own line. (An older single answer still works.)
/** @param {Plan} p */
export function focusAll(p, now = new Date()) {
  const picked = [].concat(p.a?.why ?? []).filter(w => CAME_FOR[w]);
  return picked.map(why => focus(p, now, why));
}

/** @param {Plan} p */
export function focus(p, now = new Date(), why = [].concat(p.a?.why ?? [])[0]) {
  if (!CAME_FOR[why]) return null;
  const left = leftOver(p).v,
    cu = cushion(p).v,
    step = currentStep(path(p)),
    first = nextMoves(p, now, 1)[0];
  const next = step ? ` Next: ${step.act.toLowerCase()}.` : '';
  const say = line => ({ why, came: CAME_FOR[why], line });
  if (why === 'debt') {
    const debts = realDebts(p);
    if (!debts.length) return say(`You don't owe anything that counts here.${next}`);
    const plan = debtPlan(p, now),
      heavy = new Set(debts.filter(isHeavy).map(d => d.id));
    // Your 3 moves get you there: said only when one of them pays debt down.
    const tail = nextMoves(p, now).some(m => m.pays)
      ? ' Your 3 moves get you there.'
      : left > 0
        ? ' Your spare money goes to the moves above first; this date already counts what comes after.'
        : ' On minimums for now. This date moves up as soon as money is left over.';
    const hm = Math.max(...plan.debts.filter(d => heavy.has(d.id)).map(d => d.doneAt ?? Infinity));
    if (heavy.size && plan.months != null && Number.isFinite(hm) && hm < plan.months)
      return say(
        `High-interest debt gone by ${monthYear(addMonths(now, hm))}. All of it by ` +
          `${monthYear(addMonths(now, plan.months))}.${tail}`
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
        `Your cash lasts about ${mo(first.last)}, and the next job is about ${mo(first.until)} ` +
          `away. ${first.short > 0 ? `Move 1 finds the ${money(first.short)} in between.` : 'That covers the gap.'}`
      );
    }
    if (cu == null) return say(`Your cushion needs your accounts to measure.${next}`);
    // Between jobs: one sentence with both numbers, with what still comes in and if that stops (moves.js).
    const rw = candidates(p, now).find(m => m.id === 'runway');
    return say(
      (rw ? rw.line : `Your cash covers about ${num(cu)} ${num(cu) === '1' ? 'month' : 'months'} without pay.`) +
        (be.v != null ? ` Big e for you is ${num(be.monthsOf)} months, ${money(be.v)}.` : '')
    );
  }
  if (why === 'work') {
    const ret = retirement(p),
      fc = forecast(p, now);
    return say(
      fc?.fiAge
        ? `Follow your plan and work becomes optional around age ${Math.round(fc.fiAge)}, at ${money(fc.fi)} invested.` +
            paceLine(ret, fc.fiAge) +
            next
        : `Work optional isn't in view yet. Each step on your path brings it closer.${next}`
    );
  }
  const gp = goalPlan(p, now);
  if (why === 'goal' && gp)
    return say(
      `${gp.name.charAt(0).toUpperCase()}${gp.name.slice(1)}: ${money(gp.monthly)} a month ` +
        `gets you ${money(gp.cost)} by ${gp.by}. ` +
        (gp.fits
          ? `You have ${money(left)} left over, so it fits.`
          : `That's more than the ${money(Math.max(0, left ?? 0))} left over now.`)
    );
  if (why === 'goal')
    return say(
      left > 0
        ? `${money(left)} a month is free for it. Your cushion steps come first, so a surprise ` +
            `doesn't land on the goal.`
        : `Right now nothing is left over each month, so the first move makes room for it.`
    );
  if (why === 'together')
    return couple(p)
      ? say(
          `Together you bring in ${money(takeHome(p).v)} a month and keep ${money(left)}. One plan, both of you in it.`
        )
      : say(`This plan is just you for now. Pick "The two of us" in your answers to plan together.`);
  if (why === 'stress')
    return say(
      first
        ? `One thing this week: ${first.title.charAt(0).toLowerCase()}${first.title.slice(1)}. That's it for now.`
        : `Nothing urgent. Your path below shows what's next.`
    );
  return say(left != null ? `You keep ${money(left)} a month.${next}` : next.trim());
}
