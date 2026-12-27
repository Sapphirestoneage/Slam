// SPDX-License-Identifier: AGPL-3.0-only
// What the Today and Path screens show: the short answer to "Am I okay?", and each step of the path with how far
// along it is and when it is expected. Pure: the screens only draw what this returns.
import { path, currentStep } from './path.js?v=5a40737c';
import { forecast, timeOff } from './forecast.js?v=5a40737c';
import { outlook, debtDates } from './outlook.js?v=5a40737c';
import { retirement, coastNeed, quietNeed, quietYear } from './retire.js?v=5a40737c';
import { littleE, bigE, leftOver, minimums, toPay, isHeavy, netWorth } from './picture.js?v=5a40737c';
import { notCounted, gapFirst } from './waits.js?v=5a40737c';
import { ladder, retiredDraw } from './flow.js?v=5a40737c';
import { safeToSpend, nextGoal } from './safe.js?v=5a40737c';
import { addMonths, monthYear, money, pct } from './fmt.js?v=5a40737c';
import { candidates } from './moves.js?v=5a40737c';
import { DEBT_KINDS, RULES } from './rules.js?v=5a40737c';
import { drawTile } from './retired.js?v=5a40737c';
import { netWorthPath } from './live.js?v=5a40737c';
/** @typedef {import('../types.js').Plan} Plan */

const SHORT = 'The month is short right now';
// What is already true once a step is done. The answer on Today is the line of the last step you finished.
export const HAVE = {
  cover: 'Your month is covered.',
  littlee: 'Your starter emergency fund is full.',
  match: 'You get every free dollar from work.',
  heavy: 'You carry no high-interest debt.',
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
// words for it), when (a date) or age, whenText (what the row says) and whenWhy (a line on that date, or on having none).
/** @param {Plan} p */
export function pathView(p, now = new Date()) {
  const steps = path(p),
    fc = forecast(p, now),
    ret = retirement(p, now),
    look = outlook(p, now),
    ld = ladder(p),
    off = timeOff(p, now),
    left = leftOver(off?.plan ?? p).v; // this month's own
  const heavy = toPay(p)
    .filter(isHeavy)
    .reduce((sum, d) => sum + (d.bal ?? 0), 0);
  // A blank line is not zero: a step that reads one shows no amount and no date, only what it needs.
  const nc = notCounted(p),
    gap = gapFirst(p, now),
    READS = { littlee: 'starter', heavy: 'paid', bige: 'full', invest: 'invested', quiet: 'fi', coast: 'fi', fi: 'fi' };
  const inMonths = m => (m == null ? null : addMonths(now, m));
  const yearsLeft = age => Math.max(0, ret.stop - age);
  // Quiet Quitting and Coast FI are numbers that move with your age: the first year the plan reaches them, and the
  // number at that age (then).
  // Never later than FI itself: once work is optional, the steps before it are behind you.
  const ageWhen = need => {
    const i = fc ? fc.ages.findIndex((age, k) => fc.vals[k] >= need(age)) : -1;
    return i < 0 ? {} : { age: Math.min(fc.ages[i], fc.fiAge ?? Infinity), then: need(fc.ages[i]) };
  };
  const more = {
    cover: {
      figure:
        left == null
          ? null
          : left >= 0
            ? `${money(left)} left each month${off ? ` until ${off.back}` : ''}`
            : retiredDraw(p)?.ok
              ? `${money(-left)} a month from savings`
              : off
                ? `${money(-left)} a month to cover until ${off.back}`
                : `${money(-left)} short each month`,
    },
    littlee: { have: ld.cash == null ? null : ld.littlee.have, need: littleE(p), when: inMonths(fc?.littleAt) },
    heavy: { figure: heavy ? `${nc.total('owed', heavy)} to go` : null, when: inMonths(look.heavyFree) },
    bige: { have: ld.cash == null ? null : ld.bige.have, need: bigE(p).v, when: inMonths(fc?.bigAt) },
    invest: !ret.need // nothing more is needed each month: no figure
      ? {}
      : { have: ret.monthly, need: ret.need, figure: `${money(ret.monthly)} of ${money(ret.need)} a month` },
    // Quiet Quitting FI is measured to the age the person wants, Coast FI to 65, each on the number for that age.
    quiet: ret.fi
      ? {
          have: ret.invested,
          need: ret.quiet,
          ...ageWhen(a => Math.max(quietYear(p), quietNeed(p, ret.fiStop, yearsLeft(a)))),
        }
      : {},
    coast: ret.fi
      ? {
          have: ret.invested,
          need: ret.coast,
          ...ageWhen(a => coastNeed(p, ret.coastFi, Math.max(0, ret.coastAge - a))),
        }
      : {},
    fi: ret.fi ? { have: ret.invested, need: ret.fi, age: fc?.fiAge ?? null } : {},
  };
  // Step 6 is an amount a month. In the plan's own run what is left over goes to investing from the month the full
  // emergency fund is in: that month is its date when the run then gets there by the age picked. Else it says why not.
  if (fc && !gap && ret.need > ret.monthly)
    Object.assign(
      more.invest,
      fc.fiAge != null && fc.fiAge <= ret.stop
        ? {
            when: fc.bigAt > 0 ? inMonths(fc.bigAt) : null,
            why: state =>
              fc.bigAt > 0
                ? 'From then on your full emergency fund is in, and what is left over each month goes here.'
                : state === 'next'
                  ? 'The steps before it come first.'
                  : null,
          }
        : { why: () => `What is left over each month does not get you there by ${ret.stop}.` }
    );
  // A month that is short comes first (waits.js): the next two steps say so, and the ones behind them have no date.
  let told = 0;
  return steps.map(s => {
    const dated = s.state === 'now' || s.state === 'next',
      wait = dated ? nc.needs(READS[s.id]) : null,
      got = more[s.id] ?? {},
      first = gap && dated && !wait && !['cover', 'match', 'invest'].includes(s.id) && told++ < 2 ? gap : null,
      x = wait
        ? { figure: got.figure?.startsWith('at least') ? got.figure : null }
        : gap
          ? { ...got, when: null, age: null, then: null }
          : got,
      filling = x.have != null && x.need > 0;
    return {
      ...s,
      have: x.have ?? null,
      need: x.need ?? null,
      share: filling ? Math.max(0, Math.min(1, x.have / x.need)) : null,
      figure:
        s.state === 'skip'
          ? null
          : (x.figure ??
            (filling && s.state !== 'done'
              ? `${money(x.have)} of ${money(x.need)}${x.then > x.need ? ` today, ${money(x.then)} by then` : ''}`
              : null)),
      when: dated ? (x.when ?? null) : null,
      age: dated ? (x.age ?? null) : null,
      then: x.then ?? null,
      gap: first,
      waits: wait,
      whenWhy:
        !dated || wait || first ? null : gap && s.id !== 'cover' ? `It gets one ${gap}.` : (x.why?.(s.state) ?? null),
      whenText:
        wait ??
        first ??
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

// The next date to look forward to. When the nearest one is more than five years off, the next round net worth
// mark on the way there comes first, so there is always something in reach.
const MARKS = [10, 15, 25, 35, 50, 75, 100, 150, 250, 500, 750, 1000, 1500, 2000, 3000, 5000].map(k => k * 1000);
/** @param {Plan} p */
export function nextStop(p, now = new Date()) {
  const far = nextGoal(p, now);
  if (gapFirst(p, now) || (far && far.m <= 60)) return far;
  const months = Array.from({ length: 61 }, (_, m) => m / 12),
    line = netWorthPath(p, now, months);
  if (!line) return far;
  const mark = MARKS.find(x => x > line[0].v),
    m = line[0].v < 0 ? -1 : line.findIndex(x => x.v >= mark);
  return m > 0 ? { label: `Net worth of ${money(mark)}`, m } : far;
}

// The four numbers of the plan page (ticket 21): safe to spend this month, net worth, the debt-free date, and the
// time to the next goal. Each has its value in words, a line under it, and its math.
/** @param {Plan} p */
export function fourNumbers(p, now = new Date()) {
  const left = leftOver(p),
    off = timeOff(p, now), // a pay that stopped this month (forecast.js)
    month = leftOver(off?.plan ?? p), // this month as it stands
    safe = safeToSpend(p, now),
    // Where this month's money comes from, said until something is logged: savings (retired, as the plan counts on), or
    // the pay that still comes in, with why nothing from savings is free when they end before pay is back.
    from = retiredDraw(p)?.ok && left.v < 0 ? `Your savings cover ${money(-left.v)} a month` : (safe?.why ?? off?.say),
    gap = gapFirst(p, now),
    nw = netWorth(p),
    // A card paid in full each month is not a debt to clear. A mortgage has its own date: with no payment typed it is
    // counted as 30 years from today, which is no headline.
    all = toPay(p).filter(d => !d.pif),
    debts = all.filter(d => !DEBT_KINDS[d.kind]?.inSpending),
    house = all.length > debts.length,
    dd = debtDates(p, now),
    months = dd.two ? dd.heavy : dd.rest,
    by = m => (m == null ? 'not in view yet' : `by ${monthYear(addMonths(now, m))}`);
  const nc = notCounted(p);
  // Safe to spend (math/safe.js): what is left this month for wants after needs, bills, debt payments and what the
  // plan saves, with what was spent so far taken off. With only a rough total for spending, left over stands in.
  const free = safe
    ? { label: 'Safe to spend this month', value: safe.value, how: safe.how, log: true }
    : {
        label: 'Left over each month',
        value: month.v == null ? (nc.needs('left') ?? 'Not yet') : money(month.v),
        how: month.how,
      };
  // With an amount missing no step has an honest date yet, and neither has the next net worth mark.
  const ahead = nc.n ? null : nextStop(p, now);
  const span = m =>
    m < 3 ? `${Math.round((m * 52) / 12)} weeks` : m < 24 ? `${m} months` : `${Math.round(m / 12)} years`;
  return [
    {
      ...free,
      sub:
        from && !(safe?.any && safe.of > 0)
          ? from
          : !safe
            ? 'What comes in, less what goes out'
            : safe.of > 0
              ? safe.sub
              : SHORT,
      // Living on savings inside the draw rate, or on savings that carry the time off, is not short.
      tone: (month.v ?? 0) > 0 || retiredDraw(p)?.ok || (off && off.held >= off.short) ? 'good' : 'warn',
    },
    {
      label: 'Net worth',
      value: nw.v == null && !nc.n ? 'Not yet' : nc.total('nw', nw.v),
      sub: nc.n ? nc.say : nw.v < 0 ? 'Zero is your first milestone' : 'What you have minus what you owe',
      how: nw.how,
    },
    {
      // Two dates: the big one is the heavy debt, so the tile is named for it and the line under it has the rest.
      label: debts.length && dd.two ? 'High-interest debt gone' : 'Debt-free date',
      value:
        nc.needs('paid') ??
        (!debts.length
          ? house
            ? 'Only the mortgage'
            : 'No debt'
          : months == null
            ? gap
              ? 'No date yet'
              : 'Not in view'
            : monthYear(addMonths(now, months))),
      sub: nc.needs('paid')
        ? nc.say
        : !debts.length
          ? house
            ? 'Everything else is paid'
            : 'Nothing owed that counts here'
          : gap // the minimums are not covered yet, so every debt date waits on that (the one-page plan's words)
            ? `Its date comes once the ${money(-left.v)} gap closes`
            : dd.two
              ? `Debt at ${pct(RULES.heavyApr)} and up. All ${house ? 'but the mortgage' : 'debt'} gone ${by(dd.rest)}.`
              : (left.v ?? 0) > 0
                ? `Following your plan${house ? ', not counting the mortgage' : ''}`
                : 'On minimums for now.',
      how:
        debts.length && !nc.needs('paid')
          ? (debts.some(isHeavy)
              ? `Every debt on its minimum, and what is left over each month${off ? ' once pay is back' : ''} ` +
                `(${money(Math.max(0, left.v ?? 0))}) on the highest-rate one first.`
              : `Every debt on its own payment. None is at ${pct(RULES.heavyApr)} or more` +
                (left.v > 0
                  ? `, so the ${money(left.v)} left over each month${off ? ' once pay is back' : ''} goes to your other steps.`
                  : '.')) +
            (dd.two ? ' Your plan pushes for the first date; debt at a low rate stays on its minimums until then.' : '')
          : '',
    },
    drawTile(p) ?? {
      label: 'Time to your next goal',
      value: ahead ? span(ahead.m) : 'Not yet',
      sub: ahead
        ? `${ahead.label}, ${monthYear(addMonths(now, ahead.m))}`
        : nc.n
          ? `The dates ${nc.needs('fi').replace('needs', 'need')} first`
          : gap
            ? `The first date shows ${gap}`
            : 'No step or goal of yours has a date yet',
      how: ahead ? 'The nearest date ahead among the steps of your road, being debt-free and your own goals.' : '',
    },
  ];
}
