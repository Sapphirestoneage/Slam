// SPDX-License-Identifier: AGPL-3.0-only
// What a thing is worth in dollars, so the order of the work can be seen. Three kinds of thing get a tag:
//   a thing to do    what it brings in or saves (a year, or once), what it protects, or what a year of it grows to
//   a guess          how many dollars ride on it: the guess is tried 25% lower and 25% higher
//   a paper          the dollars that ride on the guesses it makes exact
// A thing with no honest figure gets no tag (null). The tag never changes the order of the road: it sorts only the
// "top by dollars" list of a session and the guesses to firm up.
import { RULES, GONE } from './rules.js?v=424aa903';
import {
  val,
  takeHome,
  leftOver,
  netWorth,
  rateOf,
  afterRate,
  isHeavy,
  toPay,
  SPEND_KEYS,
} from './picture.js?v=424aa903';
import { guesses, setOn } from './sharpen.js?v=424aa903';
import { typicalOf } from './rough.js?v=424aa903';
import { taxes } from './tax.js?v=424aa903';
import { money } from './fmt.js?v=424aa903';
/** @typedef {import('../types.js').Plan} Plan */

// How long a quick thing takes, in hours, by its size (math/todo.js). Bigger things have no "for each hour".
const HOURS = { m2: 1 / 30, h1: 1, pm: 4 };
const first$ = text => {
  const m = /\$([\d,]+)/.exec(text ?? '');
  return m ? Number(m[1].replace(/,/g, '')) : null;
};
const live = list => (list ?? []).filter(x => !GONE.includes(x.status));
/** @returns {any} */
const tag = (v, per, how, extra = {}) => {
  const about = money(Math.round(v));
  const line =
    per === 'year'
      ? `About ${about} a year`
      : per === 'once'
        ? `${about}, once`
        : per === 'later'
          ? `A year of it grows to about ${about} by ${extra.age}`
          : `Protects ${about}`;
  return v > 0 ? { v: Math.round(v), per, line, how, ...extra } : null;
};

// One thing to do (a move of math/moves.js, with or without its size). Gives { v, per, line, how, perHour? } or
// null. per: 'year' (comes back every year), 'once', 'later' (what a year of investing grows to), 'protects'.
/** @param {Plan} p */
export function worthOf(p, m) {
  const [kind, id] = [m.id.split('-')[0], m.id.split('-').slice(1).join('-')],
    amt = first$(m.title),
    year = taxes(p)?.gross ?? (takeHome(p).v ?? 0) * 12,
    debt = (p.debts ?? []).find(d => d.id === id),
    acct = (p.accounts ?? []).find(x => x.id === id);
  let w = null;
  if (kind === 'heavy' && m.pays !== undefined) {
    const d = toPay(p)
      .filter(isHeavy)
      .sort((a, b) => rateOf(b) - rateOf(a))[0];
    if (d) w = tag(d.bal * rateOf(d), 'year', `${money(d.bal)} x ${Math.round(rateOf(d) * 100)}% interest a year.`);
  } else if (kind === 'promo' && debt)
    w = tag(debt.bal * afterRate(debt), 'year', `${money(debt.bal)} at the rate after the 0% ends, for a year.`);
  else if (kind === 'fee' && debt) w = tag(debt.fee, 'year', 'The yearly fee of the card.');
  else if (kind === 'mfee' && acct) w = tag(acct.mfee * 12, 'year', `${money(acct.mfee)} a month x 12.`);
  else if (kind === 'bonus' && acct) w = tag(acct.bonus, 'once', 'The sign-up bonus.');
  else if (kind === 'hysa' && amt)
    w = tag(amt * RULES.hysaApy, 'year', `${money(amt)} x ${RULES.hysaApy * 100}% a year in high-yield savings.`);
  else if (kind === 'freeup' && amt) w = tag(amt * 12, 'year', `${money(amt)} a month short x 12.`);
  else if (kind === 'match' && year > 0) {
    const has = val(p, 'match_amt');
    w =
      has != null && p.a?.match === 'partly'
        ? null // the part still missing is not known until the full match is: no made-up figure
        : tag(
            year * RULES.typicalMatch,
            'year',
            `A common match is 3% of pay: ${money(year)} x 3%. Yours may differ.`,
            {
              est: true,
            }
          );
  } else if (kind === 'invest' && amt) {
    const age = val(p, 'age'),
      stop = val(p, 'retire_age') ?? RULES.retireAge,
      yrs = age != null ? Math.max(0, stop - age) : null;
    if (yrs != null)
      w = tag(
        amt * 12 * (1 + RULES.realReturn) ** yrs,
        'later',
        `${money(amt * 12)} left for ${yrs} years at ${RULES.realReturn * 100}% a year after inflation.`,
        { age: stop }
      );
  } else if (['littlee', 'bige', 'buffer', 'slow', 'life'].includes(kind) && amt)
    w = tag(amt, 'protects', 'The amount this puts in place.');
  else if (kind === 'taxpot' && amt)
    w = tag(amt * 12, 'protects', `${money(amt)} a month x 12, ready for the tax bill.`);
  else if (kind === 'disability' && year > 0) w = tag(year, 'protects', 'A year of your pay.');
  else if (['will', 'benef', 'proxy'].includes(kind)) {
    const nw = netWorth(p).v;
    if (nw > 0) w = tag(nw, 'protects', 'Your net worth: this decides where it goes.');
  }
  if (!w) return null;
  const hours = HOURS[m.size];
  if (hours && (w.per === 'year' || w.per === 'once')) w.perHour = Math.round(w.v / hours);
  return w;
}

// The things to do that bring in or save money, most dollars first: for the "top by dollars" list of a session.
// Each: the move with its tag in "worth".
/** @param {Plan} p */
export const topByDollars = (p, moves, n = 3) =>
  moves
    .map(m => ({ ...m, worth: worthOf(p, m) }))
    .filter(m => m.worth && (m.worth.per === 'year' || m.worth.per === 'once'))
    .sort((a, b) => b.worth.v - a.worth.v)
    .slice(0, n);

// How many dollars ride on one guess (a line of sharpen.js guesses). A year of what is left over when the guess
// moves that; the interest when it is a rate; else the amount itself.
/** @param {Plan} p */
export function swing(p, g) {
  const left = leftOver(p).v,
    nw = netWorth(p).v;
  let year = 0,
    once = 0;
  for (const f of [0.75, 1.25]) {
    const q = structuredClone(p);
    setOn(q, g, f);
    const l = leftOver(q).v,
      n = netWorth(q).v;
    if (left != null && l != null) year = Math.max(year, Math.abs(l - left) * 12);
    if (nw != null && n != null) once = Math.max(once, Math.abs(n - nw));
  }
  if (g.field === 'rate') year = Math.max(year, (g.item.bal ?? 0) * rateOf(g.item) * 0.25);
  const [v, per] = g.field === 'bal' && once >= 1 ? [once, 'once'] : year >= 1 ? [year, 'year'] : [once, 'once'];
  return v >= 1
    ? { v: Math.round(v), per, line: `Up to ${money(Math.round(v))}${per === 'year' ? ' a year' : ''} rides on it` }
    : null;
}
const sum = list => {
  const got = list.filter(Boolean);
  if (!got.length) return null;
  const v = got.reduce((s, w) => s + w.v, 0),
    per = got.every(w => w.per === 'once') ? 'once' : 'year';
  return { v, per, line: `Up to ${money(v)}${per === 'year' ? ' a year' : ''} rides on it` };
};

// The dollars that ride on one question (by its key), or on one line of a list ("debts:ID" or "accounts:ID"). A
// spending question nobody answered yet is valued at half of its typical amount, for a year.
/** @param {Plan} p */
export function rides(p, key) {
  const gs = guesses(p).filter(g => g.key === key || g.key.startsWith(`${key}:`));
  if (gs.length) return sum(gs.map(g => swing(p, g)));
  const typical = SPEND_KEYS.includes(key) ? typicalOf(p, key) : null;
  return typical ? sum([{ v: Math.round(typical * 0.5 * 12), per: 'year' }]) : null;
}
// The key a screen address points at: "q/spend_food?from=call" is spend_food; "q/debts?open=c1" is debts:c1.
export const keyOf = to => {
  const [, k] = /^q\/(\w+)/.exec(to ?? '') ?? [],
    [, open] = /[?&]open=([\w-]+)/.exec(to ?? '') ?? [];
  return k ? (open ? `${k}:${open}` : k) : null;
};

// What to gather, with the dollars that ride on each paper in "tag". What it can move in the plan sets the order
// (score, math/gather.js gatherRanked); papers that move it the same go most dollars first.
/** @param {Plan} p */
export function gatherWorth(p, items) {
  const of = i =>
    i.id === 'bank'
      ? sum(SPEND_KEYS.map(k => rides(p, k)))
      : i.id === 'match'
        ? worthOf(p, { id: 'match', title: '' })
        : i.id.endsWith('stub')
          ? rides(p, i.id.replace('stub', 'pay_amt'))
          : rides(p, i.id.replace('debt:', 'debts:').replace('acct:', 'accounts:'));
  return live(items)
    .map((i, n) => ({ ...i, tag: i.done || i.na ? null : of(i), n }))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || (b.tag?.v ?? 0) - (a.tag?.v ?? 0) || a.n - b.n);
}
