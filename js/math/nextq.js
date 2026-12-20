// SPDX-License-Identifier: AGPL-3.0-only
// The next questions of six tools (NEXTQ-1, step 6): what each ladder shows, worked here so the pages only print it.
// Every function takes the tool's own numbers and `who` (js/math/account.js whoOf: the age, pay, goal and hourly wage
// on file, null where there is none) and returns plain numbers. A part that needs something not on file comes back
// with ready: false, and the page says what to add. Pure: no DOM, no storage.
import { hbRun, hbBreakeven } from './homebuy.js';
import { simulateDebt, paymentNeeded } from './debt.js';
import { investedDifference, costVsRetirement, delayToGoal, hoursOfWork, fiChange } from './ripple.js';
import { ASK_STEPS } from './ask.js';
import { RULES } from '../registry/assumptions.js';

const fin = v => typeof v === 'number' && Number.isFinite(v);
const baseOf = who => ({ invested: who?.invested ?? null, monthly: who?.spare ?? null, spending: who?.spending ?? null, age: who?.age ?? null, retireAge: who?.retireAge ?? 65 });
const fiOf = (who, change) => fiChange(baseOf(who), change, who?.pace ?? {});

// ---- Rent or buy ----
export const NQ_YEARS = [5, 10, 30];
// One assumption at a time, moved in half points up to three: the smallest move that changes who comes out ahead.
export const NQ_FLIPS = [['homeGrowthPct', 'how fast home prices rise'], ['rentGrowthPct', 'how fast rent rises'], ['retPct', 'what investments earn'], ['ratePct', 'the loan rate']];
// x: everything js/math/homebuy.js hbRun takes, with the rent and the stay.
export function nqRentBuy(x = {}, who = {}) {
  const long = hbRun({ ...x, stay: 30 });
  if (!long?.compare || !(x.stay >= 1)) return { ready: false };
  const run = hbRun(x), even = hbBreakeven(x), aheadWith = o => hbRun({ ...x, ...o }).ahead, wins = run.ahead >= 0;
  let flip = null;
  for (let step = 0.5; step <= 3 && !flip; step += 0.5) for (const [key, name] of NQ_FLIPS) for (const d of [step, -step]) {
    if (flip || x[key] + d < 0) continue;
    if ((aheadWith({ [key]: x[key] + d }) >= 0) !== wins) flip = { key, name, from: x[key], to: x[key] + d };
  }
  // what has to be true: the stay, the price or the rent, each alone, that brings buying level
  const level = (key, lo, hi) => { // ahead rises from lo to hi; null when even hi is not enough
    if (!(aheadWith({ [key]: hi }) >= 0)) return null;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (aheadWith({ [key]: mid }) >= 0) hi = mid; else lo = mid; }
    return hi;
  };
  const price = wins ? null : level('price', x.price, x.price * 0.3), rent = wins ? null : level('rent', x.rent, x.rent * 3);
  const real = run.ahead / (1 + (who?.pace?.inflation ?? 0)) ** x.stay;
  return { ready: true, stay: x.stay, wins, ahead: run.ahead, monthly: { own: run.first.total, rent: run.firstRent.total, gap: run.first.total - run.firstRent.total }, once: run.once,
    at: NQ_YEARS.map(y => ({ year: y, ahead: long.byYear[y - 1].ahead })), even: even.year, never: even.never, flip,
    fi: fiOf(who, { oneTime: real, at: Math.round(x.stay * 12) }), real, win: { already: wins, stay: even.year, price, rent } };
}

// ---- Credit card payoff ----
// The three single moves: a balance transfer (a fee, then no interest for some months), more a month, and the order.
// One balance has no order to choose, so `order` is null here; with several debts the debt-free tool compares orders.
export function nqPayoff({ balance = null, apr = null, payment = null } = {}, who = {}) {
  if (!(balance > 0) || !(apr >= 0) || !(payment > 0) || payment < paymentNeeded(balance, apr)) return { ready: false };
  const base = simulateDebt({ balance, apr, payment }), more = RULES.nqMore, plus = simulateDebt({ balance, apr, payment: payment + more });
  const fee = balance * RULES.nqTransferFee, moved = balance + fee, free = RULES.nqTransferMonths, left = moved - payment * free;
  const rest = left > 0 ? simulateDebt({ balance: left, apr, payment }) : null;
  const moves = [{ id: 'transfer', months: rest ? free + rest.months : Math.ceil(moved / payment), cost: fee + (rest ? rest.interest : 0) }, { id: 'more', months: plus.months, cost: plus.interest }]
    .map(m => ({ ...m, saved: base.interest - m.cost, sooner: base.months - m.months }));
  return { ready: true, balance, apr, payment, months: base.months, interest: base.interest, more, fee, free, feeShare: RULES.nqTransferFee, moves, best: [...moves].sort((a, b) => b.saved - a.saved)[0], order: null,
    retire: costVsRetirement(base.interest, who?.age, who?.retireAge, who?.pace?.r), delay: delayToGoal({ dollars: base.interest }, who?.goal), hours: hoursOfWork(base.interest, who?.hourly) };
}

// ---- How much car ----
// R: js/solo.js carFitsOf. With no price in the box, the most car that fits is the car. insurance and running are a
// month, the person's own (0 when the boxes are empty).
export function nqCar(R = {}, { insurance = 0, running = 0, insuranceGrowth = 0 } = {}, who = {}) {
  if (!R.ready) return { ready: false };
  const own = R.price != null, price = own ? R.price : R.maxPrice, down = own ? R.down : R.maxDown, loan = own ? R.loan : R.maxLoan, payment = own ? R.payment : R.maxPayment;
  const n = R.months, interest = payment * n - loan, r = who?.pace?.r ?? null, later = RULES.nqCarYears;
  const kept = fin(r) ? investedDifference(payment, down, n / 12, r).total * (1 + r) ** (later - n / 12) : null;
  return { ready: true, price, down, loan, payment, months: n, interest, insurance, running, insuranceGrowth, yearly: (payment + insurance + running) * 12, afterLoan: (insurance + running) * 12,
    years: later, keep: kept, used: kept == null ? null : kept * RULES.nqUsedShare, usedShare: RULES.nqUsedShare, usedPrice: price * RULES.nqUsedShare,
    fi: fiOf(who, { oneTime: -down, monthly: -payment, end: n }), hours: hoursOfWork(price + interest, who?.hourly) };
}

// ---- Emergency fund size ----
// R: js/math/ask.js askFund. The pace is what is left over each month on file, else a share of a month's spending.
// Holding: what the fund would likely earn invested, a year, after inflation. The shock: one month of spending on a
// card at the shock rate, paid off at the same pace.
export function nqFund(R = {}, who = {}) {
  if (!R.ready) return { ready: false };
  const mine = who?.spare > 0, pace = mine ? who.spare : R.spending * RULES.nqFundPace, gap = R.gap ?? R.target, shock = R.spending, apr = RULES.nqShockApr;
  const pay = Math.max(pace, paymentNeeded(shock, apr) * 2), card = simulateDebt({ balance: shock, apr, payment: pay });
  return { ready: true, target: R.target, monthsOf: R.months, gap, pace, paceMine: mine, build: Math.ceil(gap / pace), holding: R.target * (who?.pace?.r ?? 0), r: who?.pace?.r ?? null,
    shock: { amount: shock, apr, payment: pay, months: card.months, interest: card.interest } };
}

// ---- Pay off debt or invest ----
// R: js/math/ask.js askDebtInvest. flip: the APR at which the same dollars come to the same either way (the debt adds
// APR / 12 a month, investing grows by the month at the yearly return). at65: both five-year sums left invested until
// the age work stops, in today's dollars.
export function nqDebtInvest(R = {}, who = {}) {
  if (!R.ready) return { ready: false };
  const flip = 12 * ((1 + R.market) ** (1 / 12) - 1), age = who?.age, stop = who?.retireAge ?? 65, inflation = who?.pace?.inflation ?? 0;
  const span = age > 0 ? Math.max(R.years, stop - age) : null, grow = span == null ? null : (1 + R.market) ** (span - R.years) / (1 + inflation) ** span;
  return { ready: true, pick: R.pick, apr: R.apr, flip, line: R.heavy, market: R.market, above: R.apr >= flip,
    at65: span == null ? { ready: false } : { ready: true, age, stop, years: span, debt: R.toDebt * grow, invest: R.toMarket * grow, gap: (R.toDebt - R.toMarket) * grow } };
}

// ---- Raise or bonus ----
// R: js/math/ask.js askWindfall. A raise that is enjoyed is spent every month from then on, so it lifts the spending
// the investments must cover; a bonus that is enjoyed is spent once. creep: the same, when half of what was meant for
// the next step slips into spending too.
export function nqWindfall(R = {}, who = {}) {
  if (!R.ready) return { ready: false };
  const raise = R.kind === 'raise', at = ASK_STEPS.findIndex(s => s[0] === R.step), slip = R.work * RULES.nqCreep;
  const change = (work, spent) => (raise ? { monthly: work, spending: spent } : { oneTime: work });
  return { ready: true, raise, amount: R.amount, year: raise ? R.amount * 12 : R.amount, enjoy: R.enjoy, work: R.work, steps: ASK_STEPS.map(([id, name], i) => ({ id, name, state: i < at ? 'done' : i === at ? 'here' : 'later' })),
    fi: fiOf(who, change(R.work, R.enjoy)), creep: { share: RULES.nqCreep, work: R.work - slip, spent: R.enjoy + slip, fi: fiOf(who, change(R.work - slip, R.enjoy + slip)) } };
}
