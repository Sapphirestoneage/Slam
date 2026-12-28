// SPDX-License-Identifier: AGPL-3.0-only
// Things to do (ticket 22). Every item has a size, by how much it takes: 2 minutes, 1 hour, an afternoon, a few
// weeks, a big project. The plan serves a mix: the one bigger thing the road is on, plus the quick ones that help
// today, so a big project never sits alone. Each has a date in words. "Keep doing this" is up to three things
// going right, from the person's own numbers.
import { candidates, setAside, payday } from './moves.js?v=de841513';
import { val, cushion, leftOver, realDebts, isHeavy, both, blankDebts } from '../core/picture.js?v=de841513';
import { ladder } from '../core/flow.js?v=de841513';
import { timeOff } from '../plan/forecast.js?v=de841513';
import { money, num, monthYear, localDay } from '../core/fmt.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

export const SIZES = { m2: '2 minutes', h1: '1 hour', pm: 'An afternoon', wk: 'A few weeks', big: 'A big project' };
const QUICK = ['m2', 'h1', 'pm'];
// The size of each quick kind of thing to do, by the first part of its id. Anything else is worked on over time
// (saving up, paying off): a few weeks when the math says about three months or less, else a big project.
const SIZE = {
  autopay: 'm2',
  benef: 'm2',
  rough: 'm2',
  payday: 'm2',
  behind: 'h1',
  health: 'h1',
  benefits: 'h1',
  timeoff: 'h1',
  buffer: 'h1',
  match: 'h1',
  hysa: 'h1',
  hsa: 'h1',
  invest: 'h1',
  fee: 'h1',
  life: 'pm',
  taxpot: 'h1',
  whereto: 'h1',
  spare: 'h1',
  disability: 'h1',
  proxy: 'h1',
  will: 'pm',
  freeup: 'pm',
};
const DAY = 864e5;

// One thing to do with its size and its date in words. Quick ones say "this week"; bigger ones get the date the
// math says they are done at today's pace.
export function sized(m, now = new Date()) {
  const days = m.date ? (m.date.getTime() - now.getTime()) / DAY : null,
    // A task whose date waits for an amount has no honest size yet.
    size = m.needs
      ? null
      : ((m.waits ? 'big' : SIZE[m.id.split('-')[0]]) ?? (days != null && days <= 92 ? 'wk' : 'big')),
    quick = QUICK.includes(size);
  const lead = m.pays ? 'Paid off by' : ['littlee', 'bige'].includes(m.id) ? 'Saved by' : 'By';
  const when = m.needs
    ? m.needs
    : m.waits
      ? m.date
        ? `${lead === 'By' ? 'Starts' : lead} ${monthYear(m.date)}`
        : 'Starts after the first one'
      : days == null
        ? 'Starts after the first one'
        : quick
          ? days <= 8
            ? 'This week'
            : days <= 31
              ? 'This month'
              : `By ${monthYear(m.date)}`
          : `${lead} ${monthYear(m.date)}`;
  return { ...m, size, sizeName: SIZES[size], quick, when };
}

// The mix, in the order of the road: the first bigger thing, and the quick ones around it.
/** @param {Plan} p */
export function thingsToDo(p, now = new Date(), n = room(p)) {
  const { open, big } = openMoves(p, now),
    picks = open.filter(m => m.quick || m === big).slice(0, n);
  // Nothing open, or the big one on its own: the payday check-in is the quick one beside it.
  if (!picks.some(m => m.quick)) picks.push(sized(payday(now), now));
  return picks;
}
// Bandwidth (ticket 26): how much the person can take on right now sets how many things show at once. There is
// always the one bigger thing; the rest wait in a "later" list that can be seen.
const BANDWIDTH = { little: 2, normal: 3, lot: 5 };
// The fork check (Fork Theory, from SLAM the Game): each thing weighing on you right now takes room. With two or
// three the list shows two things at most; with four or more, one.
function room(p) {
  const n = BANDWIDTH[p.a?.bandwidth] ?? 3,
    forks = (p.a?.forks ?? []).filter(f => f !== 'none').length;
  return forks >= 4 ? 1 : forks >= 2 ? Math.min(n, 2) : n;
}
const openMoves = (p, now) => {
  const open = candidates(p, now)
    .filter(m => !setAside(p, m.id, now))
    .map(m => sized(m, now));
  return { open, big: open.find(m => !m.quick && !m.waits) };
};
// Every open thing that takes about two minutes: what a short timed session starts with (daily.js).
/** @param {Plan} p */
export const quickOnes = (p, now = new Date()) => openMoves(p, now).open.filter(m => m.size === 'm2');
/** @param {Plan} p */
export function laterList(p, now = new Date()) {
  const shown = thingsToDo(p, now).map(m => m.id);
  return openMoves(p, now)
    .open.filter(m => !shown.includes(m.id))
    .map(m => ({ title: m.title, why: m.why }));
}

// Everything open, by when (piece 19): today is what takes two minutes or is asking for an answer; this week and
// this month go by the date and the size; the rest is later.
/** @param {Plan} p */
export function tasksBy(p, setup, now = new Date()) {
  const within = (m, n) => m.date && (m.date.getTime() - now.getTime()) / DAY <= n;
  const all = [
    ...ownTodos(p, setup, now)
      .filter(t => !t.done && (!t.waiting || t.ask))
      .map(t => ({
        title: t.title + (t.ask ? `: ${t.ask.toLowerCase()}` : t.stages.length > 1 ? `: ${t.next.toLowerCase()}` : ''),
        at: t.ask ? 0 : 1,
      })),
    ...openMoves(p, now).open.map(m => {
      const at = m.size === 'm2' ? 0 : within(m, 8) || m.size === 'h1' ? 1 : within(m, 31) || m.size === 'pm' ? 2 : 3;
      // Under Later a thing still says when, in the words Today uses for it ("paid off by Apr 2027").
      return {
        title: at === 3 && m.date ? `${m.title}: ${m.when[0].toLowerCase()}${m.when.slice(1)}` : m.title,
        why: at === 3 ? m.why : null,
        at,
      };
    }),
  ];
  return ['Today', 'This week', 'This month', 'Later'].map((name, i) => ({
    name,
    items: all.filter(t => t.at === i),
  }));
}

// An example company (Eli, Dec 12 2026): a name, or a name with a plain link and, where Eli has one, a referral
// link. The tag says who gets a bonus. A referral never changes the order: examples stay in the order of the file.
export const EXAMPLES = 'Examples Eli would use himself. Some have a referral link, marked where they do.';
export const exampleOf = e => {
  const x = typeof e === 'string' ? { name: e } : e;
  return {
    name: x.name,
    link: x.link ?? null,
    referral: x.referral ?? null,
    tag: x.referral ? `Eli gets a bonus if you sign up with this link${x.both ? ', and so do you' : ''}` : null,
  };
};

// To-dos the person or their coach added (p.todos), from the ready-made list (data/setup.json) or written.
// An account to set up has three stages, ticked in order, each its own win. "Waiting on something" can sit on any
// of them, with a day to check back: on that day it asks "Did this come through?". A waiting item is never late.
/** @param {Plan} p @param {{items: any[], stages: string[], wait: string[][]}} setup */
export function ownTodos(p, setup, now = new Date()) {
  const today = localDay(now);
  return (p.todos ?? []).map(t => {
    const item = setup.items.find(i => i.id === t.item),
      stages = item?.stages ? setup.stages : ['Done'],
      at = Math.min(t.stage ?? 0, stages.length),
      why = setup.wait.find(w => w[0] === t.wait?.why)?.[1];
    return {
      ...t,
      title: item?.name ?? t.text,
      look: item?.look ?? null,
      examples: (item?.examples ?? []).map(exampleOf),
      stages: stages.map((name, i) => ({ name, done: i < at })),
      next: stages[at] ?? null,
      done: at >= stages.length,
      waiting: t.wait && at < stages.length ? `Waiting on: ${(why ?? 'something').toLowerCase()}` : null,
      ask: t.wait?.back && t.wait.back <= today && at < stages.length ? 'Did this come through?' : null,
      by: t.by === 'coach' ? 'Added by your coach' : null,
    };
  });
}

// What was set aside with "Not now" or "Not for me", so it can be brought back.
/** @param {Plan} p */
export const setAsideList = (p, now = new Date()) =>
  candidates(p, now)
    .filter(m => ['later', 'na'].includes(p.done?.[m.id]) && setAside(p, m.id, now))
    .map(m => ({ id: m.id, title: m.title, how: p.done[m.id] === 'later' ? 'Not now' : 'Not for me' }));

// Keep doing this: up to three things going right.
/** @param {Plan} p */
export function keepDoing(p, now = new Date()) {
  const debts = realDebts(p),
    cu = cushion(p).v,
    off = timeOff(p, now), // a pay that stopped this month: nothing is kept of it and nothing goes in from it
    left = leftOver(off?.plan ?? p).v,
    put = both(off?.plan ?? p, 'retire_monthly'),
    ld = ladder(p);
  return [
    (p.debts ?? []).some(d => d.kind === 'card' && d.pif) && 'You pay your card in full every month',
    p.a?.match === 'getting' && 'You get your full employer match',
    cu >= 3 && !ld.hold && `Your emergency fund covers ${num(cu)} months`,
    debts.length && p.a?.autopay === 'yes' && 'Your minimums are on autopay',
    debts.length && !debts.some(isHeavy) && 'You carry no high-interest debt',
    debts.some(isHeavy) && left > 0 && p.done?.heavy === 'done' && 'Every spare dollar goes to your high-interest debt',
    put > 0 && `${money(put)} a month goes to retirement`,
    left > 0 && `You spend less than comes in: ${money(left)} is left each month`,
    ld.littlee.done === true && !ld.hold && 'Your starter emergency fund is full',
    val(p, 'age') != null && !debts.length && !blankDebts(p).length && 'You owe nothing',
  ]
    .filter(Boolean)
    .slice(0, 3);
}
