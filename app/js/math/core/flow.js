// SPDX-License-Identifier: AGPL-3.0-only
// Where the money goes each month, by account: paycheck into the main hub, then out to bills, card payments, everyday
// spending and savings. Also the buffer the hub keeps so nothing bounces: a month of the bills that come out of it.
// The cash ladder (buffer, little e, big e) and the runway: how long cash lasts while more goes out than comes in.
import { DEBT_KINDS, ACCOUNT_KINDS, GONE, RULES } from './rules.js?v=fdb502f6';
import {
  spending,
  SPEND_KEYS,
  val,
  takeHome,
  leftOver,
  minimums,
  usableCash,
  littleE,
  bigE,
  bucket,
  blankAccounts,
  MONTHS_TO_JOB,
} from './picture.js?v=fdb502f6';
import { MONTHS_FOR, stops as sourceStops, isRetired, blankSources } from './income.js?v=fdb502f6';
import { money, addDays } from './fmt.js?v=fdb502f6';
/** @typedef {import('../../types.js').Plan} Plan */

const live = xs => (xs || []).filter(x => !GONE.includes(x.status) && !x.biz);
export const labelOf = x =>
  x.name || [x.inst, ((ACCOUNT_KINDS[x.kind] ?? DEBT_KINDS[x.kind]) || {}).name].filter(Boolean).join(' ');
// A line's name in its list. Lines that share a name are numbered, the same on every page: "Credit card #2".
export const nameIn = (list, x) => {
  const same = (list ?? []).filter(y => labelOf(y) === labelOf(x));
  return same.length > 1 ? `${labelOf(x)} #${same.findIndex(y => y.id === x.id) + 1}` : labelOf(x);
};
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
    short: hub.bal == null ? null : Math.max(0, v - hub.bal),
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
    // Spending no group holds: the part of a rough total not split up yet, and once-in-a-while costs.
    {
      label: 'Everything else',
      amt: Math.max(0, (spending(p).v ?? 0) - SPEND_KEYS.reduce((sum, k) => sum + sp(k), 0)),
      via: hubName,
    },
    {
      label: left >= 0 ? 'Left to save' : p.a.adj_say ? 'To cover' : 'Short each month', // adj_say: time off (forecast.js)
      amt: Math.abs(left),
      via: left >= 0 ? (save ? labelOf(save) : 'savings') : 'from your cash',
    },
  ].filter(o => o.amt > 0);
  const how = `${money(t)} comes in after tax. ${outs.map(o => `${o.label}: ${money(o.amt)}`).join('. ')}.`;
  return { inflow: t, hub: hubName, outs, how };
}

// Retired: the gap between what comes in and what goes out is meant to come from what is invested. ok: the gap for
// a year is no more than the share the plan takes each year (4% unless changed in What if), so it is not a runway.
/** @param {Plan} p */
export function retiredDraw(p) {
  const left = leftOver(p).v;
  if (!isRetired(p) || left == null) return null;
  const invested = (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0),
    gap = Math.max(0, -left),
    share = invested > 0 ? (gap * 12) / invested : gap ? Infinity : 0;
  return { gap, invested, share, ok: share <= (p.assume?.withdrawal ?? RULES.withdrawal) };
}

// Retired, and what comes in covers what goes out: nothing has to come out of savings, so there is no amount to reach
// and no age to wait for. One answer for every screen that shows the retirement number: what is left over, and what
// the savings are then for, as a planner puts it (health and care, a surprise, gifts, what is left to others).
/** @param {Plan} p */
export function incomeCovers(p) {
  const d = retiredDraw(p),
    left = leftOver(p).v;
  if (!d || left < 0) return null;
  const line = `What comes in covers what goes out${Math.round(left) > 0 ? `, with ${money(left)} a month left over` : ''}.`,
    // An account with no amount yet: the savings are named, never as a total that leaves one out.
    kept = blankAccounts(p).length
      ? 'Your savings are'
      : d.invested > 0
        ? `The ${money(d.invested)} you have invested is`
        : '',
    use = kept
      ? `${kept} there for what a monthly income does not cover: health and care later on, a surprise, gifts, and ` +
        'what you leave to others.'
      : '';
  return { left, line, use, say: `${line} ${use}`.trim() };
}

// The one cash ladder: usable cash is split once, by where it sits. Cash in the hub fills the hub buffer. Cash in
// every other account, and what the hub holds above its buffer, fills little e and then the rest of big e (big e
// counts little e as its first part). No hub set: no buffer, all cash goes to little e and big e. Path, safety net and
// moves all read it, so a dollar is counted once and no move takes money out of a hub that is short.
// hold: no income and more going out than coming in, so the cash is the runway and little e and the buffer wait.
/** @param {Plan} p */
export function ladder(p) {
  const cash = usableCash(p),
    buf = hubBuffer(p),
    be = bigE(p).v,
    left = leftOver(p).v;
  const need = buf.v ?? 0,
    inHub = buf.hub && buf.hub.status !== 'locked' ? Math.max(0, Math.min(cash ?? 0, buf.hub.bal ?? 0)) : 0,
    kept = Math.min(inHub, need);
  let rest = (cash ?? 0) - kept;
  const take = want => {
    const have = Math.min(rest, want);
    rest -= have;
    // Cash not known (a cash line with no amount, or no list yet): what a rung holds is not known either.
    if (cash == null) return { need: want, have: null, gap: null, done: null };
    return { need: want, have, gap: want - have, done: have >= want };
  };
  const littlee = take(littleE(p)),
    top = take(be == null ? 0 : Math.max(0, be - littlee.need)),
    big = cash == null ? null : littlee.have + top.have;
  return {
    cash,
    hold:
      !['job', 'gigs', 'self'].includes(p.a?.work) &&
      !(left > 0 || (left == null && blankSources(p).length)) &&
      !retiredDraw(p)?.ok,
    buffer: {
      need,
      have: kept,
      gap: cash == null ? null : need - kept,
      done: cash == null ? null : kept >= need,
      hub: buf.hub,
      how: buf.how,
    },
    littlee,
    // Cash above the hub's month of bills and the full emergency fund: free to pay debt at a high rate.
    over: cash == null || be == null ? null : Math.max(0, rest),
    bige: {
      need: be,
      have: big,
      gap: be == null || big == null ? null : be - big,
      done: cash == null || be == null ? null : big >= be,
    },
  };
}

// How long a source keeps coming (math/core/income.js). Not sure: as long as the cash lasts.
export { MONTHS_FOR };
// Months cash lasts while sources stop one after another: ends is [amount a month, the month it stops] for each.
// Until a source stops the drain is what goes out less what comes in; after the last stop it is what is still
// short. With one source that is all of the income, this is: the drain for those months, then all of outgo.
const lasts = (cash, inc, outgo, ends) => {
  let t = 0,
    left = cash,
    cur = inc;
  for (const [amt, m] of [...ends].sort((x, y) => x[1] - y[1])) {
    const drain = Math.max(1, outgo - cur);
    if (left <= drain * (m - t)) return t + left / drain;
    left -= drain * (m - t);
    t = m;
    cur -= amt;
  }
  return t + left / Math.max(1, outgo - cur);
};
// What the cash has to cover from now to a month ahead, while the same sources stop one after another.
const drained = (inc, outgo, ends, until) => {
  let t = 0,
    sum = 0,
    cur = inc;
  for (const [amt, m] of [...ends].sort((x, y) => x[1] - y[1])) {
    if (m >= until) break;
    sum += Math.max(1, outgo - cur) * (m - t);
    t = m;
    cur -= amt;
  }
  return sum + Math.max(1, outgo - cur) * (until - t);
};
const mos = n => `${n} ${n === 1 ? 'month' : 'months'}`;

// Not earning: how long cash lasts, with and without what still comes in. Between jobs with an expected start, it
// measures the gap to that job.
/** @param {Plan} p */
export function runway(p, cash, outgo, now = new Date()) {
  const up25 = n => Math.ceil(n / 25) * 25,
    r1 = x => Math.round(x * 10) / 10, // rounded like the cushion everywhere else, so the two never differ
    inc = takeHome(p).v ?? 0,
    drain = Math.max(1, outgo - inc),
    { ends } = sourceStops(p),
    k = ends.length ? Math.min(...ends.map(e => e[1])) : Infinity; // the first month some of it stops
  const last = lasts(cash, inc, outgo, ends),
    stops = cash / Math.max(1, outgo),
    // How long that money keeps coming is not known (not asked yet, or "not sure"): lead with the number that does
    // not depend on it. And a runway is never told as more than two years.
    open = inc > 0 && k === Infinity,
    say = n => (n > 24 ? 'more than 24' : `about ${r1(n)}`),
    bare = `Without that money, your cash covers about ${mos(r1(stops))}`;
  const line = !inc
    ? `Your cash lasts ${say(last)} months.`
    : open
      ? `Without the ${money(inc)} coming in, your cash covers about ${mos(r1(stops))}. While it keeps coming, ` +
        `${say(last)}.`
      : `With ${money(inc)} coming in for ${mos(k)}, your cash lasts ${say(last)} months. ` +
        `If that stops, about ${r1(stops)}.`;
  // In a move's why, under a title that already gave the short number.
  const whyLine = open ? `With ${money(inc)} still coming in, it lasts ${say(last)} months.` : line;
  // Trimming $200 a month: how many weeks it adds. When the drain is under twice that, trimming all of it stops it.
  const weeks = drain <= 400 && k === Infinity ? null : Math.round((lasts(cash, inc, outgo - 200, ends) - last) * 4.3);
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
  // The one number for a tile, with its label: the short one when the long one rests on an unknown.
  const tile = open
    ? {
        label: 'Without that money',
        n: String(r1(stops)),
        sub: `${say(last).replace(/^./, c => c.toUpperCase())} months while it keeps coming`,
      }
    : {
        label: 'Your cash lasts',
        n: last > 24 ? '24+' : String(r1(last)),
        sub: inc ? 'Counting what still comes in' : "At today's spending",
      };
  const base = {
    last: r1(last),
    stops: r1(stops),
    n: say(last),
    open,
    tile,
    line,
    id: 'runway',
    date: addDays(now, 7),
  };
  if (until) {
    const short = up25(Math.max(0, drained(inc, outgo, ends, until) - cash));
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
          title: open
            ? 'Your cash covers the gap while that money keeps coming'
            : `Hold spending near ${money(outgo)}: your cash covers the gap`,
          why: `${line} You expect the next job in about ${mos(until)}.${afterLine}`,
        };
  }
  return {
    ...base,
    title: open ? bare : `Stretch your cash: ${say(last)} months now`,
    why: `${whyLine} ${trim}${inc > 0 || p.a?.work !== 'between' ? '' : " If you haven't, check unemployment benefits too."}${afterLine}`,
  };
}
