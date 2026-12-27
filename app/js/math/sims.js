// SPDX-License-Identifier: AGPL-3.0-only
// The simulators (the game's twelve, rebuilt on the app's plan). Each takes the plan and a few tapped answers and
// returns rows, one plain line, the math, and often a changed copy (q) to compare. The saved plan is not touched. Pure.
import { GONE, RULES, SIM, levelPayment } from './rules.js?v=2290ca62';
import { val, usableCash, bucket, hasPay, takeHome, spending, minimums, couple, payOf } from './picture.js?v=2290ca62';
import { realDebts, isHeavy, minimumOf, rateOf } from './picture.js?v=2290ca62';
import { retirement, returnOf } from './retire.js?v=2290ca62';
import { payoff, drawTax, noDebt } from './debt.js?v=2290ca62';
import { MONEY } from './sims-money.js?v=2290ca62';
import { taxes } from './tax.js?v=2290ca62';
import { stopAge } from './goalplans.js?v=2290ca62';
import { labelOf } from './flow.js?v=2290ca62';
import { typicalHome, moveTax } from './homes.js?v=2290ca62';
import { money, pct, num, UNKNOWN } from './fmt.js?v=2290ca62';
import { simWaits, whenIn } from './waits.js?v=2290ca62';
import { putsIn } from './forecast.js?v=2290ca62';
import { isRetired } from './income.js?v=2290ca62';
/** @typedef {import('../types.js').Plan} Plan */

/** @param {Plan} p */
const copy = p => {
  const q = structuredClone(p);
  q.a ??= {};
  return q;
};
const fv = (amount, years, r) => amount * (1 + r) ** Math.max(0, years);
/** @param {Plan} p */
const yearsLeft = p => Math.max(0, stopAge(p) - (val(p, 'age') ?? 30));

// Money a month: more or less coming in, more or less going out. Spare money goes where the plan sends it
// (heavy debt first, otherwise investing); a shortfall shows in what is left over.
function shift(q, dIn, dOut) {
  const net = dIn - dOut;
  q.a.adj_out = (q.a.adj_out ?? 0) + dOut;
  q.a.adj_in = (q.a.adj_in ?? 0) + dIn;
  if (net > 0 && !realDebts(q).some(isHeavy)) {
    q.a.adj_in -= net;
    q.a.adj_invest = (q.a.adj_invest ?? 0) + net;
  }
  return q;
}
const leftBy = v =>
  v == null ? 'Not known yet' : v ? `${money(Math.abs(v))} ${v < 0 ? 'less' : 'more'} left over` : 'The same left over';
const more = v => (v ? `${money(v)} a month` : 'The same');
// A one-time cost out of q, a copy: cash first (the biggest account first), then investments. cashOnly: cash alone.
const CASH = ['checking', 'savings', 'hysa', 'cashhome'];
export function once(amount, q, cashOnly = false) {
  for (const k of cashOnly ? CASH : [...CASH, 'brokerage', 'otheracct', 'crypto', 'hsa', 'roth', 'ira', 'k401'])
    for (const a of (q.accounts ?? [])
      .filter(x => x.kind === k && !x.biz && x.status !== 'locked' && !GONE.includes(x.status))
      .sort((x, y) => (y.bal ?? 0) - (x.bal ?? 0))) {
      const take = Math.min(amount, Math.max(0, a.bal ?? 0));
      a.bal -= take;
      amount -= take;
    }
  if (amount > 0) q.a.adj_owed = (q.a.adj_owed ?? 0) + amount; // still to find: every date pays it back first
  return q;
}
/** @param {Plan} p */
const instead = (p, amount) => [
  `Invested until age ${stopAge(p)} instead`,
  money(fv(amount, yearsLeft(p), returnOf(p))),
];
// The most (of the values tried) that still gets you there by your age, when today's plan does.
/** @param {Plan} p */
const most = (p, vals, make) =>
  retirement(p).onTrack ? (vals.filter(v => retirement(make(v)).onTrack).pop() ?? null) : null;

// What a move changes in a month of spending: housing, the share of everything else, health cover.
const moveCosts = (p, x) =>
  x.rent + Math.round(x.other * ((spending(p).v ?? 0) - (val(p, 'spend_home') ?? 0))) + (x.health ?? 0);

export const RUN = {
  ...MONEY,
  payoff(p, x, now = new Date()) {
    const d = realDebts(p).find(z => z.id === x.debt) ?? realDebts(p)[0];
    if (!d) return { rows: [], line: noDebt(p, now), how: '' };
    const a = payoff([d]),
      b = payoff([d], { extra: x.extra }),
      g = (1 + returnOf(p)) ** (1 / 12),
      pay = minimumOf(d);
    if (a.months == null || b.months == null)
      return {
        rows: [['Paid off with the extra', b.months == null ? 'not in view' : `in ${b.months} months`]],
        line: 'At the minimum this debt never reaches $0, so the extra goes to the debt.',
        how: '',
      };
    const grow = (monthly, n) => {
      let s = 0;
      for (let i = 0; i < n; i += 1) s = s * g + monthly;
      return s;
    };
    const debtFirst = grow(pay + x.extra, a.months - b.months),
      investFirst = grow(x.extra, a.months),
      when = whenIn(p, now);
    return {
      rows: [
        ['Paid off', `${when(a.months, true)} → ${when(b.months)}`],
        ['Interest you skip', money(a.interest - b.interest)],
        [`Debt first: invested by ${when(a.months)}`, money(debtFirst)],
        ['Invest first: invested by then', money(investFirst)],
      ],
      line:
        debtFirst >= investFirst
          ? `Paying the ${labelOf(d)} first comes out ${money(debtFirst - investFirst)} ahead, and it's a sure thing.`
          : `Investing comes out ${money(investFirst - debtFirst)} ahead on paper, but the market ` +
            `isn't a sure thing and a paid-off debt is.`,
      how:
        `The ${labelOf(d)} charges ${pct(rateOf(d), 1)}. Investing is assumed to earn ` +
        `${pct(returnOf(p))} a year after inflation. Your plan treats ${pct(RULES.heavyApr)} and ` +
        `up as pay-first. Both ways end debt free by the same month; the question is how much is ` +
        `invested by then.`,
    };
  },
  car(p, x) {
    const q = copy(p),
      n = { l48: 48, l72: 72 }[x.how],
      pay = n ? levelPayment(x.price, x.rate, n) : 0;
    if (n)
      q.debts = [...(q.debts ?? []), { id: 'sim-car', kind: 'car', bal: x.price, rate: x.rate, min: Math.round(pay) }];
    else once(x.price, q);
    return {
      q,
      rows: [
        n ? ['The payment', `${money(pay)} a month for ${n / 12} years`] : ['Paid in cash', money(x.price)],
        n ? ['Interest over the loan', money(pay * n - x.price)] : null,
        instead(p, x.price),
      ].filter(Boolean),
      line: n
        ? `The loan adds ${money(pay * n - x.price)} in interest to a ${money(x.price)} car.`
        : `Cash means no interest. It comes out of your emergency fund first.`,
      how: 'Insurance, gas and repairs are not counted here; they are in your Getting around number.',
    };
  },
  roth(p, x) {
    const G = (1 + returnOf(p)) ** yearsLeft(p),
      roth = x.amount * (1 - x.now) * G,
      pre = x.amount * G * (1 - x.later);
    return {
      rows: [
        [`Roth: yours at age ${stopAge(p)}`, money(roth)],
        ['Pre-tax: yours after tax', money(pre)],
      ],
      line:
        x.later > x.now
          ? `Roth comes out ${money(roth - pre)} ahead for this year's money.`
          : x.later < x.now
            ? `Pre-tax comes out ${money(pre - roth)} ahead for this year's money.`
            : 'They tie. Roth wins only if your tax rate is higher later than now.',
      how:
        `${money(x.amount)} of pay. Roth: pay ${pct(x.now)} tax now, grow ${yearsLeft(p)} years, ` +
        `take it out tax free. Pre-tax: grow all of it, then pay ${pct(x.later)} on the way out. ` +
        `They tie when the rate later equals the rate now.`,
    };
  },
  job(p, x) {
    const q = shift(copy(p), x.pay, 0);
    q.a.match_amt = (q.a.match_amt ?? 0) + x.match;
    return {
      q,
      rows: [
        ['Take-home change', `${money(x.pay * 12)} a year`],
        x.match ? ['Match change', `${money(x.match * 12)} a year`] : null,
      ].filter(Boolean),
      line:
        x.pay >= 0
          ? 'A raise only moves your dates if it gets saved. Here it goes where your plan sends spare money.'
          : 'Less pay shows up in what is left over each month.',
      how: 'Take-home is after taxes. The match is what the employer adds to retirement each month.',
    };
  },
  break(p, x) {
    // With two incomes the other one keeps coming in, so the time off costs only what that pay does not cover.
    const { stays, out } = breakMonth(p, x),
      skip = (retirement(p).monthly ?? 0) - putsIn(p, [whose(p, x)]), // the other one's saving goes on
      make = m => shift(once(m * out + m * skip, copy(p)), x.back * offPay(p, x), 0);
    const cost = x.months * out,
      cash = usableCash(p) ?? 0,
      short = cost - cash,
      invested = (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0),
      max = most(p, [1, 2, 3, 6, 9, 12, 18, 24, 36], make);
    return {
      q: make(x.months),
      rows: [
        ['Cost of the time off', money(cost)],
        [
          'Where it comes from',
          short <= 0
            ? 'your cash covers it'
            : short <= invested
              ? `${money(cash)} from cash, ${money(short)} from investments`
              : `${money(cash)} from cash${invested ? `, ${money(invested)} from investments` : ''}, ` +
                `${money(short - invested)} still to find`,
        ],
        max ? ['Most time off that still gets you there', `${max} months`] : null,
      ].filter(Boolean),
      line:
        `${x.months} months off costs ${money(cost)}, plus the saving you skip while away.` +
        (short > 0 && invested > 0 ? drawTax(p) : ''),
      how:
        `${money(out)} a month of spending and minimums` +
        (stays > 0 ? `, after the ${money(stays)} a month that still comes in` : '') +
        `, times ${x.months} months, with ${stays > 0 ? 'that one pay stopped' : 'no pay'}. ` +
        `Retirement saving pauses for those months.`,
    };
  },
  side(p, x) {
    const net = ((x.hours * 52) / 12) * x.rate * (1 - SIM.sideTax),
      // An hour of the job today, when there is one: money from family or school is not pay for an hour of work.
      job = hasPay(p) && takeHome(p).v > 0 ? takeHome(p).v / SIM.workHours : null,
      hr = x.rate * (1 - SIM.sideTax);
    return {
      q: shift(copy(p), net, 0),
      rows: [
        ['Comes in a month', `${money(net)} after setting aside ${pct(SIM.sideTax)} for tax`],
        [
          'An hour, after tax',
          job == null ? money(hr) : `${money(hr)} (an hour of your pay now is about ${money(job)})`,
        ],
      ],
      line:
        job == null
          ? `No pay from work is in your plan today, so this would be the first: ${money(net)} a month.`
          : Math.round(hr) === Math.round(job)
            ? 'An hour of this pays about the same as an hour of your job.'
            : hr > job
              ? 'An hour of this pays more than an hour of your job.'
              : 'An hour of this pays less than an hour of your job, so it has to be worth it another way.',
      how:
        `${x.hours} hours a week × ${money(x.rate)} × 52 / 12, less ${pct(SIM.sideTax)} for tax. ` +
        (job == null ? '' : `Your hourly pay assumes a full-time month (${Math.round(SIM.workHours)} hours).`),
    };
  },
  kid(p, x) {
    const q = copy(p);
    q.a.adj_in = (q.a.adj_in ?? 0) - x.cost - x.care; // years of cost, not forever: what is left falls, not the FI number
    const total = x.cost * 12 * 18 + x.care * 12 * 5;
    return {
      q,
      rows: [
        ['The first 5 years', `${money(x.cost + x.care)} a month`],
        ['After that, to 18', `${money(x.cost)} a month`],
        ['Over 18 years', money(total)],
      ],
      line: `Left over shows the first five years, the tightest ones.`,
      how: 'Childcare is counted for 5 years, the rest for 18. Costs are in today’s dollars.',
    };
  },
  city(p, x) {
    const dOut = moveCosts(p, x),
      tax = moveTax(p, x.tax),
      net = tax == null ? null : x.pay - tax - dOut,
      first = p.a?.filing ? 'state' : 'filing';
    return {
      // An unknown tax is not zero: no "with this" until it is known, and one tap to the answer it needs.
      ...(net == null
        ? { to: `q/${first}?from=sims/city`, go: first === 'state' ? 'Add your state' : 'Add how you file' }
        : { q: once(x.move, shift(copy(p), x.pay - tax, dOut)) }),
      rows: [
        ['Spending change', more(dOut)],
        ['Pay change', more(x.pay)],
        ['Income tax change', tax == null ? 'Not known yet' : more(tax)],
        ['All of it, each month', leftBy(net)],
        ['Cost to move', money(x.move)],
      ],
      line:
        net == null
          ? 'What is left over after a move depends on the income tax there, which needs how you file and your state.'
          : (dOut
              ? `${dOut < 0 ? 'Lower' : 'Higher'} costs make your retirement number ${dOut < 0 ? 'smaller' : 'bigger'}.`
              : 'Same costs.') +
            ` With pay and tax counted, ${net ? `${net < 0 ? 'less' : 'more'} is` : 'the same is'} left over each month.`,
      how:
        'Spending is housing, everything else and health cover. It stays for good, so it moves your retirement number. The tax is ' +
        'today\u2019s pay taxed there less taxed here: New York by its own tables, another state by the one rate you tapped. ' +
        'Another country has its own tax and health rules, which are not counted.',
    };
  },
  spend(p, x) {
    const make = v => once(v, copy(p)),
      day = (spending(p).v ?? 0) / 30,
      max = most(p, [1000, 2500, 5000, 10000, 25000, 50000, 100000, 200000], make);
    return {
      q: make(x.amount),
      rows: [
        day ? ['In days of your spending', `${Math.round(x.amount / day)} days`] : null,
        instead(p, x.amount),
        max ? ['Most it can cost and still get you there', money(max)] : null,
      ].filter(Boolean),
      line: `It comes out of cash first, then investments.`,
      how: `Invested instead, it would grow ${pct(returnOf(p))} a year after inflation until age ${stopAge(p)}.`,
    };
  },
  stop(p, x, now = new Date()) {
    const s = stopAge(p),
      reach = isRetired(p) ? null : retirement(p, now).planAge, // already stopped: no age to get to
      ages = [s - 5, s - 2, s, s + 2, s + 5].filter(a => a > (val(p, 'age') ?? 0));
    const rows = ages.map(a => {
      const q = copy(p);
      q.a.retire_age = a;
      const r = retirement(q);
      return [
        `Age ${a}${a === s ? ' (the age you picked)' : ''}`,
        r.onTrack ? 'today’s pace gets you there' : r.need == null ? UNKNOWN : `${money(r.need)} a month`,
      ];
    });
    return {
      rows,
      // Three ages by design (retire.js): the age picked, the age the whole plan reaches, and today's pace.
      line:
        (reach == null ? '' : `Following your whole plan, work is optional around age ${Math.round(reach)}. `) +
        'Below is a narrower question: with only what goes into retirement today, what each age asks a month.',
      how: retirement(p).how ?? '',
    };
  },
  joblost(p, x) {
    const out = (spending(p).v ?? 0) * (1 - x.trim) + (minimums(p).v ?? 0),
      inn = x.benefit * (takeHome(p).v ?? 0),
      drain = Math.max(1, out - inn),
      cash = usableCash(p) ?? 0;
    const lasts = cash / drain,
      short = Math.max(0, x.months * drain - cash);
    return {
      rows: [
        ['Goes out a month', money(out)],
        ['Comes in a month', money(inn)],
        ['Your cash lasts', `${num(Math.floor(lasts * 10) / 10)} months`],
        [`To cover ${x.months} months`, short ? `${money(short)} more` : 'covered'],
      ],
      line: short
        ? `Turn the panic into a number: ${money(short)} is the gap. Your full emergency fund, a trim, or a short gig closes it.`
        : `You could go ${x.months} months without a paycheck. That is what the emergency fund is for.`,
      how:
        `Spending${x.trim ? ` trimmed ${pct(x.trim)}` : ''} plus minimums, minus ` +
        `${pct(x.benefit)} of your take-home from unemployment. Cash you can reach: ${money(cash)}.`,
    };
  },
};

// A break from work for a couple: whose pay stops (x.who: 'me' or 'partner'; anything else, or no answer, is both).
export const breakWho = p =>
  couple(p) ? Object.entries({ me: 'Mine', partner: 'My partner\u2019s', both: 'Both' }) : [];
const whose = (p, x) => (couple(p) && { me: payOf(p, ''), partner: payOf(p, 'p_') }[x.who]?.v ? x.who : 'both');
const offPay = (p, x) => (({ me: payOf(p, ''), partner: payOf(p, 'p_') })[whose(p, x)] ?? takeHome(p)).v ?? 0;
// A month of a break: the pay that still comes in, and what it costs (spending and minimums that pay does not cover).
export const breakMonth = (p, x) => {
  const stays = (takeHome(p).v ?? 0) - offPay(p, x);
  return { stays, out: Math.max(0, (spending(p).v ?? 0) + (minimums(p).v ?? 0) - stays) };
};
// What each life change does to the months ahead, saved into the plan as a stretch (math/forecast.js reads these).
// One effect: { after, months, income, spend, invest, once, pause }. months: null means from then on. pause: whose pay stops.
export const EFFECTS = {
  event: (p, x) => [{ once: x.once ?? 0 }, { months: x.months || null, spend: x.monthly ?? 0, income: x.income ?? 0 }],
  spend: (p, x) => [{ once: x.amount }],
  afford: (p, x) => (x.how === 'monthly' ? [{ months: null, spend: x.amount }] : [{ once: x.amount }]),
  break: (p, x) => [
    { months: x.months, income: -offPay(p, x), pause: whose(p, x) },
    { after: x.months, months: null, income: x.back * offPay(p, x) },
  ],
  job: (p, x) => [{ months: null, income: x.pay, invest: x.match }],
  side: (p, x) => [{ months: null, income: ((x.hours * 52) / 12) * x.rate * (1 - SIM.sideTax) }],
  kid: (p, x) => [
    { months: 60, spend: x.care },
    { months: 216, spend: x.cost },
  ],
  city: (p, x) => [
    { once: x.move },
    { months: null, income: x.pay - (moveTax(p, x.tax) ?? 0), spend: moveCosts(p, x) },
  ],
  car: (p, x) => {
    const n = { l48: 48, l72: 72 }[x.how];
    return n ? [{ months: n, spend: levelPayment(x.price, x.rate, n) }] : [{ once: x.price }];
  },
};

// Where "Refinance a debt" starts: the highest rate on offer that is under the rate of the debt it opens on (the
// first one), so the first answer is a refinance that could be worth doing. Nothing lower on offer: the lowest.
function refiStart(p, sim) {
  const d = realDebts(p)[0],
    rates = (sim.inputs.find(i => i.k === 'rate')?.opts ?? []).map(o => o[0]).sort((a, b) => a - b),
    under = d ? rates.filter(r => r < rateOf(d)) : [];
  return d && rates.length ? { rate: under.pop() ?? rates[0] } : {};
}

// Answers the plan already knows, used before a simulator's own defaults: your tax rates, the home price near you.
/** @param {Plan} p */
export function mine(p, sim) {
  const t = sim.id === 'roth' ? taxes(p) : null;
  if (sim.id === 'refi') return refiStart(p, sim);
  return t ? { now: t.marginal, later: t.laterMarginal } : sim.id === 'rentbuy' ? { price: typicalHome(p).v } : {};
}

// Run one simulator with the saved answers, then the plan's own, then the defaults.
/** @param {Plan} p */
export function runSim(p, sim, x = {}, now = new Date()) {
  const own = mine(p, sim),
    full = Object.fromEntries(sim.inputs.map(i => [i.k, x[i.k] ?? own[i.k] ?? i.d]));
  return { x: full, ...(simWaits(p, sim.id) ?? RUN[sim.id](p, full, now)) };
}
