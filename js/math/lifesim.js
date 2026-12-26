// SPDX-License-Identifier: AGPL-3.0-only
// The life simulator (spec F233): scenario blocks. Pick life events, put them in order, and see the date work becomes
// optional move. Spec F210, an expected inheritance, is one of the blocks: an amount and a rough year, a what-if only.
// Pure, no DOM. No second engine: each block becomes events the year-by-year projection already takes
// (js/math/projection.js, M9P: a cost in one month, a change in spending a month, a change in pay a month), and the
// plan is walked again with them in. Nothing here changes the plan: the blocks are kept apart (settings.lifeSim) and
// no screen but this one counts them. A planner's rule: money that is not certain (an inheritance) is never in the
// base plan, only in a what-if.
// A block: { id, kind, year (years from now, 1 or more), once, monthly, months, dir }. Every number is the person's own
// tap or typed number. A block with no number yet counts nothing and says what it needs: a blank is never a zero.
export const LS_YEARS = [1, 2, 3, 5, 10, 15, 20];
export const LS_MAX = 8; // blocks at once: each one is another full walk of the plan
// once: a one-time amount ('cost' goes out, 'in' comes in). monthly: a change a month ('spend' more going out,
// 'spendLess' less going out, 'pay' more coming in, 'payLess' less coming in, 'either' the person taps which way).
// months: how long the monthly change lasts (null: from then on; a list: picks to tap).
export const LS_KINDS = [
  { id: 'home', label: 'Buy a home', once: ['cost', 'Down payment and closing costs', [20000, 40000, 60000, 100000, 150000]], monthly: ['either', 'Housing costs change by, a month', [250, 500, 1000, 1500]], dirs: ['spend', 'spendLess'], months: null },
  { id: 'car', label: 'A car', once: ['cost', 'Paid up front', [3000, 8000, 15000, 25000, 40000]], monthly: ['spend', 'Payment, insurance and gas, a month', [200, 400, 600, 900]], months: [36, 48, 60, 72] },
  { id: 'kid', label: 'A child', once: ['cost', 'Costs in the first year', [2000, 5000, 10000, 20000]], monthly: ['spend', 'Costs a month', [500, 1000, 1500, 2500]], months: [216], fixed: 216 },
  { id: 'job', label: 'A job change', once: null, monthly: ['either', 'Take-home changes by, a month', [250, 500, 1000, 2000, 3000]], dirs: ['pay', 'payLess'], months: null },
  { id: 'sabbatical', label: 'Time off work', once: ['cost', 'Trips or classes while off', [2000, 5000, 10000, 20000]], monthly: ['payLess', 'Take-home that stops, a month', [2000, 3000, 4000, 5000, 6500, 8000]], months: [3, 6, 12, 24] },
  { id: 'move', label: 'A move', once: ['cost', 'Cost of moving', [1000, 3000, 6000, 10000]], monthly: ['either', 'Spending changes by, a month', [250, 500, 1000, 1500]], dirs: ['spendLess', 'spend'], months: null },
  { id: 'marriage', label: 'A wedding', once: ['cost', 'Your part of the wedding', [5000, 15000, 30000, 50000]], monthly: ['either', 'Spending changes by after, a month', [250, 500, 1000]], dirs: ['spendLess', 'spend'], months: null },
  { id: 'side', label: 'A side hustle', once: ['cost', 'Cost to start', [0, 500, 2000, 5000]], monthly: ['pay', 'It brings in, a month', [200, 500, 1000, 2000]], months: [12, 24, 60] },
  { id: 'inheritance', label: 'An inheritance', once: ['in', 'About how much', [10000, 50000, 100000, 250000, 500000]], monthly: null, months: null,
    note: 'A what-if only. It is never counted in your plan, because it is not certain.' },
];
export const LS_DIR_WORDS = { spend: 'More going out', spendLess: 'Less going out', pay: 'More coming in', payLess: 'Less coming in' };
export const lsKind = id => LS_KINDS.find(k => k.id === id) ?? null;
const has = v => v != null && Number.isFinite(Number(v)) && Number(v) > 0;

// The way a block's monthly change goes: its own when the kind has one, else the person's tap (blank until tapped).
export function lsDir(block) {
  const K = lsKind(block?.kind);
  if (!K?.monthly) return null;
  return K.monthly[0] === 'either' ? (K.dirs.includes(block.dir) ? block.dir : null) : K.monthly[0];
}
// What a block still needs before it counts (words), [] when it is whole.
export function lsNeeds(block) {
  const K = lsKind(block?.kind), out = [];
  if (!K) return ['a kind'];
  if (!has(block.year)) out.push('when');
  const anyOnce = K.once && has(block.once), anyMonthly = K.monthly && has(block.monthly);
  if (!anyOnce && !anyMonthly) out.push('an amount');
  if (anyMonthly && !lsDir(block)) out.push('which way it goes');
  if (anyMonthly && Array.isArray(K.months) && !K.fixed && !has(block.months)) out.push('for how long');
  return out;
}
export const lsWhole = block => lsNeeds(block).length === 0;

// The blocks in the order they happen: by year, then by their place in the list.
export const lsOrdered = blocks => [...(blocks || [])].map((b, i) => ({ b, i })).sort((p, q) => (p.b.year ?? 999) - (q.b.year ?? 999) || p.i - q.i).map(o => o.b);

// Earlier (-1) or Later (+1): this block's own year goes one step along the years offered (1, 2, 3, 5, 10, 15, 20).
// No other block's year changes (Dec 27 2026, tester's N14: it used to trade years with its neighbour, so an event
// the person had not touched moved). lsStep: the year it would go to, or null at the end of the list or with no year yet.
export function lsStep(block, by) {
  if (!has(block?.year)) return null;
  const next = by < 0 ? [...LS_YEARS].reverse().find(y => y < block.year) : LS_YEARS.find(y => y > block.year);
  return next ?? null;
}
export function lsMove(blocks, id, by) {
  const b = (blocks || []).find(x => x.id === id), to = b ? lsStep(b, by) : null;
  return to == null ? blocks : blocks.map(x => (x === b ? { ...b, year: to } : x));
}

// One block as the projection's events. Month at = 12 x years from now (never month 0: that is "a choice from today").
export function lsEvents(block) {
  if (!lsWhole(block)) return [];
  const K = lsKind(block.kind), at = Math.max(1, Math.round(block.year * 12)), out = [], name = K.label;
  if (K.once && has(block.once)) out.push({ at, kind: 'oneOff', value: K.once[0] === 'in' ? -block.once : block.once, name });
  if (K.monthly && has(block.monthly)) {
    const dir = lsDir(block), kind = dir === 'spend' || dir === 'spendLess' ? 'spending' : 'income', value = dir === 'spend' || dir === 'pay' ? block.monthly : -block.monthly;
    const months = K.fixed ?? (Array.isArray(K.months) ? block.months : null);
    out.push({ at, kind, value, name });
    if (months) out.push({ at: at + months, kind, value: -value, name: `${name} ends` });
  }
  return out;
}

// The run. project: the engine (js/math/projection.js project), handed in so this file stays free of it.
// Returns { ready, base (months to work optional with no block), all (with every whole block), moved (all - base;
// null when either is never), each: [{ id, kind, label, year, whole, needs, moved, events }], adds, never: { base, all } }.
// An event's own months (Dec 27 2026, tester's N15): what it adds on top of the events before it, in the order they
// happen: the date with the events up to and including it, less the date with the events before it. So the lines add
// up to the headline (adds: true), whenever every one of those dates is inside the plan's years.
export function lsRun(doc, ref, blocks, { project, now = new Date(), m = null } = {}) {
  const list = lsOrdered(blocks).slice(0, LS_MAX), whole = list.filter(lsWhole);
  const run = bs => project(doc, ref, { now, m, events: bs.flatMap(lsEvents) });
  const P0 = run([]), steps = []; // steps[i]: the plan with the first i + 1 whole blocks in
  for (let i = 0; i < whole.length; i++) steps.push(run(whole.slice(0, i + 1)));
  const PA = steps.at(-1) ?? P0;
  const diff = (a, b) => (a == null || b == null ? null : a - b);
  const each = list.map(b => {
    const K = lsKind(b.kind), ok = lsWhole(b), at = whole.indexOf(b), withIt = ok ? steps[at] : null, before = ok ? (at ? steps[at - 1] : P0) : null;
    return { id: b.id, kind: b.kind, label: K?.label ?? b.kind, year: b.year ?? null, whole: ok, needs: lsNeeds(b), moved: ok ? diff(withIt.fiMonths, before.fiMonths) : null,
      neverWith: ok && withIt.fiMonths == null && before.fiMonths != null, backWith: ok && withIt.fiMonths != null && before.fiMonths == null, events: lsEvents(b) };
  });
  const moved = diff(PA.fiMonths, P0.fiMonths), parts = each.filter(e => e.whole);
  return { ready: P0.needs?.length === 0 || P0.fiMonths != null || P0.years?.length > 0, base: P0.fiMonths, all: PA.fiMonths, baseYm: P0.fiYm, allYm: PA.fiYm, baseAge: P0.fiAge, allAge: PA.fiAge,
    moved, never: { base: P0.fiMonths == null, all: PA.fiMonths == null }, each, count: whole.length,
    adds: parts.length > 0 && moved != null && parts.every(e => e.moved != null) && parts.reduce((t, e) => t + e.moved, 0) === moved };
}

// Months as words: "2 years and 4 months".
export function lsSpan(n) {
  const v = Math.abs(Math.round(n)), y = Math.floor(v / 12), mo = v % 12;
  return [y ? `${y} ${y === 1 ? 'year' : 'years'}` : null, mo || !y ? `${mo} ${mo === 1 ? 'month' : 'months'}` : null].filter(Boolean).join(' and ');
}
const way = n => (n > 0 ? `${lsSpan(n)} later` : n < 0 ? `${lsSpan(n)} sooner` : 'on the same date');
// The words. money: a formatter.
export function lsWords(R, money = v => `$${Math.round(v).toLocaleString('en-US')}`) {
  const lead = !R.count ? 'Pick an event below and give it a year and an amount. The date work becomes optional moves as you go.'
    : R.never.base ? (R.never.all ? 'Work is not optional inside this plan\'s years, with these events or without them.' : 'With these events, work becomes optional inside the plan\'s years. Without them it does not.')
      : R.never.all ? 'With these events, work is not optional inside this plan\'s years.'
        : `With ${R.count === 1 ? 'this event' : `these ${R.count} events`}, work is optional ${way(R.moved)} than without ${R.count === 1 ? 'it' : 'them'}.`;
  const rows = R.each.map(e => ({ ...e, text: !e.whole ? `Needs ${e.needs.join(', ')}` : e.neverWith ? 'With it, work is not optional inside this plan\'s years' : e.backWith ? 'With it, work becomes optional inside the plan\'s years' : e.moved == null ? 'No date to move yet' : e.moved === 0 ? 'Does not move the date' : `${lsSpan(e.moved)} ${e.moved > 0 ? 'later' : 'sooner'}`,
    parts: e.events.map(v => (v.kind === 'oneOff' ? `${money(Math.abs(v.value))} ${v.value < 0 ? 'comes in' : 'goes out'} in year ${Math.round(v.at / 12)}`
      : `${money(Math.abs(v.value))} a month ${v.kind === 'spending' ? (v.value > 0 ? 'more going out' : 'less going out') : (v.value > 0 ? 'more coming in' : 'less coming in')} from ${v.at % 12 ? `month ${v.at}` : `year ${v.at / 12}`}`)) }));
  // On the card, under the headline (N15): how the lines relate to it. Said only when they do add up.
  const sum = R.count > 1 ? (R.adds ? 'Each event\'s line is what it adds on top of the ones before it, so the lines add up to this.' : 'Each event\'s line is what it adds on top of the ones before it.') : null;
  return { lead, sum, rows, math: ['Each event becomes a cost in one month, or a change a month in what goes out or comes in, from the year you picked.',
    'Your whole plan is walked month by month again with the events in, and the first month your investments reach your FI number is read off. In today\'s dollars.',
    'An event\'s own line is what it adds on top of the events before it: the date with the events up to it, less the date with the ones before it. Added in order, the lines come to the total.',
    'So an event\'s line depends on what comes before it. The same event alone, or in another year, can move the date by a different amount.',
    'Nothing here changes your plan. Money that is not certain, like an inheritance, is only ever counted on this card.'] };
}
