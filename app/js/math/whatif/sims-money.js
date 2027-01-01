// SPDX-License-Identifier: AGPL-3.0-only
// More simulators about where money goes: the order to pay debts in, what a fee costs, the federal student loan plans side by
// side, and refinancing a debt. Each takes the plan (p) and the taps (x) and returns { rows, line, how }, like sims.js. Pure.
import { RULES, SIM, levelPayment } from '../core/rules.js?v=3f1b98be';
import { homeHelp } from '../plan/goalplans.js?v=3f1b98be';
import { moveOut } from '../core/edges.js?v=3f1b98be';
import { REF } from '../core/ref.js?v=3f1b98be';
import { taxes } from '../tax/tax.js?v=3f1b98be';
import {
  val,
  bucket,
  both,
  realDebts,
  couple,
  rateOf,
  minimumOf,
  isFederal,
  takeHome,
} from '../core/picture.js?v=3f1b98be';
import { leftOver, usableCash, spending, littleE, promoLeft } from '../core/picture.js?v=3f1b98be';
import { returnOf } from '../retire/retire.js?v=3f1b98be';
import { payoff } from '../core/debt.js?v=3f1b98be';
import { labelOf } from '../core/flow.js?v=3f1b98be';
import { hbRun, hbBreakeven, hbPriceToRent } from '../shared/homebuy.js?v=3f1b98be';
import { repay, planPayments } from './loans.js?v=3f1b98be';
import { money, pct, num, months } from '../core/fmt.js?v=3f1b98be';
import { whenIn } from '../core/waits.js?v=3f1b98be';
import { thisMonth } from '../plan/forecast.js?v=3f1b98be';

export const MONEY = {
  // Rent or buy, by the same month-by-month run as the web tool and the game (js/math/homebuy.js). Someone about to
  // leave a home that costs nothing is measured against the place of their own.
  rentbuy(p, x) {
    const moving = moveOut(p),
      rent = (moving ? val(p, 'own_place') : val(p, 'spend_home')) ?? 1800,
      gift = homeHelp(p), // money others put toward a home goal is cash to get in with
      cash = usableCash(p) ?? 0,
      R = returnOf(p) + SIM.inflation;
    const home = {
      price: x.price,
      downPct: x.down * 100,
      ratePct: x.rate * 100,
      years: 30,
      taxPct: SIM.propTax * 100,
      insYear: SIM.insure * x.price,
      pmiPct: SIM.pmi * 100,
      maintPct: SIM.maintain * 100,
      rent,
      rentGrowthPct: SIM.rentUp * 100,
      homeGrowthPct: SIM.homeUp * 100,
      closingPct: SIM.buyCost * 100,
      sellingPct: SIM.sellCost * 100,
      retPct: R * 100,
    };
    const run = hbRun({ ...home, stay: 30 }),
      even = hbBreakeven(home).year,
      ahead = run.byYear[x.stay - 1].ahead, // above zero: buying is ahead when the stay ends
      year1 = run.byYear[0],
      gone = year1.ownOut - (run.loan - year1.bal) + run.once * R; // what year 1 costs and never gives back
    return {
      even,
      ahead,
      rows: [
        ['The bank’s payment', `${money(run.pmt)} a month`],
        ['True cost of owning, year 1', `${money(gone / 12)} a month`],
        [moving ? 'A place of your own, from your plan' : 'Your home spending now', `${money(rent)} a month`],
        [
          'Cash to get in',
          `${money(run.once)} (you have ${money(cash)}${gift ? `, and ${money(gift)} from others for your home goal` : ''})`,
        ],
        ['Buying comes out ahead', even ? `after year ${even}` : 'not within 30 years'],
        ['Price-to-rent ratio', `${num(hbPriceToRent(x.price, rent))} (under 15 leans buy, over 20 leans rent)`],
      ],
      line: `Staying ${x.stay} years, ${ahead >= 0 ? 'buying' : 'renting'} comes out about ${money(Math.abs(ahead))} ahead.`,
      how:
        `Month by month, whoever pays less invests the difference, and the renter also invests the cash up front, at ` +
        `${pct(R)} a year. At the end the owner has the home’s value, less ${pct(SIM.sellCost)} to sell and the loan ` +
        `that is left. Owning counts the loan, property tax ${pct(SIM.propTax, 1)}, insurance ${pct(SIM.insure, 1)}, ` +
        `upkeep ${pct(SIM.maintain)}, PMI until 20% is paid down, and ${pct(SIM.buyCost)} to buy. Homes and rent both ` +
        `rise ${pct(SIM.homeUp)} a year. The true cost of year 1 leaves out the part of the loan you pay off and adds ` +
        `what the cash up front would have earned. Changed in January 2027: the money each side invests now keeps ` +
        `growing. Before, it did not, and the gap between the two came out too small.`,
    };
  },
  // Highest rate first (the avalanche) against smallest balance first (the snowball), with the same extra.
  order(p, x, now = new Date()) {
    const ds = realDebts(p).map(d => ({ ...d, promoMonths: promoLeft(d, now) })); // a 0% offer lasts as in moves.js debtPlan
    if (ds.length < 2)
      return {
        rows: [],
        line: 'With one debt or none there is no order to pick. Every extra dollar goes to it.',
        how: '',
      };
    const rate = payoff(ds, { extra: x.extra }),
      small = payoff(ds, { extra: x.extra, smallestFirst: true });
    if (rate.months == null || small.months == null)
      return { rows: [], line: 'With this extra the debts do not reach $0 in view. Try a bigger extra.', how: '' };
    const first = r => r.debts.reduce((a, b) => (b.doneAt < a.doneAt ? b : a)),
      name = r => labelOf(ds.find(d => d.id === first(r).id)),
      when = whenIn(p, now),
      saved = small.interest - rate.interest,
      sooner = first(rate).doneAt - first(small).doneAt;
    return {
      rows: [
        ['Highest rate first: debt free', when(rate.months)],
        ['Smallest first: debt free', when(small.months)],
        ['Highest rate first: interest', money(rate.interest)],
        ['Smallest first: interest', money(small.interest)],
        ['First debt gone, highest rate first', `${name(rate)}, ${when(first(rate).doneAt)}`],
        ['First debt gone, smallest first', `${name(small)}, ${when(first(small).doneAt)}`],
      ],
      line:
        saved < 1 && sooner <= 0
          ? 'For your debts the two orders come out the same. Pick either.'
          : `Highest rate first costs ${money(saved)} less. Smallest first clears a debt ` +
            `${sooner > 0 ? `${months(sooner)} sooner` : 'no sooner'}, and a first win helps many people keep going.`,
      how:
        `Both pay every minimum, put ${money(x.extra)} a month extra on one debt, and roll each finished payment ` +
        `into the next. Only the order changes.`,
    };
  },
  // The same investing with a higher yearly fee, to the age work stops.
  fees(p, x) {
    const age = val(p, 'age'),
      have = (bucket(p, 'retire') ?? 0) + (bucket(p, 'invest') ?? 0),
      monthly = both(p, 'retire_monthly') + both(p, 'match_amt'),
      stop = val(p, 'retire_age') ?? RULES.retireAge;
    if (age == null) return { rows: [], line: 'This needs your age.', how: '' };
    const n = Math.max(1, stop - age) * 12,
      end = fee => {
        const g = (1 + returnOf(p) - fee) ** (1 / 12);
        let b = have;
        for (let i = 0; i < n; i += 1) b = b * g + monthly;
        return b;
      },
      low = end(RULES.indexFee),
      high = end(x.fee);
    return {
      rows: [
        [`At ${pct(RULES.indexFee, 2)} a year (an index fund), at ${stop}`, money(low)],
        [`At ${pct(x.fee, 2)} a year, at ${stop}`, money(high)],
        ['What the fee takes', money(low - high)],
      ],
      line:
        !have && !monthly
          ? 'Nothing is invested yet and nothing is going in, so there is no fee to count. Come back when money is going in.'
          : low - high < 1
            ? 'At this fee you keep all of it.'
            : `A ${pct(x.fee, 2)} fee takes ${money(low - high)} by ${stop}: ${pct((low - high) / low)} of what you would have.`,
      how:
        `${money(have)} invested today plus ${money(monthly)} a month, growing ${pct(returnOf(p))} a year after ` +
        `inflation, less the fee each year, for ${Math.round(n / 12)} years. Fund fees (expense ratios) and an ` +
        `advisor's yearly fee add together.`,
    };
  },
  // Federal student loans: the standard plan, IBR and RAP side by side, and with forgiveness for public service.
  loans(p, x, now = new Date()) {
    const all = realDebts(p).filter(d => d.kind === 'student'),
      ds = all.filter(isFederal),
      balance = ds.reduce((n, d) => n + d.bal, 0),
      // Private student loans are left out: none of these plans apply to them.
      away = all.reduce((n, d) => n + d.bal, 0) - balance,
      t = taxes(p);
    if (!balance)
      return {
        rows: [],
        line: away
          ? 'Your student loans are private. These plans are for federal loans. Try "Refinance a debt" instead.'
          : 'There is no student loan in your plan.',
        how: '',
      };
    if (!t) {
      // Not a dead end: what is missing by name, and the place that takes it (to, go: the button the screen shows).
      const gap = [!p.a?.filing && 'how you file', !p.a?.state && 'where you pay state tax'].filter(Boolean);
      return {
        rows: [],
        line:
          'These plans go by your pay before tax. ' +
          (gap.length ? `Still missing: ${gap.join(', and ')}.` : 'No money coming in is in your plan yet.'),
        how: '',
        to: gap.length ? 'paycheck' : 'in',
        go: gap.length ? 'Answer in My paycheck' : 'Open Money in',
      };
    }
    const rate = ds.reduce((n, d) => n + d.bal * rateOf(d), 0) / balance,
      kids = t.facts.kids,
      old = x.first === 'old',
      L = REF.loans,
      // The pay tapped here (what they expect to earn), else what comes in today.
      income = x.pay || t.pay - t.pretax + t.inn.taxed + t.benefitsTaxed,
      pay = planPayments({
        income,
        family: 1 + (couple(p) ? 1 : 0) + kids,
        kids,
        old,
        balance,
        rate,
      }),
      idr = (old ? L.ibr.oldYears : L.ibr.newYears) * 12,
      // Forgiveness outside public service counts as income. The tax is what it adds to this year's federal tax.
      taxOf = forgiven => (x.pslf || !L.idrForgivenessTaxed || !forgiven ? 0 : t.federalWith(forgiven) - t.federal);
    const plan = (name, payment, months, rap = false) => {
      const r = repay({
        balance,
        rate,
        payment,
        months: x.pslf && months > L.standardYears * 12 ? L.pslfPayments : months,
        rap,
      });
      return { name, payment, ...r, tax: taxOf(r.forgiven) };
    };
    const plans = [
      plan('Standard, 10 years', pay.standard, L.standardYears * 12),
      plan(`IBR, ${idr / 12} years`, pay.ibr, idr),
      plan('RAP, 30 years', pay.rap, L.rap.years * 12, true),
    ];
    const least = plans.reduce((a, b) => (b.paid + b.tax < a.paid + a.tax ? b : a)),
      lowest = plans.reduce((a, b) => (b.payment < a.payment ? b : a));
    return {
      rows: plans.map(r => [
        `${r.name}: ${money(r.payment)} a month`,
        `${money(r.paid)} paid` +
          (r.forgiven ? `, ${money(r.forgiven)} forgiven${r.tax ? `, about ${money(r.tax)} tax on it` : ''}` : '') +
          `, done ${whenIn(p, now)(r.months)}`,
      ]),
      line:
        (p.a?.work === 'student' && !x.pay
          ? 'This uses what comes in today. Tap a pay above to see the plans on what you expect to earn after school. '
          : '') +
        `${least.name.split(',')[0]} costs the least in all: ${money(least.paid + least.tax)}. ` +
        (lowest === least
          ? ''
          : `${lowest.name.split(',')[0]} has the lowest payment now: ${money(lowest.payment)} a month. `) +
        (x.pslf ? 'On public service forgiveness, paying extra only lowers what is forgiven. ' : '') +
        (away ? `Your ${money(away)} of private student loans is not in this: none of these plans apply to it.` : ''),
      how:
        `${money(balance)} of federal student loans at ${pct(rate, 1)}. Income ${money(income)} ` +
        `(${x.pay ? 'the pay you tapped' : 'pay before tax less pre-tax saving'}), held there for the whole loan. ` +
        `IBR: ${pct(old ? L.ibr.oldPct : L.ibr.newPct)} of income over ` +
        `150% of the poverty line. RAP: a share of all income by band, less $${L.rap.perDependent} a child. ` +
        `Public service forgives what is left after ${L.pslfPayments} payments, tax-free. Private loans have none of these plans.`,
    };
  },
  // One debt at a new rate and a new length.
  refi(p, x, now = new Date()) {
    const d = realDebts(p).find(z => z.id === x.debt) ?? realDebts(p)[0];
    if (!d) return { rows: [], line: 'You have no debts to refinance.', how: '' };
    const was = payoff([d]),
      n = x.years * 12,
      payment = levelPayment(d.bal, x.rate, n),
      interest = payment * n - d.bal,
      when = whenIn(p, now),
      saved = was.months == null ? null : was.interest - interest;
    return {
      rows: [
        ['Payment a month', `${money(minimumOf(d))} → ${money(payment)}`],
        ['Rate', `${pct(rateOf(d), 1)} → ${pct(x.rate, 1)}`],
        ['Paid off', `${when(was.months, true)} → ${when(n)}`],
        ['Interest from here', `${was.months == null ? 'no end' : money(was.interest)} → ${money(interest)}`],
      ],
      line:
        (saved == null
          ? 'At the minimum this debt never ends. The new loan does.'
          : saved >= 0
            ? `The new loan costs ${money(saved)} less in interest.`
            : `The new loan costs ${money(-saved)} more in interest` +
              (payment < minimumOf(d)
                ? ': the lower payment buys time, not savings.'
                : x.rate > rateOf(d)
                  ? ': its rate is higher than the one you have.'
                  : ': it runs longer than the one you have.')) +
        (isFederal(d)
          ? ' Refinancing a federal student loan makes it private: no income-driven plans and no forgiveness.'
          : ''),
      how:
        `${money(d.bal)} of ${labelOf(d)}. Now: the payment you make today until it is gone. New: a level payment at ` +
        `${pct(x.rate, 1)} for ${x.years} years. Fees to refinance are not counted.`,
    };
  },
  // Shared costs between two people, three ways: equal, by income, and by income with unpaid work at home counted.
  split(p, x) {
    const mine = x.mine || (takeHome(p).v ?? 0),
      share = mine + x.theirs ? mine / (mine + x.theirs) : 0.5,
      work = ((x.hours * 52) / 12) * x.rate,
      labor = Math.max(0, Math.min(x.shared, (x.shared + work) * share - work)),
      row = (name, v) => [name, `You ${money(v)}, them ${money(x.shared - v)}`];
    return {
      rows: [
        row('Equal: half each', x.shared / 2),
        row('By income', x.shared * share),
        row('By income and work at home', labor),
      ],
      line:
        `You bring in ${pct(share)} of the money. By income you pay ${money(x.shared * share)} of the ${money(x.shared)}. ` +
        (work
          ? `With your ${x.hours} extra hours a week at home counted, ${money(labor)}.`
          : 'Pick the hours to count work at home.'),
      how:
        `Equal: ${money(x.shared)} / 2. By income: your take-home ${money(mine)} out of ${money(mine + x.theirs)} together. ` +
        `Work at home: ${x.hours} hours a week x 52 / 12 x ${money(x.rate)} an hour = ${money(work)} a month, added to what ` +
        `the home costs, shared by income, and then taken off your side because you already gave it in time.`,
    };
  },
  // What a monthly amount becomes at the plan's return (after inflation, so in today's dollars), and what the same
  // sum takes in half the time: time and money, linked.
  becomes(p, x) {
    const g = (1 + returnOf(p)) ** (1 / 12) - 1,
      grow = n => ((1 + g) ** n - 1) / g,
      n = x.years * 12,
      v = x.monthly * grow(n),
      put = x.monthly * n;
    return {
      rows: [
        [`${money(x.monthly)} a month for ${x.years} years`, money(v)],
        ['You put in', money(put)],
        ['Growth adds', money(v - put)],
        [`The same sum in ${x.years / 2} years takes`, `${money(v / grow(n / 2))} a month`],
      ],
      line: `${money(x.monthly)} a month becomes ${money(v)} in ${x.years} years. Growth does ${pct((v - put) / v)} of the work.`,
      how: `${n} monthly amounts, each growing ${pct(returnOf(p))} a year after inflation from the month it goes in.`,
    };
  },
  // The permission meter: the answer is never a flat no. It is yes, and the trade that comes with it.
  afford(p, x, now = new Date()) {
    const left = leftOver(thisMonth(p, now)).v ?? 0,
      cash = usableCash(p) ?? 0,
      out = spending(p).v || 1,
      spare = Math.max(0, cash - littleE(p)),
      wait = left > 0 ? Math.ceil(Math.max(0, x.amount - spare) / left) : null,
      q = structuredClone(p);
    if (x.how === 'monthly') q.a.adj_out = (q.a.adj_out ?? 0) + x.amount;
    const rows = [
      ['Left over each month', x.how === 'monthly' ? `${money(left)} → ${money(left - x.amount)}` : money(left)],
      ['Cash above your starter emergency fund', money(spare)],
      ['Months of spending your cash covers', num(cash / out)],
    ];
    const line =
      x.how === 'monthly'
        ? left >= x.amount
          ? `Yes. The trade: ${money(x.amount)} a month less goes to your road, and the dates below move.`
          : `Yes, with a trade: it is ${money(x.amount - left)} a month more than what is left over, so something else gives first.`
        : x.amount <= spare
          ? `Yes, from cash. The trade: your cash covers ${num((cash - x.amount) / out)} months of spending after it.`
          : wait != null
            ? `Yes, in ${months(wait)}: set aside what is left over until then. The trade: your road waits that long.`
            : 'Yes, once something gives. Nothing is left over today, so this waits for a lever: more coming in, or a big cost down.';
    return {
      rows,
      line,
      title: `Spend ${money(x.amount)} ${x.how === 'monthly' ? 'more a month' : 'once'}`,
      q: x.how === 'monthly' ? q : undefined,
      how: 'Cash above your starter emergency fund is free to spend. The rest comes from what is left over each month.',
    };
  },
};
