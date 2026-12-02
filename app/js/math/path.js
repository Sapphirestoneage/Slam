// SPDX-License-Identifier: AGPL-3.0-only
// The SLAM path (Eli's order of operations). Each step: a plain action, the step's name, what you get, and whether it is
// done. The first step that is not done is "now". A step that does not apply is "skip". Unknown inputs give "unknown",
// which never counts as done.
import { RULES } from './rules.js?v=ed15f39d';
import { bucket, leftOver, realDebts, isHeavy, bigE } from './picture.js?v=ed15f39d';
import { retirement } from './retire.js?v=ed15f39d';
import { money } from './fmt.js?v=ed15f39d';

export function path(p) {
  const cash = bucket(p, 'cash'), left = leftOver(p).v, be = bigE(p), ret = retirement(p);
  const debts = realDebts(p), heavy = debts.filter(isHeavy);
  const known = v => v !== null && v !== undefined;
  const match = p.a?.match;
  const steps = [
    { id: 'cover', act: 'Spend less than you bring in', name: 'Money in, money out', get: 'Every month ends with something left.',
      done: known(left) ? left > 0 : null },
    { id: 'littlee', act: `Save ${money(RULES.littleE)} for small surprises`, name: 'Little e', get: 'A flat tire stops being a crisis.',
      done: known(cash) ? cash >= RULES.littleE : null },
    { id: 'match', act: 'Get your full 401(k) match', name: 'Free money', get: 'Your job adds money every paycheck.',
      done: !match ? null : match === 'getting' ? true : ['none', 'nojob'].includes(match) ? 'skip' : false },
    { id: 'heavy', act: 'Pay off high-interest debt', name: 'Heavy debt (8% and up)', get: 'Your money stops working for the bank.',
      done: debts.some(d => d.bal == null) ? null : heavy.length === 0 },
    { id: 'bige', act: be.v == null ? 'Build your big cushion' : `Build your big cushion to ${money(be.v)}`, name: 'Big e (Rule of 5)', get: 'Losing a job becomes a plan, not a panic.',
      done: known(cash) && known(be.v) ? cash >= be.v : null },
    { id: 'invest', act: 'Invest enough to retire on time', name: 'On track', get: `Work becomes optional by ${ret.stop ?? RULES.retireAge}.`,
      done: known(ret.v) || ret.fi ? ret.onTrack : null },
    { id: 'coast', act: 'Reach Coast FI', name: 'Coast FI', get: 'You could stop saving for retirement and still get there.',
      done: ret.fi ? ret.coastDone : null },
    { id: 'fi', act: 'Reach financial independence', name: 'FI', get: 'Work is a choice.',
      done: ret.fi ? ret.invested >= ret.fi : null },
  ];
  let nowSet = false;
  for (const s of steps) {
    if (s.done === 'skip') s.state = 'skip';
    else if (s.done === true) s.state = 'done';
    else if (!nowSet) { s.state = s.done === null ? 'unknown' : 'now'; nowSet = s.done !== null; }
    else s.state = s.done === null ? 'unknown' : 'next';
  }
  return steps;
}

export const currentStep = steps => steps.find(s => s.state === 'now') ?? steps.find(s => s.state === 'unknown') ?? null;
