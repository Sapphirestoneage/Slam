// SPDX-License-Identifier: AGPL-3.0-only
// Turns data/questions.json and the plan into the list of screens to ask, in order. Pure: no screen code here.
// A question shows when its "if" holds. A question with "each": "debt" becomes one screen per debt.
import { ACCOUNT_KINDS, PAYS_A_MONTH, GONE, NO_RATE } from './math/core/rules.js?v=3ab1b293';
import { SPEND_KEYS } from './math/core/picture.js?v=3ab1b293';
import { REF } from './math/core/ref.js?v=3ab1b293';
import { varies } from './math/core/edges.js?v=3ab1b293';
import { nameIn } from './math/core/flow.js?v=3ab1b293';
import { isRetired } from './math/core/income.js?v=3ab1b293';
import { leftOut, leftOutSay } from './math/core/guess.js?v=3ab1b293';
/** @typedef {import('./types.js').Plan} Plan */

const live = xs => (xs || []).filter(x => !GONE.includes(x.status));
const someone = v => Array.isArray(v) && v.some(x => !['none', 'pet'].includes(x));

// A question's short name for this person: a homeowner's home line does not say "Rent" (shortBy, by the answer askKey).
export const shortOf = (q, p) => q.shortBy?.[p.a?.[q.askKey]] ?? q.short;
// Three passes: the same questions, sorted another way (data.passes): what there is, a rough number for each, then only
// what could change the first things to do. A switch on the plan (p.way), so one answer serves both ways.
export const inPassMode = p => p.way === 'three';
// The debts that charge interest, and the ones of them with no rate yet.
const charges = p => live(p.debts).filter(d => !d.rough && !d.pif && !NO_RATE.includes(d.kind) && (d.bal ?? 1) > 0);
/** @param {Plan} p */
export const noRateYet = p => charges(p).filter(d => !d.promo && typeof d.rate !== 'number');
export function holds(cond, p) {
  if (!cond) return true;
  if (Array.isArray(cond[0])) return cond.every(c => holds(c, p)); // several conditions: all of them hold
  const [key, op, arg] = cond;
  // The list has lines, filled in or not ("lists": either list has).
  if (op === 'lines') return (key === 'lists' ? ['debts', 'accounts'] : [key]).some(k => live(p[k]).length > 0);
  if (op === 'rates') return inPassMode(p) && charges(p).length > 0; // asked in the three passes alone
  if (op === 'kind') return live(p[key]).some(x => x.kind === arg); // the list has a line of this kind
  if (key === 'income' && op === 'varies') return varies(p); // gigs, a business, pay that varies, a source that does
  if (key === 'debts') return (p.debts || []).some(d => (d.bal ?? 1) > 0);
  if (key === 'accounts')
    return (p.accounts || []).some(x => (ACCOUNT_KINDS[x.kind] ?? {}).bucket === arg && (x.bal ?? 0) > 0);
  // Spending is asked as one total, unless the groups under it were already being filled in one by one.
  if (op === 'whole')
    return typeof p.a.spend_total === 'number' || !SPEND_KEYS.slice(1).some(k => typeof p.a[k] === 'number');
  if (op === 'working') return !isRetired(p); // asked of someone who has not stopped work
  if (op === 'leftout') return !!leftOut(p); // a mortgage, and Home spending too small to hold its payment
  if (op === 'skipped') return p.st?.[key] === 'skip' && p.a[key] == null;
  const v = p.a[key];
  if (op === 'told') return v !== undefined && v !== null; // only once it has an answer: never asked on the way in
  if (op === 'in') return arg.includes(v);
  if (op === 'notin') return v !== undefined ? !arg.includes(v) : key.startsWith('p_') ? p.a.couple === 'yes' : true;
  if (op === 'gt') return typeof v === 'number' && v > arg;
  if (op === 'someone') return someone(v);
  if (op === 'has') return [].concat(v ?? []).includes(arg); // a pick-many answer that includes this choice
  if (op === 'without') return ![].concat(v ?? []).includes(arg);
  if (op === 'many') return arg.filter(x => [].concat(v ?? []).includes(x)).length > 1; // two or more of these picked
  return true;
}

// A debt or account's display name: what the player called it, else the institution and kind.
export const itemName = (x, kinds) =>
  x.name || [x.inst, (kinds[x.kind] ?? Object.values(kinds).pop()).name].filter(Boolean).join(' ');
/** @param {Plan} p */
export const debtName = (p, d) => nameIn(p.debts, d);

// The levels after onboarding, in order: 2 (sharpen), 3 (pay and taxes), and so on.
export const laterLevels = data => [...new Set(data.questions.map(q => q.level ?? 1))].filter(l => l > 1).sort();

// Level 1 is onboarding, in order. Level 2 (sharpening) is ordered by what they told us in Level 1: anything tied to
// why they came goes first (in the order they picked their reasons), with follow-up questions kept right after the
// question that opened them.
/** @param {Plan} p */
export function steps(p, data, level = 1) {
  const byId = id => data.questions.find(q => q.id === id),
    early = q => q.early && holds(q.early.if, p),
    asked = id => (byId(id).level ?? 1) === level && holds(byId(id).if, p);
  // A question that lives on a shared screen ("in") is not a screen of its own, unless an answer moved it earlier or
  // the shared screen is not asked (no total to split: the groups are asked one by one, as before).
  // "of": the questions a shared screen holds for this person. With none of them, the screen is not asked.
  const list = data.questions
    .filter(q => (q.level ?? 1) === level && holds(q.if, p) && (!q.in || early(q) || !asked(q.in)))
    .map(q => ({ key: q.id, q, round: q.round, ask: q.askBy?.[p.a[q.askKey]] ?? q.ask }))
    .map(s => (s.q.of ? { ...s, of: s.q.of.map(byId).filter(m => holds(m.if, p)) } : s))
    .filter(s => !s.of || s.of.length);
  if (level === 1) return inPassMode(p) ? inPasses(inRounds(list, data, p), data) : inRounds(list, data, p);
  const why = [].concat(p.a?.why ?? []),
    head = s => list.find(x => x.key === s.q.if?.[0]) ?? s;
  const rank = s => (why.includes(head(s).q.boost) ? why.indexOf(head(s).q.boost) : 50) * 100 + list.indexOf(head(s));
  return list
    .map((s, i) => [rank(s), i, s])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(x => x[2]);
}
// A question can move to an earlier part when an answer makes it matter sooner ("early"): it goes to the end of it, or
// to the front of it ("first").
function inRounds(list, data, p) {
  const at = id => data.rounds.findIndex(r => r.id === id);
  return list
    .map((s, i) => {
      const early = s.q.early && holds(s.q.early.if, p),
        round = early ? s.q.early.round : s.round;
      return { s: early ? { ...s, round } : s, k: [at(round), early ? (s.q.early.first ? -1 : 1) : 0, i] };
    })
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2])
    .map(x => x.s);
}
// In the three passes a question takes its pass as its round, in the order the pass names them (part: the round it has
// otherwise). What no pass names is homework: it stays in its own part, after the plan.
function inPasses(list, data) {
  const at = k => data.passes.findIndex(x => x.ask.includes(k)),
    mine = list.filter(s => at(s.key) >= 0).map(s => ({ ...s, part: s.round, round: data.passes[at(s.key)].id }));
  const rank = s => at(s.key) * 100 + data.passes[at(s.key)].ask.indexOf(s.key);
  return [...mine.sort((a, b) => rank(a) - rank(b)), ...list.filter(s => at(s.key) < 0)];
}
// The parts the questions are in for this person: the passes and then the homework, or the usual rounds.
const roundsOf = (p, data) =>
  inPassMode(p) ? [...data.passes, ...data.rounds.filter(r => r.road === 2 || r.level)] : data.rounds;
// Road 1 ("from your head") is the way in: it ends at the plan. Road 2 ("from your papers") waits behind the plan,
// and its questions still count as open. A round says which road it is on; with no word it is road 1.
export const roadOf = (data, round) => data.rounds.find(r => r.id === round)?.road ?? 1;
/** @param {Plan} p */
export const wayIn = (p, data) => steps(p, data).filter(s => roadOf(data, s.round) === 1);
// One entry for each answer, for the pages that list answers (Profile, the sheet, how sure each number is): a
// shared screen gives one for each of its questions, the split one for each group, the pad pass and the rates none.
/** @param {Plan} p */
export const answers = (p, data, level = 1) =>
  steps(p, data, level).flatMap(s => {
    const qs = s.of ?? s.q.parts?.map(id => data.questions.find(q => q.id === id));
    if (!qs) return ['pad', 'rates'].includes(s.q.type) ? [] : [s];
    return qs.map(q => ({ key: q.id, q, round: s.part ?? s.round, ask: q.askBy?.[p.a[q.askKey]] ?? q.ask }));
  });
export const levelOf = (data, key) => data.questions.find(q => q.id === key)?.level ?? 1;

// The rhythm an amount is typed in. Only a question that shows the week / month switch can start by the week: any
// other amount is a month, as tapped (a gig source of $500 a month is $500, with no unemployment quick picks).
export const perOf = step => (step.q.per && step.q.perStart) || 'month';
// Chips for an amount by the week (unemployment): the question's own, then the most New York pays in a week, read
// from the reference file. These are amounts, not ranges: a tap saves as Close.
export const weekChipsOf = step => [
  ...(step.q.weekChips ?? []),
  [REF.limits.unemploymentWeekNY, 'The most New York pays'],
];

// Chips for an amount question, scaled to a paycheck when asked ("perPay").
export function chipsOf(step, p) {
  const k =
    step.q.scale === 'perPay'
      ? (PAYS_A_MONTH[p.a.pay_every] ?? 1)
      : step.q.scale === 'perPayP'
        ? (PAYS_A_MONTH[p.a.p_pay_every] ?? 1)
        : 1;
  return (step.q.chips || []).map(([v, label, range]) => [k === 1 ? v : Math.round(v / k / 50) * 50, label, range]);
}

// The ranges of an amount screen, from its chips. A range is only how you answer: a tap becomes one number at once,
// its middle, saved as a guess. A chip with a name ("Nothing", "Transit pass") stays a single amount. The last
// range has no top, so it has no middle: it sends the person to the box to type.
const usd = n => `$${Math.round(n).toLocaleString('en-US')}`;
export function bandsOf(chips) {
  const named = chips.filter(c => c[1]).map(([v, label]) => ({ v, label })),
    vs = chips.filter(c => !c[1] && c[0] > 0).map(c => c[0]);
  if (vs.length < 2) return { named: chips.map(([v, label]) => ({ v, label: label || usd(v) })), bands: [] };
  const mid = (lo, hi) => Math.round((lo + hi) / 2 / 5) * 5;
  const bands = [
    { lo: 0, hi: vs[0], mid: mid(0, vs[0]), label: `Under ${usd(vs[0])}` },
    ...vs.slice(1).map((hi, i) => ({ lo: vs[i], hi, mid: mid(vs[i], hi), label: `${usd(vs[i])} to ${usd(hi)}` })),
    { lo: vs.at(-1), hi: null, mid: null, label: `Over ${usd(vs.at(-1))}` },
  ];
  return { named, bands };
}

const told = (p, k) => {
  const v = p.a[k];
  return (v !== undefined && v !== null && !(Array.isArray(v) && !v.length)) || p.st?.[k] === 'skip';
};
const blank = (p, list) => live(p[list]).some(x => !x.rough && typeof x.bal !== 'number');
// A step is answered when it has a value, the player chose its skip, or (a list page) they said they're done.
export function answered(step, p) {
  // A shared screen: when each of its questions is (told, or set aside).
  if (step.of) return step.of.every(m => told(p, m.id));
  if (p.st?.[step.key] === 'skip') return true;
  // The split: when every group has its number.
  if (step.q.parts) return step.q.parts.every(k => typeof p.a[k] === 'number');
  // The number pad pass over the balances: done when the person went on, or when no line waits for one.
  if (step.q.type === 'pad') return p.a.balances_done === true || !(blank(p, 'debts') || blank(p, 'accounts'));
  // A rough total over a list: the lines answer it once each has its balance.
  if (step.q.covers && live(p[step.q.covers]).length && !blank(p, step.q.covers)) return true;
  // The amounts visit of a list: done when the person went on, or when no line is waiting for a balance.
  if (step.q.fill)
    return p.a[`${step.key}_done`] === true || !live(p[step.q.list]).some(x => typeof x.bal !== 'number');
  if (step.q.type === 'ledger') return p.a[`${step.q.list}_done`] === true;
  if (step.q.type === 'sources') return p.a.sources_done === true;
  if (step.q.type === 'rates') return p.a.rates_done === true || !noRateYet(p).length;
  const v = p.a[step.key];
  return v !== undefined && v !== null && !(Array.isArray(v) && !v.length);
}

// The amounts set aside with "Skip for now" that nothing answers yet. A part that a rough total stands in for is not
// one of them: the total answers it.
/** @param {Plan} p */
export function skipped(p, data) {
  const covered = data.questions.filter(q => q.skips && p.a[q.id] != null).flatMap(q => q.skips);
  const bare = { ...p, st: {} }, // the plan without its "skip" marks: is the question answered some other way?
    aside = k => p.st?.[k] === 'skip' && p.a[k] == null && !covered.includes(k);
  return steps(p, data).filter(s => !answered(s, bare) && (s.of ? s.of.some(m => aside(m.id)) : aside(s.key)));
}

// What is still to answer on the way in, by area, for someone who jumped ahead: questions with no answer yet (open)
// and amounts set aside with "Skip for now" (skipped). A part that a rough total stands in for is not counted: the
// total answers it. "to" is the first of them, the question a tap on the area opens.
/** @param {Plan} p */
export function stillOpen(p, data) {
  const list = steps(p, data),
    aside = skipped(p, data).map(s => s.key),
    set = s => aside.includes(s.key);
  const areas = roundsOf(p, data)
    .filter(r => !r.level)
    .map(r => {
      const mine = list.filter(s => s.round === r.id),
        open = mine.filter(s => !answered(s, p)),
        skipped = mine.filter(set);
      return {
        id: r.id,
        title: r.short ?? r.title,
        open: open.length,
        skipped: skipped.length,
        to: (open[0] ?? skipped[0])?.key ?? null,
      };
    })
    .filter(r => r.to);
  const sum = k => areas.reduce((n, r) => n + r[k], 0);
  return { areas, open: sum('open'), skipped: sum('skipped'), next: nextOpen(p, data)?.key ?? null };
}

/** @param {Plan} p */
export function nextOpen(p, data, afterKey = null) {
  // Until the plan has been shown, the way in is road 1 alone. After it, every open question is next in turn.
  const list = p.revealed ? steps(p, data) : wayIn(p, data);
  const from = afterKey ? list.findIndex(s => s.key === afterKey) + 1 : 0;
  return list.slice(from).find(s => !answered(s, p)) ?? list.slice(0, from).find(s => !answered(s, p)) ?? null;
}

/** @param {Plan} p */
export function progress(p, data, key) {
  const rounds = roundsOf(p, data),
    all = steps(p, data, levelOf(data, key)),
    step = all.find(s => s.key === key),
    // What is left counts the road this question is on: the way in does not count the papers.
    list = all.filter(s => roadOf(data, s.round) === roadOf(data, step?.round));
  const r = rounds.findIndex(x => x.id === step?.round);
  const inRound = list.filter(s => s.round === step?.round);
  return {
    round: rounds[r],
    roundNo: r + 1,
    rounds: rounds.length,
    at: inRound.indexOf(step) + 1,
    of: inRound.length,
    left: list.filter(s => !answered(s, p)).length,
    total: list.length,
  };
}
// "About N left" never goes up. When an answer adds questions the count holds where it was, and `added` says how
// many came, once. last: what the question before showed ({ left, total, added, key }), or null on the first one.
// The same question drawn again (a reload, a window resized: same key, same total) shows just what it showed.
export const leftShown = (last, pr, key) =>
  last && key != null && last.key === key && last.total === pr.total
    ? { total: pr.total, left: last.left, added: last.added ?? 0, key }
    : {
        total: pr.total,
        left: last ? Math.min(last.left, pr.left) : pr.left,
        added: last ? Math.max(0, pr.total - last.total) : 0,
        key,
      };

// The round bubbles: one per round, filled by how much of it is answered. Tapping one opens its first question.
// Every part is there from the first question to the last. One with nothing to ask this person is empty until it is
// passed, then full.
/** @param {Plan} p */
export function roundMap(p, data, key) {
  if (levelOf(data, key) !== 1) return [];
  const list = steps(p, data),
    here = list.find(s => s.key === key)?.round,
    rounds = roundsOf(p, data),
    at = rounds.findIndex(r => r.id === here);
  return rounds
    .filter(r => !r.level && (r.road ?? 1) === roadOf(data, here))
    .map((r, i) => {
      const mine = list.filter(s => s.round === r.id),
        got = mine.filter(s => answered(s, p)).length;
      return {
        id: r.id,
        no: i + 1,
        title: r.title,
        short: r.short ?? r.title,
        first: mine[0]?.key ?? null,
        of: mine.length,
        got,
        fill: mine.length ? got / mine.length : rounds.indexOf(r) < at ? 1 : 0,
        here: r.id === here,
      };
    });
}

// Why a question is showing: the earlier answer that opened it ("Because you picked: Between jobs").
export function because(step, p, data) {
  const [key, op] = step.q.if ?? [];
  if (op === 'leftout') return leftOutSay(p);
  if (!['in', 'someone'].includes(op) || key === 'debts' || key === 'accounts') return null;
  const src = data.questions.find(q => q.id === key),
    picked = [].concat(p.a?.[key] ?? []);
  const names = picked.map(v => src?.options?.find(o => o[0] === v)?.[1]).filter(Boolean);
  return names.length ? `Because you picked: ${names.join(', ')}` : null;
}

// The sub-tabs: one per question in the current round, answered or not, the current one marked.
/** @param {Plan} p */
export function subMap(p, data, key) {
  const list = steps(p, data, levelOf(data, key)),
    here = list.find(s => s.key === key);
  return list
    .filter(s => s.round === here?.round)
    .map((s, i) => ({ key: s.key, no: i + 1, ask: s.ask, done: answered(s, p), here: s.key === key }));
}
