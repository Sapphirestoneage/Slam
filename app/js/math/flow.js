// SPDX-License-Identifier: AGPL-3.0-only
// Where the money goes each month, by account: paycheck into the main hub, then out to bills, card payments, everyday
// spending and savings. Also the buffer the hub keeps so nothing bounces: a month of the bills that come out of it.
// The cash ladder (buffer, little e, big e) and the runway: how long cash lasts while more goes out than comes in.
import { DEBT_KINDS, ACCOUNT_KINDS, GONE } from './rules.js?v=0480f93b';
import { val, takeHome, leftOver, minimums, usableCash, littleE, bigE, MONTHS_TO_JOB } from './picture.js?v=0480f93b';
import { money, addDays } from './fmt.js?v=0480f93b';
/** @typedef {import('../types.js').Plan} Plan */

const live = xs => (xs || []).filter(x => !GONE.includes(x.status) && !x.biz);
export const labelOf = x =>
  x.name || [x.inst, ((ACCOUNT_KINDS[x.kind] ?? DEBT_KINDS[x.kind]) || {}).name].filter(Boolean).join(' ');
/** @param {Plan} p */
export const withJob = (p, list, job) => live(p[list]).find(x => x.role === job) ?? null;
/** @param {Plan} p */
export function saveFor(p, bucket) {
  const saves = live(p.accounts).filter(x => x.role === 'save');
  return saves.find(x => x.bucket === bucket) ?? saves[0] ?? live(p.accounts).find(x => x.kind === 'savings') ?? null;
}

/** @param {Plan} p */
export function hubBuffer(p) {
  const hub = withJob(p, 'accounts', 'hub'),
    home = val(p, 'spend_home'),
    bills = val(p, 'spend_bills'),
    m = minimums(p).v;
  if (!hub || [home, bills, m].includes(null)) return { v: null, hub, how: 'Needs a main hub and your spending.' };
  const v = home + bills + m;
  return {
    v,
    hub,
    short: Math.max(0, v - (hub.bal ?? 0)),
    how:
      `${money(home)} home + ${money(bills)} bills + ${money(m)} debt minimums = ${money(v)}: ` +
      `one month of what comes out of ${labelOf(hub)}.`,
  };
}

/** @param {Plan} p */
export function moneyFlow(p) {
  const t = takeHome(p).v,
    left = leftOver(p).v;
  if (t == null || left == null) return null;
  const hub = withJob(p, 'accounts', 'hub'),
    card = withJob(p, 'debts', 'main'),
    spendAcct = withJob(p, 'accounts', 'spend');
  const billsCard = withJob(p, 'debts', 'bills'),
    save = saveFor(p, 'littlee');
  const hubName = hub ? labelOf(hub) : 'your checking';
  const sp = k => val(p, k) ?? 0;
  const outs = [
    { label: 'Home', amt: sp('spend_home'), via: hubName },
    {
      label: 'Bills and subscriptions',
      amt: sp('spend_bills'),
      via: billsCard ? labelOf(billsCard) : hubName,
    },
    { label: 'Debt payments', amt: minimums(p).v ?? 0, via: hubName },
    {
      label: 'Food, getting around, fun',
      amt: sp('spend_food') + sp('spend_move') + sp('spend_fun'),
      via: card ? labelOf(card) : spendAcct ? labelOf(spendAcct) : hubName,
    },
    {
      label: left >= 0 ? 'Left to save' : 'Short each month',
      amt: Math.abs(left),
      via: left >= 0 ? (save ? labelOf(save) : 'savings') : 'from your cash',
    },
  ].filter(o => o.amt > 0);
  return { inflow: t, hub: hubName, outs };
}

// The one cash ladder: usable cash is split once, in order: the hub buffer, little e, then the rest of big e (big e
// counts little e as its first part). Path, safety net and moves all read it, so a dollar is counted once. hold: no
// income and more going out than coming in, so the cash is the runway and little e and the buffer wait.
/** @param {Plan} p */
export function ladder(p) {
  const cash = usableCash(p),
    buf = hubBuffer(p),
    be = bigE(p).v,
    left = leftOver(p).v;
  let rest = cash ?? 0;
  const take = need => {
    const have = Math.min(rest, need);
    rest -= have;
    return { need, have, gap: need - have, done: cash == null ? null : have >= need };
  };
  const buffer = take(buf.v ?? 0),
    littlee = take(littleE(p)),
    top = take(be == null ? 0 : Math.max(0, be - littlee.need)),
    big = littlee.have + top.have;
  return {
    cash,
    hold: !['job', 'gigs', 'self'].includes(p.a?.work) && !(left > 0),
    buffer: { ...buffer, hub: buf.hub, how: buf.how },
    littlee,
    bige: {
      need: be,
      have: big,
      gap: be == null ? null : be - big,
      done: cash == null || be == null ? null : big >= be,
    },
  };
}

// Between jobs: how long the money coming in keeps coming (between_for). Not sure: as long as the cash lasts.
export const MONTHS_FOR = { m1: 1, m3: 3, m6: 6 };
// Months cash lasts: drain a month while income comes in (for `months`), then all of outgo.
const lasts = (cash, drain, outgo, months) =>
  cash <= drain * months ? cash / drain : months + (cash - drain * months) / Math.max(1, outgo);
const mos = n => `${n} ${n === 1 ? 'month' : 'months'}`;

// Not earning: how long cash lasts, with and without what still comes in. Between jobs with an expected start, it
// measures the gap to that job.
/** @param {Plan} p */
export function runway(p, cash, outgo, now = new Date()) {
  const up25 = n => Math.ceil(n / 25) * 25,
    r1 = x => Math.round(x * 10) / 10, // rounded like the cushion everywhere else, so the two never differ
    inc = takeHome(p).v ?? 0,
    drain = Math.max(1, outgo - inc),
    k = (p.a?.work === 'between' && MONTHS_FOR[p.a?.between_for]) || Infinity;
  const last = lasts(cash, drain, outgo, k),
    stops = cash / Math.max(1, outgo);
  const line =
    inc > 0
      ? `With ${money(inc)} ${k < Infinity ? 'coming in for ' + mos(k) : 'still coming in'}, your cash lasts about ` +
        `${r1(last)} months. If that stops, about ${r1(stops)}.`
      : `Your cash lasts about ${r1(last)} months.`;
  // Trimming $200 a month: how many weeks it adds. When the drain is under twice that, trimming all of it stops it.
  const weeks =
    drain <= 400 && k === Infinity
      ? null
      : Math.round((lasts(cash, Math.max(1, drain - 200), outgo - 200, k) - last) * 4.3);
  const trim =
    weeks == null
      ? `Trimming ${money(drain)} a month stops the drain while that keeps coming in.`
      : `Trimming ${money(200)} a month from Fun and Bills adds about ${weeks} ${weeks === 1 ? 'week' : 'weeks'}.`;
  const until = p.a?.work === 'between' ? MONTHS_TO_JOB[p.a?.next_when] : null,
    next = val(p, 'next_pay');
  const afterLine =
    next != null
      ? next - outgo >= 0
        ? ` Once it starts, about ${money(next - outgo)} a month is left over.`
        : ` Even once it starts, ${money(outgo - next)} more goes out than comes in, so the plan trims spending too.`
      : '';
  const base = { last: r1(last), stops: r1(stops), line, id: 'runway', date: addDays(now, 7) };
  if (until) {
    const short = up25(Math.max(0, drain * Math.min(until, k) + outgo * Math.max(0, until - k) - cash));
    return short > 0
      ? {
          ...base,
          until,
          short,
          title: `Find ${money(short)} to bridge to the next job`,
          why:
            `${line} You expect the job in about ${mos(until)}. ${trim} Unemployment, a short gig, or family ` +
            `help can cover the rest.${afterLine}`,
        }
      : {
          ...base,
          until,
          short,
          title: `Your cash covers the gap: about ${r1(last)} months`,
          why: `${line} You expect the next job in about ${mos(until)}, so the gap is covered.${afterLine}`,
        };
  }
  return {
    ...base,
    title: `Stretch your cash: about ${r1(last)} months now`,
    why: `${line} ${trim}${inc > 0 ? '' : " If you haven't, check unemployment benefits too."}${afterLine}`,
  };
}
