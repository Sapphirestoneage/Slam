// SPDX-License-Identifier: AGPL-3.0-only
// The simulators (the game's twelve, rebuilt on the app's plan). Each takes the plan and a few tapped answers and
// returns rows to show, one plain line, the math, and often a changed copy of the plan (q) that the screen compares
// with today's. The saved plan is never touched. Pure.
<<<<<<< HEAD
import { RULES, SIM } from './rules.js?v=2412c027';
=======
import { RULES, SIM } from './rules.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
import {
  val,
  usableCash,
  takeHome,
  spending,
  minimums,
  realDebts,
  isHeavy,
  minimumOf,
  rateOf,
<<<<<<< HEAD
} from './picture.js?v=2412c027';
import { retirement, returnOf } from './retire.js?v=2412c027';
import { payoff } from './debt.js?v=2412c027';
import { MONEY } from './sims-money.js?v=2412c027';
import { taxes } from './tax.js?v=2412c027';
import { labelOf } from './flow.js?v=2412c027';
import { money, pct, num, monthYear, addMonths } from './fmt.js?v=2412c027';
=======
} from './picture.js?v=990e79a4';
import { retirement, returnOf } from './retire.js?v=990e79a4';
import { payoff } from './debt.js?v=990e79a4';
import { MONEY } from './sims-money.js?v=990e79a4';
import { taxes } from './tax.js?v=990e79a4';
import { labelOf } from './flow.js?v=990e79a4';
import { money, pct, num, monthYear, addMonths } from './fmt.js?v=990e79a4';
>>>>>>> f7ff00c14afdfc71f470b5e49598959a5a2ccea0
/** @typedef {import('../types.js').Plan} Plan */

/** @param {Plan} p */
const copy = p => {
  const q = structuredClone(p);
  q.a ??= {};
  return q;
};
const pmt = (loan, rate, n) => (rate ? (loan * rate) / 12 / (1 - (1 + rate / 12) ** -n) : loan / n);
const fv = (amount, years, r) => amount * (1 + r) ** Math.max(0, years);
/** @param {Plan} p */
const yearsLeft = p => Math.max(0, (val(p, 'retire_age') ?? RULES.retireAge) - (val(p, 'age') ?? 30));
/** @param {Plan} p */
const stopAge = p => val(p, 'retire_age') ?? RULES.retireAge;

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
// A one-time cost: from cash first (biggest account first), then from investments.
function once(
  q,
  amount,
  kinds = ['checking', 'savings', 'hysa', 'cashhome', 'brokerage', 'otheracct', 'crypto', 'hsa', 'roth', 'ira', 'k401']
) {
  for (const k of kinds)
    for (const a of (q.accounts ?? [])
      .filter(x => x.kind === k && !x.biz && x.status !== 'locked')
      .sort((x, y) => (y.bal ?? 0) - (x.bal ?? 0))) {
      const take = Math.min(amount, Math.max(0, a.bal ?? 0));
      a.bal -= take;
      amount -= take;
    }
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

export const RUN = {
  ...MONEY,
  rentbuy(p, x) {
    const rent = val(p, 'spend_home') ?? 1800,
      loan = x.price * (1 - x.down),
      pi = pmt(loan, x.rate, 360),
      R = returnOf(p) + SIM.inflation;
    const carry = SIM.propTax + SIM.insure + SIM.maintain,
      upfront = x.price * (x.down + SIM.buyCost);
    let bal = loan,
      own = x.price * SIM.buyCost,
      rentCum = 0,
      ahead = null,
      atStay = null,
      first = 0;
    for (let y = 1; y <= 30; y += 1) {
      let interest = 0;
      for (let m = 0; m < 12; m += 1) {
        const i = (bal * x.rate) / 12;
        interest += i;
        bal -= pi - i;
      }
      const value = x.price * (1 + SIM.homeUp) ** y,
        pmi = x.down < 0.2 && bal > x.price * 0.8 ? loan * SIM.pmi : 0;
      const year = interest + carry * x.price * (1 + SIM.homeUp) ** (y - 1) + pmi + upfront * R;
      if (y === 1) first = year / 12;
      own += year;
      rentCum += rent * 12 * (1 + SIM.rentUp) ** (y - 1);
      const net = own + value * SIM.sellCost - (value - x.price); // what owning cost if you sold this year
      if (ahead == null && net < rentCum) ahead = y;
      if (y === x.stay) atStay = rentCum - net;
    }
    const cash = usableCash(p) ?? 0;
    return {
      rows: [
        ['The bank’s payment', `${money(pi)} a month`],
        ['True cost of owning, year 1', `${money(first)} a month`],
        ['Your home spending now', `${money(rent)} a month`],
        ['Cash to get in', `${money(upfront)} (you have ${money(cash)})`],
        ['Buying comes out ahead', ahead ? `after year ${ahead}` : 'not within 30 years'],
        ['Price-to-rent ratio', `${num(x.price / (rent * 12))} (under 15 leans buy, over 20 leans rent)`],
      ],
      line:
        atStay >= 0
          ? `Staying ${x.stay} years, buying comes out about ${money(atStay)} ahead.`
          : `Staying ${x.stay} years, renting comes out about ${money(-atStay)} ahead.`,
      how:
        `True cost counts what you never get back: interest, property tax ` +
        `${pct(SIM.propTax, 1)}, insurance ${pct(SIM.insure, 1)}, upkeep ${pct(SIM.maintain)}, ` +
        `PMI under 20% down, ${pct(SIM.buyCost)} to buy and ${pct(SIM.sellCost)} to sell, and ` +
        `what the cash up front would earn invested (${pct(R)}). Homes and rent both rise ` +
        `${pct(SIM.homeUp)} a year.`,
    };
  },
  payoff(p, x) {
    const d = realDebts(p).find(z => z.id === x.debt) ?? realDebts(p)[0];
    if (!d) return { rows: [], line: 'You have no debts, so every spare dollar can go to investing.', how: '' };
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
      now = new Date();
    return {
      rows: [
        ['Paid off', `${monthYear(addMonths(now, a.months))} → ${monthYear(addMonths(now, b.months))}`],
        ['Interest you skip', money(a.interest - b.interest)],
        [`Debt first: invested by ${monthYear(addMonths(now, a.months))}`, money(debtFirst)],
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
      pay = n ? pmt(x.price, x.rate, n) : 0;
    if (n)
      q.debts = [...(q.debts ?? []), { id: 'sim-car', kind: 'car', bal: x.price, rate: x.rate, min: Math.round(pay) }];
    else once(q, x.price);
    return {
      q,
      rows: [
        n ? ['The payment', `${money(pay)} a month for ${n / 12} years`] : ['Paid in cash', money(x.price)],
        n ? ['Interest over the loan', money(pay * n - x.price)] : null,
        instead(p, x.price),
      ].filter(Boolean),
      line: n
        ? `The loan adds ${money(pay * n - x.price)} in interest to a ${money(x.price)} car.`
        : `Cash means no interest. It comes out of your cushion first.`,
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
    const out = (spending(p).v ?? 0) + (minimums(p).v ?? 0),
      make = m => {
        const q = shift(once(copy(p), m * out + m * (retirement(p).monthly ?? 0)), x.back * (takeHome(p).v ?? 0), 0);
        return q;
      };
    const cost = x.months * out,
      cash = usableCash(p) ?? 0,
      max = most(p, [1, 2, 3, 6, 9, 12, 18, 24, 36], make);
    return {
      q: make(x.months),
      rows: [
        ['Cost of the time off', money(cost)],
        ['From your cash', cash >= cost ? 'covered' : `${money(cost - cash)} comes from investments`],
        max ? ['Most time off that still gets you there', `${max} months`] : null,
      ].filter(Boolean),
      line: `${x.months} months off costs ${money(cost)}, plus the saving you skip while away.`,
      how:
        `${money(out)} a month of spending and minimums, times ${x.months} months, with no pay. ` +
        `Retirement saving pauses for those months.`,
    };
  },
  side(p, x) {
    const net = ((x.hours * 52) / 12) * x.rate * (1 - SIM.sideTax),
      job = (takeHome(p).v ?? 0) / SIM.workHours,
      hr = x.rate * (1 - SIM.sideTax);
    return {
      q: shift(copy(p), net, 0),
      rows: [
        ['Comes in a month', `${money(net)} after setting aside ${pct(SIM.sideTax)} for tax`],
        ['An hour, after tax', `${money(hr)} (your pay now is about ${money(job)})`],
      ],
      line:
        hr >= job
          ? 'An hour of this pays more than an hour of your job.'
          : 'An hour of this pays less than an hour of your job, so it has to be worth it another way.',
      how:
        `${x.hours} hours a week × ${money(x.rate)} × 52 / 12, less ${pct(SIM.sideTax)} for tax. ` +
        `Your hourly pay assumes a full-time month (${Math.round(SIM.workHours)} hours).`,
    };
  },
  kid(p, x) {
    const q = copy(p);
    // Years of cost, not forever: it lowers what is left, not your FI number
    q.a.adj_in = (q.a.adj_in ?? 0) - x.cost - x.care;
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
    const other = (spending(p).v ?? 0) - (val(p, 'spend_home') ?? 0),
      dOut = x.rent + Math.round(x.other * other);
    return {
      q: once(shift(copy(p), x.pay, dOut), x.move),
      rows: [
        ['Spending change', `${money(dOut)} a month`],
        ['Pay change', `${money(x.pay)} a month`],
        ['Cost to move', money(x.move)],
      ],
      line:
        dOut < 0
          ? 'Lower costs help twice: more left over now, and a smaller FI number.'
          : dOut > 0
            ? 'Higher costs count twice: less left over now, and a bigger FI number.'
            : 'Same costs: only the pay changes.',
      how: 'The spending change stays for good, so it moves your FI number. State taxes are not counted yet.',
    };
  },
  spend(p, x) {
    const make = v => once(copy(p), v),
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
  stop(p) {
    const s = stopAge(p),
      ages = [s - 5, s - 2, s, s + 2, s + 5].filter(a => a > (val(p, 'age') ?? 0));
    const rows = ages.map(a => {
      const q = copy(p);
      q.a.retire_age = a;
      const r = retirement(q);
      return [
        `Age ${a}${a === s ? ' (your plan)' : ''}`,
        r.onTrack ? 'today’s pace gets you there' : r.need == null ? '?' : `${money(r.need)} a month`,
      ];
    });
    return {
      rows,
      line: 'What it takes each month to make work optional by each age.',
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
        ? `Turn the panic into a number: ${money(short)} is the gap. Big e, a trim, or a short gig closes it.`
        : `You could go ${x.months} months without a paycheck. That is what the cushion is for.`,
      how:
        `Spending${x.trim ? ` trimmed ${pct(x.trim)}` : ''} plus minimums, minus ` +
        `${pct(x.benefit)} of your take-home from unemployment. Cash you can reach: ${money(cash)}.`,
    };
  },
};

// What each life change does to the months ahead, so it can be saved into the plan as a stretch of time
// (math/forecast.js reads these). One effect: { after, months, income, spend, invest, once, pause }.
// months: null means from then on. Money is a month, in today's dollars.
export const EFFECTS = {
  spend: (p, x) => [{ once: x.amount }],
  break: (p, x) => [
    { months: x.months, income: -(takeHome(p).v ?? 0), pause: true },
    { after: x.months, months: null, income: x.back * (takeHome(p).v ?? 0) },
  ],
  job: (p, x) => [{ months: null, income: x.pay, invest: x.match }],
  side: (p, x) => [{ months: null, income: ((x.hours * 52) / 12) * x.rate * (1 - SIM.sideTax) }],
  kid: (p, x) => [
    { months: 60, spend: x.care },
    { months: 216, spend: x.cost },
  ],
  city: (p, x) => {
    const other = (spending(p).v ?? 0) - (val(p, 'spend_home') ?? 0);
    return [{ once: x.move }, { months: null, income: x.pay, spend: x.rent + Math.round(x.other * other) }];
  },
  car: (p, x) => {
    const n = { l48: 48, l72: 72 }[x.how];
    return n ? [{ months: n, spend: pmt(x.price, x.rate, n) }] : [{ once: x.price }];
  },
};

// Answers the plan already knows, used before a simulator's own defaults: your tax rates for pre-tax or Roth.
/** @param {Plan} p */
export function mine(p, sim) {
  const t = sim.id === 'roth' ? taxes(p) : null;
  return t ? { now: t.marginal, later: t.laterMarginal } : {};
}

// Run one simulator with the saved answers, then the plan's own, then the defaults.
/** @param {Plan} p */
export function runSim(p, sim, x = {}, now = new Date()) {
  const own = mine(p, sim),
    full = Object.fromEntries(sim.inputs.map(i => [i.k, x[i.k] ?? own[i.k] ?? i.d]));
  return { x: full, ...RUN[sim.id](p, full, now) };
}
