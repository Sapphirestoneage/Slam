// SPDX-License-Identifier: AGPL-3.0-only
// Small habits, as deck cards (data/decks.json): the four monthly questions, a careful month with one tick a day, and
// the days your money moves. Each reads numbers the plan already has; depth.js adds these to its calculators. Pure.
import {
  takeHome,
  spending,
  minimums,
  leftOver,
  toPay,
  blankDebts,
  isHeavy,
  rateOf,
  val,
  both,
} from '../core/picture.js?v=de841513';
import { wantKeys } from '../core/rules.js?v=de841513';
import { moneyFlow, ladder, labelOf, retiredDraw } from '../core/flow.js?v=de841513';
import { paydays, payers } from '../money/keep.js?v=de841513';
import { goalPlans } from '../plan/goalplans.js?v=de841513';
import { timeOff, thisMonth } from '../plan/forecast.js?v=de841513';
import { money, num, pct, dayMonth, monthYear, localDay } from '../core/fmt.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

// Where this month's left-over money goes: the one plan (the walk in forecast.js), read by every card that names a place.
// The starter emergency fund, then high-interest debt, then each goal's monthly amount and, with what is left of it, the
// full fund or investing. null while an amount it depends on is not known yet; [] when nothing is left over.
/** @param {Plan} p @returns {{to: string, amt: number}[] | null} */
export function placesNow(p, now = new Date()) {
  const l = ladder(p),
    left = leftOver(thisMonth(p, now)).v, // this month's own: with a pay stopped, what the other one leaves
    all = to => [{ to, amt: left }];
  if (left == null || l.littlee.done == null || blankDebts(p).length) return null;
  if (left <= 0) return [];
  if (!l.littlee.done) return all('your starter emergency fund');
  const heavy = toPay(p)
    .filter(isHeavy)
    .sort((a, b) => rateOf(b) - rateOf(a))[0];
  if (heavy) return all(`your high-interest debt, ${labelOf(heavy)} first`);
  if (l.bige.done == null) return null;
  const goals = goalPlans(p, now)
      .map(g => ({ to: g.name, amt: g.runs.find(([from]) => from === 0)?.[2] ?? 0 }))
      .filter(g => g.amt > 0),
    rest = left - goals.reduce((s, g) => s + g.amt, 0);
  return [...goals, ...(rest >= 1 ? [{ to: l.bige.done ? 'investing' : 'your full emergency fund', amt: rest }] : [])];
}
// The same in words. A short month has no spare dollar: what is kept closes the gap, or (retired, living on savings as
// planned) stays in savings.
/** @param {Plan} p */
export function nextPlace(p, now = new Date()) {
  const at = placesNow(p, now);
  if (!at) return null;
  if (!at.length && timeOff(p, now)) return 'your savings, which carry you until pay is back';
  if (!at.length)
    return leftOver(p).v === 0
      ? 'the first bit of room in your month'
      : retiredDraw(p)?.ok
        ? 'your savings: that much less to take out'
        : `closing your ${money(-leftOver(p).v)} gap`;
  return at.length === 1 ? at[0].to : at.map(x => `${x.to} (${money(x.amt)} a month)`).join(' and ');
}
const PLACE = (p, now) => nextPlace(p, now) ?? 'the next step on your path';

const known = v => (v == null ? 'not known yet' : money(v));

const BETTER = [
  ['small', 'Fewer small buys'],
  ['food', 'Eat at home more'],
  ['bill', 'Cancel or lower one bill'],
  ['wait', 'Wait a day before I buy'],
  ['earn', 'Earn a little more'],
  ['same', 'Keep it as it is'],
];
const CAREFUL_DAYS = 30;

export const HABITS = {
  // The four questions of the kakeibo, a household account book. The plan answers what you have and what goes out; you
  // answer what you want to keep and what to change. One pair of answers a month (p.reflect), last month's beside them.
  four(p, now) {
    const off = timeOff(p, now);
    p = off?.plan ?? p;
    const t = takeHome(p).v,
      left = leftOver(p).v,
      ym = localDay(now).slice(0, 7),
      mine = p.reflect?.[ym] ?? {},
      was = Object.keys(p.reflect ?? {})
        .filter(m => m < ym)
        .sort()
        .at(-1),
      then = p.reflect?.[was],
      short = left != null && left <= 0,
      lives = short && !off && retiredDraw(p)?.ok,
      // Never more than there is: the last size is rounded down.
      round = (v, to = Math.round) => (v >= 200 ? to(v / 50) * 50 : Math.max(5, to(v / 5) * 5)),
      sizes = [...new Set([0, round(left / 4), round(left / 2), round(left, Math.floor)])].filter(v => v <= left),
      say = x => BETTER.find(b => b[0] === x)?.[1];
    return {
      // A month that is short has nothing to put away, so it is never asked how much to keep.
      state:
        t == null || left == null
          ? 'part'
          : short
            ? `${off ? 'away' : lives ? 'draw' : 'short'}${mine.better ? 'done' : ''}`
            : mine.save != null && mine.better
              ? 'done'
              : 'open',
      rows: [
        ['1. Comes in', t == null ? 'Not known yet' : `${money(t)} a month${off ? ` until ${off.back}` : ''}`],
        ['2. Goes out', left == null || t == null ? 'Not known yet' : `${money(t - left)} a month`],
        ...(left == null ? [['3. To keep next month', 'Waits for what comes in and goes out']] : []),
        ...(lives ? [['3. From your savings', `${money(-left)} a month, as your plan counts on`]] : []),
        ...(off && short ? [['3. To cover', `${money(-left)} a month, until pay is back in ${off.back}`]] : []),
        ...(short && !lives && !off ? [['3. The gap to close first', `${money(-left)} a month`]] : []),
        ...(then
          ? [
              [
                `Said in ${monthYear(new Date(`${was}-15T12:00:00`))}`,
                [then.save != null && !short && `keep ${money(then.save)}`, say(then.better)]
                  .filter(Boolean)
                  .join(', '),
              ],
            ]
          : []),
      ],
      taps: [
        // The sizes to tap are parts of what is left over, so they wait until that is known.
        ...(left == null || short
          ? []
          : [
              {
                ...{
                  set: 'reflect',
                  k: 'save',
                  label: '3. How much would you like to keep next month?',
                  on: mine.save,
                },
                opts: sizes.map(v => [v, v ? money(v) : 'Nothing yet']),
              },
            ]),
        {
          set: 'reflect',
          k: 'better',
          label: '4. What is one thing to do differently?',
          on: mine.better,
          opts: BETTER,
        },
      ],
      left: money(Math.abs(left ?? 0)),
      said: off?.say,
      save: mine.save ? money(mine.save) : 'nothing extra yet',
      better: (say(mine.better) ?? '').toLowerCase(),
      place: PLACE(p, now),
      out: known(spending(p).v),
      mins: known(minimums(p).v),
    };
  },

  // A careful month: thirty days of spending only on what you planned, one tick a day. What it could free is the most
  // it could be: the groups you call wants, all of them. The ticks count as days on Today's two (daily.js).
  careful(p, now) {
    const c = p.careful,
      today = localDay(now),
      wants = wantKeys(p).map(k => val(p, k)),
      most = wants.includes(null) ? null : wants.reduce((s, v) => s + v, 0),
      n = c ? Math.round((Date.parse(today) - Date.parse(c.at)) / 864e5) + 1 : 0,
      got = (c?.days ?? []).length,
      ticked = !!c?.days?.includes(today),
      over = n > CAREFUL_DAYS;
    return {
      state: !c ? 'off' : over ? 'over' : ticked ? 'ticked' : 'on',
      n: num(Math.min(n, CAREFUL_DAYS)),
      got: `${num(got)} ${got === 1 ? 'day' : 'days'}`,
      of: num(CAREFUL_DAYS),
      place: PLACE(p, now),
      most:
        most == null
          ? 'Your wants have no amount yet.'
          : `At most about ${money(most)}: a month of what you call wants.`,
      food: wantKeys(p).includes('spend_food') ? '' : 'Food out inside your food group would come on top.',
      acts: [
        ...(!c || over ? [{ set: 'careful', k: 'start', v: 1, label: c ? 'Start another month' : 'Start today' }] : []),
        ...(c && !over
          ? [
              ticked
                ? { set: 'careful', k: 'day', v: 0, label: 'Take today\u2019s tick back', soft: true }
                : { set: 'careful', k: 'day', v: 1, label: 'Today: only what I planned' },
            ]
          : []),
        ...(c ? [{ set: 'careful', k: 'stop', v: 1, label: over ? 'Clear it' : 'Stop here', soft: true }] : []),
      ],
    };
  },

  // The automation map: the days money moves in the next month, and the transfers that make saving happen by itself the day
  // after pay lands (pay yourself first), to the places the plan sends it. With two paychecks each carries its share. A day
  // nobody told is marked "a guess". Money with no fixed day has no map of days: a share of each amount that lands instead.
  moveDays(p, now) {
    const from = new Date(`${localDay(now)}T12:00:00Z`),
      // Time off in a day's own month: a paycheck that stops does not land, and nothing moves the day after it.
      offOn = d =>
        timeOff(p, now, d.getUTCMonth() - from.getUTCMonth() + 12 * (d.getUTCFullYear() - from.getUTCFullYear())),
      leftOn = d => leftOver(offOn(d)?.plan ?? p).v,
      away = offOn(from),
      f = moneyFlow(away?.plan ?? p),
      left = leftOn(from),
      who = payers(p),
      dated = who.filter(x => x.day),
      lands = dated.filter(x => !away?.stops(x.pre));
    if (!f) return { state: 'none' };
    if (who.length && !dated.length) return { state: 'ask', bare: true };
    const add = (d, k) => new Date(d.getTime() + k * 864e5),
      to = add(from, 30),
      iso = d => d.toISOString().slice(0, 10),
      spots = placesNow(p, now) ?? (left > 0 ? [{ to: 'savings', amt: left }] : []),
      sum = lands.reduce((s, x) => s + x.pay * x.per, 0),
      rows = [],
      off = away ?? offOn(to);
    const put = (day, label, v) => iso(day) <= iso(to) && rows.push({ day: iso(day), label, v });
    const shares = dated.map(x => {
      const part = lands.includes(x) ? (x.pay * x.per) / sum : 0,
        moves = spots.map(s => ({ to: s.to, amt: Math.floor((s.amt * part) / x.per) })).filter(m => m.amt > 0),
        each = Math.floor((Math.max(0, left) * part) / x.per);
      for (const d of paydays(p, from, to, x.pre)) {
        const day = new Date(`${d}T12:00:00Z`);
        if (offOn(day)?.stops(x.pre)) continue;
        put(day, x.label, `${money(x.pay)} in ${f.hub}`);
        // A month with another amount left over is set up when it comes.
        if (leftOn(day) === left)
          for (const m of moves) put(add(day, 1), 'Set up: move on its own', `${money(m.amt)} to ${m.to}`);
      }
      return (
        part > 0 && {
          say: moves.map(m => `${money(m.amt)} to ${m.to}`).join(' and ') + (x.pre ? ' from your partner\u2019s' : ''),
          sum:
            `${money(Math.max(0, left))}${dated.length > 1 ? ` x ${pct(part)}` : ''} / ${num(x.per, 2)} paydays a month = ` +
            `${money(each)}${dated.length > 1 ? (x.pre ? ' from your partner\u2019s pay' : ' from yours') : ''}`,
        }
      );
    });
    for (let d = from; iso(d) <= iso(to); d = add(d, 1))
      for (const [key, day, label, v] of [
        ['rent_day', 1, 'Home', val(p, 'spend_home')],
        ['min_day', 15, 'Debt payments', minimums(p).v],
      ])
        if (v > 0 && d.getUTCDate() === +(p.a?.[key] ?? day))
          put(d, p.a?.[key] == null ? `${label} (day is a guess)` : label, `${money(v)} from ${f.hub}`);
    const bills = f.outs.find(o => o.label === 'Bills and subscriptions'),
      toRetire = both(away?.plan ?? p, 'retire_monthly'),
      loose = Math.round(f.inflow - who.filter(x => !away?.stops(x.pre)).reduce((s, x) => s + x.pay * x.per, 0)),
      tight = !(left > 0),
      says = shares.filter(Boolean);
    return {
      state: tight ? 'tight' : dated.length ? 'ok' : 'loose',
      to: who.length ? undefined : null, // nothing to set on the calendar when no paycheck has a fixed day
      rows: [
        ...(off ? [['Time off', off.short ? `${off.say}, so no transfer is set up for those months` : off.say]] : []),
        ...(toRetire > 0 ? [['Before pay lands', `${money(toRetire)} a month to retirement`]] : []),
        ...(loose > 0 ? [['With no fixed day: money in', `about ${money(loose)} a month in ${f.hub}`]] : []),
        ...who.filter(x => !x.day).map(x => [x.label, 'No payday yet: one tap on the calendar']),
        ...rows
          .sort((a, b) => a.day.localeCompare(b.day))
          .map(r => [`${dayMonth(new Date(`${r.day}T12:00:00`))}: ${r.label}`, r.v]),
        ...(bills ? [['Through the month: bills', `${money(bills.amt)} from ${bills.via}`]] : []),
      ],
      each: says.map(x => x.say).join(', and '),
      share: pct(Math.max(0, left) / f.inflow),
      place: PLACE(p, now),
      sum: tight
        ? away
          ? `${away.say}, so there is no transfer to set up until then.`
          : left < 0
            ? `${money(-left)} more goes out than comes in a month, so there is no transfer to set up.`
            : 'Nothing is left over a month, so there is no transfer to set up.'
        : dated.length
          ? `${money(left)} is left over a month: ${says.map(x => x.sum).join('; ')}. The day after, so pay has landed first.`
          : `${money(left)} left over / ${money(f.inflow)} coming in a month.`,
    };
  },
};
