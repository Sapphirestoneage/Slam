// SPDX-License-Identifier: AGPL-3.0-only
// Small habits, as deck cards (data/decks.json): the four monthly questions, a careful month with one tick a day, and
// the days your money moves. Each reads numbers the plan already has; depth.js adds these to its calculators. Pure.
import {
  takeHome,
  spending,
  minimums,
  leftOver,
  realDebts,
  blankDebts,
  isHeavy,
  rateOf,
  val,
} from './picture.js?v=5f77c53c';
import { wantKeys } from './rules.js?v=5f77c53c';
import { moneyFlow, ladder, labelOf } from './flow.js?v=5f77c53c';
import { paydays, PERS } from './keep.js?v=5f77c53c';
import { money, num, dayMonth, monthYear, localDay } from './fmt.js?v=5f77c53c';
/** @typedef {import('../types.js').Plan} Plan */

// Where the next spare dollar goes, in words: the starter emergency fund, then high-interest debt, then the full fund,
// then investing (the order of the path, math/path.js). null while an amount it depends on is not known yet.
/** @param {Plan} p */
export function nextPlace(p) {
  const l = ladder(p);
  if (l.hold || l.littlee.done == null || blankDebts(p).length) return null;
  if (!l.littlee.done) return 'your starter emergency fund';
  const heavy = realDebts(p)
    .filter(isHeavy)
    .sort((a, b) => rateOf(b) - rateOf(a))[0];
  if (heavy) return `your high-interest debt, ${labelOf(heavy)} first`;
  if (l.bige.done == null) return null;
  return l.bige.done ? 'investing' : 'your full emergency fund';
}
const PLACE = p => nextPlace(p) ?? 'the next step on your path';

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
    const t = takeHome(p).v,
      left = leftOver(p).v,
      ym = localDay(now).slice(0, 7),
      mine = p.reflect?.[ym] ?? {},
      was = Object.keys(p.reflect ?? {})
        .filter(m => m < ym)
        .sort()
        .at(-1),
      then = p.reflect?.[was],
      top = left > 0 ? left : 200,
      round = v => (v >= 200 ? Math.round(v / 50) * 50 : Math.max(5, Math.round(v / 5) * 5)),
      sizes = [...new Set([0, ...[0.25, 0.5, 1].map(x => round(top * x))])],
      say = x => BETTER.find(b => b[0] === x)?.[1];
    return {
      state: t == null || left == null ? 'part' : mine.save != null && mine.better ? 'done' : 'open',
      rows: [
        ['1. Comes in', t == null ? 'Not known yet' : `${money(t)} a month`],
        ['2. Goes out', left == null || t == null ? 'Not known yet' : `${money(t - left)} a month`],
        ...(left == null ? [['3. To keep next month', 'Waits for what comes in and goes out']] : []),
        ...(then
          ? [
              [
                `Said in ${monthYear(new Date(`${was}-15T12:00:00`))}`,
                [then.save != null && `keep ${money(then.save)}`, say(then.better)].filter(Boolean).join(', '),
              ],
            ]
          : []),
      ],
      taps: [
        // The sizes to tap are parts of what is left over, so they wait until that is known.
        ...(left == null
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
      gap: left < 0 ? 'more goes out than comes in' : 'is left over',
      save: mine.save ? money(mine.save) : 'nothing extra yet',
      better: (say(mine.better) ?? '').toLowerCase(),
      place: PLACE(p),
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
      place: PLACE(p),
      most:
        most == null
          ? 'Your wants have no amount yet.'
          : `At most about ${money(most)}: a month of what you call wants.`,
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

  // The automation map: the days money moves in the next month, and the transfer that makes saving happen by itself the
  // day after pay lands (pay yourself first). A day nobody told is marked "a guess".
  moveDays(p, now) {
    const f = moneyFlow(p),
      left = leftOver(p).v,
      per = PERS[p.a?.pay_every];
    if (!f) return { state: 'none' };
    if (!p.a?.payday || !per) return { state: 'ask', bare: true };
    const from = new Date(`${localDay(now)}T12:00:00Z`),
      add = (d, k) => new Date(d.getTime() + k * 864e5),
      to = add(from, 30),
      iso = d => d.toISOString().slice(0, 10),
      each = Math.floor(Math.max(0, left) / per),
      place = nextPlace(p),
      rows = [];
    const put = (day, label, v) => iso(day) <= iso(to) && rows.push({ day: iso(day), label, v });
    for (const d of paydays(p, from, to)) {
      put(new Date(`${d}T12:00:00Z`), 'Pay lands', `${money(val(p, 'pay_amt') ?? 0)} in ${f.hub}`);
      if (each > 0)
        put(add(new Date(`${d}T12:00:00Z`), 1), 'Set up: move on its own', `${money(each)} to ${place ?? 'savings'}`);
    }
    for (let d = from; iso(d) <= iso(to); d = add(d, 1))
      for (const [key, day, label, v] of [
        ['rent_day', 1, 'Home', val(p, 'spend_home')],
        ['min_day', 15, 'Debt payments', minimums(p).v],
      ])
        if (v > 0 && d.getUTCDate() === +(p.a?.[key] ?? day))
          put(d, p.a?.[key] == null ? `${label} (day is a guess)` : label, `${money(v)} from ${f.hub}`);
    const bills = f.outs.find(o => o.label === 'Bills and subscriptions'),
      toRetire = val(p, 'retire_monthly');
    return {
      state: each > 0 ? 'ok' : 'tight',
      rows: [
        ...(toRetire > 0 ? [['Before pay lands', `${money(toRetire)} a month to retirement`]] : []),
        ...rows
          .sort((a, b) => a.day.localeCompare(b.day))
          .map(r => [`${dayMonth(new Date(`${r.day}T12:00:00`))}: ${r.label}`, r.v]),
        ...(bills ? [['Through the month: bills', `${money(bills.amt)} from ${bills.via}`]] : []),
      ],
      each: money(each),
      left: money(Math.max(0, left)),
      per: num(per, 2),
      place: place ?? 'savings',
    };
  },
};
