// SPDX-License-Identifier: AGPL-3.0-only
// The paths that are not the usual one (ticket 18): a student, someone living with family, someone supporting a parent
// or relative, and income that varies. Each adds a few taps and one plain line to the plan.
import { has, r } from './small.js?v=3f1b98be';
import { money } from './fmt.js?v=3f1b98be';
import { val, leftOver, slowLeft } from './picture.js?v=3f1b98be';
import { sources } from './income.js?v=3f1b98be';
// forecast.js reads this file too: each uses the other only inside a function, never while loading.
import { debtPlan } from './debt.js?v=3f1b98be';
import { freed, lifeChanges } from '../plan/forecast.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

// Moving out of a home that costs nothing (or little): when, and what it adds to a month. The forecast and the FI
// number both count it, so no date rests on rent that is about to start.
const MOVE_MONTHS = { y1: 12, y2: 24, later: 36 };
/** @param {Plan} p */
export function moveOut(p) {
  const own = val(p, 'own_place'),
    months = MOVE_MONTHS[p.a?.move_out];
  if (p.a?.home !== 'free' || own == null || !months) return null;
  return { months, more: Math.max(0, own - (val(p, 'spend_home') ?? 0)) };
}

// Living with family: what is left over a month once they move out. Counted for the month of the move, from the same
// parts as the forecast: the debt payments that are over by then, and pay or spending the plan already has changing.
/** @param {Plan} p */
export function afterMove(p, now = new Date()) {
  const move = moveOut(p),
    left = leftOver(p).v;
  if (!move || left == null) return r(null, '');
  const on = (from, to = Infinity) => from <= move.months && move.months < to,
    ended = freed(p, debtPlan(p, now)).reduce((sum, d) => sum + (on(d.gone) ? d.pay : 0), 0),
    other = lifeChanges(p, now)
      .filter(e => !e.counted && on(e.from, e.to))
      .reduce((sum, e) => sum + (e.income ?? 0) - (e.spend ?? 0), 0),
    v = left + ended + other - move.more,
    own = val(p, 'own_place'),
    chip = val(p, 'spend_home') ?? 0;
  return {
    ...r(
      v,
      `${money(left)} left over now` +
        (ended ? ` + ${money(ended)} of debt payments that end before the move` : '') +
        (other ? ` ${other < 0 ? '-' : '+'} ${money(Math.abs(other))} from other changes already in your plan` : '') +
        ` - ${money(move.more)} more for your own place (${money(own)}, less the ${money(chip)} you chip in now)` +
        ` = ${money(v)}.`
    ),
    ended,
  };
}

// Income that varies: the plan runs on the typical month and checks the slow one.
/** @param {Plan} p */
export const varies = p =>
  ['gigs', 'self'].includes(p.a?.work) || p.a?.pay_every === 'varies' || sources(p).some(s => s.varies);
/** @param {Plan} p */
export function slowCheck(p) {
  const s = slowLeft(p);
  if (!varies(p) || s.v == null) return null;
  return s.v >= 0
    ? { ok: true, v: s.v, line: `Covered even in a slow month, with ${money(s.v)} to spare.`, how: s.how }
    : {
        ok: false,
        v: s.v,
        line: `Short about ${money(-s.v)} in a slow month. That gap is the first thing your emergency fund is for.`,
        how: s.how,
      };
}

const WHEN = { y1: 'within a year', y2: 'in 1 to 2 years', later: 'later on' };
const DONE = { y0: 'this year', y1: 'next year', y2: 'in 2 to 3 years', y4: 'in 4 years or more' };

// One plain line for each path that applies, for the plan: what it says, the math under it, and where a tap goes.
/** @param {Plan} p */
export function edgeLines(p, now = new Date()) {
  const out = [],
    a = p.a ?? {};
  const m = afterMove(p, now);
  if (m.v != null)
    out.push({
      id: 'move',
      label: 'Living with family',
      line:
        `Now: ${money(leftOver(p).v)} left over a month. After moving out` +
        `${WHEN[a.move_out] ? ` (${WHEN[a.move_out]})` : ''}: ${money(m.v)}.`,
      how: m.how,
      to: 'q/own_place?from=life',
      toLabel: 'Try another rent',
    });
  const slow = slowCheck(p);
  if (slow) out.push({ id: 'slow', label: 'Income that varies', line: slow.line, how: slow.how, to: null });
  else if (varies(p))
    out.push({
      id: 'slow',
      label: 'Income that varies',
      line: 'Your plan runs on a typical month. One number, a slow month, lets it check the lean ones too.',
      how: null,
      to: 'q/slow_month?from=life',
      toLabel: 'Add a slow month',
    });
  if (has(a.works, 'student') || a.work === 'student')
    out.push({
      id: 'student',
      label: 'While you are in school',
      line:
        (DONE[a.school_done] ? `You expect to finish ${DONE[a.school_done]}. ` : '') +
        (a.loans_paused === 'yes'
          ? 'Your student loans are paused, so no payment is counted in your month yet. It starts after school.'
          : a.loans_paused === 'no'
            ? 'You are paying on your student loans now, and your month counts it.'
            : 'The plan is built for now and shifts when school ends.'),
      how: null,
      to: null,
    });
  const sup = val(p, 'support_amt');
  if (has(a.dependents, 'parent') && sup != null)
    out.push({
      id: 'support',
      label: 'Supporting a parent or relative',
      line:
        `${money(sup)} a month is counted in your spending` +
        `${a.support_how === 'asneeded' ? ', as a typical month since it comes as needed' : ''}.` +
        (a.support_grow === 'yes' ? ' You expect it to grow, so a little room in the plan is worth keeping.' : ''),
      how: null,
      to: null,
    });
  return out;
}
