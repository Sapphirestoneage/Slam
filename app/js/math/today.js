// SPDX-License-Identifier: AGPL-3.0-only
// What the Today and Path screens show: the short answer to "Am I okay?", and each step of the path with how far
// along it is and when it is expected. Pure: the screens only draw what this returns.
<<<<<<< HEAD
import { path, currentStep } from './path.js?v=2412c027';
import { forecast } from './forecast.js?v=2412c027';
import { outlook } from './outlook.js?v=2412c027';
import { retirement, coastNeed, quietNeed } from './retire.js?v=2412c027';
import { littleE, bigE, leftOver, realDebts, isHeavy } from './picture.js?v=2412c027';
import { ladder } from './flow.js?v=2412c027';
import { addMonths, monthYear, money } from './fmt.js?v=2412c027';
import { candidates } from './moves.js?v=2412c027';
=======
import { path, currentStep } from './path.js?v=990e79a4';
import { forecast } from './forecast.js?v=990e79a4';
import { outlook } from './outlook.js?v=990e79a4';
import { retirement, coastNeed, quietNeed } from './retire.js?v=990e79a4';
import { littleE, bigE, leftOver, realDebts, isHeavy } from './picture.js?v=990e79a4';
import { ladder } from './flow.js?v=990e79a4';
import { addMonths, monthYear, money } from './fmt.js?v=990e79a4';
import { candidates } from './moves.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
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
    ret = retirement(p),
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
    cover: { figure: left == null ? null : `${money(left)} left each month` },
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
