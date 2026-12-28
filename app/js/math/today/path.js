// SPDX-License-Identifier: AGPL-3.0-only
// The SLAM path (Eli's order of operations). Each step: a plain action, the step's name, what you get, and whether it
// is done. One name for each step, for clients; `coach` is the coach's word, shown beside it only in coach view. needs:
// what gets you there once the step is done, for the two that are measured to an age. The first step that is not done
// is "now". A step that does not apply is "skip". Unknown inputs give "unknown", which never counts as done.
import { RULES } from '../core/rules.js?v=de841513';
import { REF } from '../core/ref.js?v=de841513';
import { littleE, leftOver, toPay, isHeavy, bigE, val, couple, blankDebts } from '../core/picture.js?v=de841513';
import { ladder, retiredDraw, incomeCovers } from '../core/flow.js?v=de841513';
import { retirement } from '../retire/retire.js?v=de841513';
import { money } from '../core/fmt.js?v=de841513';
import { soloWork, isRetired, blankSources, sourceName } from '../core/income.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

// The age `m` months from now, to the year.
/** @param {Plan} p */
const ageIn = (p, m) => Math.round(Number(val(p, 'age')) + m / 12);

/** @param {Plan} p */
export function path(p, now = new Date()) {
  const le = littleE(p),
    ld = ladder(p),
    left = leftOver(p).v,
    be = bigE(p),
    ret = retirement(p, now);
  const debts = toPay(p),
    heavy = debts.filter(isHeavy);
  const known = v => v !== null && v !== undefined;
  const match = p.a?.match,
    earning = ['job', 'gigs', 'self'].includes(p.a?.work),
    job = p.a?.work === 'job' || (p.a?.work === 'gigs' && !!match); // gigs alone have no employer to match
  const solo = soloWork(p);
  // Retired: the paycheck steps do not apply, and a gap that a safe share of the savings covers is the plan working.
  const retired = isRetired(p),
    lives = retiredDraw(p)?.ok && !(left > 0),
    cover = incomeCovers(p),
    last = 'What you take from your savings each month is small enough to last.';
  const n = v => money(v ?? 0);
  const [open] = left == null ? blankSources(p) : []; // money coming in with no amount: its number comes before any advice
  // The two amounts that go up each year are named as they stand on their own day (retire.js), so the amount and the
  // date beside it are one pair; with no day in view no amount is named. said: the same with its age in it, for a
  // sentence with no date beside it.
  const moving = (by, so) => {
    const act = age => (by ? `Invest ${n(by.v)}${age}, so ${so}` : `Invest enough that ${so}`);
    return { act: act(''), said: act(by?.m ? ` by about age ${ageIn(p, by.m)}` : '') };
  };
  const byAge = at => (Number(val(p, 'age')) >= at ? 'now' : `by ${at}`);
  /** @type {any[]} */
  const steps = [
    open
      ? {
          id: 'cover',
          act: `Add an amount for ${open.name || open.kind === 'life' ? sourceName(open) : sourceName(open).toLowerCase()}`,
          name: 'Money in, money out',
          get: 'It has no amount yet, and a blank is not zero. Your month and your dates wait for it.',
          done: null,
        }
      : retired && !(left > 0)
        ? {
            id: 'cover',
            act: lives
              ? 'Live on what comes in plus a safe share of your savings'
              : 'Bring what goes out closer to what comes in',
            name: 'Money in, money out',
            get: last,
            done: !!lives,
          }
        : earning || left > 0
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
      act: `Save ${money(le)} for a starter emergency fund`,
      name: 'Starter emergency fund',
      coach: 'Little e',
      get: 'A flat tire stops being a crisis.',
      // While the cash is the runway, little e waits.
      done: ld.hold ? 'hold' : ld.littlee.done,
    },
    solo
      ? {
          id: 'match',
          act: 'An employer match does not come with working for yourself',
          name: 'Free money',
          get: 'Your version is a solo 401(k) or a SEP IRA. It comes at the Retire on time step.',
          done: 'later',
          word: 'Not with this work',
        }
      : {
          id: 'match',
          act: 'Get your full 401(k) match',
          name: 'Free money',
          get: 'Your job adds money every paycheck.',
          // Not working and not looking (caring for someone, studying): no "once you have a job", only what it takes.
          word: !job && !retired && p.a?.work !== 'between' ? 'Comes with a job' : undefined,
          done: retired
            ? 'skip'
            : !job
              ? 'later'
              : !match
                ? null
                : match === 'getting'
                  ? true
                  : match === 'none'
                    ? 'skip'
                    : false,
        },
    {
      id: 'heavy',
      act: 'Pay off high-interest debt',
      name: 'High-interest debt (8% and up)',
      get: 'Your money stops working for the bank.',
      // A debt with no balance yet is not "no debt": the step is not done until its number is in.
      done: heavy.length ? false : blankDebts(p).length ? null : true,
    },
    {
      id: 'bige',
      act: `Build your full emergency fund${be.v == null ? '' : ` to ${money(be.v)}`}`,
      name: 'Full emergency fund (Rule of 5)',
      coach: 'Big e',
      get: 'Losing a job becomes a plan, not a panic.',
      // While the cash is the runway, big e waits with little e: the same cash is not also a cushion that is done.
      done: ld.hold ? 'hold' : ld.bige.done,
    },
    {
      id: 'invest',
      act: `Save enough each month to retire by ${ret.stop ?? RULES.retireAge}`,
      name: 'Retire on time',
      get:
        'What you put in each month gets you there.' +
        (solo ? ' Working for yourself, a solo 401(k) or a SEP IRA is the account for it.' : ''),
      done: retired ? 'skip' : known(ret.v) || ret.fi ? ret.onTrack : null,
    },
    {
      id: 'quiet',
      // Already retired: no amount to save up for, so the two steps that do not apply name none.
      ...moving(!retired && ret.quietBy, 'any job will do'),
      name: 'Quiet Quitting FI',
      sub: 'Any job will do',
      needs: retired ? null : `${byAge(ret.stop ?? RULES.retireAge)}, with a job that covers the bills and a Roth IRA`,
      get: 'From here, just a full Roth IRA each year still gets you there. Any job will do.',
      done: retired ? 'skip' : ret.fi ? ret.quietDone : null,
    },
    {
      id: 'coast',
      ...moving(!retired && ret.coastBy, 'saving can stop'),
      name: 'Coast FI',
      sub: 'Saving can stop',
      needs: retired ? null : `${byAge(RULES.retireAge)}, with no more saving`,
      get: 'You could stop saving for retirement completely and still get there.',
      done: retired ? 'skip' : ret.fi ? ret.coastDone : null,
    },
    {
      id: 'fi',
      // Work has stopped and what comes in, or a safe share of the savings, covers the month: this step is where the plan
      // already is. Money that comes for life can also cover it all before any is invested.
      act: cover
        ? 'Work is optional: what comes in covers what goes out'
        : lives
          ? 'Work is optional: your savings cover the gap'
          : ret.fi === 0
            ? 'Work is optional: money that comes for life covers what goes out'
            : `Reach your retirement number${ret.fi == null ? '' : `: ${n(ret.fi)} invested`}`,
      name: 'Financial independence',
      sub: 'Work optional',
      get:
        cover?.say ?? 'Your money covers your spending. Work is a choice.' + (ret.fi ? ` That is ${ret.fiSay}.` : ''),
      done: cover || lives ? true : ret.fi == null ? null : ret.invested >= ret.fi,
    },
  ];
  // Steps 7 and 8 in the order this plan reaches them, so no date goes back as you read down. Each is measured to its
  // own age (needs), so for someone who wants to stop early, saving can stop (for 65) comes before any job will do. On
  // the same day, or with no day for either, the usual order stands.
  const at = steps.findIndex(s => s.id === 'quiet'),
    [quiet, coast] = steps.slice(at),
    day = (s, by) => (s.done === true ? -1 : (by?.m ?? Infinity));
  if (!retired && day(coast, ret.coastBy) < day(quiet, ret.quietBy)) steps.splice(at, 2, coast, quiet);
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

// Beside the road (ticket 23). SPARKS is a name, not an acronym: never spell out its letters. It opens once Coast FI
// is reached: go all in on your thing, with one check each year, the Roth IRA top-up. It has no finish line. Giving
// is a switch, off until the person turns it on, and there to turn on once no heavy debt is left. On, what is given
// counts as money going out (spending in picture.js).
/** @param {Plan} p */
export function beside(p, now = new Date()) {
  const steps = path(p, now),
    done = id => steps.find(s => s.id === id)?.done === true,
    by = retirement(p, now).coastBy,
    year = now.getFullYear(),
    // Each person's limit for the year: more from 50 (the IRS catch-up).
    iraFor = a => RULES.iraLimit + ((a ?? 0) >= 50 ? REF.limits.ira.catchUp50 : 0),
    roth = iraFor(val(p, 'age')) + (couple(p) ? iraFor(val(p, 'p_age') ?? val(p, 'age')) : 0),
    retired = isRetired(p), // no pay to put in a Roth IRA from, so there is no yearly check
    open = done('coast') || (retired && done('fi')),
    on = p.a?.giving_on === 'yes',
    give = val(p, 'giving_year');
  return {
    sparks: {
      open,
      id: `roth-${year}`,
      topped: p.done?.[`roth-${year}`] === 'done',
      check: retired ? null : `Top up your Roth IRA for ${year}: ${money(roth)}`,
      line:
        open && retired
          ? 'Open. What goes out is covered, so your time can go to what you want to build.'
          : open
            ? 'Open. What you have invested gets you to FI without adding more, so your time can go to what you want ' +
              'to build. One check each year keeps it true.'
            : `Opens once saving can stop${by ? `: ${money(by.v)} invested, about age ${ageIn(p, by.m)}` : ''}. From ` +
              'there your money gets to FI without adding more, so your time can go to what you want to build.',
    },
    giving: {
      can: done('heavy'),
      on,
      line: !done('heavy')
        ? 'You can turn this on once the high-interest debt is gone. Until then, every spare dollar there does more.'
        : !on
          ? 'Off. Turn it on to count what you give as money going out, so your dates include it.'
          : give
            ? `On. ${money(give)} a year, about ${money(give / 12)} a month, counted as money going out, so ` +
              'your dates include it.'
            : 'On. Add what you give in a year, so your dates include it.',
    },
  };
}
