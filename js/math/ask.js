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

const pos = v => typeof v === 'number' && Number.isFinite(v) && v > 0, num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
// An age a person can type in a box: a number above 0 and no more than 120. A rate: 0% up to 100%.
const okAge = v => pos(v) && v <= 120, okRate = v => num(v) && v <= 1;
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
  if (!okRate(apr) || !pos(extra)) return { ready: false };
  const { r, inflation } = paceOf(ref), market = qcNominal(r, inflation), months = years * 12, put = extra * months;
  const toDebt = qcGrow(0, extra, apr, months), toMarket = qcInvested(extra, market, months);
  const pick = match ? 'match' : apr >= RULES.heavyApr ? 'debt' : 'invest';
  return { ready: true, apr, extra, match, years, put, toDebt, toMarket, debtGain: toDebt - put, marketGain: toMarket - put, market, heavy: RULES.heavyApr, pick };
}

// 3. How fast can I get out of credit card debt? This payment, and the same payment with `more` added.
export function askPayoff({ balance = null, apr = null, payment = null, more = 100 } = {}) {
  if (!pos(balance) || !okRate(apr) || !pos(payment)) return { ready: false };
  const need = paymentNeeded(balance, apr);
  if (payment < need) return { ready: true, never: true, balance, apr, payment, need, monthInterest: balance * apr / 12 };
  const a = simulateDebt({ balance, apr, payment }), b = simulateDebt({ balance, apr, payment: payment + more });
  return { ready: true, never: false, balance, apr, payment, more, months: a.months, interest: a.interest, path: a.path, months2: b.months, interest2: b.interest, path2: b.path, sooner: a.months - b.months, saved: a.interest - b.interest };
}

// 5. How big should my emergency fund be? The Rule of 5: age divided by 5 is the months of spending to hold.
export function askFund({ age = null, spending = null, cash = null } = {}) {
  if (!okAge(age) || !pos(spending)) return { ready: false };
  const months = bigEMonthsOf(age), target = months * spending, have = cash == null ? null : cash / spending;
  return { ready: true, age, spending, cash, months, target, have, gap: cash == null ? null : Math.max(0, target - cash), full: cash != null && cash >= target, starter: RULES.littleE, keepPace: spending / RULES.keepPaceMonths };
}

// 6. Am I on track to retire? What today's savings and this monthly amount grow to by the age picked, next to the
// amount that covers the spending at the plan's withdrawal rate.
export function askRetire({ age = null, invested = null, monthly = null, spending = null, retireAge = 65 } = {}, ref) {
  if (!okAge(age) || !num(invested) || !num(monthly) || !pos(spending)) return { ready: false };
  const { r, wr } = paceOf(ref), need = spending * 12 / wr;
  // At or past the age picked there are no years left to add: what is invested today is what there is.
  if (!(retireAge > age)) return { ready: true, now: true, age, retireAge, years: 0, invested, monthly, spending, at: invested, need, share: invested / need, onTrack: invested >= need, gap: need - invested, monthlyNeeded: null, more: null, pays: invested * wr / 12, path: [invested], r, wr };
  const years = retireAge - age, n = years * 12, rm = qcMonthlyOf(r), g = (1 + rm) ** n;
  const path = yearly(invested, monthly, r, years), at = path[years];
  const monthlyNeeded = Math.max(0, (need - invested * g) * rm / (g - 1));
  return { ready: true, now: false, age, retireAge, years, invested, monthly, spending, at, need, share: at / need, onTrack: at >= need, gap: need - at, monthlyNeeded, more: Math.max(0, monthlyNeeded - monthly), pays: at * wr / 12, path, r, wr };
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
// noMatch: the job matches nothing. Then there is no free money to miss, whatever goes in.
export function askMatch({ grossYear = null, mine = null, matchPct = null, capPct = null, years = 30, noMatch = false } = {}, ref) {
  if (noMatch) return { ready: true, none: true, grossYear, mine, matchPct: 0, capPct: 0, got: 0, full: 0, left: 0, costMonth: 0, later: 0, years };
  if (!pos(grossYear) || !okRate(mine) || !pos(matchPct) || !pos(capPct)) return { ready: false };
  const { r } = paceOf(ref), got = Math.min(mine, capPct) * matchPct * grossYear, full = capPct * matchPct * grossYear, left = full - got;
  return { ready: true, none: false, grossYear, mine, matchPct, capPct, got, full, left, costMonth: Math.max(0, capPct - mine) * grossYear / 12, later: qcInvested(left / 12, r, years * 12), years };
}

// 11. Roth or traditional? The tax rate on your last dollar now against the rate you expect later. `amount` before tax,
// left to grow, then spent: traditional pays the later rate on the way out, Roth pays today's rate on the way in.
// filing: single, joint, head, or apart (married, filing apart: by law each line of the joint table at half, so no
// table of its own is kept). later: a rate, or a word: 'lower' and 'higher' are the bracket one step under or over
// today's (under the lowest is 0%; over the highest there is none, so it stays), 'same' and 'unsure' are today's rate.
export function askRoth({ grossYear = null, filing = 'single', later = null, amount = 1000, years = 30 } = {}, ref) {
  const WORDS = ['lower', 'same', 'higher', 'unsure'];
  if (filing == null || !pos(grossYear) || !(num(later) ? later <= 1 : WORDS.includes(later))) return { ready: false }; // no filing tapped yet: nothing is assumed (SLAM-TOOLS-1)
  // "I'm not sure" how I file is worked out as filing on your own, and the result says so (filingUnsure).
  const filingUnsure = filing === 'unsure', as = filingUnsure ? 'single' : filing;
  const apart = as === 'apart', table = apart ? ref.tax.brackets.joint.map(([from, rate]) => [from / 2, rate]) : ref.tax.brackets[as], deduction = apart ? ref.tax.standardDeduction.joint / 2 : ref.tax.standardDeduction[as];
  if (!table || deduction == null) return { ready: false };
  const taxable = Math.max(0, grossYear - deduction), now = byBrackets(taxable, table).marginal;
  const rates = table.map(b => b[1]), at = rates.indexOf(now);
  const then = num(later) ? later : later === 'lower' ? (at > 0 ? rates[at - 1] : 0) : later === 'higher' ? rates[Math.min(rates.length - 1, at + 1)] : now;
  const g = (1 + paceOf(ref).r) ** years, roth = amount * (1 - now) * g, trad = amount * g * (1 - then);
  return { ready: true, grossYear, filing, filingUnsure, now, later: then, said: later, unsure: later === 'unsure', amount, years, roth, trad, diff: Math.abs(roth - trad), pick: then > now ? 'roth' : then < now ? 'traditional' : 'either' };
}

// 14. What does $100 a month turn into? Year by year, with what was put in beside what it grew to.
export function askGrow({ monthly = null, years = null } = {}, ref) {
  if (!pos(monthly) || !pos(years)) return { ready: false };
  const { r, wr } = paceOf(ref), path = yearly(0, monthly, r, years), total = path[years], put = monthly * 12 * years;
  return { ready: true, monthly, years, total, put, growth: total - put, times: total / put, pays: total * wr / 12, path, putPath: path.map((_, y) => monthly * 12 * y), r };
}

// 16. Should my partner and I combine money? Three taps place a couple on one of three set-ups, and two pay numbers
// split the shared bills in proportion to pay. Each tap counts 1 toward one pot, 1 toward separate, or 0: any answer
// in the middle (some goals, not talked about yet, not sure about debt, some money of my own) counts 0.
export const ASK_COMBINE = { one: 'One pot', three: 'Yours, mine and ours', apart: 'Separate, with the bills split' };
export function askCombine({ mine = null, theirs = null, shared = null, goals = null, debt = null, own = null } = {}) {
  if (goals == null || debt == null || own == null) return { ready: false };
  const score = (goals === 'yes' ? 1 : goals === 'no' ? -1 : 0) + (debt === 'no' ? 1 : debt === 'yes' ? -1 : 0) + (own === 'none' ? 1 : own === 'lots' ? -1 : 0);
  const model = score >= 2 ? 'one' : score <= -2 ? 'apart' : 'three';
  const both = pos(mine) && pos(theirs), myShare = both ? mine / (mine + theirs) : null;
  const split = both && pos(shared) ? { mine: shared * myShare, theirs: shared * (1 - myShare), myLeft: mine - shared * myShare, theirLeft: theirs - shared * (1 - myShare), even: shared / 2 } : null;
  return { ready: true, model, name: ASK_COMBINE[model], score, myShare, split, shared };
}

// 17. Am I paying my advisor too much? The same money with and without a yearly fee taken as a share of it.
export function askFee({ invested = null, monthly = 0, fee = null, years = 30 } = {}, ref) {
  if (!num(invested) || !pos(fee) || fee >= 1 || !(invested > 0 || monthly > 0)) return { ready: false };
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
  const unsure = !ASK_STEPS.some(s => s[0] === step); // not sure which step: the order starts at the top
  if (unsure) step = ASK_STEPS[0][0];
  const share = kind === 'raise' ? RULES.windfallEnjoyRaise : RULES.windfallEnjoyBonus, enjoy = amount * share, work = amount - enjoy;
  const later = kind === 'raise' ? qcInvested(work, paceOf(ref).r, 120) : work * (1 + paceOf(ref).r) ** 10;
  return { ready: true, amount, kind, step, unsure, stepName: ASK_STEPS.find(s => s[0] === step)?.[1] ?? null, share, enjoy, work, later, starter: RULES.littleE };
}

// ---- Quick games and checkups (SLAM-LADDER-1, Run 5) ----
// What matters most? Three changes to one plan, each worked the same way: start three years earlier, earn three points
// more a year, or add $100 a month. `winner` is the one that ends with the most.
export const ASK_MATTERS = { years: 3, rate: 0.03, more: 100 };
export function askMatters({ age = null, monthly = null, retireAge = 65 } = {}, ref) {
  if (!okAge(age) || !pos(monthly) || !(retireAge > age)) return { ready: false };
  const { r } = paceOf(ref), years = retireAge - age, end = (m, rate, y) => qcGrow(0, m, 12 * qcMonthlyOf(rate), y * 12), base = end(monthly, r, years);
  const options = [
    { id: 'early', label: `Start ${ASK_MATTERS.years} years earlier`, total: end(monthly, r, years + ASK_MATTERS.years) },
    { id: 'rate', label: `Earn ${ASK_MATTERS.rate * 100} points more a year`, total: end(monthly, r + ASK_MATTERS.rate, years) },
    { id: 'more', label: `Add $${ASK_MATTERS.more} a month`, total: end(monthly + ASK_MATTERS.more, r, years) },
  ].map(o => ({ ...o, extra: o.total - base }));
  return { ready: true, age, monthly, retireAge, years, base, options, winner: [...options].sort((a, b) => b.total - a.total)[0], r };
}

// Zombie apocalypse: the pay stops today. How many months the cash covers, next to the Rule of 5 for the age and to
// the share of US adults who say they have three months set aside.
export function askZombie({ cash = null, spending = null, age = null } = {}) {
  if (!num(cash) || !pos(spending) || !okAge(age)) return { ready: false };
  const months = cash / spending, target = bigEMonthsOf(age);
  return { ready: true, cash, spending, age, months, days: Math.floor(months * 30.44), target, gap: Math.max(0, target * spending - cash), past: months >= target,
    peerMonths: RULES.peerCushionMonths, peerShare: RULES.peerCushionShare, withPeers: months >= RULES.peerCushionMonths };
}

// Money score: one number out of 10 from five parts worth 2 points each. Each part climbs in a straight line from 0 to
// its full mark. `raise` is the part with the most points still open, and what full marks there would take.
export function askScore({ takeHome = null, spending = null, housing = null, cash = null, debt = null, investing = null, age = null } = {}) {
  if (!pos(takeHome) || !pos(spending) || !num(housing) || !num(cash) || !num(debt) || !num(investing) || !okAge(age)) return { ready: false };
  const clamp = v => Math.max(0, Math.min(1, v)), target = bigEMonthsOf(age);
  const parts = [
    { id: 'gap', name: 'Spending less than you earn', share: clamp((takeHome - spending) / takeHome / RULES.scoreSaveFull), full: `keeping ${RULES.scoreSaveFull * 100}% of take-home`, need: Math.max(0, spending - takeHome * (1 - RULES.scoreSaveFull)), unit: 'less spending a month' },
    { id: 'home', name: 'Housing that leaves room', share: clamp((RULES.scoreHousingZero - housing / takeHome) / (RULES.scoreHousingZero - RULES.housingLine)), full: `housing at ${RULES.housingLine * 100}% of take-home or less`, need: Math.max(0, housing - takeHome * RULES.housingLine), unit: 'less housing a month' },
    { id: 'cushion', name: 'A cushion in cash', share: clamp(cash / (target * spending)), full: `${target} months of spending in cash (your age divided by 5)`, need: Math.max(0, target * spending - cash), unit: 'more in cash' },
    { id: 'debt', name: 'No heavy debt', share: clamp(1 - debt / (takeHome * RULES.scoreDebtZeroMonths)), full: 'no card or other high-interest debt', need: debt, unit: 'of debt to clear' },
    { id: 'invest', name: 'Investing for later', share: clamp(investing / takeHome / RULES.scoreInvestFull), full: `investing ${RULES.scoreInvestFull * 100}% of take-home`, need: Math.max(0, takeHome * RULES.scoreInvestFull - investing), unit: 'more invested a month' },
  ].map(p => ({ ...p, points: Math.round(p.share * 20) / 10, max: 2 }));
  const score = Math.round(parts.reduce((s, p) => s + p.points, 0) * 10) / 10, raise = [...parts].sort((a, b) => (b.max - b.points) - (a.max - a.points))[0];
  return { ready: true, score, max: 10, parts, raise: raise.points < raise.max ? raise : null };
}

// Biggest lever X-Ray: the years until the investments cover the spending, and how many of them each of three levers
// takes away. Spending less counts twice: more to invest, and a smaller amount to reach.
export const ASK_LEVERS = { step: 0.1, fee: 0.01 };
export function askLever({ takeHome = null, spending = null, invested = null } = {}, ref) {
  if (!pos(takeHome) || !pos(spending) || !num(invested)) return { ready: false };
  if (takeHome <= spending) return { ready: true, short: true, takeHome, spending, invested, gap: spending - takeHome };
  const { r, wr } = paceOf(ref);
  const yearsTo = (pay, spend, rate) => { const need = spend * 12 / wr, rm = qcMonthlyOf(rate), add = pay - spend; let b = invested, n = 0; while (b < need && n < RULES.maxMonths) { b = b * (1 + rm) + add; n += 1; } return b >= need ? n / 12 : null; };
  const base = yearsTo(takeHome, spending, r), s = ASK_LEVERS.step;
  const levers = [
    { id: 'spend', label: `Spend ${s * 100}% less`, years: yearsTo(takeHome, spending * (1 - s), r), what: spending * s },
    { id: 'earn', label: `Earn ${s * 100}% more`, years: yearsTo(takeHome * (1 + s), spending, r), what: takeHome * s },
    { id: 'fees', label: `Keep ${ASK_LEVERS.fee * 100} point more of your growth`, years: yearsTo(takeHome, spending, r + ASK_LEVERS.fee), what: null },
  ].map(l => ({ ...l, saved: base == null || l.years == null ? null : base - l.years }));
  return { ready: true, takeHome, spending, invested, base, levers, top: [...levers].sort((a, b) => (b.saved ?? -1) - (a.saved ?? -1))[0], r, wr };
}

// Higher or Lower: one round is a monthly amount, a number of years and a guess. The answer is what the monthly amount
// really grows to at the plan's pace, so nothing in the game is a number someone typed in.
export function askHiLo(round, ref) {
  const total = askGrow({ monthly: round.monthly, years: round.years }, ref).total;
  return { ...round, total, answer: total > round.guess ? 'higher' : 'lower' };
}

// Money twins: two people's taps on the same questions. Each question's answers sit in order along one line, so the
// distance between two taps is how far apart the pair is on it. The match is 100 less the average distance.
// a, b: { questionId: optionIndex }. Returns { ready, percent, rows, click (closest two), clash (widest two), starter }.
export function askTwins(def, a = {}, b = {}) {
  // an answer marked open ("I'm not sure") is not a point on the line: that question is left out for the pair
  const qs = def.questions || [], line = q => q.options.filter(o => !o.open), open = (q, v) => !q.options[v] || q.options[v].open === true;
  const both = qs.filter(q => a[q.id] != null && b[q.id] != null);
  if (both.length < qs.length || !qs.length) return { ready: false };
  const skipped = both.filter(q => open(q, a[q.id]) || open(q, b[q.id])).map(q => ({ id: q.id, topic: q.topic }));
  const rows = both.filter(q => !open(q, a[q.id]) && !open(q, b[q.id])).map(q => {
    const span = line(q).length - 1, gap = Math.abs(a[q.id] - b[q.id]) / span;
    return { id: q.id, topic: q.topic, gap, mine: q.options[a[q.id]], theirs: q.options[b[q.id]], starter: q.starter };
  });
  // nothing to compare: no percent and no band, only the reason
  if (!rows.length) return { ready: true, percent: null, rows, skipped, click: [], clash: [], starter: def.openStarter ?? def.sameStarter ?? null, band: null };
  const percent = Math.round(100 * (1 - rows.reduce((s, r) => s + r.gap, 0) / rows.length));
  const near = [...rows].sort((x, y) => x.gap - y.gap), far = [...rows].sort((x, y) => y.gap - x.gap);
  const band = (def.bands || []).find(x => percent >= x.from) ?? null;
  return { ready: true, percent, rows, skipped, click: near.slice(0, 2), clash: far.filter(r => r.gap > 0).slice(0, 2), starter: far[0].gap > 0 ? far[0].starter : def.sameStarter, band };
}
