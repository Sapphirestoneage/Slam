// SPDX-License-Identifier: AGPL-3.0-only
// The life simulator (spec F233): life events. Pick events, put them in order, and see how the age work can be optional
// moves, in whole years. Spec F210, an expected inheritance, is one of them: an amount and a rough year, a what-if only.
// Pure, no DOM. No second engine: each event becomes scenario blocks of the lifetime engine (js/math/lifetime.js: a
// start age, an end age, what goes out or comes in a year, and money once), and the plan is run again with them in.
// Nothing here changes the plan: the events are kept apart (settings.lifeSim) and no screen but this one counts them.
// A planner's rule: money that is not certain (an inheritance) is never in the base plan, only in a what-if.
// A block: { id, kind, year (years from now, 1 or more), once, monthly, months, dir }. Every number is the person's own
// tap or typed number. A block with no number yet counts nothing and says what it needs: a blank is never a zero.
import { lifetime } from './lifetime.js';
import { lcOutcome, lcYears, lcBasis, lcEases, lcUntil, LC_UNTIL, LC_MARKET } from './lifechange.js';
export const LS_YEARS = [1, 2, 3, 5, 10, 15, 20];
export const LS_MAX = 8; // events at once: each one is another run of the plan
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

// One event as the engine's blocks. age: the person's age today; an event "in 3 years" starts in the plan year they
// are age + 3. A change a month is a year's worth in each whole year, and what is left over in the last one (6 months
// off is one year with 6 months of it). A change in what goes out counts in every year. A change in pay counts only
// while the person works (when: 'work'), in take-home dollars. For someone retired there is no pay to lose, and money
// they start to bring in counts as it comes (when: 'free').
const FOR_LIFE = 130;
export function lsBlocks(event, age, { retired = false } = {}) {
  if (!lsWhole(event)) return [];
  const K = lsKind(event.kind), from = age + Math.max(1, Math.round(event.year)), out = [], base = { id: event.id ?? null, name: K.label };
  if (K.once && has(event.once)) out.push({ ...base, fromAge: from, toAge: from, once: K.once[0] === 'in' ? -event.once : event.once });
  if (!K.monthly || !has(event.monthly)) return out;
  const dir = lsDir(event), spend = dir === 'spend' || dir === 'spendLess', up = dir === 'spend' || dir === 'pay';
  if (retired && dir === 'payLess') return out;
  const part = (a, b, months) => ({ ...base, fromAge: a, toAge: b, [spend ? 'spending' : 'income']: (up ? 1 : -1) * event.monthly * months, ...(spend ? {} : { when: retired ? 'free' : 'work' }) });
  const months = K.fixed ?? (Array.isArray(K.months) ? event.months : null);
  if (!months) return [...out, part(from, FOR_LIFE, 12)];
  const whole = Math.floor(months / 12), rest = months % 12;
  if (whole) out.push(part(from, from + whole - 1, 12));
  if (rest) out.push(part(from + whole, from + whole, rest));
  return out;
}

// The run. x: the plan's own input (js/lifetime/inputs.js planInputOf). Each event's own share is what it adds on top
// of the ones before it, in the order they happen, so the shares add up to the headline. When the plan with some of
// them has no stopping age (a cost no age can carry, until the inheritance after it), those events have no share of
// their own: they are read together, one line for the group (groups), and the lines still add up.
// Returns { retired, base, all (each: age, short, last), count, moved (all less base, in years: a stopping age that is
// later, or, retired, money that lasts longer; null when either has none), each: [{ id, label, whole, needs, moved,
// group, blocks }], groups: [{ labels, moved }], adds }.
export function lsRun(x, ref, events, { retired = false } = {}) {
  const list = lsOrdered(events).slice(0, LS_MAX), whole = list.filter(lsWhole), blocksOf = e => lsBlocks(e, x.age, { retired });
  const run = es => lcOutcome({ ...x, blocks: [...(x.blocks || []), ...es.flatMap(blocksOf)] }, ref, { retired });
  const steps = [run([])]; for (let i = 0; i < whole.length; i++) steps.push(run(whole.slice(0, i + 1)));
  const at = o => (retired ? o.short ?? o.last + 1 : o.age), F = steps.map(at), base = steps[0], all = steps.at(-1);
  const share = whole.map(() => null), groupOf = whole.map(() => null), groups = [];
  for (let i = 1, j = F[0] == null ? null : 0; i < F.length; i++) {
    if (F[i] == null) continue;
    if (j === i - 1) share[i - 1] = F[i] - F[j];
    else if (j != null) { const n = groups.length; for (let q = j; q < i; q++) groupOf[q] = n; groups.push({ labels: whole.slice(j, i).map(e => lsKind(e.kind).label), moved: F[i] - F[j] }); }
    j = i;
  }
  // When the whole years do not move, the dollars still do: what is left at the plan's last year, the stopping age (retired:
  // today) kept the same, with the events so far less without the last one. Null when the money runs short either way.
  const endOf = es => { const run = lifetime({ ...x, retireAge: retired ? x.age : base.age, blocks: [...(x.blocks || []), ...es.flatMap(blocksOf)] }, ref); return run.ok ? run.end : null; };
  const leftOf = n => { const a = endOf(whole.slice(0, n)), b = endOf(whole.slice(0, n + 1)); return a == null || b == null ? null : b - a; };
  const each = list.map(e => {
    const n = whole.indexOf(e), ok = n >= 0, blocks = blocksOf(e);
    return { id: e.id, kind: e.kind, label: lsKind(e.kind)?.label ?? e.kind, year: e.year ?? null, whole: ok, needs: lsNeeds(e), event: e, blocks, moved: ok ? share[n] : null, group: ok ? groupOf[n] : null, left: ok && share[n] === 0 && base.age != null && blocks.length ? leftOf(n) : null,
      neverWith: ok && F[n + 1] == null && F[n] != null, backWith: ok && F[n + 1] != null && F[n] == null,
      afterWork: ok && !retired && F[n] != null && blocks.length > 0 && blocks.every(b => b.when === 'work' && b.fromAge >= F[n]), noPay: ok && retired && blocks.length === 0 };
  });
  const moved = F[0] == null || F.at(-1) == null ? null : F.at(-1) - F[0];
  return { retired, base, all, today: x.age, eases: lcEases(x), until: lcUntil(x).text, count: whole.length, moved, each, groups, adds: moved != null && share.reduce((t, v) => t + (v ?? 0), 0) + groups.reduce((t, g) => t + g.moved, 0) === moved };
}

const near = v => Math.round(v / 1000) * 1000;
// The words. money: a formatter.
// top: the FI date at the top of Goals (lcBasis), or null.
export function lsWords(R, money = v => `$${Math.round(v).toLocaleString('en-US')}`, { top = null } = {}) {
  const it = R.count === 1 ? 'it' : 'them', these = R.count === 1 ? 'this event' : `these ${R.count} events`, last = R.base.last;
  const moves = n => (R.retired ? (n ? `${lcYears(n)} ${n > 0 ? 'longer' : 'shorter'}` : 'No change in whole years') : n ? `${lcYears(n)} ${n > 0 ? 'later' : 'sooner'}` : 'No change in whole years');
  const big = t => t.charAt(0).toUpperCase() + t.slice(1);
  const lead = () => {
    if (!R.count) return R.retired ? 'Pick an event below and give it a year and an amount. You will see how long your money lasts with it.' : 'Pick an event below and give it a year and an amount. The age work can be optional moves as you go.';
    if (R.retired) {
      const a = R.all.short, b = R.base.short;
      if (a == null) return b == null ? `With ${these}, your money still lasts to ${last}.` : `With ${these}, your money lasts to ${last}. Without ${it}, it runs short at ${b}.`;
      if (b == null) return `With ${these}, your money runs short at ${a}. Without ${it}, it lasts to ${last}.`;
      return a === b ? `With ${these}, your money runs short at ${a}, the same year as without ${it}.` : `With ${these}, your money runs short at ${a}, ${lcYears(R.moved)} ${R.moved > 0 ? 'later' : 'sooner'} than without ${it}.`;
    }
    if (R.base.age == null) return R.all.age == null ? `No stopping age up to ${LC_UNTIL} makes the money last to ${last}, with ${these} or without ${it}.` : `With ${these}, work can be optional at ${R.all.age} ${LC_MARKET}. Without ${it}, no stopping age up to ${LC_UNTIL} makes the money last to ${last}.`;
    if (R.all.age == null) return `With ${these}, no stopping age up to ${LC_UNTIL} makes the money last to ${last}. Without ${it}, work can be optional at ${R.base.age} ${LC_MARKET}.`;
    if (!R.moved) return R.all.age === R.today ? `With ${these}, work can still be optional today.` : `With ${these}, work can still be optional at ${R.all.age} ${LC_MARKET}: no change in whole years.`;
    return `With ${these}, work can be optional at ${R.all.age} ${LC_MARKET}, ${lcYears(R.moved)} ${R.moved > 0 ? 'later' : 'sooner'} than without ${it}.`;
  };
  const leftWords = e => (e.left == null || near(e.left) === 0 ? '' : `. About ${money(Math.abs(near(e.left)))} ${e.left > 0 ? 'more' : 'less'} would be left at ${last}`);
  const text = e => (!e.whole ? `Needs ${e.needs.join(', ')}` : e.group != null ? 'Read together with the others below' : e.neverWith ? `With it, no stopping age up to ${LC_UNTIL} works` : e.backWith ? 'With it, work can be optional again'
    : e.noPay ? 'There is no pay to lose, so it changes nothing' : e.afterWork ? 'It starts after work can stop, so it changes nothing' : e.moved == null ? 'Still no stopping age that works' : big(moves(e.moved)) + leftWords(e));
  const partsOf = e => { const K = lsKind(e.kind), v = e.event, out = []; if (!e.whole) return out;
    if (K.once && has(v.once)) out.push(`${money(v.once)} ${K.once[0] === 'in' ? 'comes in' : 'goes out'} in year ${v.year}`);
    if (K.monthly && has(v.monthly)) { const months = K.fixed ?? (Array.isArray(K.months) ? v.months : null); out.push(`${money(v.monthly)} a month ${LS_DIR_WORDS[lsDir(v)].toLowerCase()} from year ${v.year}${months ? `, for ${months % 12 ? `${months} months` : months === 12 ? 'a year' : `${months / 12} years`}` : ' on'}`); }
    return out; };
  const ages = o => (R.retired ? (o.short == null ? `it lasts to ${o.last}` : `it runs short at ${o.short}`) : o.age == null ? `no stopping age up to ${LC_UNTIL} works` : `work can stop at ${o.age}`);
  return { lead: lead(), sum: R.count > 1 ? `Each event's line is what it adds on top of the ones before it.${R.adds ? ' Added up, they come to this.' : ''}` : null,
    // A plan that lasts covers its last year too, so 90 less 74 reads one year short of the 17 that are lost.
    years: R.retired && R.count && R.moved && (R.base.short == null || R.all.short == null) ? `Money that lasts to ${last} covers the year at ${last} too, and that year is counted here.` : null,
    groups: R.groups.map(g => `${g.labels.join(' and ')} together: ${moves(g.moved).toLowerCase()}. Partway through them no stopping age up to ${LC_UNTIL} works, so they have no share of their own.`),
    rows: R.each.map(e => ({ ...e, text: text(e), parts: partsOf(e) })), basis: lcBasis(last, { retired: R.retired, eases: R.eases, top, until: R.until }),
    math: [`${R.retired ? 'How long your money lasts' : 'The first age at which work can stop and the money lasts'} is worked out one year at a time from today, ${LC_MARKET}, without the events and with them. In today's dollars.`,
      `Without them: ${ages(R.base)}.${R.count ? ` With them: ${ages(R.all)}.` : ''}`,
      'An event\'s own line is what it adds on top of the events before it, in the order they happen. The same event alone, or in another year, can move the age by a different amount. A change under a whole year shows as no change.',
      'A change a month counts as a year\'s worth in each year, and part of a year as that many months of it. What goes out counts for as long as you picked, after work stops too. A change in pay is take-home money and counts only while you work. While you are off work, saving from your paycheck is counted as going on.',
      'Money that comes in once is counted as already taxed and is invested. Nothing here changes your plan. Money that is not certain, like an inheritance, is only ever counted on this card.'] };
}
