// SPDX-License-Identifier: AGPL-3.0-only
// Two small things a day (backlog BL.13), and the year in review (Wrapped). Pure. Nothing new is stored: the days
// the person came by are read from what the plan already dates (answers, skills, moves, the money log, check-ins).
// The count is a fact with no pressure in it: a day missed is never named, and nothing is ever lost.
import { askNext } from './coach.js?v=bfe4805a';
import { progress } from './progress.js?v=bfe4805a';
import { money, monthYear } from './fmt.js?v=bfe4805a';
/** @typedef {import('../types.js').Plan} Plan */

export const DAILY = 2; // how many a day
const iso = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Every day something was answered, ticked, logged or checked in: 'YYYY-MM-DD'.
/** @param {Plan} p */
export function days(p) {
  const out = new Set(),
    add = s => (typeof s === 'string' && s.length >= 10 ? out.add(s.slice(0, 10)) : null);
  for (const v of [...Object.values(p.when ?? {}), ...Object.values(p.skills ?? {})]) add(v);
  for (const x of [...(p.log ?? []), ...(p.flows ?? []), ...(p.history ?? []), ...(p.feels ?? [])]) add(x.at);
  return out;
}

// Days in a row up to today (or up to yesterday, when today has nothing yet), this month's days, and the words.
/** @param {Plan} p */
export function run(p, now = new Date()) {
  const set = days(p),
    d = new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    today = set.has(iso(d));
  if (!today) d.setDate(d.getDate() - 1);
  let n = 0;
  for (; set.has(iso(d)); d.setDate(d.getDate() - 1)) n++;
  const month = [...set].filter(s => s.startsWith(iso(now).slice(0, 7))).length,
    s = k => `${k} ${k === 1 ? 'day' : 'days'}`;
  const words = today
    ? n > 1
      ? `${s(n)} in a row.`
      : 'You came by today.'
    : n > 0
      ? `${s(n)} in a row so far.`
      : month
        ? `${s(month)} this month.`
        : 'Two small things a day keep the plan true.';
  return { today, n, month, total: set.size, words };
}

// Today's two: the most useful things to answer next (the coach's own order, coach.js askNext), then a skill.
/** @param {Plan} p */
export function two(p, data, now = new Date()) {
  const list = askNext(p, data, now, DAILY).map(x => ({ ...x, to: x.to.replace(/from=\w+/, 'from=daily') }));
  const skill = { label: 'One skill for the step you are on', why: 'From the skill tree', to: 'skills' };
  return list.length < DAILY ? [...list, skill] : list;
}

// The year in review, for the deck "wrapped" (data/decks.json): this year's check-ins, and what the person did.
const signed = v => (Math.round(v) === 0 ? 'no change' : `${v > 0 ? 'up' : 'down'} ${money(Math.abs(v))}`);
/** @param {Plan} p */
export function wrapped(p, now = new Date()) {
  const y = String(now.getFullYear()),
    inYear = s => typeof s === 'string' && s.startsWith(y),
    known = progress(p).rows.filter(r => r.nw != null && r.ym.startsWith(y)),
    did = {
      year: y,
      answers: String(Object.values(p.when ?? {}).filter(inYear).length),
      moves: String((p.log ?? []).filter(x => inYear(x.at)).length),
      skills: String(Object.values(p.skills ?? {}).filter(inYear).length),
      days: String([...days(p)].filter(inYear).length),
    };
  if (known.length < 2) return { state: 'none', ...did };
  const a = known[0],
    z = known[known.length - 1],
    best = known.filter(r => r.moved > 0).sort((q, r) => r.moved - q.moved)[0],
    month = ym => monthYear(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1));
  return {
    state: 'ok',
    ...did,
    months: String(known.length),
    from: month(a.ym),
    to: month(z.ym),
    nw: signed(z.nw - a.nw),
    owe: signed((z.owe ?? 0) - (a.owe ?? 0)),
    saved: signed((z.cash ?? 0) + (z.inv ?? 0) - ((a.cash ?? 0) + (a.inv ?? 0))),
    best: best ? `${month(best.ym)}, up ${money(best.moved)}` : 'no month went up yet',
    nwFrom: money(a.nw),
    nwTo: money(z.nw),
  };
}
