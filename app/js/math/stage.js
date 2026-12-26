// SPDX-License-Identifier: AGPL-3.0-only
// Where one client is in the work, from the plan itself: nobody sets a stage by hand, except "Finished".
//   Invited          a file with no answers yet
//   Rough plan       answers are in, many still guesses
//   Solid numbers    most of the picture is close or exact
//   Plan picked      the numbers are solid and the first things to do were looked at and answered
//   Acting           something was done: a thing to do, an account set up, money found
//   Keeping it up    acting, with two monthly check-ins behind it
//   Finished         the coach marked the work finished (p.finished)
// The stage is the furthest one reached. "open" is the one thing in the way of the next stage, with the screen that
// deals with it. The session shape that fits the stage is "shape" (math/coach.js SHAPES).
import { bars } from './coach.js?v=25d1b278';
import { thingsToDo } from './todo.js?v=25d1b278';
import { checkin } from './outlook.js?v=25d1b278';
import { stillOpen } from '../flow.js?v=25d1b278';
/** @typedef {import('../types.js').Plan} Plan */

export const STAGES = [
  ['invited', 'Invited', 'setup'],
  ['rough', 'Rough plan', 'sharpen'],
  ['solid', 'Solid numbers', 'decide'],
  ['picked', 'Plan picked', 'act'],
  ['acting', 'Acting', 'month'],
  ['keeping', 'Keeping it up', 'month'],
  ['finished', 'Finished', 'year'],
];
export const SOLID = 0.8; // "Solid numbers": four fifths of the picture is close or exact
const DAY = 864e5;

/** @param {Plan} p @param {{updated?: string|null}} [more] updated: when the plan last changed, for "quiet for" */
export function stageOf(p, data, now = new Date(), more = {}) {
  const b = bars(p, data, now),
    told = Object.keys(p.a ?? {}).length > 0,
    solid = told && b.solid >= SOLID,
    acted =
      Object.values(p.done ?? {}).includes('done') ||
      (p.found ?? []).length > 0 ||
      (p.todos ?? []).some(t => (t.stage ?? 0) > 0),
    picked = solid && ((p.log ?? []).length > 0 || (p.sessions ?? []).some(s => s.kind === 'decide')),
    seen = checkin(p, now),
    year = (p.history ?? []).length && now.getTime() - new Date(p.history[0].at).getTime() > 330 * DAY;
  const at = p.finished ? 6 : acted && seen.count >= 3 ? 5 : acted ? 4 : picked ? 3 : solid ? 2 : told ? 1 : 0;
  const [id, name, fits] = STAGES[at],
    so = told ? stillOpen(p, data) : { open: 0 },
    move = told ? thingsToDo(p, now)[0] : null;
  const open = p.finished
    ? null
    : !told
      ? { line: 'Nothing is answered yet', to: 'call' }
      : so.open
        ? { line: `${so.open} ${so.open === 1 ? 'question' : 'questions'} not answered`, to: 'call' }
        : !solid
          ? { line: `Numbers to firm up: ${Math.round(b.solid * 100)}% solid`, to: 'gather' }
          : !acted && move
            ? { line: `First thing to do: ${move.title}`, to: 'plan' }
            : seen.due
              ? { line: 'A monthly check-in is due', to: 'checkin' }
              : move
                ? { line: `Next: ${move.title}`, to: 'plan' }
                : null;
  const quiet = more.updated ? Math.max(0, Math.floor((now.getTime() - new Date(more.updated).getTime()) / DAY)) : null;
  return {
    id,
    name,
    n: at + 1,
    of: STAGES.length,
    // A year in, the session that fits is the year review, whatever the stage.
    shape: year && at >= 4 ? 'year' : fits,
    open,
    quiet,
    quietLine:
      quiet == null ? null : quiet === 0 ? 'Changed today' : `Quiet for ${quiet} ${quiet === 1 ? 'day' : 'days'}`,
  };
}
// The coach's list, the people who most need a nudge first: not finished, and quiet the longest.
export const byQuiet = rows =>
  [...rows].sort(
    (a, b) =>
      Number(a.stage.id === 'finished') - Number(b.stage.id === 'finished') ||
      (b.stage.quiet ?? 0) - (a.stage.quiet ?? 0)
  );
