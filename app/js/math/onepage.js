// SPDX-License-Identifier: AGPL-3.0-only
// The one-page plan: what a planner would hand across the table, from the numbers the plan already has. It fits one
// sheet of paper. Every number here is read from the same math as the rest of the app, so no page disagrees with
// another. pieces() is the checklist behind it: what a planner asks for, what is in, where to add the rest. Pure.
import { val, takeHome, spending, minimums, leftOver, netWorth, cushion, bigE } from './picture.js?v=2290ca62';
import { savingsRate, business, soFar, usableCash } from './picture.js?v=2290ca62';
import { notCounted, retireBlank } from './waits.js?v=2290ca62';
import { bucket, realDebts, isHeavy, couple, SPEND_KEYS } from './picture.js?v=2290ca62';
import { goalPlans } from './goalplans.js?v=2290ca62';
import { retirement, returnOf, drawOf } from './retire.js?v=2290ca62';
import { retiredDraw, incomeCovers } from './flow.js?v=2290ca62';
import { forecast, timeOff } from './forecast.js?v=2290ca62';
import { keyDates, debtDates, safety } from './outlook.js?v=2290ca62';
import { ratios } from './ratios.js?v=2290ca62';
import { taxes } from './tax.js?v=2290ca62';
import { rothLean } from './accounts.js?v=2290ca62';
import { candidates, setAside, payday } from './moves.js?v=2290ca62';
import { pieces } from './pieces.js?v=2290ca62';
import { sized } from './todo.js?v=2290ca62';
import { unnamed, cashCovers } from './gaps.js?v=2290ca62';
import { afterLines } from './stopwork.js?v=2290ca62';
import { valuesLine } from './valuesplan.js?v=2290ca62';
import { rankedGoals } from './life.js?v=2290ca62';
import { isRetired } from './income.js?v=2290ca62';
import { DEBT_KINDS } from './rules.js?v=2290ca62';
import { money, pct, num, monthYear, addMonths, UNKNOWN, mo, cap, listed } from './fmt.js?v=2290ca62';
export { pieces };
/** @typedef {import('../types.js').Plan} Plan */

const WORK = {
  job: 'a job',
  gigs: 'gigs',
  self: 'own business',
  between: 'between jobs',
  student: 'student',
  caring: 'caring at home',
  retired: 'retired',
};
const HOME = { rent: 'rents', own: 'owns a home', free: 'lives with family' };
// A cautious return beside the plan's own: two points lower. If the plan holds there too, it is a sturdy one.
const CAREFUL = 0.02;
const list = v => [].concat(v ?? []);

// The app's own names in the words of someone who has never opened it: the page is often read by a parent, a partner
// or another adviser.
const PLAIN = [
  [/^Work optional \(FI\)$/, 'Work optional'],
  [/^High-interest debt \(8% and up\) gone$/, 'High-interest debt gone'],
  [/^Not yet accounted for paid off$/, 'The rest of what you owe paid off'],
  [/your retirement number/, 'the amount you need'],
];
export const plain = s => PLAIN.reduce((t, [a, b]) => t.replace(a, b), s);

// ---- The parts of the page ----
/** @param {Plan} p */
function who(p) {
  const a = p.a ?? {},
    kids = list(a.dependents).includes('kids'),
    two = couple(p);
  return [
    a.age && `Age ${a.age}${two && a.p_age ? ` and ${a.p_age}` : ''}`,
    two ? `A couple${kids ? ' with kids' : ''}` : kids ? 'With kids' : null,
    list(a.dependents).includes('parent') && 'helps a parent',
    isRetired(p) ? 'retired' : a.work && WORK[a.work],
    HOME[a.home],
  ]
    .filter(Boolean)
    .join(' · ');
}

// Two or three plain sentences: this month, what the spare money does first, and where that leads.
/** @param {Plan} p */
function bottomLine(p, now) {
  const off = timeOff(p, now), // a pay that stopped: what comes in and is left over now, with the plan's own dates
    t = takeHome(off?.plan ?? p).v,
    left = leftOver(off?.plan ?? p).v,
    heavy = realDebts(p).filter(d => isHeavy(d)),
    dd = debtDates(p, now),
    ret = retirement(p, now),
    be = bigE(p),
    cu = cushion(p).v,
    cash = usableCash(p),
    when = m => monthYear(addMonths(now, m)),
    nc = notCounted(p),
    out = [];
  // A debt with no amount: what is left each month waits for its payment, so the page says only what is known.
  if (nc.needs('left') && (t != null || (nc.needs('pay') && spending(p).v != null)))
    return (
      `${t == null ? '' : `${money(t)} a month comes in. `}${nc.say}, so what is left and the dates ` +
      `wait for ${nc.n === 1 ? 'it' : 'them'}.`
    );
  if (left == null) return 'Add what comes in and what goes out, and this page fills in.';
  if (isRetired(p)) {
    const d = retiredDraw(p),
      cover = incomeCovers(p);
    return !cover
      ? `${money(t)} a month comes in and ${money(t - left)} goes out. The other ${money(d.gap)} comes from savings: ` +
          `${pct(d.share, 1)} of what is invested a year, ${d.ok ? 'inside' : 'above'} the ${pct(drawOf(p))} this plan is built on.`
      : `${money(t)} a month comes in, and it covers the ${money(t - left)} that goes out` +
          `${Math.round(left) > 0 ? `, with ${money(left)} left over` : ''}. ${cover.use}`.trim();
  }
  if (off?.short)
    out.push(`${off.say}, and ${money(off.out)} a month goes out.${cash == null ? '' : ` ${cashCovers(off, cash)}`}`);
  else if (off) out.push(`${off.say}, and it covers what goes out, with ${money(left)} left over.`);
  else if (left < 0)
    out.push(
      p.a?.work === 'between'
        ? `${money(t)} a month comes in while you look, and ${money(t - left)} goes out. Your cash covers the rest for about ` +
            `${mo(cu)} even if nothing comes in.`
        : `${money(-left)} more goes out each month than comes in. Closing that gap comes before everything else.`
    );
  else out.push(`${money(t)} a month comes in and ${money(left)} of it is left over.`);
  if (nc.n) out.push(`${nc.say}, so the dates wait for ${nc.n === 1 ? 'it' : 'them'}.`);
  else if (left > 0 && heavy.length && dd.heavy != null)
    out.push(`It goes to your high-interest debt first, which is gone by ${when(dd.heavy)}.`);
  else if (left > 0) {
    // What goals take this month comes off before the fund: the same order as the dates (forecast.js walk).
    const set = goalPlans(p, now)
        .map(g => ({ name: g.name, put: g.runs.find(([from]) => from === 0)?.[2] ?? 0 }))
        .filter(g => g.put),
      sum = set.reduce((s, g) => s + g.put, 0),
      names = listed(set.map(g => g.name)),
      have = `${num(cu)} of ${num(be.monthsOf)} months are there now.`;
    if (be.v == null || cu == null || cu >= be.monthsOf)
      out.push(...(sum ? [`${money(sum)} a month is set aside for ${names}.`] : []));
    else if (!sum) out.push(`It fills your emergency fund first: ${have}`);
    else if (left - sum < 1)
      out.push(`All of it goes to ${names} for now. Your emergency fund fills after that: ${have}`);
    else
      out.push(
        `${money(sum)} a month of that goes to ${names}, and the other ${money(left - sum)} fills your emergency fund: ${have}`
      );
  }
  if (nc.n) return out.join(' ');
  if (ret.planAge != null && (left >= 0 || off))
    out.push(`On this plan, work is optional around age ${Math.round(ret.planAge)}.`);
  else if (left >= 0 || off)
    out.push('Work being optional is not in view yet. The steps below are what bring it closer.');
  return out.join(' ');
}

// The money each month as rows that add up: in, each part out, and what is left.
/** @param {Plan} p */
function month(p, off) {
  const t = takeHome(p).v,
    left = leftOver(p).v,
    waits = notCounted(p).needs('left'); // a debt with no amount: its payment and what is left say so (third part)
  if (t == null || (left == null && !waits)) return [];
  const names = ['Home', 'Food', 'Getting around', 'Bills', 'Fun and the rest'],
    /** @type {any[][]} */
    groups = SPEND_KEYS.map((k, i) => [names[i], val(p, k) ?? 0]).filter(r => Number(r[1]) > 0),
    known = groups.reduce((s, r) => s + Number(r[1]), 0),
    other = Math.round(Number(spending(p).v) - known);
  /** @type {any[]} */
  const rows = [
    ['Comes in, after tax', t],
    ...groups.map(([n, v]) => [n, -v]),
    other > 0 && [unnamed(p) >= 100 ? 'Not yet named' : 'Yearly costs, family, giving', -other],
    waits ? ['Debt payments', null, waits] : minimums(p).v > 0 && ['Debt payments', -minimums(p).v],
    waits
      ? ['Left over', null, waits]
      : [left >= 0 ? 'Left over' : off ? 'To cover' : isRetired(p) ? 'From savings' : 'Short', left],
  ];
  return rows.filter(Boolean);
}

/** @param {Plan} p */
function worth(p) {
  const biz = business(p).net,
    nc = notCounted(p);
  // The third part is what a row says in place of its amount while a line of it has no amount yet.
  return [
    ['Cash', bucket(p, 'cash'), 'cash'],
    ['Retirement accounts', bucket(p, 'retire'), 'retire'],
    ['Other investments', bucket(p, 'invest'), 'invest'],
    ['Home', bucket(p, 'home'), 'home'],
    ['Your business', Math.round(biz)],
    ['Owed', -soFar(p, 'owed'), 'owed'],
    ['Net worth', netWorth(p).v, 'nw'],
  ]
    .filter(r => r[1] || r[2] === 'nw' || nc.needs(r[2]))
    .map(([label, v, k]) => (nc.needs(k) ? [label, null, nc.total(k)] : [label, v]));
}

// How the plan stands on the measures planners use most, each with its target. ok: true, false, or null (no number).
// The emergency fund is not here: it has its own target (Rule of 5) at the top, and one page has one target for it.
const ROWS = ['save', 'housing', 'back', 'retrate', 'retire', 'util', 'draw', 'debt'];
/** @param {Plan} p */
function health(p, off) {
  const all = ratios(p),
    retired = isRetired(p);
  return ROWS.filter(id => !off || id !== 'save') // on hold during time off: the top of the page says so
    .map(id => all.find(r => r.id === id))
    .filter(r => r && r.v != null && (r.id !== 'debt' || (retired && r.v > 0)))
    .slice(0, 6)
    .map(r => ({ label: r.label, show: r.show, target: r.target, ok: r.ok }));
}

/** @param {Plan} p */
function retire(p, now) {
  if (isRetired(p)) return null;
  const ret = retirement(p, now);
  const nc = notCounted(p);
  // A line with no amount: the block stays, and says what it needs in place of a number or an age.
  if (ret.fi == null)
    return nc.n
      ? [
          ['Invested today', nc.total('invested')],
          ['Work optional, on this plan', nc.needs('fi')],
        ]
      : null;
  const careful = structuredClone(p);
  careful.assume = { ...careful.assume, realReturn: Math.max(0.01, returnOf(p) - CAREFUL) };
  // A lower return also marks down less the money that comes later (Social Security), which can make the number
  // needed smaller. The cautious line is about slower growth, so it never reads sooner than the plan's own age.
  const slowAt = forecast(careful, now)?.fiAge,
    slow = slowAt == null || ret.planAge == null ? slowAt : Math.max(slowAt, ret.planAge),
    yrs = ret.planAge != null && ret.planAge <= ret.stop ? ret.stop - Math.round(ret.planAge) : null, // the age shown
    sooner = yrs == null ? null : yrs ? `about ${yrs} ${yrs === 1 ? 'year' : 'years'} sooner` : 'at about that age',
    age = x => nc.needs('fi') ?? (x == null ? 'Not in view yet' : `About age ${Math.round(x)}`);
  return [
    ['Invested today', nc.total('invested', ret.invested)],
    ['Needed to stop working', money(ret.fi)],
    ['Going in each month now', retireBlank(p) ? 'not counted yet' : money(ret.monthly)],
    ['Work optional, on this plan', age(ret.planAge)],
    [`If returns run ${CAREFUL * 100} points lower`, age(slow)],
    // The age asked for: how much sooner the plan gets there or, only when it falls short, what that age takes.
    nc.needs('fi')
      ? [`To stop at ${ret.stop}`, nc.needs('fi')]
      : sooner != null
        ? [`You asked for ${ret.stop}.`, `This plan gets there ${sooner}.`]
        : ret.need > 0 && [`To stop at ${ret.stop}`, `${money(ret.need)} a month`],
  ].filter(Boolean);
}

/** @param {Plan} p */
function tax(p) {
  const t = taxes(p),
    lean = rothLean(p);
  if (!t) return null;
  return (
    `About ${money(t.total)} a year, ${pct(t.effective)} of ${money(t.gross)}${t.estimated ? ' (estimated pay)' : ''}. ` +
    `The next dollar is taxed at ${pct(t.marginal)}.` +
    (lean && !isRetired(p) ? ` ${lean.line}` : '')
  );
}

/** @param {Plan} p */
function dates(p, now) {
  /** @type {any[]} */
  const out = [];
  // A month that is short has no honest dates yet, and a mortgage with no payment typed has no date of its own.
  if ((leftOver(p).v ?? 0) < 0) return [];
  const loose = new Set(
      realDebts(p)
        .filter(d => DEBT_KINDS[d.kind]?.inSpending && typeof d.min !== 'number')
        .map(d => d.id)
    ),
    all = realDebts(p).filter(d => !d.pif),
    dd = debtDates(p, now);
  out.push(
    ...keyDates(p, now).filter(d => !loose.has(d.id) && !(d.id === 'debtfree' && loose.size)),
    ...(loose.size && all.length > loose.size + 1 ? [{ label: 'All but the mortgage gone', m: dd.rest }] : []),
    ...goalPlans(p, now).map(g => ({ label: `Money for ${g.name}`, m: g.at }))
  );
  return out
    .filter(d => d.m > 0 && d.m <= 45 * 12)
    .sort((x, y) => x.m - y.m)
    .filter(
      (d, i, xs) => !(d.id && xs.some((y, j) => j > i && y.m === d.m && ['heavyfree', 'debtfree'].includes(y.id)))
    )
    .map(d => [plain(d.label), monthYear(addMonths(now, d.m))])
    .concat(
      keyDates(p, now)
        .filter(d => d.waits && ['debtfree', 'littlee', 'bige', 'fi'].includes(d.id))
        .map(d => [plain(d.label), d.waits])
    );
}

// The page. steps: up to five things to do now, then up to two that wait their turn.
/** @param {Plan} p */
export function onePage(p, now = new Date()) {
  const open = candidates(p, now)
      .filter(m => !setAside(p, m.id, now))
      .map(m => sized(m, now)),
    start = open.filter(m => !m.waits).slice(0, 5),
    then = open.filter(m => m.waits && (m.date || m.needs)).slice(0, 2),
    got = pieces(p),
    net = safety(p),
    away = timeOff(p, now),
    sr = savingsRate(away?.plan ?? p),
    off = away?.short ? away : null, // with a pay stopped and nothing left over: what has to be covered until it is back
    left = leftOver(away?.plan ?? p).v,
    comes = takeHome(away?.plan ?? p).v,
    dd = debtDates(p, now),
    debts = realDebts(p).filter(d => !d.pif && !DEBT_KINDS[d.kind]?.inSpending),
    be = bigE(p),
    cu = cushion(p).v,
    nc = notCounted(p),
    draw = isRetired(p) ? retiredDraw(p) : null;
  return {
    day: now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    who: who(p),
    line: bottomLine(p, now),
    top: [
      {
        label: 'Net worth',
        value: nc.total('nw', netWorth(p).v),
        sub: nc.why('nw') || 'What you have less what you owe',
      },
      {
        label: off
          ? 'To cover each month'
          : left < 0
            ? draw
              ? 'From savings each month'
              : 'Short each month'
            : 'Left each month',
        value: nc.needs('left') ?? money(left == null ? null : Math.abs(left)),
        sub: comes == null ? nc.why('left') : `of ${money(comes)} coming in${away ? ` until ${away.back}` : ''}`,
      },
      {
        label: 'Emergency fund',
        value: nc.needs('cushion') ?? (cu == null ? UNKNOWN : mo(cu)),
        sub: be.v == null ? '' : `Goal: ${num(be.monthsOf)} months, ${money(be.v)}`,
      },
      draw
        ? {
            label: 'Taken from savings',
            value: !draw.gap ? 'Nothing' : Number.isFinite(draw.share) ? pct(draw.share, 1) : UNKNOWN,
            sub: draw.gap ? 'a year, of what is invested' : 'What comes in covers it',
          }
        : {
            label: 'Savings rate',
            // The lead is the same on every screen: what goes in now, then what is possible once the left-over goes in too.
            value: nc.needs('left') ?? (off ? 'On hold' : sr.v == null ? UNKNOWN : pct(sr.going > 0 ? sr.going : sr.v)),
            sub: nc.needs('left')
              ? 'waits for what is left each month'
              : off || sr.v == null
                ? `It starts ${off ? `again in ${off.back}` : 'once pay and spending are in'}`
                : sr.sure
                  ? 'of what you earn is saved'
                  : `${sr.going > 0 ? `is going in now. ${pct(sr.v)} ` : ''}is possible, ${sr.iff}`,
          },
      {
        label: 'Debt, not the mortgage',
        value: nc.total(
          'owed',
          debts.reduce((s, d) => s + d.bal, 0)
        ),
        sub: nc.needs('paid')
          ? `Its date ${nc.needs('paid')}`
          : !debts.length
            ? 'Nothing owed'
            : left < 0 && !off
              ? `Its date comes once the ${money(-left)} gap closes`
              : dd.rest == null
                ? 'No date in view yet'
                : dd.two
                  ? `High-interest part gone ${monthYear(addMonths(now, dd.heavy))}`
                  : `Gone by ${monthYear(addMonths(now, dd.rest))}`,
      },
    ],
    steps: (start.length || then.length ? start : [sized(payday(now), now)]).map(m => ({
      title: plain(m.title),
      when: m.when,
      // The small print says a goal is priced at its date, so a step leaves today's price out: it keeps to one line.
      why: plain(m.why).replace(/ \(\$[\d,]+ today\)/, ''),
    })),
    then: then.map(m => ({ title: plain(m.title).replace(/^Then (.)/, (_, c) => c.toUpperCase()), when: m.when })),
    month: month(away?.plan ?? p, !!off),
    worth: worth(p),
    health: health(p, off),
    goals: rankedGoals(p, now).map(g => ({
      name: g.name.replace(/^(a|the|your) /, '').replace(/^./, c => c.toUpperCase()),
      cost: money(g.price),
      by: g.at == null ? null : g.by,
      month: g.at == null ? cap(g.undated) : g.monthly ? g.each : 'Covered',
      note: [g.priceSay, !g.fits && `Wanted by ${g.want}.`].filter(Boolean).join(' '),
    })),
    protect: net.items.map(i => ({
      label: plain(i.label),
      // Cover through a job with no amount given: there is some, and whether it is enough is not known.
      ok: i.label === 'Life insurance' && p.a?.life === 'work' && val(p, 'life_amt') == null ? null : i.ok,
      needs: i.needs,
    })),
    retire: retire(p, now),
    // Once work stops: the amount with tax, Social Security, a pension, spending by age, the ladder, health cover,
    // guardrails. Each a slim line with its math (math/stopwork.js). null until the plan has its number.
    after: afterLines(p, now),
    tax: tax(p),
    // "Does this spending match your values?": two lines, or the one tap to start. No piece of the plan waits for it.
    values: valuesLine(p),
    dates: dates(p, now).slice(0, 7),
    pieces: got,
    have: got.filter(x => x.ok).length,
    of: got.length,
    fine:
      'In today\u2019s dollars. ' +
      (goalPlans(p, now).some(g => g.price !== g.rise.today)
        ? 'A goal is priced at its date, by how such prices have moved. '
        : '') +
      `Investments are assumed to grow ${pct(returnOf(p))} a year after inflation, and ${pct(drawOf(p), 1)} ` +
      'a year is taken out once work stops. Real returns will differ. Education and coaching, not investment, tax or legal advice.',
  };
}
