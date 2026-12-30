// SPDX-License-Identifier: AGPL-3.0-only
// What a thing is worth in dollars, so the order of the work can be seen. Three kinds of thing get a tag:
//   a thing to do    what it brings in or saves (a year, or once), what it protects, or what a year of it grows to
//   a guess          how many dollars ride on it: the guess is tried 25% lower and 25% higher
//   a paper          the dollars that ride on the guesses it makes exact
// A thing with no honest figure gets no tag (null). The tag never changes the order of the road: it sorts only the
// "top by dollars" list of a session and the guesses to firm up. Each tag says how it was worked out ("how"), and one
// that stands on a typical number is marked (est): a guess says it is a guess.
import { RULES } from '../core/rules.js?v=7736e8d6';
import {
  val,
  takeHome,
  leftOver,
  netWorth,
  bucket,
  couple,
  perMonth,
  rateOf,
  afterRate,
  minimumOf,
  promoLeft,
  isHeavy,
  toPay,
  SPEND_KEYS,
} from '../core/picture.js?v=7736e8d6';
import { guesses, setOn } from './sharpen.js?v=7736e8d6';
import { READS, unconfirmed } from '../docs/gather.js?v=7736e8d6';
import { typicalOf } from '../core/rough.js?v=7736e8d6';
import { taxes, setAside } from '../tax/tax.js?v=7736e8d6';
import { sources } from '../core/income.js?v=7736e8d6';
import { restingCash } from '../core/debt.js?v=7736e8d6';
import { returnOf } from '../retire/retire.js?v=7736e8d6';
import { money, pct } from '../core/fmt.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

// How long a quick thing takes, in hours, by its size (math/today/todo.js). Bigger things have no "for each hour".
const HOURS = { m2: 1 / 30, h1: 1, pm: 4 };
const first$ = text => {
  const m = /\$([\d,]+)/.exec(text ?? '');
  return m ? Number(m[1].replace(/,/g, '')) : null;
};
/** @returns {any} */
const tag = (v, per, how, extra = {}) => {
  const about = money(Math.round(v)),
    line = {
      year: `${extra.could ? 'Could be about' : 'About'} ${about} a year`,
      once: `${about}, once`,
      later: `A year of it grows to about ${about} by ${extra.age}`,
      protects: `Protects ${about}`,
    }[per];
  return Math.round(v) >= 1 ? { v: Math.round(v), per, line, how, ...extra } : null;
};
const rate = v => pct(v, Number.isInteger(Math.round(v * 1000) / 10) ? 0 : 1); // 7%, 3.5%

// Your own pay for a year, before tax when the plan knows it: never the partner's, and never another source. The match
// and disability cover are about one job. Pay before tax for two people is split by what each one takes home.
/** @param {Plan} p */
export function ownPay(p) {
  const amt = val(p, 'pay_amt'),
    home = takeHome(p).v ?? 0,
    alone = !couple(p) && !sources(p).length, // one rough total for all of it: yours when nobody else brings any in
    mine = amt != null && p.a?.pay_every ? perMonth(amt, p.a.pay_every) : alone ? home : 0,
    t = taxes(p),
    before = t?.pay ?? val(p, 'gross'),
    work = t ? t.inn.pay / 12 : home; // take-home from work alone
  return before && work > 0 ? before * Math.min(1, (mine - (setAside(p)?.month ?? 0)) / work) : mine * 12;
}
// The match from work. How much of it is missing is a guess until the amount is typed in, and none once it is: the part
// still missing is not known until the full match is. Nothing known yet: a whole common match, said as "could be".
const matchTag = p => {
  const pay = ownPay(p),
    part = p.a?.match === 'partly',
    v = pay * (part ? RULES.missedMatch : RULES.typicalMatch);
  if (part && val(p, 'match_amt') != null) return null;
  const how = part
    ? `People who miss part of their match miss about ${rate(RULES.missedMatch)} of pay on average (Financial Engines, 2015)`
    : `A common match is half of what you put in, up to 6% of pay: ${rate(RULES.typicalMatch)} of pay`;
  return tag(v, 'year', `${how}. ${money(pay)} x ${rate(v / pay)} = ${money(v)}. A guess until you type in yours.`, {
    est: true,
    could: !part,
  });
};

// One thing to do (a move of math/today/moves.js, with or without its size). Gives { v, per, line, how, est?, perHour? } or
// null. per: 'year' (comes back every year), 'once', 'later' (what a year of investing grows to), 'protects'.
/** @param {Plan} p */
export function worthOf(p, m, now = new Date()) {
  const [kind, id] = [m.id.split('-')[0], m.id.split('-').slice(1).join('-')],
    amt = first$(m.title),
    debt = (p.debts ?? []).find(d => d.id === id),
    acct = (p.accounts ?? []).find(x => x.id === id);
  let w = null;
  if (kind === 'heavy' && m.pays !== undefined) {
    const d = toPay(p)
        .filter(isHeavy)
        .sort((a, b) => rateOf(b) - rateOf(a))[0],
      on = d && (/^Put \$/.test(m.title) ? Math.min(amt, d.bal) : d.bal); // only part of it is paid from cash
    if (d) w = tag(on * rateOf(d), 'year', `${money(on)} x ${rate(rateOf(d))}: a year of its interest.`);
  } else if (kind === 'promo' && debt) {
    // What is still on it when the 0% ends at the minimum alone, and how much of that this payment takes off.
    const left = promoLeft(debt, now),
      then = Math.max(0, debt.bal - minimumOf(debt) * left),
      off = m.pays ? Math.min(then, (amt - minimumOf(debt)) * left) : then,
      said = m.pays ? 'less on it when the 0% ends' : 'still on it when the 0% ends';
    w = tag(off * afterRate(debt), 'year', `${money(off)} ${said}, x ${rate(afterRate(debt))}: a year of interest.`);
  } else if (kind === 'fee' && debt) w = tag(debt.fee, 'year', 'The yearly fee of the card.');
  else if (kind === 'mfee' && acct) w = tag(acct.mfee * 12, 'year', `${money(acct.mfee)} a month x 12.`);
  else if (kind === 'bonus' && acct) w = tag(acct.bonus, 'once', 'The sign-up bonus.');
  else if (kind === 'hysa') {
    const c = restingCash(p, now),
      typed = c.own?.apy != null;
    w = tag(
      c.year,
      'year',
      `${money(c.v)} x ${rate(c.rate)} a year${c.drained ? ', on what is still there as the months draw it down' : ''}: ` +
        (typed
          ? 'the rate you typed in, less what the cash earns now.'
          : 'about what a high-yield account pays over a big bank. A guess until you pick the account.'),
      { est: !typed || c.drained }
    );
  } else if (kind === 'freeup' && amt) w = tag(amt * 12, 'year', `${money(amt)} a month short x 12.`);
  else if (kind === 'match') w = matchTag(p);
  else if (kind === 'invest' && amt && !m.needs && (m.date || !m.waits)) {
    // The years it has: from the month it starts to the age work stops.
    const age = val(p, 'age'),
      stop = val(p, 'retire_age') ?? RULES.retireAge,
      wait = m.date ? (m.date.getTime() - now.getTime()) / (365.25 * 864e5) : 0,
      yrs = age == null ? 0 : Math.round(stop - age - wait),
      r = returnOf(p);
    if (yrs > 0)
      w = tag(
        amt * 12 * (1 + r) ** yrs,
        'later',
        `${money(amt * 12)} left for ${yrs} ${yrs === 1 ? 'year' : 'years'} at ${rate(r)} a year after inflation.`,
        { age: stop }
      );
  } else if (['littlee', 'bige', 'buffer', 'slow', 'life'].includes(kind) && amt)
    w = tag(
      amt,
      'protects',
      kind === 'bige' ? 'Your full emergency fund, once it is full.' : 'What this puts in place.'
    );
  else if (kind === 'taxpot' && amt)
    w = tag(amt * 12, 'protects', `${money(amt)} a month x 12, ready for the tax bill.`);
  else if (kind === 'disability') w = tag(ownPay(p), 'protects', 'A year of your pay.');
  else if (kind === 'benef')
    w = tag(bucket(p, 'retire') ?? 0, 'protects', 'What is in your retirement accounts: this decides who gets it.');
  else if (kind === 'will')
    w = tag(
      (netWorth(p).v ?? 0) - (bucket(p, 'retire') ?? 0),
      'protects',
      'What you own less what you owe. Retirement accounts are left out: they go to the person named on them.'
    );
  const hours = HOURS[m.size];
  if (w && hours && ['year', 'once'].includes(w.per)) w.perHour = Math.round(w.v / hours);
  return w;
}

// The things to do that bring in or save money, most dollars first: for the "top by dollars" list of a session.
// Each: the move with its tag in "worth".
/** @param {Plan} p */
export const topByDollars = (p, moves, n = 3, now = new Date()) =>
  moves
    .map(m => ({ ...m, worth: worthOf(p, m, now) }))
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
// Several guesses together. One-time dollars and yearly dollars are added apart, and both are said.
const sum = list => {
  const got = list.filter(Boolean),
    of = per => got.filter(w => w.per === per).reduce((s, w) => s + w.v, 0),
    [once, year] = [of('once'), of('year')];
  if (!got.length) return null;
  const line =
    once && year
      ? `Up to ${money(once)}, plus ${money(year)} a year, rides on it`
      : `Up to ${money(once || year)}${year ? ' a year' : ''} rides on it`;
  return { v: once + year, per: year ? 'year' : 'once', line };
};

// The dollars that ride on one question (by its key), or on one line of a list ("debts:ID" or "accounts:ID"). A
// spending question nobody answered yet is valued at half of its typical amount, for a year, unless one rough total
// already stands in for it.
/** @param {Plan} p */
export function rides(p, key) {
  const gs = guesses(p).filter(g => g.key === key || g.key.startsWith(`${key}:`));
  if (gs.length) return sum(gs.map(g => swing(p, g)));
  const typical = SPEND_KEYS.includes(key) && val(p, 'spend_total') == null ? typicalOf(p, key) : null;
  return typical ? sum([{ v: Math.round(typical * 0.5 * 12), per: 'year' }]) : null;
}
// The key a screen address points at: "q/spend_food?from=call" is spend_food; "q/debts?open=c1" is debts:c1.
export const keyOf = to => {
  const [, k] = /^q\/(\w+)/.exec(to ?? '') ?? [],
    [, open] = /[?&]open=([\w-]+)/.exec(to ?? '') ?? [];
  return k ? (open ? `${k}:${open}` : k) : null;
};

// What to gather, with the dollars that ride on each paper in "tag". What it can move in the plan sets the order
// (score, math/docs/gather.js gatherRanked); papers that move it the same go most dollars first. A paper that barely moves
// the plan (score 0) has no tag: its sentence says a guess is fine.
/** @param {Plan} p */
export function gatherWorth(p, items) {
  const q = unconfirmed(p),
    keys = i => READS[i.id] ?? [i.id.replace('debt:', 'debts:').replace('acct:', 'accounts:')],
    of = i => (i.id === 'match' ? matchTag(p) : sum(keys(i).map(k => rides(q, k))));
  return items
    .map((i, n) => ({ ...i, tag: i.done || i.na || i.score === 0 ? null : of(i), n }))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || (b.tag?.v ?? 0) - (a.tag?.v ?? 0) || a.n - b.n);
}
