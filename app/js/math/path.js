// SPDX-License-Identifier: AGPL-3.0-only
// The SLAM path (Eli's order of operations). Each step: a plain action, the step's name, what you get, and whether it
// is
// done. The first step that is not done is "now". A step that does not apply is "skip". Unknown inputs give "unknown",
// which never counts as done.
<<<<<<< HEAD
import { RULES } from './rules.js?v=2412c027';
import { littleE, leftOver, realDebts, isHeavy, bigE } from './picture.js?v=2412c027';
import { ladder } from './flow.js?v=2412c027';
import { retirement } from './retire.js?v=2412c027';
import { money } from './fmt.js?v=2412c027';
=======
import { RULES } from './rules.js?v=990e79a4';
import { littleE, leftOver, realDebts, isHeavy, bigE } from './picture.js?v=990e79a4';
import { ladder } from './flow.js?v=990e79a4';
import { retirement } from './retire.js?v=990e79a4';
import { money } from './fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

/** @param {Plan} p */
export function path(p) {
  const le = littleE(p),
    ld = ladder(p),
    left = leftOver(p).v,
    be = bigE(p),
    ret = retirement(p);
  const debts = realDebts(p),
    heavy = debts.filter(isHeavy);
  const known = v => v !== null && v !== undefined;
  const match = p.a?.match,
    earning = ['job', 'gigs', 'self'].includes(p.a?.work),
    job = ['job', 'gigs'].includes(p.a?.work);
  const n = v => money(v ?? 0);
  const steps = [
    earning || left > 0
      ? {
          id: 'cover',
          act: 'Spend less than you bring in',
          name: 'Money in, money out',
          get: 'Every month ends with something left.',
          done: known(left) ? left > 0 : null,
        }
      : {
          id: 'cover',
          act: 'Make your cash last until income is back',
          name: 'Runway',
          get: 'You know how many months you have, and how to stretch them.',
          done: false,
        },
    {
      id: 'littlee',
      act: `Save ${money(le)} for small surprises`,
      name: 'Little e',
      get: 'A flat tire stops being a crisis.',
      // While the cash is the runway, little e waits.
      done: ld.hold ? 'hold' : ld.littlee.done,
    },
    {
      id: 'match',
      act: 'Get your full 401(k) match',
      name: 'Free money',
      get: 'Your job adds money every paycheck.',
      done: !job ? 'later' : !match ? null : match === 'getting' ? true : match === 'none' ? 'skip' : false,
    },
    {
      id: 'heavy',
      act: 'Pay off high-interest debt',
      name: 'Heavy debt (8% and up)',
      get: 'Your money stops working for the bank.',
      done: debts.some(d => d.bal == null) ? null : heavy.length === 0,
    },
    {
      id: 'bige',
      act: be.v == null ? 'Build your big cushion' : `Build your big cushion to ${money(be.v)}`,
      name: 'Big e (Rule of 5)',
      get: 'Losing a job becomes a plan, not a panic.',
      done: ld.bige.done,
    },
    {
      id: 'invest',
      act: `Save enough each month to retire by ${ret.stop ?? RULES.retireAge}`,
      name: 'Retire on time',
      get: 'What you put in each month gets you there.',
      done: known(ret.v) || ret.fi ? ret.onTrack : null,
    },
    {
      id: 'quiet',
      act: `Reach Quiet Quitting FI: ${n(ret.quiet)} invested`,
      name: 'Quiet Quitting FI',
      get: 'From here, just a full Roth IRA each year still gets you there. Any job will do.',
      done: ret.fi ? ret.quietDone : null,
    },
    {
      id: 'coast',
      act: `Reach Coast FI: ${n(ret.coast)} invested`,
      name: 'Coast FI',
      get: 'You could stop saving for retirement completely and still get there.',
      done: ret.fi ? ret.coastDone : null,
    },
    {
      id: 'fi',
      act: `Reach FI: ${n(ret.fi)} invested`,
      name: 'Financial independence',
      get: 'Your money covers your spending. Work is a choice.',
      done: ret.fi ? ret.invested >= ret.fi : null,
    },
  ];
  let nowSet = false;
  for (const s of steps) {
    if (s.done === 'skip' || s.done === 'later' || s.done === 'hold') s.state = s.done;
    else if (s.done === true) s.state = 'done';
    else if (!nowSet) {
      s.state = s.done === null ? 'unknown' : 'now';
      nowSet = s.done !== null;
    } else s.state = s.done === null ? 'unknown' : 'next';
  }
  return steps;
}

export const currentStep = steps =>
  steps.find(s => s.state === 'now') ?? steps.find(s => s.state === 'unknown') ?? null;
