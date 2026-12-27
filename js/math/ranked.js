// SPDX-License-Identifier: AGPL-3.0-only
// Ranked priorities (spec F234; Dec 27 2026): two lists in your own order, what to fund first and what to remove first.
// Pure, no DOM. It works out no amount of its own: a line's month is the Budget's (js/tags.js), a goal's month is the
// goal engines' (js/math/portfolio.js tagsOf, js/year.js sinkingOf). This file puts them in order and adds them up.
// The rules used:
//   Fund first    needs come before everything. Then the way planners rank goals (needs, wants, wishes) with what
//                 matters most to you in between: goals you called a need, your priorities in your order, goals you want,
//                 goals you wish for. Within one kind the nearest date comes first.
//   Remove first  what you marked Try to cut, then wants with no priority next to them, then wants that serve the
//                 priority lowest on your list, and the first one last (spend on what you value, trim the rest). The
//                 largest comes first: fewer changes for the same money.
// It is a starting order: every row moves up and down, and the order you make is kept. Never on Remove first: a need, a
// line you marked Keep, a line with no tag (not tagged is not a want), a line with no amount.
import { tgOf, tgSame, tgMatters } from './tags.js';

const rkNum = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const rkCents = v => Math.round(v * 100) / 100;
const rkSum = list => { const priced = list.filter(l => rkNum(l.amt) !== null); return priced.length ? rkCents(priced.reduce((s, l) => s + l.amt, 0)) : null; };
const rkName = (a, b) => String(a.name ?? '').localeCompare(String(b.name ?? ''));

// In a kept order the priorities are places ("the next one on your list"), so the list of what matters most stays the
// only place their order is kept. Everything else in it is a goal's id.
export const RK_SLOT = '*';
const RK_KIND = { Need: 0, Want: 1, Wish: 2 };
const rkKind = g => RK_KIND[g.tag] ?? RK_KIND.Want; // a goal with no answer sits with the wants: it is not called one

// A kept order made to fit today: what is gone drops out, and what is new joins at the end.
function rkFit(kept, words, ids) {
  const out = [], seen = new Set();
  let slots = 0;
  for (const k of kept) {
    if (k === RK_SLOT) { if (slots < words) { out.push(k); slots += 1; } }
    else if (ids.includes(k) && !seen.has(k)) { seen.add(k); out.push(k); }
  }
  const last = out.lastIndexOf(RK_SLOT), more = Array(words - slots).fill(RK_SLOT);
  out.splice(last < 0 ? out.length : last + 1, 0, ...more); // a new priority goes right after the last one
  return [...out, ...ids.filter(i => !seen.has(i))];
}

// lines: js/tags.js tagLinesOf. matters: what matters most, in order. kept: settings.ranked.fund, or null.
// goals: [{ id, name, tag (Need, Want, Wish or null), date, target, saved (null: nothing on file), left, months, monthly,
// setAside (true: the plan's month already sets it aside) }].
// debts: the payments to debts a month, which are needs too (js/math/tags.js tgDebts amt; null: none).
// Rows: { kind: 'needs' } first and fixed, then { kind: 'matter' } and { kind: 'goal' }. amt is what the row needs a month.
export function rkFund({ lines = [], matters = [], goals = [], kept = null, debts = null } = {}) {
  const words = tgMatters(matters), needs = lines.filter(l => tgOf(l, 'need') === 'Need');
  const byDate = (a, b) => rkKind(a) - rkKind(b) || Number(!a.date) - Number(!b.date) || String(a.date ?? '').localeCompare(String(b.date ?? '')) || rkName(a, b);
  const sorted = [...goals].sort(byDate), first = sorted.filter(g => rkKind(g) === RK_KIND.Need), rest = sorted.filter(g => rkKind(g) !== RK_KIND.Need);
  const own = [...first.map(g => g.id), ...words.map(() => RK_SLOT), ...rest.map(g => g.id)];
  const order = Array.isArray(kept) ? rkFit(kept, words.length, sorted.map(g => g.id)) : own;
  let next = 0;
  const rows = order.map(k => {
    if (k !== RK_SLOT) { const g = goals.find(x => x.id === k); return { ...g, kind: 'goal', id: `g:${g.id}`, goal: g.id, amt: rkNum(g.monthly) }; }
    const word = words[next]; next += 1;
    const mine = lines.filter(l => tgSame(tgOf(l, 'serves'), word)), more = mine.filter(l => tgOf(l, 'need') !== 'Need'), inside = mine.filter(l => tgOf(l, 'need') === 'Need');
    return { kind: 'matter', id: `m:${word}`, name: word, word, amt: rkSum(more), n: more.length, blank: more.filter(l => rkNum(l.amt) === null).length, inNeeds: rkSum(inside), nNeeds: inside.length };
  });
  return { rows: [{ kind: 'needs', id: 'needs', name: 'Your needs', amt: rkSum([...needs, { amt: debts }]), debts: rkNum(debts), n: needs.length, blank: needs.filter(l => rkNum(l.amt) === null).length }, ...rows], movable: rows.length, own: !Array.isArray(kept) };
}

// kept: settings.ranked.remove, or null. Rows: { kind: 'line', id, name, amt (what it frees a month), running (with every
// row above it), serves, listed (its priority is on your list), whose, cutting (you marked it Try to cut) }.
// out: what is left off, counted, so nothing goes missing without a word.
export function rkRemove({ lines = [], matters = [], kept = null } = {}) {
  const words = tgMatters(matters), cutting = l => !!l.decision && l.decision !== 'Keep';
  const need = l => tgOf(l, 'need'), able = l => l.decision !== 'Keep' && need(l) !== 'Need' && (need(l) === 'Want' || cutting(l));
  // how close to the top of your list: 0 is your first priority; a word no longer on the list, then none at all, come last
  const place = l => { const w = tgOf(l, 'serves'); if (!w) return words.length + 1; const i = words.findIndex(m => tgSame(m, w)); return i < 0 ? words.length : i; };
  const mine = lines.filter(l => able(l) && rkNum(l.amt) > 0).sort((a, b) => Number(cutting(b)) - Number(cutting(a)) || place(b) - place(a) || b.amt - a.amt || rkName(a, b));
  const ids = Array.isArray(kept) ? kept : [], ordered = [...new Set(ids)].map(id => mine.find(l => l.id === id)).filter(Boolean);
  const all = [...ordered, ...mine.filter(l => !ordered.includes(l))];
  let running = 0;
  const rows = all.map(l => { running = rkCents(running + l.amt); return { kind: 'line', id: l.id, name: l.name, amt: l.amt, running, serves: tgOf(l, 'serves'), listed: place(l) < words.length, whose: tgOf(l, 'whose'), cutting: cutting(l) }; });
  const open = lines.filter(l => need(l) === null && !cutting(l) && l.decision !== 'Keep');
  return { rows, total: running, own: !Array.isArray(kept),
    out: { needs: lines.filter(l => need(l) === 'Need').length, keep: lines.filter(l => l.decision === 'Keep' && need(l) !== 'Need').length, untagged: open.length, untaggedAmt: rkSum(open), blank: lines.filter(l => able(l) && rkNum(l.amt) === null).length } };
}

// One step up (-1) or down (1). Returns the rows in the new order, or null when the row cannot go further.
export function rkMove(rows, id, step) {
  const list = rows.filter(r => r.kind !== 'needs'), i = list.findIndex(r => r.id === id), j = i + step;
  if (i < 0 || j < 0 || j >= list.length) return null;
  [list[i], list[j]] = [list[j], list[i]];
  return list;
}
// What is kept of an order: goals by id and places for the priorities, whose own order is the list of what matters most.
export const rkKeep = rows => ({ fund: rows.filter(r => r.kind !== 'needs').map(r => (r.kind === 'matter' ? RK_SLOT : r.goal)), matters: rows.filter(r => r.kind === 'matter').map(r => r.word) });

// Where the money comes from. need: the goals with an amount a month that the plan's month does not set aside yet.
// surplus: what is left in the month (M27), below zero when the month is short; null when it is not known.
// aside: what the month sets aside for the others already. gap: need - surplus. n, freed: the first n rows of Remove first and what they free together, enough for the gap, or
// all of them when the list is not enough; still: what is left to find then.
export function rkCover({ fund = [], remove = [], surplus = null } = {}) {
  const open = fund.filter(r => r.kind === 'goal' && !r.setAside && r.amt > 0), need = rkCents(open.reduce((s, r) => s + r.amt, 0)), left = rkNum(surplus);
  const aside = rkCents(fund.filter(r => r.kind === 'goal' && r.setAside && r.amt > 0).reduce((s, r) => s + r.amt, 0));
  if (left === null) return { ready: false, goals: open.length, need, aside };
  const gap = Math.max(0, rkCents(need - left));
  let n = 0, freed = 0;
  while (n < remove.length && freed < gap) { freed = remove[n].running; n += 1; }
  return { ready: true, goals: open.length, need, aside, surplus: left, gap, n, freed, still: Math.max(0, rkCents(gap - freed)) };
}
// The same in words. money: how to write an amount. No line when there is nothing to find and nothing to fund.
export function rkCoverWords(C, money) {
  const goals = C.goals === 1 ? 'Your goal with a date needs' : 'Your goals with a date need', asks = C.need > 0 ? `${goals} ${money(C.need)} a month${C.aside > 0 ? ' more than you set aside now' : ''}` : null;
  if (!C.ready) return asks ? `${asks}.` : null;
  if (C.gap === 0) return asks ? `${asks}. Your month has ${money(C.surplus)} left: that covers it.` : null;
  const month = C.surplus < 0 ? `your month is ${money(-C.surplus)} short` : C.surplus > 0 ? `your month has ${money(C.surplus)} left` : 'nothing is left in your month';
  const start = asks ? `${asks} and ${month}, so ${money(C.gap)} a month is still to find.` : `${month[0].toUpperCase()}${month.slice(1)}.`;
  if (!C.n) return `${start} Tag the wants on your Budget to see what could free it.`;
  const from = C.n === 1 ? 'The first one on Remove first frees' : `The first ${C.n} on Remove first free`;
  return C.still === 0 ? `${start} ${from} ${money(C.freed)}: that covers it.`
    : `${start} All of Remove first frees ${money(C.freed)}. The other ${money(C.still)} takes ${asks ? 'a later date, a smaller amount or more coming in' : 'more coming in or a smaller bill'}.`;
}

// Two things worth seeing, said as facts: the priorities nothing on the Budget serves yet, and the wants with no
// priority next to them (not picked yet is all it says).
export function rkFacts({ lines = [], matters = [] } = {}) {
  const loose = lines.filter(l => tgOf(l, 'need') === 'Want' && tgOf(l, 'serves') === null);
  return { empty: tgMatters(matters).filter(w => !lines.some(l => tgSame(tgOf(l, 'serves'), w))), wants: loose.length, wantsAmt: rkSum(loose) };
}
