// SPDX-License-Identifier: AGPL-3.0-only
// Where you stand: take-home, spending, minimums, left over, net worth, cushion. Every number comes with the words
// that show how it was worked out ("Show the math"). A missing input gives null, never a made-up number.
import { r } from './small.js?v=de841513';
import { RULES, DEBT_KINDS, ACCOUNT_KINDS, PAYS_A_MONTH, GONE, levelPayment } from './rules.js?v=de841513';
import { money, num, pct } from './fmt.js?v=de841513';
import { fill, fillSay, shareSay } from './guess.js?v=de841513';
import { sourceIncome } from './income.js?v=de841513';
// tax.js reads this file too: each uses the other only inside a function, never while loading.
import { setAside } from '../tax/tax.js?v=de841513';
/** @typedef {import('../../types.js').Plan} Plan */

export const SPEND_KEYS = ['spend_home', 'spend_food', 'spend_move', 'spend_bills', 'spend_fun'];
/** @param {Plan} p */
export const val = (p, k) => (p.a && Number.isFinite(p.a[k]) ? p.a[k] : null); // NaN is a blank, never a number

// The lines of one bucket that count in the personal plan (not the business's, not closed or sold).
const inBucket = (p, b) =>
  (p.accounts || []).filter(
    x => !x.biz && !GONE.includes(x.status) && (ACCOUNT_KINDS[x.kind] ?? ACCOUNT_KINDS.otheracct).bucket === b
  );
// Is a list answered? "Done" was tapped, or it holds lines (however their amounts got in).
/** @param {Plan} p @param {'accounts' | 'debts'} list */
export const listed = (p, list) => !!p.a?.[`${list}_done`] || (p[list] ?? []).length > 0;
// What sits in one bucket (cash, retire, invest, home), added up from the accounts list. null until the accounts
// list is answered, and null while a line in the bucket has no amount: a blank is not zero. An empty list is a real 0.
/** @param {Plan} p */
export const bucket = (p, b) => (!listed(p, 'accounts') || blankAccounts(p, [b]).length ? null : soFar(p, b));
// What is counted so far in a bucket ('owed': the debts), blank lines left out. Only ever shown as "at least".
/** @param {Plan} p */
export const soFar = (p, b) => (b === 'owed' ? realDebts(p) : inBucket(p, b)).reduce((s, x) => s + (x.bal ?? 0), 0);

// What is owed in all, and what is invested (retirement and other investments). null while a line has no amount.
/** @param {Plan} p */
export const owed = p => (blankDebts(p).length ? null : soFar(p, 'owed'));
/** @param {Plan} p */
export const invested = p => (b => (b.includes(null) ? null : b[0] + b[1]))([bucket(p, 'retire'), bucket(p, 'invest')]);

// Cash you can reach this week: a locked account (a CD, a frozen account) counts in net worth, not in your cushion.
/** @param {Plan} p */
export const usableCash = p =>
  bucket(p, 'cash') == null
    ? null
    : inBucket(p, 'cash').reduce((s, x) => s + (x.status === 'locked' ? 0 : (x.bal ?? 0)), 0);

// Business lines ("For my business"): out of the personal plan, but what the business is worth counts in net worth.
/** @param {Plan} p */
export function business(p) {
  const has = (p.accounts || []).filter(x => x.biz && !GONE.includes(x.status)),
    owes = (p.debts || []).filter(d => d.biz && (d.bal ?? 0) > 0 && !GONE.includes(d.status));
  const cash = has.reduce((s, x) => s + (x.bal ?? 0), 0),
    owed = owes.reduce((s, d) => s + d.bal, 0);
  return { any: has.length + owes.length > 0, cash, owed, net: cash - owed, accounts: has, debts: owes };
}

// Couples mode: two people, one plan. Partner answers use the same keys with "p_" in front.
/** @param {Plan} p */
export const couple = p => p.a?.couple === 'yes';
// One person's pay a month. pre: '' for you, 'p_' for a partner.
/** @param {Plan} p */
export const payOf = (p, pre) => {
  const work = p.a?.[`${pre}work`],
    src = sourceIncome(p, pre ? 'partner' : 'me'); // every other source: unemployment, gigs, family, school money
  let base;
  if (pre && work === 'between') {
    const v = val(p, 'p_between_in');
    base = v == null ? { v: null } : { v, how: `${money(v)} a month coming in while looking` };
  } else if (work === 'between') {
    // Nothing listed and the list not visited yet: not known. Visited and empty: nothing comes in.
    if (!src.n && !p.a?.sources_done) return { v: null };
    return src.v == null ? { v: null } : { v: src.v, how: `${money(src.v)} a month coming in while looking` };
  } else if (['none', 'caring', 'retired', 'student'].includes(work) && val(p, `${pre}pay_amt`) == null)
    base = { v: 0, how: 'no paycheck right now' };
  else {
    const amt = val(p, `${pre}pay_amt`),
      every = p.a?.[`${pre}pay_every`];
    if (amt == null || !every) return { v: null };
    const k = PAYS_A_MONTH[every] ?? 1;
    const how = k === 1 ? `${money(amt)} a month` : `${money(amt)} a paycheck x ${num(k, 2)} = ${money(amt * k)}`;
    // Nobody takes tax out of this pay: what the tax will be comes off before anything is spent.
    const t = pre ? null : setAside(p);
    base = t
      ? { v: amt * k - t.month, how: `${how}, less ${money(t.month)} to set aside for taxes` }
      : { v: amt * k, how };
  }
  if (base.v == null || src.v == null) return { v: null };
  return src.n ? { v: base.v + src.v, how: `${base.how} + ${src.how} = ${money(base.v + src.v)}` } : base;
};
// Is there pay for work? Not for a student, a carer, someone retired or between jobs with no paycheck entered
// (theirs or a partner's): money from family or school is not pay for an hour of work.
/** @param {Plan} p */
export const hasPay = p =>
  ['', ...(couple(p) ? ['p_'] : [])].some(
    pre =>
      !(
        ['none', 'caring', 'retired', 'student', 'between'].includes(p.a?.[`${pre}work`]) &&
        val(p, `${pre}pay_amt`) == null
      )
  );
// Both people's amount for a key (retire_monthly, match_amt), or just yours.
/** @param {Plan} p */
export const both = (p, k) => (val(p, k) ?? 0) + (couple(p) ? (val(p, `p_${k}`) ?? 0) : 0);

/** @param {Plan} p */
export function takeHome(p) {
  const me = payOf(p, ''),
    them = couple(p) ? payOf(p, 'p_') : { v: 0 };
  // One rough total for all of it: it stays the total until the pay lines pass it (math/core/guess.js).
  const g = fill(val(p, 'in_total'), (me.v ?? 0) + (them.v ?? 0)),
    say = how => (p.a?.adj_say ? `${how} ${p.a.adj_say}.` : how); // a pay that stopped (forecast.js timeOff)
  if (g) return r(g.total + (p.a?.adj_in ?? 0), say(`Your rough total: ${money(g.guess)} a month. ${fillSay(g)}`));
  if (me.v == null || them.v == null) return r(null, 'Needs pay and how often it lands.');
  const v = me.v + them.v,
    all = couple(p) ? `You: ${me.how}. Partner: ${them.how}. Together ${money(v)} a month.` : `${me.how}.`;
  return r(v + (p.a?.adj_in ?? 0), say(all)); // adj_in: a What if, never saved
}

// Little e: $1,000, or the highest deductible if that is smaller (Eli, Nov 3 2026). "No deductibles" keeps $1,000,
// since little e also covers the plumbing-type surprises.
/** @param {Plan} p */
export function littleE(p) {
  const d = val(p, 'deductible');
  return d != null && d > 0 ? Math.min(RULES.littleE, d) : RULES.littleE;
}

// An amount a week (or any pay period) as an amount a month: a week is 52 / 12 of them.
export const perMonth = (v, every) => v * (PAYS_A_MONTH[every] ?? 1);

// Between jobs: the months until the next job is expected to start.
export const MONTHS_TO_JOB = { m1: 1, m3: 3, m6: 6, long: 9 };

/** @param {Plan} p */
export function spending(p) {
  const parts = SPEND_KEYS.map(k => val(p, k));
  // Level 2: costs that come once or twice a year, spread over twelve months.
  const yearly = val(p, 'yearly'),
    y12 = yearly ? Math.round(yearly / 12) : 0;
  // One rough total for all of it: it stays the total until the groups pass it (math/core/guess.js).
  // Money that goes to a parent or relative counts as spending (ticket 18).
  const sup = [].concat(p.a?.dependents ?? []).includes('parent') ? (val(p, 'support_amt') ?? 0) : 0;
  // Giving, once its switch beside the road is on, is money going out too, so the dates move (Eli, Dec 12 2026).
  const give = p.a?.giving_on === 'yes' ? Math.round((val(p, 'giving_year') ?? 0) / 12) : 0;
  const g = fill(
    val(p, 'spend_total'),
    parts.reduce((s, x) => s + (x ?? 0), sup + give)
  );
  if (g) return r(g.total + y12 + (p.a?.adj_out ?? 0), `Your rough total: ${money(g.guess)} a month. ${fillSay(g)}`);
  if (parts.some(x => x == null)) return r(null, 'Needs all five spending groups.');
  const v = parts.reduce((s, x) => s + x, 0) + sup + give + y12 + (p.a?.adj_out ?? 0); // adj_out: a What if, never saved
  return r(
    v,
    `${[...parts, ...(sup ? [sup] : []), ...(give ? [give] : []), ...(y12 ? [y12] : [])].map(money).join(' + ')} = ` +
      `${money(v)} a month` +
      (sup ? ` (${money(sup)} to a parent or relative)` : '') +
      (give ? ` (${money(give)} of giving)` : '') +
      (y12 ? ` (${money(yearly)} a year of once-in-a-while costs / 12)` : '') +
      '.'
  );
}

// A debt's minimum: what the player typed, else a typical one for that kind (a mortgage: 30 years of level payments).
export function minimumOf(d) {
  // A card paid in full each month: that spending is already in the groups
  if (d.status === 'deferred' || d.pif) return 0;
  if (typeof d.min === 'number') return d.min;
  const bal = d.bal ?? 0,
    kind = DEBT_KINDS[d.kind] ?? DEBT_KINDS.other;
  if (bal <= 0) return 0;
  if (d.kind === 'card') return cardMin(bal, rateOf(d));
  if (d.kind === 'mortgage') return levelPayment(bal, rateOf(d));
  return Math.min(bal, Math.max(RULES.cardMinFloor, bal * kind.minPct));
}
// The usual card minimum: 1% of the balance plus a month of interest, at least $25 (never more than the balance).
export const cardMin = (bal, rate) =>
  Math.min(bal, Math.max(RULES.cardMinFloor, bal * RULES.cardMinPct + (bal * rate) / 12));
// No rate typed: the typical one for the kind stands in, and the line says so ("24% assumed").
export const rateAssumed = d => typeof d.rate !== 'number' && !d.promo && !d.pif;
export const rateOf = d => (typeof d.rate === 'number' ? d.rate : (DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).rate);
// A 0% promo: how many months are left, and the rate after it ends (typed, else typical for the kind).
export const afterRate = d => (typeof d.after === 'number' ? d.after : (DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).rate);
export function promoLeft(d, now = new Date()) {
  if (!d.promo || !d.promoEnd) return 0;
  const [y, m] = d.promoEnd.split('-').map(Number);
  return Math.max(0, (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()));
}
export const isHeavy = d =>
  (d.bal ?? 0) > 0 &&
  !d.pif &&
  (!!(DEBT_KINDS[d.kind] ?? {}).heavy || rateOf(d) >= RULES.heavyApr || (!!d.promo && afterRate(d) >= RULES.heavyApr));
const counted = d => !(DEBT_KINDS[d.kind] ?? {}).inSpending;
// A student loan is federal unless the person says it is private, or it sits with a lender that only makes private
// loans. Income-driven plans and forgiveness are for federal loans only.
const PRIVATE_LENDERS = ['Sallie Mae', 'SoFi', 'Earnest'];
export const isFederal = d => d.kind === 'student' && (d.fed ?? !PRIVATE_LENDERS.includes(d.inst));

/** @param {Plan} p */
export const realDebts = p => (p.debts || []).filter(d => (d.bal ?? 0) > 0 && !d.biz && !GONE.includes(d.status));

// bareDebts: no balance typed yet. blankDebts: the plan waits for it (no rough total stands in, math/core/guess.js).
const roughly = (p, k) => typeof p.a?.[k] === 'number',
  bare = d => d.bal == null && !d.pif && !d.biz && !GONE.includes(d.status);
export const bareDebts = p => (p.debts || []).filter(bare);
export const blankDebts = p => (roughly(p, 'owe_total') ? [] : bareDebts(p));
export const needsSay = n => `Needs ${n} ${n === 1 ? 'amount' : 'amounts'}`;
/** An account with no balance typed yet, in the buckets asked for. @param {Plan} p @param {string[] | null} [buckets] */
export const blankAccounts = (p, buckets = null) =>
  (p.accounts || []).filter(x => {
    const b = (ACCOUNT_KINDS[x.kind] ?? ACCOUNT_KINDS.otheracct).bucket,
      under = b === 'cash' && roughly(p, 'have_total');
    return x.bal == null && !x.biz && !GONE.includes(x.status) && !under && (!buckets || buckets.includes(b));
  });

// A business debt the person pays from their own pocket for now ("Who pays it right now?": Me). Its minimum is part
// of the personal month; its balance stays on the business side of net worth.
/** @param {Plan} p */
export const mineToPay = p =>
  (p.debts || []).filter(d => d.biz && d.payer === 'me' && (d.bal ?? 0) > 0 && !d.pif && !GONE.includes(d.status));

/** @param {Plan} p */
export const toPay = p => [...realDebts(p), ...mineToPay(p)]; // every debt you pay: its order and its date

/** @param {Plan} p */
export function minimums(p) {
  const ds = realDebts(p);
  if (blankDebts(p).length) return r(null, `${needsSay(blankDebts(p).length)}: each debt's balance.`);
  // In school with loans paused: no payment is due yet, so none is counted in the month.
  const paused = p.a?.loans_paused === 'yes',
    c = [...ds, ...mineToPay(p)].filter(d => counted(d) && !(paused && d.kind === 'student')),
    v = c.reduce((s, d) => s + minimumOf(d), 0),
    name = d => `${(DEBT_KINDS[d.kind] ?? DEBT_KINDS.other).name}${d.biz ? ' (the business owes it, you pay it)' : ''}`;
  return r(
    v,
    c.length
      ? `${c.map(d => `${money(minimumOf(d))} ${name(d)}`).join(' + ')} = ${money(v)} a month. ${shareSay(p)}`.trim() +
          (paused ? ' Student loans are paused while you are in school.' : '')
      : paused && ds.some(d => d.kind === 'student')
        ? 'Your student loans are paused while you are in school, so no payment is counted yet.'
        : ds.length
          ? 'Your mortgage payment is part of Home spending.'
          : 'No debt payments.'
  );
}

/** @param {Plan} p */
export function leftOver(p) {
  const t = takeHome(p).v,
    s = spending(p).v,
    m = minimums(p).v;
  if ([t, s, m].includes(null))
    return r(null, t != null && s != null ? minimums(p).how : 'Needs pay, spending and debts.');
  const v = t - s - m;
  return r(v, `${money(t)} take-home - ${money(s)} spending - ${money(m)} debt minimums = ${money(v)} a month.`);
}

/** @param {Plan} p */
export function netWorth(p) {
  const cash = bucket(p, 'cash'),
    ret = bucket(p, 'retire'),
    inv = bucket(p, 'invest'),
    home = bucket(p, 'home');
  const blank = blankDebts(p).length + blankAccounts(p).length;
  if (blank) return r(null, `${needsSay(blank)}. A line with no amount is not counted as zero.`);
  if (cash == null) return r(null, 'Needs your accounts.');
  const owe = realDebts(p).reduce((s, d) => s + d.bal, 0),
    biz = business(p);
  const v = cash + ret + inv + home - owe + biz.net;
  return r(
    v,
    `${money(cash)} cash + ${money(ret)} retirement + ${money(inv)} other ` +
      `investments${home ? ` + ${money(home)} home` : ''} - ${money(owe)} ` +
      'owed' +
      (biz.any
        ? ` ${biz.net < 0 ? '-' : '+'} ${money(Math.abs(biz.net))} your business ` +
          `(${money(biz.cash)} in its accounts - ${money(biz.owed)} it owes)`
        : '') +
      ` = ${money(v)}.`
  );
}

// Savings rate: retirement before pay lands + the match + what is left over, out of all you earn after taxes. going:
// the part that goes in today (retirement, the match, what you put away each month, and all the left-over once you tap
// "I am paying extra" on the debt task, p.done.heavy). Until all goes in: "9% going in, 25% is possible".
/** @param {Plan} p */
export function savingsRate(p) {
  const t = takeHome(p).v,
    left = leftOver(p).v,
    pre = both(p, 'retire_monthly'),
    match = both(p, 'match_amt');
  if (t == null || left == null || t + pre <= 0)
    return { ...r(null, 'Needs pay and spending.'), going: null, sure: false, say: pct(null), iff: '' };
  const over = Math.max(0, left),
    heavy = realDebts(p).some(isHeavy),
    iff = `if what is left over ${heavy ? 'goes to your high-interest debt' : 'is saved'}`,
    v = (pre + match + over) / (t + pre + match),
    put = heavy && p.done?.heavy === 'done' ? over : Math.min(over, val(p, 'save_now') ?? 0),
    going = (pre + match + put) / (t + pre + match),
    sure = pct(going) === pct(v),
    how =
      `(${money(pre)} to retirement + ${money(match)} match + ${money(over)} left over) / (${money(t)} take-home + ` +
      `${money(pre)} + ${money(match)}) = ${pct(v)}, ${iff}.`;
  const say = sure ? pct(v) : `${going > 0 ? `${pct(going)} going in, ` : ''}${pct(v)} is possible`;
  return { ...r(v, how), going, sure, say, iff: sure ? '' : iff }; // once all of it goes in, there is no "if"
}

// Level 2: what actually gets saved today (not just what could be), when they told us.
/** @param {Plan} p */
export function savedNow(p) {
  const t = takeHome(p).v,
    sn = val(p, 'save_now'),
    pre = both(p, 'retire_monthly'),
    match = both(p, 'match_amt');
  if (sn == null || t == null || t + pre <= 0) return r(null, 'Needs what you put away each month.');
  const v = (pre + match + sn) / (t + pre + match);
  return r(
    v,
    `(${money(pre)} to retirement + ${money(match)} match + ${money(sn)} you put away) / ` +
      `(${money(t)} take-home + ${money(pre)} + ${money(match)}) = ${(v * 100).toFixed(0)}%.`
  );
}

// Level 2: what is left in a slow month, for income that varies.
/** @param {Plan} p */
export function slowLeft(p) {
  const slow = val(p, 'slow_month'),
    s = spending(p).v,
    m = minimums(p).v;
  return slow == null || s == null
    ? r(null, '')
    : r(slow - s - (m ?? 0), `${money(slow)} in a slow month - ${money(s)} spending - ${money(m ?? 0)} minimums.`);
}

// Months your cash covers spending plus minimums.
/** @param {Plan} p */
export function cushion(p) {
  const cash = usableCash(p),
    s = spending(p).v,
    m = minimums(p).v;
  if ([cash, s, m].includes(null) || s + m <= 0) return r(null, 'Needs cash and spending.');
  const v = cash / (s + m);
  return r(v, `${money(cash)} cash / ${money(s + m)} going out each month = ${num(v)} months.`);
}

// Big e target (Rule of 5): age / 5 months of what goes out each month.
/** @param {Plan} p */
export function bigE(p) {
  const age = val(p, 'age'),
    s = spending(p).v,
    m = minimums(p).v;
  if ([age, s, m].includes(null)) return r(null, 'Needs age and spending.');
  const mo = age / RULES.bigEDivisor,
    v = mo * (s + m);
  return { v, monthsOf: mo, how: `Age ${age} / 5 = ${num(mo)} months x ${money(s + m)} a month = ${money(v)}.` };
}

// Card annual fees on open cards (personal and business), a year.
/** @param {Plan} p */
export function annualFees(p) {
  const cards = (p.debts || []).filter(d => d.kind === 'card' && !GONE.includes(d.status) && (d.fee ?? 0) > 0);
  return { total: cards.reduce((s, d) => s + d.fee, 0), cards };
}

// Credit utilization: how much of your card limits you use. Under 30% is the usual line; under 10% scores best.
/** @param {Plan} p */
export function utilization(p) {
  const cards = (p.debts || []).filter(d => d.kind === 'card' && !GONE.includes(d.status) && (d.limit ?? 0) > 0);
  if (!cards.length || cards.some(d => d.bal == null)) return r(null, 'Needs each card balance and one limit.');
  const bal = cards.reduce((s, d) => s + (d.bal ?? 0), 0),
    lim = cards.reduce((s, d) => s + d.limit, 0),
    v = bal / lim;
  return {
    v,
    cards: cards.length,
    how:
      `${money(bal)} on cards / ${money(lim)} in limits = ${(v * 100).toFixed(0)}% used, ` +
      `across ${cards.length} ${cards.length === 1 ? 'card' : 'cards'}.`,
  };
}

// What your cash earns a year at the rates typed in (APY), and how much sits at under 1%.
/** @param {Plan} p */
export function cashInterest(p) {
  const xs = (p.accounts || []).filter(
    x =>
      !x.biz && !GONE.includes(x.status) && (ACCOUNT_KINDS[x.kind] ?? {}).bucket === 'cash' && typeof x.bal === 'number'
  );
  const earns = list => list.reduce((s, x) => s + x.bal * (x.apy ?? 0), 0),
    year = earns(xs),
    under = xs.filter(x => (x.apy ?? (x.kind === 'hysa' ? 1 : 0)) < 0.01 && x.role !== 'hub'),
    low = under.reduce((s, x) => s + x.bal, 0);
  return {
    v: year,
    low,
    lowRate: low ? earns(under) / low : 0, // what that cash earns now
    how:
      `${xs.map(x => `${money(x.bal)} x ${((x.apy ?? 0) * 100).toFixed(2)}%`).join(' + ') || 'No cash accounts'} ` +
      `= ${money(year)} a year.`,
  };
}
