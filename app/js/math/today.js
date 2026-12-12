// SPDX-License-Identifier: AGPL-3.0-only
// What the Today and Path screens show: the short answer to "Am I okay?", and each step of the path with how far
// along it is and when it is expected. Pure: the screens only draw what this returns.
import { path, currentStep } from './path.js?v=9417c95d';
import { forecast } from './forecast.js?v=9417c95d';
import { outlook, keyDates, debtDates, HEAVY_GONE } from './outlook.js?v=9417c95d';
import { retirement, coastNeed, quietNeed } from './retire.js?v=9417c95d';
import {
  littleE,
  bigE,
  leftOver,
  takeHome,
  spending,
  minimums,
  SPEND_KEYS,
  realDebts,
  isHeavy,
  val,
  netWorth,
  goalPlans,
} from './picture.js?v=9417c95d';
import { ladder } from './flow.js?v=9417c95d';
import { addMonths, monthYear, money } from './fmt.js?v=9417c95d';
import { candidates, debtPlan } from './moves.js?v=9417c95d';
import { RULES } from './rules.js?v=9417c95d';
/** @typedef {import('../types.js').Plan} Plan */

// What is already true once a step is done. The answer on Today is the line of the last step you finished.
export const HAVE = {
  cover: 'Your month is covered.',
  littlee: 'Small surprises are covered.',
  match: 'You get every free dollar from work.',
  heavy: 'The heavy debt is gone.',
  bige: 'A hard season is covered.',
  invest: 'You are on pace to retire on time.',
  quiet: 'Any job will do from here.',
  coast: 'You could stop saving and still get there.',
  fi: 'Work is a choice.',
};

// The answer to "Am I okay?" in one line, and where you are on the path.
/** @param {Plan} p */
export function standing(p, now = new Date()) {
  const steps = path(p),
    cur = currentStep(steps),
    at = cur ? steps.indexOf(cur) + 1 : steps.length,
    before = (cur ? steps.slice(0, at - 1) : steps).filter(s => s.state === 'done').pop();
  const line = before ? HAVE[before.id] : cur ? firstLine(p, cur, now) : HAVE.fi;
  return { steps, cur, at, of: steps.length, line, next: cur ? cur.act : 'Every step is done' };
}

// Before the first step is done there is nothing to point to yet, so the answer is the plain fact of this month:
// how long the cash lasts, or how much more goes out than comes in.
/** @param {Plan} p */
function firstLine(p, cur, now) {
  const left = leftOver(p).v,
    runway = candidates(p, now).find(m => m.id === 'runway');
  if (runway?.line) return runway.line;
  if (left != null && left < 0) return `${money(-left)} more goes out than comes in each month.`;
  if (left === 0) return 'Your month comes out even.';
  return `First: ${cur.act.toLowerCase()}.`;
}

// What a step's row says on the right when it is not simply dated.
const STATE_WORD = {
  done: 'Done',
  skip: 'Doesn’t apply',
  later: 'Once you have a job',
  hold: 'On hold: your cash is your runway',
  unknown: 'Needs a number',
};

// Each step of the path with: have and need (when it is an amount you are filling), share (0 to 1), figure (the
// words for it), when (a date) or age, and whenText (what the row says).
/** @param {Plan} p */
export function pathView(p, now = new Date()) {
  const steps = path(p),
    fc = forecast(p, now),
    ret = retirement(p, now),
    look = outlook(p, now),
    ld = ladder(p),
    left = leftOver(p).v;
  const heavy = realDebts(p)
    .filter(isHeavy)
    .reduce((sum, d) => sum + (d.bal ?? 0), 0);
  const inMonths = m => (m == null ? null : addMonths(now, m));
  const yearsLeft = age => Math.max(0, ret.stop - age);
  // Quiet Quitting and Coast FI are numbers that move with your age: find the first year the plan reaches them.
  const ageWhen = need => {
    const i = fc ? fc.ages.findIndex((age, k) => fc.vals[k] >= need(age)) : -1;
    return i < 0 ? null : fc.ages[i];
  };
  const more = {
    cover: {
      figure: left == null ? null : left < 0 ? `${money(-left)} short each month` : `${money(left)} left each month`,
    },
    littlee: { have: ld.cash == null ? null : ld.littlee.have, need: littleE(p), when: inMonths(fc?.littleAt) },
    heavy: { figure: heavy ? `${money(heavy)} to go` : null, when: inMonths(look.heavyFree) },
    bige: { have: ld.cash == null ? null : ld.bige.have, need: bigE(p).v, when: inMonths(fc?.bigAt) },
    invest:
      ret.need == null
        ? {}
        : { have: ret.monthly, need: ret.need, figure: `${money(ret.monthly)} of ${money(ret.need)} a month` },
    quiet: ret.fi ? { have: ret.invested, need: ret.quiet, age: ageWhen(a => quietNeed(p, ret.fi, yearsLeft(a))) } : {},
    coast: ret.fi ? { have: ret.invested, need: ret.coast, age: ageWhen(a => coastNeed(p, ret.fi, yearsLeft(a))) } : {},
    fi: ret.fi ? { have: ret.invested, need: ret.fi, age: fc?.fiAge ?? null } : {},
  };
  return steps.map(s => {
    const x = more[s.id] ?? {},
      filling = x.have != null && x.need > 0;
    const dated = s.state === 'now' || s.state === 'next';
    return {
      ...s,
      have: x.have ?? null,
      need: x.need ?? null,
      share: filling ? Math.max(0, Math.min(1, x.have / x.need)) : null,
      figure: x.figure ?? (filling && s.state !== 'done' ? `${money(x.have)} of ${money(x.need)}` : null),
      when: dated ? (x.when ?? null) : null,
      age: dated ? (x.age ?? null) : null,
      whenText:
        s.word ??
        STATE_WORD[s.state] ??
        (x.when
          ? `by ${monthYear(x.when)}`
          : x.age != null
            ? `about age ${Math.round(x.age)}`
            : s.state === 'now'
              ? 'Now'
              : ''),
    };
  });
}

// Free to spend this month (Eli, Dec 12 2026): what is left for wants after needs, bills, debt payments and what
// the plan saves. Needs are home, food and getting around (RULES.needGroups). Bills are bills and subscriptions, the
// once-a-year costs, giving and money to a relative. null until all five spending groups are in: a rough total
// cannot be split.
/** @param {Plan} p */
export function freeToSpend(p) {
  const t = takeHome(p).v,
    out = spending(p).v,
    mins = minimums(p).v,
    left = leftOver(p).v;
  if (left == null || SPEND_KEYS.some(k => val(p, k) == null))
    return { v: null, how: 'Needs pay and all five spending groups.' };
  const needs = RULES.needGroups.reduce((s, k) => s + val(p, k), 0),
    bills = out - needs - val(p, 'spend_fun'),
    plan = Math.max(0, left),
    raw = t - needs - bills - mins - plan,
    v = Math.max(0, raw);
  return {
    v,
    how:
      `${money(t)} came in - ${money(needs)} needs (home, food, getting around) - ${money(bills)} bills (bills and ` +
      `subscriptions, and any yearly costs, giving or money to a relative) - ${money(mins)} debt payments - ` +
      `${money(plan)} your plan sets aside for savings and extra debt payments = ${money(raw)}` +
      (raw < 0 ? ', so nothing is free this month' : '') +
      '. This is for wants: fun and everything else.' +
      (left < 0 ? ` The month is short by ${money(-left)}, and that comes off first.` : ''),
  };
}

// The four numbers of the plan page (ticket 21): free to spend this month, net worth, the debt-free date, and the
// time to the next goal. Each has its value in words, a line under it, and its math.
/** @param {Plan} p */
export function fourNumbers(p, now = new Date()) {
  const left = leftOver(p),
    spend = freeToSpend(p),
    nw = netWorth(p),
    debts = realDebts(p),
    dd = debtDates(p, now),
    months = dd.two ? dd.heavy : dd.all,
    by = m => (m == null ? 'not in view yet' : `by ${monthYear(addMonths(now, m))}`);
  // Free to spend: what is left for wants after needs, bills, debt payments and what the plan saves (freeToSpend).
  // With only a rough total for spending, what is left over stands in.
  const free =
    spend.v == null
      ? { label: 'Left over each month', value: left.v == null ? 'Not yet' : money(left.v), how: left.how }
      : { label: 'Free to spend this month', value: money(spend.v), how: spend.how };
  // The next goal: the nearest date ahead among the steps of the road, being debt-free, and your own goals.
  const ahead = [
    ...keyDates(p, now).filter(d => ['littlee', 'bige', 'heavyfree', 'debtfree', 'fi'].includes(d.id)),
    ...goalPlans(p, now).map(g => ({ label: `Money for ${g.name}`, m: g.months })),
  ]
    .filter(d => d.m > 0)
    .sort((a, b) => a.m - b.m)[0];
  const span = m => (m < 24 ? `${Math.round((m * 52) / 12)} weeks` : `${Math.round(m / 12)} years`);
  return [
    {
      ...free,
      sub:
        free.value === '$0'
          ? 'The month is short right now'
          : 'For wants, after needs, bills, debt payments and what your plan saves',
      tone: (left.v ?? 0) > 0 ? 'good' : 'warn',
    },
    {
      label: 'Net worth',
      value: nw.v == null ? 'Not yet' : money(nw.v),
      sub: nw.v < 0 ? 'Zero is your first milestone' : 'What you have minus what you owe',
      how: nw.how,
    },
    {
      label: 'Debt-free date',
      value: !debts.length ? 'No debt' : months == null ? 'Not in view' : monthYear(addMonths(now, months)),
      sub: !debts.length
        ? 'Nothing owed that counts here'
        : dd.two
          ? `${HEAVY_GONE}. All debt gone ${by(dd.all)}.`
          : (left.v ?? 0) > 0
            ? 'Following your plan'
            : 'On minimums for now',
      how: debts.length
        ? `Every debt on its minimum, and what is left over each month (${money(Math.max(0, left.v ?? 0))}) on the ` +
          'heaviest one first.' +
          (dd.two ? ' Your plan pushes for the first date; debt at a low rate stays on its minimums until then.' : '')
        : '',
    },
    {
      label: 'Time to your next goal',
      value: ahead ? span(ahead.m) : 'Not yet',
      sub: ahead ? `${ahead.label}, ${monthYear(addMonths(now, ahead.m))}` : 'It shows once your numbers are in',
      how: ahead ? 'The nearest date ahead among the steps of your road, being debt-free and your own goals.' : '',
    },
  ];
}
