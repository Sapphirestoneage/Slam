// SPDX-License-Identifier: AGPL-3.0-only
// Two small things a day (backlog BL.13), and the year in review (Wrapped). Pure. Nothing new is stored: the days
// the person came by are read from what the plan already dates (answers, skills, moves, the money log, check-ins).
// The count is a fact with no pressure in it: a day missed is never named, and nothing is ever lost.
import { askNext } from '../people/coach.js?v=3f1b98be';
import { quickOnes } from './todo.js?v=3f1b98be';
import { progress } from './progress.js?v=3f1b98be';
import { money, monthYear, localDay } from '../core/fmt.js?v=3f1b98be';
/** @typedef {import('../../types.js').Plan} Plan */

export const DAILY = 2; // how many a day
// A dated thing as the device's own day: a full time stamp is read in local time, a plain day is kept as it is.
const dayOf = s => (typeof s !== 'string' || s.length < 10 ? null : s.length > 10 ? localDay(new Date(s)) : s);

// Every day something was answered, changed, ticked, logged or checked in: 'YYYY-MM-DD'. Never a day after today.
/** @param {Plan} p */
export function days(p, now = new Date()) {
  const dated = [...(p.log ?? []), ...(p.flows ?? []), ...(p.history ?? []), ...(p.feels ?? [])].map(x => x.at),
    all = [
      ...(p.days ?? []),
      ...(p.careful?.days ?? []),
      ...Object.values(p.when ?? {}),
      ...Object.values(p.skills ?? {}),
      ...dated,
    ];
  return new Set(all.map(dayOf).filter(d => d && d <= localDay(now)));
}

// Days in a row up to today (or up to yesterday, when today has nothing yet), this month's days, and the words.
// did: how many things carry today's date (answers, skills, moves). Today is done at two of them. One question with
// several lines (What is in place) is one thing, however many answers it keeps: data.questions says which.
/** @param {Plan} p */
export function run(p, now = new Date(), data = null) {
  const set = days(p, now),
    d = new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    today = set.has(localDay(d)),
    isToday = s => dayOf(s) === localDay(now),
    lines = q => [...(q.of ?? []), ...(q.parts ?? []), q.into],
    asked = k => (data?.questions ?? []).find(q => lines(q).includes(k))?.id ?? k,
    answers = Object.keys(p.when ?? {}).filter(k => isToday(p.when[k])),
    others = [...Object.values(p.skills ?? {}), ...(p.log ?? []).map(x => x.at)].filter(isToday),
    did = new Set(answers.map(asked)).size + others.length;
  if (!today) d.setDate(d.getDate() - 1);
  let n = 0;
  for (; set.has(localDay(d)); d.setDate(d.getDate() - 1)) n++;
  const month = [...set].filter(s => s.startsWith(localDay(now).slice(0, 7))).length,
    s = k => `${k} ${k === 1 ? 'day' : 'days'}`;
  const words = today
    ? n > 1
      ? `${s(n)} in a row.`
      : 'You came by today.'
    : n > 0
      ? `${s(n)} in a row so far.`
      : month
        ? `${s(month)} this month.`
        : 'Two small things, a minute each.';
  const note =
    did >= DAILY
      ? 'Today is done. These are here if you want more.'
      : did
        ? 'One done today. One more if you like.'
        : 'Each one opens its question and comes back here.';
  return { today, did, done: did >= DAILY, note, n, month, total: set.size, words };
}

// Today's two: the most useful things to answer next (the coach's own order, coach.js askNext), then a skill.
/** @param {Plan} p */
export function two(p, data, now = new Date()) {
  const list = askNext(p, data, now, DAILY).map(x => ({ ...x, to: x.to.replace(/from=\w+/, 'from=daily') }));
  if (list[1] && list[1].label === list[0].label) list.pop(); // never the same thing twice
  const skill = { label: 'One skill for the step you are on', why: 'From the skill tree', to: 'skills' };
  return list.length < DAILY ? [...list, skill] : list;
}

// The year in review, for the deck "wrapped" (data/decks.json): this year's check-ins, and what the person did.
// Until the year has two check-ins of its own (its first weeks), the last twelve months are shown, and named.
const signed = v => (Math.round(v) === 0 ? 'no change' : `${v > 0 ? 'up' : 'down'} ${money(Math.abs(v))}`);
/** @param {Plan} p */
export function wrapped(p, now = new Date()) {
  const y = String(now.getFullYear()),
    rows = progress(p).rows.filter(r => r.nw != null),
    month = ym => monthYear(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1)),
    back = localDay(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1)),
    // The year's own cards once it has two check-ins, or when the twelve months before today have no more to show.
    year = rows.filter(r => r.ym.startsWith(y)).length >= 2 || rows.filter(r => r.ym >= back.slice(0, 7)).length < 2,
    start = year ? `${y}-01-01` : back,
    inSpan = s => dayOf(s) >= start && dayOf(s) <= localDay(now),
    known = rows.filter(r => r.ym >= start.slice(0, 7)),
    count = (list, word) => `${list.filter(inSpan).length} ${word}${list.filter(inSpan).length === 1 ? '' : 's'}`,
    did = {
      year: y,
      span: year ? `in ${y}` : `in the last twelve months, ${month(start)} to ${month(localDay(now))}`,
      answers: count(Object.values(p.when ?? {}), 'answer'),
      moves: count(
        (p.log ?? []).map(x => x.at),
        'move'
      ),
      skills: count(Object.values(p.skills ?? {}), 'skill'),
      days: count([...days(p, now)], 'day'),
    };
  if (known.length < 2) return { state: 'none', ...did };
  const a = known[0],
    z = known[known.length - 1],
    best = known.filter(r => r.moved).sort((q, r) => Math.abs(r.moved) - Math.abs(q.moved))[0];
  return {
    state: 'ok',
    ...did,
    months: String(known.length),
    from: month(a.ym),
    to: month(z.ym),
    nw: signed(z.nw - a.nw),
    owe: signed((z.owe ?? 0) - (a.owe ?? 0)),
    saved: signed((z.cash ?? 0) + (z.inv ?? 0) - ((a.cash ?? 0) + (a.inv ?? 0))),
    best: best ? `${month(best.ym)}, ${signed(best.moved)}` : 'no month moved yet',
    nwFrom: money(a.nw),
    nwTo: money(z.nw),
  };
}

// A short timed session to do money tasks (body doubling): as many small things as fit in the minutes. First the quick
// moves of the plan, then the questions that sharpen it most. Two minutes each is SLAM's own guess.
export const SESSION = [10, 15, 25];
const EACH = 2;
/** @param {Plan} p */
export function timed(p, data, now = new Date(), minutes = SESSION[1]) {
  const fits = Math.floor(minutes / EACH),
    moves = quickOnes(p, now).map(m => ({ label: m.title, why: 'On your list of things to do', to: 'tasks' })),
    asks = askNext(p, data, now, fits).map(x => ({ ...x, to: x.to.replace(/from=\w+/, 'from=daily') }));
  return {
    minutes,
    list: [...moves, ...asks].slice(0, fits),
    ends: new Date(now.getTime() + minutes * 60000),
    how: `${minutes} minutes at about ${EACH} minutes each is room for ${fits}. ${EACH} minutes is SLAM\u2019s own guess.`,
  };
}
