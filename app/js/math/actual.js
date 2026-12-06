// SPDX-License-Identifier: AGPL-3.0-only
// What the bank and card files teach the plan. Each file's rows (already read into date, description, amount) are
// sorted into spending groups by the words in their descriptions. Each calendar month they cover is kept as
// totals (p.months), so every upload adds to what is known: a truer average month, the bills that repeat, the
// paycheck, and where the plan and real life differ. The rows themselves are never kept. Pure.
import { RULES } from './rules.js?v=9ab51ac6';
import { val, spending } from './picture.js?v=9ab51ac6';
import { money, monthYear } from './fmt.js?v=9ab51ac6';

export const GROUPS = [
  ['spend_home', 'Home'],
  ['spend_food', 'Food'],
  ['spend_move', 'Getting around'],
  ['spend_bills', 'Bills and subscriptions'],
  ['spend_fun', 'Fun and everything else'],
];
export const SKIP = 'skip';
// Not spending: a paycheck, a transfer, a card or loan payment, and anything the person said to leave out.
const LEFT_OUT = ['pay', 'transfer', 'debt', SKIP];
const DAY = 86400000,
  MONTH = 30.44;

const clean = s =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
// The name a place goes by from month to month: no store numbers, dates or card digits.
export const placeOf = d =>
  clean(d)
    .replace(/[#*]?\d[\d\-/.#*]*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);

const plain = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The group for one description: the person's own choice for that place, else the first word that matches (a whole
// word or the start of one), else "Fun and everything else".
export function groupOf(description, words, mine = {}) {
  const d = clean(description);
  return mine[placeOf(d)] ?? words.find(([w]) => new RegExp(`(^|[^a-z0-9])${plain(w)}`).test(d))?.[1] ?? 'spend_fun';
}

// One file's rows with money out as a minus. Banks write it that way; many cards write it as a plus. The side with
// more rows is taken as money out (a statement is mostly spending).
export function outAsMinus(rows) {
  const plus = rows.filter(r => r.amount > 0).length > rows.length / 2;
  return plus ? rows.map(r => ({ ...r, amount: -r.amount })) : rows;
}

const middle = xs => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const cents = v => Math.round(v * 100) / 100;

// Sort the rows. rows: [{ date: 'YYYY-MM-DD', description, amount }], money out as a minus.
// Returns what this upload shows: each calendar month's totals, the biggest places, what each place got in each
// month, and the paycheck. Money coming in is left out of spending (so a refund does not lower a group); paychecks are read.
export function sortOut(rows, words, mine = {}) {
  const good = rows.filter(r => r.date && Number.isFinite(r.amount) && r.amount !== 0);
  if (!good.length) return null;
  const times = good.map(r => Date.parse(r.date)),
    first = Math.min(...times),
    last = Math.max(...times),
    byMonth = {},
    places = {},
    pays = [];
  for (const r of good) {
    const g = groupOf(r.description, words, mine),
      ym = r.date.slice(0, 7),
      m = (byMonth[ym] ??= { g: Object.fromEntries(GROUPS.map(([k]) => [k, 0])), pay: 0, debt: 0, left: 0, rows: 0 });
    m.rows += 1;
    if (r.amount > 0) {
      if (g === 'pay') {
        m.pay += r.amount;
        pays.push(r);
      }
      continue;
    }
    const out = -r.amount,
      name = placeOf(r.description) || 'no name';
    if (g === 'debt') m.debt += out;
    if (LEFT_OUT.includes(g)) m.left += out;
    else m.g[g] += out;
    const x = (places[name] ??= { name, group: g, total: 0, count: 0, months: {} });
    x.total += out;
    x.count += 1;
    x.months[ym] = (x.months[ym] ?? 0) + out;
  }
  // The days of each calendar month that the files cover, so a part of a month counts as a part.
  for (const [ym, m] of Object.entries(byMonth)) {
    const [y, mo] = ym.split('-').map(Number),
      start = Math.max(first, Date.UTC(y, mo - 1, 1)),
      end = Math.min(last, Date.UTC(y, mo, 0));
    m.days = Math.round((end - start) / DAY) + 1;
    for (const k of Object.keys(m.g)) m.g[k] = cents(m.g[k]);
    Object.assign(m, { pay: cents(m.pay), debt: cents(m.debt), left: cents(m.left) });
  }
  const spent = Object.values(places).filter(x => !LEFT_OUT.includes(x.group));
  return {
    from: good.map(r => r.date).sort()[0],
    to: good
      .map(r => r.date)
      .sort()
      .at(-1),
    count: good.length,
    byMonth,
    // The biggest places, so a wrong group is easy to spot and move.
    places: Object.values(places)
      .sort((a, b) => b.total - a.total)
      .slice(0, 12),
    // What each place got in each month (the 60 biggest), so bills that repeat show up across uploads.
    seen: Object.fromEntries(
      spent
        .sort((x, y) => y.total - x.total)
        .slice(0, RULES.placesKept)
        .map(x => [
          x.name,
          { g: x.group, m: Object.fromEntries(Object.entries(x.months).map(([k, v]) => [k, cents(v)])) },
        ])
    ),
    pay: payOf(pays),
  };
}

// The paycheck, from the deposits that read as pay: the usual amount, and how often by the usual gap in days.
function payOf(pays) {
  if (pays.length < 2) return pays.length ? { amount: cents(pays[0].amount), every: null, seen: 1 } : null;
  const days = pays.map(r => Date.parse(r.date)).sort((a, b) => a - b),
    gap = middle(days.slice(1).map((d, i) => (d - days[i]) / DAY)),
    every = gap <= 9 ? 'week' : gap <= 14.5 ? 'two_weeks' : gap <= 20 ? 'twice' : 'month';
  return { amount: cents(middle(pays.map(r => r.amount))), every, seen: pays.length };
}

// Add an upload to what the plan already knows. A month in the new files takes the place of the same month kept
// before (so pick a month's files together); other months stay. The newest 24 months are kept.
export function remember(p, got) {
  const months = { ...(p.months ?? {}), ...got.byMonth },
    keep = Object.keys(months).sort().slice(-RULES.monthsKept),
    fresh = Object.keys(got.byMonth),
    seen = {};
  p.months = Object.fromEntries(keep.map(k => [k, months[k]]));
  // Places: drop what was kept for the months being replaced or let go, then add what these files show.
  for (const [name, x] of Object.entries(p.seen ?? {})) {
    const m = Object.fromEntries(Object.entries(x.m).filter(([ym]) => keep.includes(ym) && !fresh.includes(ym)));
    if (Object.keys(m).length) seen[name] = { g: x.g, m };
  }
  for (const [name, x] of Object.entries(got.seen)) seen[name] = { g: x.g, m: { ...(seen[name]?.m ?? {}), ...x.m } };
  p.seen = seen;
  // The paycheck comes from the newest upload that could tell how often it lands.
  if (got.pay?.every || (got.pay && !p.paySeen)) p.paySeen = got.pay;
  p.learnedAt = new Date().toISOString();
  return p;
}

// A bill that repeats: the same place in two or more months, for about the same amount each time.
export function repeatsOf(seen = {}) {
  return Object.entries(seen)
    .map(([name, x]) => ({ name, group: x.g, sums: Object.values(x.m) }))
    .filter(x => x.sums.length >= 2 && Math.max(...x.sums) - Math.min(...x.sums) <= RULES.repeatSpread * middle(x.sums))
    .map(x => ({ name: x.name, group: x.group, amount: cents(middle(x.sums)) }))
    .sort((a, b) => b.amount - a.amount);
}

const EVERY = { week: 'every week', two_weeks: 'every two weeks', twice: 'twice a month', month: 'once a month' };

// Everything the files have taught the plan so far, and where it differs from the plan. null before any upload.
export function learned(p) {
  const keys = Object.keys(p.months ?? {}).sort();
  if (!keys.length) return null;
  const ms = keys.map(k => p.months[k]),
    days = ms.reduce((n, m) => n + m.days, 0),
    perMonth = total => cents((total / days) * MONTH),
    groups = Object.fromEntries(GROUPS.map(([k]) => [k, perMonth(ms.reduce((n, m) => n + m.g[k], 0))])),
    // How sure: a guess from under a month, close from one, exact from three or more.
    sure = days >= RULES.exactDays ? 'exact' : days >= 25 ? 'close' : 'guess';
  const offers = [];
  for (const [k, label] of GROUPS) {
    const plan = val(p, k) ?? 0,
      seen = Math.round(groups[k] / 10) * 10;
    if (Math.abs(seen - plan) > Math.max(RULES.offerGap, RULES.offerShare * plan))
      offers.push({
        id: k,
        label,
        plan,
        seen,
        set: { [k]: seen },
        line: `${label}: your files say ${money(seen)} a month. Your plan says ${money(plan)}.`,
      });
  }
  const pay = p.paySeen,
    planPay = val(p, 'pay_amt');
  if (
    pay?.every &&
    p.a?.couple !== 'yes' &&
    (p.a?.pay_every !== pay.every || Math.abs(pay.amount - (planPay ?? 0)) > RULES.offerShare * pay.amount)
  )
    offers.push({
      id: 'pay',
      label: 'Paycheck',
      plan: planPay,
      seen: pay.amount,
      set: { pay_amt: Math.round(pay.amount), pay_every: pay.every },
      line:
        `Paycheck: your files show ${money(pay.amount)} ${EVERY[pay.every]}. ` +
        `Your plan says ${money(planPay ?? 0)} ${EVERY[p.a?.pay_every] ?? ''}.`.trim(),
    });
  const repeats = repeatsOf(p.seen),
    next = [
      days < RULES.exactDays &&
        `Add more months. ${Math.ceil(RULES.exactDays / MONTH)} months make these numbers exact.`,
      !pay && 'Add the account your pay lands in, so your income is read too.',
      keys.length < 2 && 'A second month shows which bills repeat.',
      days >= RULES.exactDays && keys.length < 12 && 'A full year shows the costs that come once a year.',
    ].filter(Boolean);
  return {
    months: keys.length,
    days,
    rows: ms.reduce((n, m) => n + m.rows, 0),
    from: keys[0],
    to: keys.at(-1),
    sure,
    groups,
    total: Object.values(groups).reduce((a, b) => a + b, 0),
    leftOut: perMonth(ms.reduce((n, m) => n + m.left, 0)),
    debt: perMonth(ms.reduce((n, m) => n + m.debt, 0)),
    pay,
    repeats,
    repeatTotal: repeats.reduce((n, r) => n + r.amount, 0),
    // Month by month, for the chart: what was spent in each one, scaled to a whole month.
    trend: keys.map(k => ({
      ym: k,
      total: cents((Object.values(p.months[k].g).reduce((a, b) => a + b, 0) / p.months[k].days) * MONTH),
    })),
    offers,
    next,
  };
}

// The plan next to what happened, a month.
export function versus(p) {
  const got = learned(p);
  if (!got) return null;
  const rows = GROUPS.map(([k, label]) => ({ k, label, plan: val(p, k) ?? 0, actual: got.groups[k] })),
    yearly = (val(p, 'yearly') ?? 0) / 12,
    plan = spending(p).v ?? 0,
    label = ym => monthYear(new Date(`${ym}-15T12:00`));
  return {
    rows,
    yearly,
    plan,
    actual: got.total,
    diff: got.total - plan,
    // The months the files cover: "Oct 2026", or "Oct 2026 to Dec 2026".
    when: [...new Set([got.from, got.to].map(label))].join(' to '),
    how:
      `${got.rows} rows over ${got.days} days in ${got.months} ${got.months === 1 ? 'month' : 'months'}, brought to ` +
      `an average month. Each row is sorted by the words in its description. Paychecks, transfers, card and loan ` +
      `payments are left out (${money(got.leftOut)} a month). Money coming in is left out too, so a refund does ` +
      `not lower a group. ` +
      (yearly
        ? `Your plan also spreads ${money(yearly)} a month of yearly things; here they show in the month they land.`
        : ''),
  };
}
