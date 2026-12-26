// SPDX-License-Identifier: AGPL-3.0-only
// The one-page plan: what a planner would hand across the table, from the numbers the plan already has. It fits one
// sheet of paper. Every number here is read from the same math as the rest of the app, so no page disagrees with
// another. pieces() is the checklist behind it: what a planner asks for, what is in, where to add the rest. Pure.
import { val, takeHome, spending, minimums, leftOver, netWorth, cushion, bigE } from './picture.js?v=ce0b67e1';
import { savingsRate, blankDebts, savingNow } from './picture.js?v=ce0b67e1';
import { notCounted } from './waits.js?v=ce0b67e1';
import { bucket, realDebts, isHeavy, couple, SPEND_KEYS, rateAssumed, rateOf } from './picture.js?v=ce0b67e1';
import { goalPlans } from './goalplans.js?v=ce0b67e1';
import { retirement, returnOf, drawOf } from './retire.js?v=ce0b67e1';
import { retiredDraw } from './flow.js?v=ce0b67e1';
import { forecast } from './forecast.js?v=ce0b67e1';
import { keyDates, debtDates, safety } from './outlook.js?v=ce0b67e1';
import { ratios } from './ratios.js?v=ce0b67e1';
import { taxes } from './tax.js?v=ce0b67e1';
import { rothLean } from './accounts.js?v=ce0b67e1';
import { candidates, setAside, payday } from './moves.js?v=ce0b67e1';
import { sized } from './todo.js?v=ce0b67e1';
import { unnamed } from './gaps.js?v=ce0b67e1';
import { isRetired } from './income.js?v=ce0b67e1';
import { DEBT_KINDS, GONE } from './rules.js?v=ce0b67e1';
import { money, pct, num, monthYear, addMonths } from './fmt.js?v=ce0b67e1';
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
const counts = p => list(p.a?.dependents).some(x => !['none', 'pet'].includes(x));

// ---- What a planner asks for ----
// Each piece: is it in (true), is it still to find out (false), and the question that adds it. A piece that does not
// apply to this person is not on the list.
/** @param {Plan} p */
export function pieces(p) {
  const a = p.a ?? {},
    earning = ['job', 'gigs', 'self'].includes(a.work),
    retired = isRetired(p),
    told = k => a[k] !== undefined && a[k] !== null && !['unsure', 'idk'].includes(a[k]),
    debts = realDebts(p).filter(d => !d.pif),
    has = (p.accounts ?? []).filter(x => !GONE.includes(x.status)),
    split = SPEND_KEYS.every(k => val(p, k) != null) && unnamed(p) < 100;
  return [
    ['Money in', takeHome(p).v != null, a.pay_amt == null && earning ? 'pay_amt' : 'sources'],
    earning && a.work !== 'job' ? ['Taxes on your own pay', told('tax_aside'), 'tax_aside'] : null,
    ['Spending, by group', split, SPEND_KEYS.find(k => val(p, k) == null) ?? 'actual'],
    ['Costs that come once a year', told('yearly'), 'yearly'],
    debts.length || blankDebts(p).length || !a.debts_done
      ? [
          'Each debt, with its rate',
          // A debt on the list with no balance yet keeps this piece open.
          !!a.debts_done && !blankDebts(p).length && debts.every(d => !d.rough && (!rateAssumed(d) || rateOf(d) === 0)),
          'debts',
        ]
      : null,
    [
      'Each account and its balance',
      !!a.accounts_done && has.every(x => typeof x.bal === 'number' && !x.rough),
      'accounts',
    ],
    a.work === 'job' ? ['Match at work', told('match'), 'match'] : null,
    ['Health insurance', told('health'), 'health'],
    counts(p) && !retired
      ? ['Life insurance', a.life === 'no' || val(p, 'life_amt') != null, a.life ? 'life_amt' : 'life']
      : null,
    earning ? ['Pay if you cannot work', told('disability'), 'disability'] : null,
    bucket(p, 'retire') > 0 ? ['Who gets your accounts', told('benef'), 'benef'] : null,
    ['Will', told('will'), 'will'],
    ['Someone to decide for you', told('proxy'), 'proxy'],
    [
      'Big goals ahead',
      a.goal_kind === 'none' || goalPlans(p).length > 0,
      a.goal_kind ? (a.goal_amt == null ? 'goal_amt' : 'goal_when') : 'goal_kind',
    ],
    retired ? null : ['When work is optional', told('retire_age'), 'retire_age'],
    ['How you file, and your state', !!a.filing && !!a.state, a.filing ? 'state' : 'filing'],
  ]
    .filter(Boolean)
    .map(([label, ok, to]) => ({ label, ok: !!ok, to: to === 'actual' ? to : `q/${to}?from=onepage` }));
}

// The app's own names in the words of someone who has never opened it: the page is often read by a parent, a partner
// or another adviser.
const PLAIN = [
  [/your cushion\b/, 'your emergency fund'],
  [/^Work optional \(FI\)$/, 'Work optional'],
  [/^Heavy debt \(8% and up\) gone$/, 'High-interest debt gone'],
  [/^Not yet accounted for paid off$/, 'The rest of what you owe paid off'],
  [/your FI number/, 'the amount you need'],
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
  const t = takeHome(p).v,
    left = leftOver(p).v,
    heavy = realDebts(p).filter(d => isHeavy(d)),
    dd = debtDates(p, now),
    ret = retirement(p, now),
    be = bigE(p),
    cu = cushion(p).v,
    when = m => monthYear(addMonths(now, m)),
    nc = notCounted(p),
    out = [];
  if (left == null) return 'Add what comes in and what goes out, and this page fills in.';
  if (isRetired(p)) {
    const d = retiredDraw(p);
    return d && d.gap > 0
      ? `${money(t)} a month comes in and ${money(t - left)} goes out. The other ${money(d.gap)} comes from savings: ` +
          `${pct(d.share, 1)} of what is invested a year, ${d.ok ? 'inside' : 'above'} the ${pct(drawOf(p))} this plan is built on.`
      : `${money(t)} a month comes in, and it covers the ${money(t - left)} that goes out. Savings can stay where they are.`;
  }
  if (left < 0)
    out.push(
      p.a?.work === 'between'
        ? `${money(t)} a month comes in while you look, and ${money(t - left)} goes out. Your cash covers the rest for about ` +
            `${num(cu)} months even if nothing comes in.`
        : `${money(-left)} more goes out each month than comes in. Closing that gap comes before everything else.`
    );
  else out.push(`${money(t)} a month comes in and ${money(left)} of it is left over.`);
  if (nc.n) out.push(`${nc.say}, so the dates wait for them.`);
  else if (left > 0 && heavy.length && dd.heavy != null)
    out.push(`It goes to your high-interest debt first, which is gone by ${when(dd.heavy)}.`);
  else if (left > 0 && be.v != null && cu != null && cu < be.monthsOf)
    out.push(`It fills your emergency fund first: ${num(cu)} of ${num(be.monthsOf)} months are there now.`);
  const set = goalPlans(p, now).filter(g => g.monthly && !g.starts && g.fits),
    sum = set.reduce((s, g) => s + g.monthly, 0);
  if (left > 0 && sum) out.push(`${money(sum)} a month is set aside for ${set.map(g => g.name).join(' and ')}.`);
  if (nc.n) return out.join(' ');
  if (ret.planAge != null && left >= 0)
    out.push(`On this plan, work is optional around age ${Math.round(ret.planAge)}.`);
  else if (left >= 0) out.push('Work being optional is not in view yet. The steps below are what bring it closer.');
  return out.join(' ');
}

// The money each month as rows that add up: in, each part out, and what is left.
/** @param {Plan} p */
function month(p) {
  const t = takeHome(p).v,
    left = leftOver(p).v;
  if (t == null || left == null) return [];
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
    minimums(p).v > 0 && ['Debt payments', -minimums(p).v],
    [left >= 0 ? 'Left over' : isRetired(p) ? 'From savings' : 'Short', left],
  ];
  return rows.filter(Boolean);
}

/** @param {Plan} p */
function worth(p) {
  const biz = netWorth(p).v == null ? 0 : netWorth(p).v - ownTotal(p) + owedTotal(p),
    nc = notCounted(p);
  // The third part is what a row says in place of its amount while a line of it has no amount yet.
  return [
    ['Cash', bucket(p, 'cash'), 'cash'],
    ['Retirement accounts', bucket(p, 'retire'), 'retire'],
    ['Other investments', bucket(p, 'invest'), 'invest'],
    ['Home', bucket(p, 'home'), 'home'],
    ['Your business', Math.round(biz)],
    ['Owed', -owedTotal(p), 'owed'],
    ['Net worth', netWorth(p).v, 'nw'],
  ]
    .filter(r => r[1] || r[2] === 'nw' || nc.needs(r[2]))
    .map(([label, v, k]) => [label, v, nc.needs(k) ? nc.total(k, k === 'nw' ? v : Math.abs(v ?? 0)) : undefined]);
}
const ownTotal = p => ['cash', 'retire', 'invest', 'home'].reduce((s, b) => s + (bucket(p, b) ?? 0), 0);
const owedTotal = p => realDebts(p).reduce((s, d) => s + d.bal, 0);

// How the plan stands on the measures planners use most, each with its target. ok: true, false, or null (no number).
// The emergency fund is not here: it has its own target (Rule of 5) at the top, and one page has one target for it.
const ROWS = ['save', 'housing', 'back', 'retrate', 'retire', 'util', 'draw', 'debt'];
/** @param {Plan} p */
function health(p) {
  const all = ratios(p),
    retired = isRetired(p);
  return (
    ROWS.map(id => all.find(r => r.id === id))
      .filter(r => r && r.v != null && (r.id !== 'debt' || (retired && r.v > 0)))
      .slice(0, 6)
      // The savings rate counts what is left over as saved. Until money goes to savings, it is what is possible.
      .map(r => ({
        label: r.label,
        show: r.show,
        target: r.target,
        ok: r.ok,
        possible: r.id === 'save' && !savingNow(p),
      }))
  );
}

/** @param {Plan} p */
function retire(p, now) {
  if (isRetired(p)) return null;
  const ret = retirement(p, now);
  if (ret.fi == null) return null;
  const careful = structuredClone(p);
  careful.assume = { ...careful.assume, realReturn: Math.max(0.01, returnOf(p) - CAREFUL) };
  const slow = forecast(careful, now)?.fiAge,
    nc = notCounted(p),
    yrs = ret.planAge != null && ret.planAge <= ret.stop ? ret.stop - Math.round(ret.planAge) : null, // the age shown
    sooner = yrs == null ? null : yrs ? `about ${yrs} ${yrs === 1 ? 'year' : 'years'} sooner` : 'at about that age',
    age = x => nc.needs('fi') ?? (x == null ? 'Not in view yet' : `About age ${Math.round(x)}`);
  return [
    ['Invested today', nc.total('invested', ret.invested)],
    ['Needed to stop working', money(ret.fi)],
    ['Going in each month now', money(ret.monthly)],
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
  const short = (leftOver(p).v ?? 0) < 0;
  // A month that is short has no honest dates yet, and a mortgage with no payment typed has no date of its own.
  if (short) return [];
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
    ...goalPlans(p, now).map(g => ({ label: `Money for ${g.name}`, m: g.fits ? g.months : null }))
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
    sr = savingsRate(p).v,
    left = leftOver(p).v,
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
      { label: 'Net worth', value: nc.total('nw', netWorth(p).v), sub: nc.say || 'What you have less what you owe' },
      {
        label: left < 0 ? (draw ? 'From savings each month' : 'Short each month') : 'Left each month',
        value: left == null ? '?' : money(Math.abs(left)),
        sub: `of ${money(takeHome(p).v)} coming in`,
      },
      {
        label: 'Emergency fund',
        value:
          cu == null
            ? '?'
            : nc.needs('cash') && !cu
              ? nc.needs('cash')
              : `${nc.needs('cash') ? 'at least ' : ''}${num(cu)} months`,
        sub: be.v == null ? '' : `Goal: ${num(be.monthsOf)} months, ${money(be.v)}`,
      },
      draw
        ? {
            label: 'Taken from savings',
            value: Number.isFinite(draw.share) ? pct(draw.share, 1) : '?',
            sub: 'a year, of what is invested',
          }
        : {
            label: 'Savings rate',
            value: sr == null ? '?' : pct(sr),
            sub: `${savingNow(p) ? '' : 'is possible, '}if what is left over is saved`,
          },
      {
        label: 'Debt, not the mortgage',
        value: nc.total(
          'owed',
          debts.reduce((s, d) => s + d.bal, 0)
        ),
        sub: nc.needs('owed')
          ? `Its date ${nc.needs('owed')}`
          : !debts.length
            ? 'Nothing owed'
            : left < 0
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
      why: plain(m.why),
    })),
    then: then.map(m => ({ title: plain(m.title).replace(/^Then (.)/, (_, c) => c.toUpperCase()), when: m.when })),
    month: month(p),
    worth: worth(p),
    health: health(p),
    goals: goalPlans(p, now).map(g => ({
      name: g.name.replace(/^(a|the|your) /, '').replace(/^./, c => c.toUpperCase()),
      cost: money(g.price),
      by: g.by,
      month: g.monthly ? `${money(g.monthly)} a month` : 'Covered',
      fits: g.fits,
    })),
    protect: net.items.map(i => ({
      label: plain(i.label),
      // Cover through a job with no amount given: there is some, and whether it is enough is not known.
      ok: i.label === 'Life insurance' && p.a?.life === 'work' && val(p, 'life_amt') == null ? null : i.ok,
    })),
    retire: retire(p, now),
    tax: tax(p),
    dates: dates(p, now).slice(0, 7),
    pieces: got,
    have: got.filter(x => x.ok).length,
    of: got.length,
    fine:
      `In today’s dollars. Investments are assumed to grow ${pct(returnOf(p))} a year after inflation, and ${pct(drawOf(p), 1)} ` +
      'a year is taken out once work stops. Real returns will differ. Education and coaching, not investment, tax or legal advice.',
  };
}
