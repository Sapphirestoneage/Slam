// SPDX-License-Identifier: AGPL-3.0-only
// The math behind the front page's questions (SLAM-LADDER-1, Run 3): one small pure function a question, drawn by
// js/solo/calc.js from the specs in js/solo/ask.js. Each returns { ready, ... } with plain numbers and, where a chart
// helps, the points for it. Money is in today's dollars at the plan's own pace (the reference file's return after
// inflation and its withdrawal rate) unless a line says otherwise. Whose idea each one is, is on its page.
import { qcGrow, qcMonthlyOf, qcInvested, qcNominal, qcBenefitRunway } from './quick.js';
import { simulateDebt, paymentNeeded } from './debt.js';
import { byBrackets } from './taxcore.js';
import { coFlatVsAum } from './coachfee.js';
import { RULES, bigEMonthsOf } from '../registry/assumptions.js';

const pos = v => typeof v === 'number' && v > 0, num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const paceOf = ref => ({ r: ref.presets.realReturn.default, wr: ref.presets.withdrawalRate.default, inflation: ref.presets.inflation.default });
const yearly = (start, monthly, r, years) => Array.from({ length: years + 1 }, (_, y) => qcGrow(start, monthly, 12 * qcMonthlyOf(r), y * 12));

// 1. Can I afford this apartment? Rent against the housing line (a share of take-home) and the landlord's rule
// (a year of pay before taxes of so many times the rent).
export function askRent({ takeHome = null, rent = null } = {}) {
  if (!pos(takeHome) || !pos(rent)) return { ready: false };
  const line = takeHome * RULES.housingLine;
  return { ready: true, takeHome, rent, line, spare: line - rent, share: rent / takeHome, lineShare: RULES.housingLine, fits: rent <= line, left: takeHome - rent, landlordYear: rent * RULES.rentIncomeTimes, times: RULES.rentIncomeTimes };
}

// 2. Pay off debt or invest? The order of operations: the match first, then debt at or over the heavy line, then invest.
// The two bars: what the extra dollars come to after `years`, sent to the debt (they earn its APR) or invested.
export function askDebtInvest({ apr = null, extra = null, match = false, years = 5 } = {}, ref) {
  if (!num(apr) || !pos(extra)) return { ready: false };
  const { r, inflation } = paceOf(ref), market = qcNominal(r, inflation), months = years * 12, put = extra * months;
  const toDebt = qcGrow(0, extra, apr, months), toMarket = qcInvested(extra, market, months);
  const pick = match ? 'match' : apr >= RULES.heavyApr ? 'debt' : 'invest';
  return { ready: true, apr, extra, match, years, put, toDebt, toMarket, debtGain: toDebt - put, marketGain: toMarket - put, market, heavy: RULES.heavyApr, pick };
}

// 3. How fast can I get out of credit card debt? This payment, and the same payment with `more` added.
export function askPayoff({ balance = null, apr = null, payment = null, more = 100 } = {}) {
  if (!pos(balance) || !num(apr) || !pos(payment)) return { ready: false };
  const need = paymentNeeded(balance, apr);
  if (payment < need) return { ready: true, never: true, balance, apr, payment, need, monthInterest: balance * apr / 12 };
  const a = simulateDebt({ balance, apr, payment }), b = simulateDebt({ balance, apr, payment: payment + more });
  return { ready: true, never: false, balance, apr, payment, more, months: a.months, interest: a.interest, path: a.path, months2: b.months, interest2: b.interest, path2: b.path, sooner: a.months - b.months, saved: a.interest - b.interest };
}

// 5. How big should my emergency fund be? The Rule of 5: age divided by 5 is the months of spending to hold.
export function askFund({ age = null, spending = null, cash = null } = {}) {
  if (!pos(age) || !pos(spending)) return { ready: false };
  const months = bigEMonthsOf(age), target = months * spending, have = cash == null ? null : cash / spending;
  return { ready: true, age, spending, cash, months, target, have, gap: cash == null ? null : Math.max(0, target - cash), full: cash != null && cash >= target, starter: RULES.littleE, keepPace: spending / RULES.keepPaceMonths };
}

// 6. Am I on track to retire? What today's savings and this monthly amount grow to by the age picked, next to the
// amount that covers the spending at the plan's withdrawal rate.
export function askRetire({ age = null, invested = null, monthly = null, spending = null, retireAge = 65 } = {}, ref) {
  if (!pos(age) || !num(invested) || !num(monthly) || !pos(spending) || !(retireAge > age)) return { ready: false };
  const { r, wr } = paceOf(ref), years = retireAge - age, n = years * 12, rm = qcMonthlyOf(r), g = (1 + rm) ** n;
  const path = yearly(invested, monthly, r, years), at = path[years], need = spending * 12 / wr;
  const monthlyNeeded = Math.max(0, (need - invested * g) * rm / (g - 1));
  return { ready: true, age, retireAge, years, invested, monthly, spending, at, need, share: at / need, onTrack: at >= need, gap: need - at, monthlyNeeded, more: Math.max(0, monthlyNeeded - monthly), pays: at * wr / 12, path, r, wr };
}

// 7. What's my FIRE number? Spending a year over the withdrawal rate, the fuller version, and the years to get there.
export function askFire({ spending = null, invested = null, monthly = null } = {}, ref) {
  if (!pos(spending)) return { ready: false };
  const { r, wr } = paceOf(ref), number = spending * 12 / wr, have = invested ?? 0, rm = qcMonthlyOf(r);
  let months = null;
  if (have >= number) months = 0;
  else if (pos(monthly) || have > 0) { let b = have, n = 0; while (b < number && n < RULES.maxMonths) { b = b * (1 + rm) + (monthly ?? 0); n += 1; } months = b >= number ? n : null; }
  const years = months == null ? null : Math.min(60, Math.ceil(months / 12));
  return { ready: true, spending, invested: have, monthly: monthly ?? 0, number, fat: number * RULES.fatFactor, fatFactor: RULES.fatFactor, share: have / number, months, path: years ? yearly(have, monthly ?? 0, r, years) : null, times: 1 / wr, r, wr };
}

// 9. How much can I spend guilt-free? What is left after the bills and the saving are paid, a month, a week and a day.
export function askFreeSpend({ takeHome = null, bills = null, saving = null } = {}) {
  if (!pos(takeHome) || !num(bills) || !num(saving)) return { ready: false };
  const free = takeHome - bills - saving;
  return { ready: true, takeHome, bills, saving, free, week: free * 12 / 52, day: free * 12 / 365, share: free / takeHome, savingShare: saving / takeHome, billsShare: bills / takeHome, low: RULES.freeSpendLow, high: RULES.freeSpendHigh };
}

// 10. Am I leaving free 401(k) money on the table? The match you get, the full match, and what the gap grows to.
export function askMatch({ grossYear = null, mine = null, matchPct = null, capPct = null, years = 30 } = {}, ref) {
  if (!pos(grossYear) || !num(mine) || !pos(matchPct) || !pos(capPct)) return { ready: false };
  const { r } = paceOf(ref), got = Math.min(mine, capPct) * matchPct * grossYear, full = capPct * matchPct * grossYear, left = full - got;
  return { ready: true, grossYear, mine, matchPct, capPct, got, full, left, costMonth: Math.max(0, capPct - mine) * grossYear / 12, later: qcInvested(left / 12, r, years * 12), years };
}

// 11. Roth or traditional? The tax rate on your last dollar now against the rate you expect later. `amount` before tax,
// left to grow, then spent: traditional pays the later rate on the way out, Roth pays today's rate on the way in.
export function askRoth({ grossYear = null, filing = 'single', later = null, amount = 1000, years = 30 } = {}, ref) {
  if (!pos(grossYear) || !num(later)) return { ready: false };
  const taxable = Math.max(0, grossYear - ref.tax.standardDeduction[filing]), now = byBrackets(taxable, ref.tax.brackets[filing]).marginal;
  const g = (1 + paceOf(ref).r) ** years, roth = amount * (1 - now) * g, trad = amount * g * (1 - later);
  return { ready: true, grossYear, filing, now, later, amount, years, roth, trad, diff: Math.abs(roth - trad), pick: later > now ? 'roth' : later < now ? 'traditional' : 'either' };
}

// 14. What does $100 a month turn into? Year by year, with what was put in beside what it grew to.
export function askGrow({ monthly = null, years = null } = {}, ref) {
  if (!pos(monthly) || !pos(years)) return { ready: false };
  const { r, wr } = paceOf(ref), path = yearly(0, monthly, r, years), total = path[years], put = monthly * 12 * years;
  return { ready: true, monthly, years, total, put, growth: total - put, times: total / put, pays: total * wr / 12, path, putPath: path.map((_, y) => monthly * 12 * y), r };
}

// 16. Should my partner and I combine money? Three taps place a couple on one of three set-ups, and two pay numbers
// split the shared bills in proportion to pay.
export const ASK_COMBINE = { one: 'One pot', three: 'Yours, mine and ours', apart: 'Separate, with the bills split' };
export function askCombine({ mine = null, theirs = null, shared = null, goals = null, debt = null, own = null } = {}) {
  if (goals == null || debt == null || own == null) return { ready: false };
  const score = (goals === 'yes' ? 1 : goals === 'no' ? -1 : 0) + (debt === 'no' ? 1 : -1) + (own === 'none' ? 1 : own === 'lots' ? -1 : 0);
  const model = score >= 2 ? 'one' : score <= -2 ? 'apart' : 'three';
  const both = pos(mine) && pos(theirs), myShare = both ? mine / (mine + theirs) : null;
  const split = both && pos(shared) ? { mine: shared * myShare, theirs: shared * (1 - myShare), myLeft: mine - shared * myShare, theirLeft: theirs - shared * (1 - myShare), even: shared / 2 } : null;
  return { ready: true, model, name: ASK_COMBINE[model], score, myShare, split, shared };
}

// 17. Am I paying my advisor too much? The same money with and without a yearly fee taken as a share of it.
export function askFee({ invested = null, monthly = 0, fee = null, years = 30 } = {}, ref) {
  if (!num(invested) || !pos(fee) || !(invested > 0 || monthly > 0)) return { ready: false };
  const run = coFlatVsAum({ start: invested, add: (monthly ?? 0) * 12, years, growth: paceOf(ref).r, aum: fee }), last = run.rows[run.rows.length - 1];
  return { ready: true, invested, monthly: monthly ?? 0, fee, years, without: last.none, with: last.aum, lost: last.none - last.aum, share: (last.none - last.aum) / last.none, firstYear: invested * fee, path: run.rows.map(x => x.none), path2: run.rows.map(x => x.aum) };
}

// 18. How do I budget with uneven income? Pay yourself the low month, every month. A typical month's extra fills a
// buffer first; the buffer covers the bills a low month cannot.
export function askUneven({ low = null, typical = null, bills = null } = {}) {
  if (!num(low) || !pos(typical) || !pos(bills) || typical < low) return { ready: false };
  const steady = Math.max(low, Math.min(bills, typical)), extra = typical - steady, short = Math.max(0, steady - low), buffer = short * RULES.leanSeasonMonths;
  return { ready: true, low, typical, bills, steady, extra, short, buffer, lean: RULES.leanSeasonMonths, monthsToFill: buffer > 0 && extra > 0 ? Math.ceil(buffer / extra) : buffer > 0 ? null : 0, covered: low >= bills };
}

// 19. What if I lose my job? Months the cash lasts, with and without unemployment pay and a cut in spending.
export function askJobLoss({ cash = null, spending = null, weekly = 0, cut = 0, age = null } = {}) {
  const R = qcBenefitRunway({ cash, spending, weekly: weekly ?? 0, weeks: weekly > 0 ? 26 : 0, cut: cut ?? 0 });
  if (!R.ready) return R;
  return { ...R, spending, weekly: weekly ?? 0, cut: cut ?? 0, target: age > 0 ? bigEMonthsOf(age) : null };
}

// 20. What should I do with a raise or bonus? A share to enjoy, the rest to the next step of the order of operations.
export const ASK_STEPS = [['starter', 'A starter cushion'], ['match', 'The full 401(k) match'], ['debt', 'Debt at 8% or more'], ['fund', 'The full emergency fund'], ['invest', 'Investing for later']];
export function askWindfall({ amount = null, kind = 'bonus', step = null } = {}, ref) {
  if (!pos(amount) || !step) return { ready: false };
  const share = kind === 'raise' ? RULES.windfallEnjoyRaise : RULES.windfallEnjoyBonus, enjoy = amount * share, work = amount - enjoy;
  const later = kind === 'raise' ? qcInvested(work, paceOf(ref).r, 120) : work * (1 + paceOf(ref).r) ** 10;
  return { ready: true, amount, kind, step, stepName: ASK_STEPS.find(s => s[0] === step)?.[1] ?? null, share, enjoy, work, later, starter: RULES.littleE };
}
