// SPDX-License-Identifier: AGPL-3.0-only
// What a goal moves: the age work is optional and the retirement number, with the goal and without it. The whole
// plan is run twice (math/forecast.js). A number that waits for a blank balance waits here too. Pure.
import { forecast } from './forecast.js?v=5b3d6728';
import { everyGoal } from './goalplans.js?v=5b3d6728';
import { returnOf } from './retire.js?v=5b3d6728';
import { isRetired } from './income.js?v=5b3d6728';
import { notCounted, gapFirst } from './waits.js?v=5b3d6728';
import { agesSay } from './outlook.js?v=5b3d6728';
import { money, pct, months, cap } from './fmt.js?v=5b3d6728';
/** @typedef {import('../types.js').Plan} Plan */

// A copy of the plan with one goal taken out ('goal' is the one from the sharpening questions).
/** @param {Plan} p */
export function withoutGoal(p, id) {
  const q = structuredClone(p);
  if (id === 'goal') q.a.goal_kind = 'none';
  else q.goals = (q.goals ?? []).filter(g => g.id !== id);
  return q;
}

// { wait, say, how, age: [without, with], fi: [without, with] }. wait: no honest answer yet, and say tells why.
/** @param {Plan} p */
export function goalMoves(p, id, now = new Date()) {
  const g = everyGoal(p, now).find(x => x.id === id),
    needs = notCounted(p).needs('fi'),
    gap = gapFirst(p, now), // a month that is short closes its gap before any goal gets a date
    a = g && forecast(withoutGoal(p, id), now),
    b = g && forecast(p, now);
  if (!g) return null;
  if (needs)
    return { wait: true, say: `What it moves ${needs} first.`, how: 'A blank amount is never counted as zero.' };
  if (!a || !b)
    return { wait: true, say: 'What it moves shows once age, spending and what you have invested are in.', how: '' };
  const paid =
    g.side === 'after'
      ? `It is paid from the retirement money at ${g.by}` +
        (g.years > 1 ? `, each year for ${g.years} years` : '') +
        `, so the number holds ${money(b.goals - a.goals)} for it: its cost marked down ${pct(returnOf(p))} a year ` +
        'from the age work stops (what has to be there that day to pay it).'
      : g.at == null
        ? g.say
        : `${cap(g.each)} goes to it until ${g.by}, so that much less is invested in those months.`;
  // Already retired: work has stopped, so there is no age to move and no number to reach, and every goal is after it.
  if (isRetired(p))
    return {
      wait: false,
      age: [null, null],
      fi: [a.fi, b.fi],
      short: 'from your savings',
      say: `Comes out of your savings at ${g.by}: ${money(g.net)}.`,
      how: 'Work has already stopped, so no age moves. After work stops counts this spend in its year.',
    };
  const dAge = a.fiAge !== b.fiAge,
    dFi = Math.round((b.fi - a.fi) / 100) * 100, // to the nearest $100: less than that is noise
    more = dFi >= 0 ? 'more' : 'less',
    // The age leads with the plan as saved (the age every other screen shows), then how far the goal moved it.
    m = a.fiAge && b.fiAge ? Math.round((b.fiAge - a.fiAge) * 12) : null,
    one = x => agesSay(x, x),
    moved = m
      ? `${one(b.fiAge)}, ${months(Math.abs(m))} ${m > 0 ? 'later' : 'sooner'}`
      : one(b.fiAge) + (!a.fiAge === !b.fiAge ? '' : ` (${one(a.fiAge)} without it)`);
  const same = gap ? `shows ${gap}` : b.fiAge ? 'the same age' : `${one(b.fiAge)}, with or without it`;
  // The same in a few words, for the closed card: the date it moves, else the number, and always when it does not fit.
  const short = [
    g.fits === false && (gap ? `gets a date ${gap}` : 'does not fit yet'),
    m
      ? `work optional ${months(Math.abs(m))} ${m > 0 ? 'later' : 'sooner'}`
      : !a.fiAge !== !b.fiAge
        ? `work optional ${b.fiAge ? 'comes into view' : 'goes out of view'}`
        : dFi
          ? `retirement number ${money(Math.abs(dFi))} ${more}`
          : g.fits !== false && 'moves no date',
  ];
  return {
    wait: false,
    age: [a.fiAge, b.fiAge],
    fi: [a.fi, b.fi],
    short: short.filter(Boolean).join(', '),
    say:
      g.fits === false && !dAge
        ? // With no amount going in yet, what it asks is the only one to name. A month that is short has none to give.
          `This would not fit yet${g.at == null && !gap ? `: it needs ${money(g.monthly)} a month until ${g.want}` : ''}. ` +
          g.say
        : !dAge && !dFi
          ? 'Moves nothing you can see: the age work is optional and the retirement number stay where they are.'
          : `Work optional: ${dAge ? `${moved}${m ? ' than without it' : ''}` : same}. ` +
            `Retirement number: ${dFi ? `${money(Math.abs(dFi))} ${more}` : 'the same'}.`,
    how:
      `The whole plan run twice, month by month. Without this goal: ${money(a.fi)}, ${one(a.fiAge)}. ` +
      `With it: ${money(b.fi)}, ${one(b.fiAge)}. ${paid}` +
      (dFi && g.side === 'before' ? ' The number moves because its health part depends on the age work stops.' : ''),
  };
}
