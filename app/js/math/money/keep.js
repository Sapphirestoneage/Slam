// SPDX-License-Identifier: AGPL-3.0-only
// Between sessions: the money log (what came in, went out, or moved, from where to where), the investments
// statement, and "Here's where you're up to" with what changed since the last check-in. A logged move changes the
// balances it touches, so the ledger and the log never tell two stories.
import { ACCOUNT_KINDS, GONE } from '../core/rules.js?v=7736e8d6';
import { retirement, returnOf } from '../retire/retire.js?v=7736e8d6';
import { labelOf, withJob } from '../core/flow.js?v=7736e8d6';
import { val, takeHome, spending, minimums, couple } from '../core/picture.js?v=7736e8d6';
import { standing } from '../today/today.js?v=7736e8d6';
import { versus, GROUPS } from './actual.js?v=7736e8d6';
import { said } from '../today/audit.js?v=7736e8d6';
import { holds } from '../../flow.js?v=7736e8d6';
import { REF } from '../core/ref.js?v=7736e8d6';
import { snapshot } from '../plan/outlook.js?v=7736e8d6';
import { timeOff } from '../plan/forecast.js?v=7736e8d6';
import { money, pct, dayMonth, localDay } from '../core/fmt.js?v=7736e8d6';
/** @typedef {import('../../types.js').Plan} Plan */

const live = xs => (xs ?? []).filter(x => !GONE.includes(x.status));
// Everywhere money can sit or be owed: every account and every debt, by id. The two ends outside the plan are
// 'in' (pay, a gift, a refund) and 'out' (spent).
/** @param {Plan} p */
export const places = p => [
  ...live(p.accounts).map(x => ({ id: x.id, name: labelOf(x), debt: false })),
  ...live(p.debts).map(x => ({ id: x.id, name: labelOf(x), debt: true })),
];
// Where a spend usually leaves from: the hub account, else a checking account. null when there is neither.
/** @param {Plan} p */
export const spendFrom = p =>
  (live(p.accounts).find(x => x.role === 'hub') ?? live(p.accounts).find(x => x.kind === 'checking'))?.id ?? null;
const find = (p, id) => (p.accounts ?? []).find(x => x.id === id) ?? (p.debts ?? []).find(x => x.id === id);
// One end of a move changes one balance. Money leaving an account lowers it; a charge on a debt raises what is owed.
function touch(p, id, amt, leaving) {
  const x = find(p, id);
  if (!x || x.bal == null) return; // no amount yet: it stays not known, never zero less this move
  const owed = (p.debts ?? []).includes(x);
  const bal = Math.round(((x.bal ?? 0) + (leaving === owed ? amt : -amt)) * 100) / 100;
  x.bal = owed ? Math.max(0, bal) : bal;
}
const GROUP_NAME = Object.fromEntries(GROUPS);
// Log one move and change the balances it touches. Changes the plan it is given (store.change calls it).
/** @param {Plan} p */
export function logMove(p, { amt, from, to, at, g }) {
  if (!(amt > 0) || from === to) return;
  // open: the places with no amount yet. The amount typed later is what is there that day, this move behind it.
  const open = [from, to].filter(id => find(p, id) && find(p, id).bal == null);
  touch(p, from, amt, true);
  touch(p, to, amt, false);
  // g: the spending group, for money that went out (math/today/safe.js counts it against that group's amount).
  const move = {
    id: `f${Date.now().toString(36)}`,
    at,
    amt,
    from,
    to,
    ...(to === 'out' && g ? { g } : {}),
    ...(open.length && { open }),
  };
  p.flows = [move, ...(p.flows ?? [])].slice(0, 200);
}
// Take a logged move back: the balances go back too.
/** @param {Plan} p */
export function unlog(p, id) {
  const f = (p.flows ?? []).find(x => x.id === id);
  if (!f) return;
  if (!f.open?.includes(f.from)) touch(p, f.from, f.amt, false);
  if (!f.open?.includes(f.to)) touch(p, f.to, f.amt, true);
  p.flows = p.flows.filter(x => x !== f);
}
// The log in words, newest first, and this month's totals: in, out, and moved between your own places.
/** @param {Plan} p */
export function moneyLog(p, now = new Date()) {
  const name = id =>
      id === 'in' ? null : id === 'out' ? null : find(p, id) ? labelOf(find(p, id)) : 'a closed account',
    kind = f => (f.from === 'in' ? 'in' : f.to === 'out' ? 'out' : 'moved'),
    month = localDay(now).slice(0, 7);
  const rows = (p.flows ?? []).map(f => ({
    ...f,
    kind: kind(f),
    day: dayMonth(new Date(`${f.at}T12:00:00`)),
    note: (f.open ?? []).map(id => `${name(id)} had no amount yet, so no balance changed there.`).join(' '),
    text:
      f.from === 'in'
        ? `In: ${money(f.amt)} to ${name(f.to)}`
        : f.to === 'out'
          ? `Out: ${money(f.amt)} from ${name(f.from)}${f.g ? `, ${GROUP_NAME[f.g].toLowerCase()}` : ''}`
          : `Moved: ${money(f.amt)} from ${name(f.from)} to ${name(f.to)}`,
  }));
  const sum = k => rows.filter(r => r.kind === k && r.at.startsWith(month)).reduce((s, r) => s + r.amt, 0);
  return { rows, in: sum('in'), out: sum('out'), moved: sum('moved') };
}

// Several moves under one name (a day trip, a move of house): one total for what it really cost (BL.16). Money that came
// in under the same name (a friend's share) comes off; a transfer between your own places costs nothing. A tag never
// changes a balance or a month's amount. ids: the moves; name: the event, or nothing to take the tag off.
/** @param {Plan} p @param {string[]} ids */
export function tagEvent(p, ids, name) {
  const ev = String(name ?? '')
    .trim()
    .slice(0, 40);
  for (const f of p.flows ?? [])
    if (ids.includes(f.id)) {
      if (ev) f.ev = ev;
      else delete f.ev;
    }
}
/** @param {Plan} p */
export function events(p) {
  const { rows } = moneyLog(p),
    names = [...new Set(rows.map(r => r.ev).filter(Boolean))],
    /** @param {any[]} xs */
    sum = (xs, k) => xs.filter(r => r.kind === k).reduce((s, r) => s + r.amt, 0);
  return names.map(name => {
    const mine = rows.filter(r => r.ev === name),
      out = sum(mine, 'out'),
      back = sum(mine, 'in'),
      moved = mine.filter(r => r.kind === 'moved').length,
      days = mine.map(r => r.at).sort(),
      day = d => dayMonth(new Date(`${d}T12:00:00`));
    return {
      name,
      n: mine.length,
      total: out - back,
      when: days[0] === days.at(-1) ? day(days[0]) : `${day(days[0])} to ${day(days.at(-1))}`,
      how:
        `${money(out)} went out${back ? ` - ${money(back)} came in under the same name = ${money(out - back)}` : ''}, from ` +
        `${mine.length} ${mine.length === 1 ? 'move' : 'moves'} you logged.` +
        (moved ? ' A move between your own places is not a cost, so it is not counted.' : '') +
        ((p.flows ?? []).length >= 200 ? ' The log keeps your last 200 moves, so an older one may be missing.' : ''),
    };
  });
}
// Ready names to tap, each with the day, so two day trips in one month stay two events.
export const eventNames = (now = new Date()) =>
  ['Day trip', 'Trip', 'Birthday', 'Holiday', 'Moving'].map(
    n => `${n}, ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
  );

// The investments statement: each account that is invested, its share of the whole, what goes in each month, and
// the growth the plan assumes. Cash and a home are on the net worth statement, not here.
/** @param {Plan} p */
export function investments(p) {
  const rows = live(p.accounts)
      .filter(x => !x.biz && ['retire', 'invest'].includes((ACCOUNT_KINDS[x.kind] ?? {}).bucket) && x.bal > 0)
      .map(x => ({ id: x.id, name: labelOf(x), kind: ACCOUNT_KINDS[x.kind].name, bal: x.bal })),
    total = rows.reduce((s, r) => s + r.bal, 0),
    ret = retirement(p);
  if (!rows.length) return null;
  const going = ret.monthly ?? 0;
  return {
    rows: rows.map(r => ({ ...r, share: r.bal / total })),
    total,
    going,
    year: Math.round(total * returnOf(p) + going * 12),
    how:
      `${money(total)} invested. ${money(going)} a month goes in, the match included. The plan assumes ` +
      `${pct(returnOf(p))} a year after inflation, so about ${money(total * returnOf(p))} of growth this year.`,
  };
}

// "Here's where you're up to", for someone coming back: the step, what has been done, when the last check-in was,
// and what changed since then (today's balances next to the ones saved at that check-in, logged moves included).
/** @param {Plan} p */
export function upTo(p, now = new Date()) {
  const st = standing(p, now),
    done = Object.values(p.done ?? {}).filter(v => v === 'done').length,
    last = (p.history ?? []).at(-1),
    live = snapshot(p, now),
    days = last ? Math.floor((now.getTime() - new Date(last.at).getTime()) / 864e5) : null;
  const say = (label, d) => (Math.round(d) === 0 ? null : `${label} ${d > 0 ? 'up' : 'down'} ${money(Math.abs(d))}`);
  const moved = last
    ? [
        say('net worth', live.nw - last.nw),
        say('what you owe', live.owe - last.owe),
        say('cash', live.cash - last.cash),
        say('invested', live.inv - last.inv),
      ].filter(Boolean)
    : [];
  const day = last && dayMonth(new Date(`${last.at}T12:00:00`));
  return {
    step: st.cur ? `Step ${st.at} of ${st.of}: ${st.next}` : 'All 9 steps done',
    done: done ? `${done} ${done === 1 ? 'thing' : 'things'} done so far.` : 'Nothing ticked off yet.',
    last:
      days == null
        ? 'No check-in yet: the first one takes a minute.'
        : `Last check-in: ${days ? `${days} days ago` : 'today'}.`,
    since: !last ? null : moved.length ? `Since ${day}: ${moved.join(', ')}.` : `Nothing has moved since ${day}.`,
    due: days == null || days >= 30,
  };
}

// The cash flow calendar: the next five weeks of the account pay lands in, day by day. Paydays come from how often
// pay lands and the next payday tapped; rent leaves on its day and debt minimums on theirs (the 1st and the 15th
// until told, marked assumed); everyday spending leaves a little each day. Returns the days something happens, the
// balance after each, and the lowest point.
const iso = d => d.toISOString().slice(0, 10);
const plus = (d, n) => new Date(d.getTime() + n * 864e5),
  noon = d => new Date(`${iso(d)}T12:00:00Z`);
const STEP = { week: 7, two_weeks: 14 };
export const PERS = { week: 52 / 12, two_weeks: 26 / 12, twice: 2, month: 1 }; // paydays in a month
// Whose paycheck lands on days that repeat: you, and a partner when the plan is for two. pay: one paycheck, per: how many
// a month, day: the next payday tapped (none yet: its question to ask).
/** @param {Plan} p */
export const payers = p =>
  [
    { pre: '', label: 'Pay lands', ask: 'When is your next payday?', change: 'Change payday' },
    ...(couple(p)
      ? [
          {
            ...{ pre: 'p_', label: 'Your partner\u2019s pay lands', ask: 'When is your partner\u2019s next payday?' },
            change: 'Change your partner\u2019s payday',
          },
        ]
      : []),
  ]
    .map(x => ({
      ...x,
      key: `${x.pre}payday`,
      pay: val(p, `${x.pre}pay_amt`) ?? 0,
      per: PERS[p.a?.[`${x.pre}pay_every`]],
      day: p.a?.[`${x.pre}payday`],
    }))
    .filter(x => x.pay > 0 && x.per);
/** @param {Plan} p */
export function paydays(p, from, to, pre = '') {
  const every = p.a?.[`${pre}pay_every`],
    day1 = p.a?.[`${pre}payday`],
    out = [];
  if (!day1 || !every) return out;
  const first = new Date(`${day1}T12:00:00Z`);
  if (STEP[every]) {
    let d = first;
    while (iso(d) < iso(from)) d = plus(d, STEP[every]); // a payday in the past rolls forward
    for (; iso(d) <= iso(to); d = plus(d, STEP[every])) out.push(iso(d));
    return out;
  }
  // Once or twice a month: the same day each month (and 15 days after it), never past the month's last day.
  const day = first.getUTCDate() > 15 && every === 'twice' ? first.getUTCDate() - 15 : first.getUTCDate();
  for (let m = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1, 12)); iso(m) <= iso(to);) {
    const last = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0, 12)).getUTCDate();
    for (const dd of every === 'twice' ? [day, day + 15] : [day])
      out.push(iso(new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), Math.min(dd, last), 12))));
    m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1, 12));
  }
  return out.filter(d => d >= iso(from) && d <= iso(to));
}
/** @param {Plan} p */
export function calendar(p, at = new Date(), days = 35) {
  const now = new Date(`${localDay(at)}T12:00:00Z`), // the device's own day
    hub = withJob(p, 'accounts', 'hub') ?? live(p.accounts).find(x => x.kind === 'checking'),
    comes = takeHome(p).v,
    out = spending(p).v;
  // The account's own amount and every debt payment have to be in: a blank one is not zero.
  if (!hub || comes == null || out == null || hub.bal == null || minimums(p).v == null) return null;
  const end = plus(noon(now), days),
    who = payers(p),
    dated = who.filter(x => x.day).map(x => ({ ...x, days: paydays(p, now, end, x.pre) }));
  const home = val(p, 'spend_home') ?? 0,
    mins = minimums(p).v ?? 0;
  const on = (key, fallback) => ({ day: +(p.a?.[key] ?? fallback), assumed: p.a?.[key] == null });
  const rent = on('rent_day', 1),
    min = on('min_day', 15);
  // In a month of time off the pay that stopped has no payday, and does not come in a little each day either.
  const away = d => timeOff(p, at, d.getUTCMonth() - at.getMonth() + 12 * (d.getUTCFullYear() - at.getFullYear())),
    fall = d => {
      const off = away(d),
        known = dated.filter(x => x.days.length && !off?.stops(x.pre)).reduce((s, x) => s + x.pay * x.per, 0);
      return (out - home - ((off ? takeHome(off.plan).v : comes) - known)) / (365.25 / 12);
    };
  let bal = hub.bal ?? 0,
    low = { date: iso(now), bal };
  const rows = [];
  for (let d = plus(noon(now), 1); iso(d) <= iso(end); d = plus(d, 1)) {
    const items = [
      ...dated
        .filter(x => x.days.includes(iso(d)) && !away(d)?.stops(x.pre))
        .map(x => ({ label: x.label, amt: x.pay })),
      home > 0 && d.getUTCDate() === rent.day && { label: 'Home', amt: -home, assumed: rent.assumed },
      mins > 0 && d.getUTCDate() === min.day && { label: 'Debt minimums', amt: -mins, assumed: min.assumed },
    ].filter(Boolean);
    bal += items.reduce((t, i) => t + i.amt, 0) - fall(d);
    if (bal < low.bal) low = { date: iso(d), bal };
    if (items.length) rows.push({ date: iso(d), items, bal: Math.round(bal) });
  }
  const day = dayMonth(new Date(`${low.date}T12:00:00Z`));
  return {
    hub: labelOf(hub),
    start: hub.bal ?? 0,
    rows,
    daily: Math.round(fall(now)),
    // The paydays to ask for, and the ones given (to change).
    asks: who.filter(x => !x.day),
    given: who.filter(x => x.day),
    low: { ...low, bal: Math.round(low.bal) },
    line:
      low.bal < 0
        ? `${labelOf(hub)} dips ${money(-low.bal)} under $0 around ${day}. A bill on another day, or a buffer, covers it.`
        : `Lowest point: about ${money(low.bal)} around ${day}.`,
    how:
      `Starts at ${money(hub.bal ?? 0)} in ${labelOf(hub)}. Pay lands on its days. Home leaves on day ${rent.day}, ` +
      `debt minimums on day ${min.day}. Everything else, about ${money(Math.abs(fall(now)))} a day, ` +
      (fall(now) < 0
        ? 'comes in a little each day: money with no payday yet, less what you spend.'
        : 'leaves a little each day.'),
  };
}

// The budget in three passes, each sharper than the one before (piece 20). Gut: one number for the whole month.
// By category: the five groups. Actual: what the bank and card files show, by the same five groups first.
/** @param {Plan} p */
export function passes(p) {
  const gut = val(p, 'spend_total'),
    keys = GROUPS.map(g => g[0]),
    told = keys.filter(k => val(p, k) != null),
    cats = told.reduce((t, k) => t + val(p, k), 0),
    sure = told.filter(k => p.st?.[k] && p.st[k] !== 'guess').length,
    v = versus(p);
  const open = keys.find(k => val(p, k) == null) ?? keys.find(k => (p.st?.[k] ?? 'guess') === 'guess') ?? keys[0];
  const rows = [
    {
      name: 'Gut',
      sub: 'One number for the whole month, off the top of your head.',
      value: gut,
      to: 'q/spend_total?from=plan',
    },
    {
      name: 'By category',
      sub: `${told.length} of ${keys.length} groups filled in, ${sure} of them close or exact.`,
      value: told.length ? cats : null,
      done: told.length === keys.length,
      to: `q/${open}?from=plan`,
    },
    {
      name: 'Actual',
      sub: v
        ? `From your files, ${v.when}, in an average month.`
        : 'From a bank or card file: a CSV, or a PDF statement.',
      value: v?.actual ?? null,
      to: 'actual',
    },
  ].map(r => ({ ...r, done: r.done ?? r.value != null }));
  const said = [
    gut != null && `Your gut said ${money(gut)}`,
    told.length === keys.length && `By category it comes to ${money(cats)}`,
    v && `Your files show ${money(v.actual)}`,
  ].filter(Boolean);
  // The next pass: the first one not done that no later pass has already gone past.
  const at = rows.findIndex((r, i) => !r.done && !rows.slice(i + 1).some(x => x.done));
  return { rows, at, line: said.length > 1 ? `${said.join('. ')}.` : null };
}

// "Still true?" (piece 21). The life premises a plan stands on are the answers tagged `still` in the questions file:
// the ones that change often are asked again at each monthly check-in, the rest at the yearly review. A premise
// confirmed in the last 27 days is not asked again. The yearly review is due once the calendar year has turned
// since the plan started or was last reviewed; it also says the new year's limits, since the room in each account
// starts again on January 1.
/** @param {Plan} p */
export function premises(p, data, now = new Date()) {
  const year = String(now.getFullYear()),
    yearly = (p.yearly ?? String(p.started ?? year).slice(0, 4)) < year,
    old = k => !p.when?.[k] || (now.getTime() - new Date(p.when[k]).getTime()) / 864e5 > 27;
  const rows = data.questions
    .filter(q => q.still && (yearly || q.still === 'month') && p.a?.[q.id] != null && holds(q.if, p) && old(q.id))
    .map(q => ({ key: q.id, label: q.short ?? q.ask, said: said(q, p.a[q.id]) }));
  const L = REF.limits,
    stale = now.getFullYear() > REF.year;
  return {
    rows,
    yearly,
    year,
    limits: yearly
      ? `${stale ? `The latest limits the app has are for ${REF.year}` : `For ${REF.year}`}: ${money(L.k401.base)} into a ` +
        `401(k), ${money(L.ira.base)} into an IRA, ${money(L.hsa.self)} into an HSA for one person ` +
        `(${money(L.hsa.family)} for a family). Your room in each starts again on January 1.`
      : null,
  };
}
