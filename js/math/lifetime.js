// SPDX-License-Identifier: AGPL-3.0-only
// The whole-life engine: one year at a time from today to the plan's last year, in today's dollars. Working years add
// to three buckets (taxable, pretax, Roth); free years spend from them by a withdrawal strategy, pay income tax on what
// is taxed, collect Social Security from the claim age, and can fill low tax brackets by moving pretax money to Roth.
// Scenario blocks (a kid, a sabbatical, part-time years, a house) layer on top: each has a start age, an end age and
// what it changes. Pure: no DOM, no storage. It stands beside js/math (the coach app's engine) and reads its tax
// functions; it is not yet in the spreadsheet registry (QUESTIONS.md).
//
// What this version leaves out, said plainly: state rules that exclude retirement income are not applied (state tax
// is the ordinary rate); spending in a free year comes out at the start of the year (saving in a working year goes in
// month by month); and health cost before 65 is the person's own guess.
// tools/audit/engine2.py works every number here out a second time (docs/AUDIT.md).
import { federalTax, stateTax } from './income.js';
import { UNIFORM, waySpend, wayReturn, wayTolerance, WAY_CUT_LINE } from './withdraw.js';

// Social Security counted as income: the provisional-income rule (26 U.S.C. 86). The thresholds are set in the law and
// are not indexed. [first, second] by filing status.
const SS_THRESHOLDS = { single: [25000, 34000], joint: [32000, 44000] };
export function taxableSocialSecurity(ss, other, filingStatus = 'Single') {
  if (!(ss > 0)) return 0;
  const [t1, t2] = SS_THRESHOLDS[filingStatus === 'Married jointly' ? 'joint' : 'single'];
  const prov = other + ss / 2;
  if (prov <= t1) return 0;
  if (prov <= t2) return Math.min(ss / 2, (prov - t1) / 2);
  return Math.min(ss * 0.85, (prov - t2) * 0.85 + Math.min(ss / 2, (t2 - t1) / 2));
}
// Long-term gains: the top of the 0% and 15% bands by taxable income (IRS Rev. Proc. 2025-32, tax year 2026).
export const GAIN_BANDS = { single: [49450, 545500], joint: [98900, 613700], head: [66200, 579600] };
export function gainsTax(gains, ordinaryTaxable, key = 'single') {
  if (!(gains > 0)) return 0;
  const [t0, t1] = GAIN_BANDS[key] ?? GAIN_BANDS.single, lo = Math.max(0, ordinaryTaxable), hi = lo + gains;
  const at15 = Math.max(0, Math.min(hi, t1) - Math.max(lo, t0)), at20 = Math.max(0, hi - Math.max(lo, t1));
  return at15 * 0.15 + at20 * 0.20;
}
// Required withdrawals from taxed-later money: the balance divided by this number at each age (IRS Publication 590-B,
// Uniform Lifetime Table). They start at 73, or 75 for someone born in 1960 or later (SECURE 2.0).
// The Uniform Lifetime Table is in js/math/withdraw.js (the RMD method of taking money out reads the same table).
export const requiredWithdrawal = (age, pretax, startAge = 73) => (age >= startAge && pretax > 0 && UNIFORM[Math.min(100, age)] ? pretax / UNIFORM[Math.min(100, age)] : 0);
// The Marketplace premium credit for 2026 (IRS Rev. Proc. 2025-25; the 2025 HHS poverty guideline, which 2026 coverage
// uses): the benchmark premium less a share of income that rises with income, and nothing past four times the
// poverty line. Under the line there is no credit (Medicaid is the route there, and is not counted).
const POVERTY = { one: 15650, each: 5500 };
const ACA_BANDS = [[1.33, 0.0210, 0.0210], [1.5, 0.0314, 0.0419], [2, 0.0419, 0.0660], [2.5, 0.0660, 0.0844], [3, 0.0844, 0.0996], [4, 0.0996, 0.0996]];
export function premiumCredit(income, benchmark, people = 1) {
  if (!(benchmark > 0)) return 0;
  const ratio = income / (POVERTY.one + POVERTY.each * (people - 1));
  if (ratio < 1 || ratio > 4) return 0;
  let from = 1;
  for (const [to, a, b] of ACA_BANDS) { if (ratio <= to) return Math.max(0, benchmark - income * (a + (b - a) * ((ratio - from) / (to - from)))); from = to; }
  return 0;
}
const PENALTY_AGE = 60;     // 59 and a half, in whole years: pretax money and Roth growth are free of the 10% penalty from here
const PENALTY = 0.10;
const SEASON = 5;           // years a Roth conversion waits before it can come out penalty-free
const TAX_ROUNDS = 40, CREDIT_ROUNDS = 30; // how many times a year's tax, and its premium credit, may go round before the run moves on
// tolerate: the lowest share of what life costs a strategy may pay in any year and still count as working.
// The rules themselves are in js/math/withdraw.js (waySpend), with every other way to take money out: these four are the
// ones the plan can be set to.
export const STRATEGIES = [
  { id: 'fixed', tolerate: 0.999, name: 'Steady spending', plain: 'Spend what your life costs every year, whatever the market does. The classic 4% rule works this way.' },
  { id: 'guardrails', tolerate: 0.699, name: 'Guardrails', plain: 'Spend what your life costs, trim 10% after a rough stretch, raise 10% after a good one.' },
  { id: 'floor', tolerate: 0.849, name: 'Floor and ceiling', plain: 'Spend a share of the portfolio each year, never less than 85% and never more than 120% of what your life costs.' },
  { id: 'percent', tolerate: 0.75, name: 'A share of the portfolio', plain: 'Spend a fixed share of whatever the portfolio is worth. It never runs out, but spending swings with the market.' },
];
export const FILLS = [
  { id: 'none', name: 'No conversions' },
  { id: 'deduction', name: 'Fill the 0% space', plain: 'Each low-income year, move pretax money to Roth up to the standard deduction: taxed at 0%.' },
  { id: '12', name: 'Fill the 12% bracket', plain: 'Move pretax money to Roth up to the top of the 12% bracket each year.' },
  { id: '22', name: 'Fill the 22% bracket', plain: 'Move pretax money to Roth up to the top of the 22% bracket each year. More tax in those years, less once required withdrawals start.' },
  { id: '24', name: 'Fill the 24% bracket', plain: 'Move pretax money to Roth up to the top of the 24% bracket each year. For large taxed-later balances.' },
];

const keyOf = fs => (fs === 'Married jointly' ? 'joint' : fs === 'Head of household' ? 'head' : 'single');
// What comes off taxable income from 65 on top of the standard deduction (data/reference-2026.json, tax.seniorExtra and
// tax.seniorBonus). The extra standard deduction: each person 65 or older, one amount on a joint return or for someone
// married filing apart, a larger one for everyone else. Through the last year of the 2025 law (2028) also $6,000 a
// person, less 6% of income over a line; it is not open to someone married filing apart. over65: how many people on
// the return are 65 or older. year: the calendar year (null: the added deduction is left out). income: the return's
// total. room: the part that does not depend on income (the extra standard deduction alone).
export function seniorDeduction({ over65 = 0, income = 0, year = null } = {}, filingStatus, ref) {
  const E = ref.tax.seniorExtra, B = ref.tax.seniorBonus, joint = filingStatus === 'Married jointly', apart = filingStatus === 'Married separately', n = Math.min(joint ? 2 : 1, over65);
  if (!(n > 0) || !E) return { total: 0, room: 0, bonus: 0 };
  const room = n * (joint || apart ? E.married : E.single);
  const bonus = B && year != null && year <= B.through && !apart ? n * Math.max(0, B.amount - B.phaseOutRate * Math.max(0, income - (joint ? B.phaseOutJoint : B.phaseOutSingle))) : 0;
  return { total: room + bonus, room, bonus };
}
// ONE YEAR'S INCOME TAX OUT OF ITS PARTS, on the caller's own tax tables: the web app's (yearTax below) or the game's one
// tax engine (tools/game_outtax_build.mjs copies this function, so the rule is written once). The parts: ordinary (income
// taxed as pay is: traditional withdrawals, conversions, a pension), ss (the Social Security of the year), gains (what was
// earned on money sold from a taxable account) and older (a function of the year's income: what comes off taxable income
// from 65 on top of the standard deduction; blank: nothing). T: { key ('single', 'joint', 'head'), std (the standard
// deduction), fed (ordinary income and what comes off it, to its federal tax), state (income to its state and city tax;
// blank: none) }. The taxed part of Social Security joins the ordinary income. Gains stack on top: any standard deduction
// ordinary income did not use shelters them first, then the 0%, 15% and 20% bands. States tax ordinary income and gains
// as income, and no Social Security. Returns { tax, fed, onGains, state, ssTaxed, ordinary (with the taxed Social Security) }.
export function yearTaxOn({ ordinary = 0, ss = 0, gains = 0, older = null }, T) {
  const ssTaxed = taxableSocialSecurity(ss, ordinary + gains, T.key === 'joint' ? 'Married jointly' : 'Single'), gross = ordinary + ssTaxed;
  if (gross + gains <= 0) return { tax: 0, fed: 0, onGains: 0, state: 0, ssTaxed, ordinary: gross };
  const off = older ? older(gross + gains) : 0, std = T.std + off, fed = gross > 0 ? T.fed(gross, off) : 0;
  const onGains = gainsTax(Math.max(0, gains - Math.max(0, std - gross)), Math.max(0, gross - std), T.key);
  const state = T.state ? T.state(ordinary + gains) : 0;
  return { tax: fed + onGains + state, fed, onGains, state, ssTaxed, ordinary: gross };
}
// THE TAX ON THE WAY OUT in one year: what is owed because money leaves the accounts and Social Security is paid. other:
// steady income that is counted after its own tax (a pension, rent). It takes its place in the year's income, so more of
// the Social Security can be taxed and the withdrawals sit in higher brackets, and the tax it would owe alone is taken
// off again: nothing is counted twice. The same result as yearTaxOn, with tax lower by `own`.
export function outTax({ ordinary = 0, ss = 0, gains = 0, other = 0, older = null }, T) {
  const all = yearTaxOn({ ordinary: ordinary + other, ss, gains, older }, T), own = other > 0 ? yearTaxOn({ ordinary: other, older }, T).tax : 0;
  return { ...all, own, tax: Math.max(0, all.tax - own) };
}
// THE EXTRA TAX FOR TAKING IT EARLY: a share (rate) of the traditional money that is taken out and spent before the age
// `until` (59 and a half). A year that starts at 59 is early for half of it. Money moved to a Roth account is not taken
// out, so the caller leaves it out. The exceptions of the rule are not in it: they need an answer from the player.
export function earlyCharge(taken, age, rate, until) {
  return Math.max(0, taken || 0) * rate * Math.min(1, Math.max(0, until - age));
}
// How much can come out of a traditional account under a fill line (dollars of ordinary income a year) when Social
// Security and other income are in the same year: a dollar taken out can make up to 85 cents more of the Social Security
// taxed, and that uses the line too. Found by cutting the range in half. With neither, it is the line itself.
export function roomUnderLine(line, { ss = 0, other = 0, gains = 0 } = {}, key = 'single') {
  const room = Math.max(0, line - other), used = v => v + taxableSocialSecurity(ss, other + v + gains, key === 'joint' ? 'Married jointly' : 'Single');
  if (!(ss > 0) || !(room > 0) || used(room) <= room) return room;
  if (used(0) >= room) return 0;
  let lo = 0, hi = room;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (used(mid) <= room) lo = mid; else hi = mid; }
  return lo;
}
// Income tax for one free year: federal plus state on ordinary income (pretax withdrawals, conversions, part-time
// pay, and the taxed part of Social Security). No payroll tax here: part-time pay is small and this is a plan.
// gains: what was earned on money sold from a taxable account this year (yearTaxOn has how the parts stack).
// over65 and year: seniorDeduction above. States' own rules for people over 65 are not applied.
export function yearTax({ ordinary, ss, gains = 0, over65 = 0, year = null }, tax, ref) {
  const key = keyOf(tax.filingStatus), filingStatus = tax.filingStatus;
  return yearTaxOn({ ordinary, ss, gains, older: income => seniorDeduction({ over65, income, year }, filingStatus, ref).total }, {
    key, std: ref.tax.standardDeduction[key] ?? 0,
    fed: (gross, pretax) => federalTax({ gross, pretax, filingStatus }, ref).value ?? 0,
    state: income => { const st = stateTax({ gross: income, filingStatus, place: tax.place ?? null }, ref); return (st.state ?? 0) + (st.local ?? 0); },
  }).tax;
}
// The extra Medicare premium a year for one person (Part B and Part D), set by income from two years earlier.
// Above each line the whole extra applies, so one dollar over costs the full step: a cliff, not a slope.
export function medicareSurcharge(magi, filingStatus, ref) {
  const col = keyOf(filingStatus) === 'joint' ? 1 : 0, tier = [...(ref.cliff?.medicare?.tiers ?? [])].reverse().find(t => magi > t[col]);
  return tier ? (tier[2] + tier[3]) * 12 : 0;
}
// Where this year's taxable income sits: the bracket it is in, and how much more fits before the next one.
// taxable: income after the standard deduction. { rate, room, nextRate, top } (room and nextRate null in the top bracket).
export function bracketRoom(taxable, filingStatus, ref) {
  const list = ref.tax.brackets[keyOf(filingStatus)], t = Math.max(0, taxable ?? 0);
  let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++;
  const next = list[i + 1] ?? null;
  return { rate: list[i][1], top: next ? next[0] : null, room: next ? next[0] - t : null, nextRate: next ? next[1] : null };
}
// How much ordinary income fits before the fill line: the standard deduction (with the extra from 65), or the top of the
// named bracket. The added deduction through 2028 is left out of the line: it shrinks as income rises.
export function fillRoom(fill, tax, ref, over65 = 0) {
  if (!fill || fill === 'none') return 0;
  const k = keyOf(tax.filingStatus), std = (ref.tax.standardDeduction[k] ?? 0) + seniorDeduction({ over65 }, tax.filingStatus, ref).room;
  return fill === 'deduction' ? std : std + (ref.tax.brackets[k].find(([, rate]) => rate > Number(fill) / 100 + 1e-9)?.[0] ?? 0);
}

// People in the plan who are under 65 at this age of the first person (health cover is bought until Medicare).
export const under65 = (age, x) => (age < 65 ? 1 : 0) + (x.partner && age - x.age + x.partner.age < 65 ? 1 : 0);
// What life costs in a free year, before any strategy: the base spending by era (go-go, slow-go, no-go), health cost
// before 65, and every block that is on at that age.
export function needAt(age, x) {
  const e = x.eras || {};
  const era = age >= (e.noGoAge ?? 200) ? e.noGo ?? 1 : age >= (e.slowGoAge ?? 200) ? e.slowGo ?? 1 : 1;
  let need = x.spendingAfter * era + under65(age, x) * (x.tax?.health ?? 0);
  for (const b of x.blocks || []) { if (b.when === 'work') continue; if (age >= b.fromAge && age <= b.toAge) need += b.spending ?? 0; if (age === b.fromAge) need += Math.max(0, b.once ?? 0); }
  return Math.max(0, need);
}
const blockIncome = (age, x) => (x.blocks || []).reduce((s, b) => s + (b.when !== 'work' && age >= b.fromAge && age <= b.toAge ? b.income ?? 0 : 0), 0);
// Money that comes in once in a free year (a block whose once is under zero: an inheritance). Already taxed.
const blockGift = (age, x) => (x.blocks || []).reduce((s, b) => s + (b.when !== 'work' && age === b.fromAge ? Math.max(0, -(b.once ?? 0)) : 0), 0);

// Take `amount` out of the buckets in the order that costs least. Before 59 and a half: taxable, then Roth money that
// can come out free (what was put in, and conversions that have waited five years), then pretax (10% penalty), then
// Roth growth (10% penalty). After: taxable, pretax, Roth. Returns { pretax (ordinary income), penalty, short }.
function draw(b, amount, age) {
  let left = amount, pretax = 0, penalty = 0, gains = 0, rothGrowth = 0;
  const take = (key, cap = Infinity) => { const v = Math.min(left, Math.max(0, Math.min(b[key], cap))); b[key] -= v; left -= v; return v; };
  // Money sold from the taxable account is part what was put in (basis, already taxed) and part gain, in proportion.
  const had = b.taxable, sold = take('taxable');
  if (sold > 0 && had > 0) { const share = Math.min(1, Math.max(0, (b.basis ?? had) / had)); gains = sold * (1 - share); b.basis = Math.max(0, (b.basis ?? had) - sold * share); }
  if (age < PENALTY_AGE) {
    const free = take('roth', b.rothFree); b.rothFree -= free;
    const p = take('pretax'); pretax += p; penalty += p * PENALTY;
    rothGrowth = take('roth'); penalty += rothGrowth * PENALTY; // growth out early: the penalty, and it counts as income
  } else {
    pretax += take('pretax');
    const r = take('roth'); b.rothFree = Math.max(0, b.rothFree - r);
  }
  return { pretax, penalty, gains, rothGrowth, short: left > 0.5 ? left : 0 };
}

// Take `amount` out over one year by the timing. 'start' is draw() and the year's growth comes after. 'end' grows the
// buckets first. 'monthly' takes a twelfth and grows a month, twelve times. grown: the year's growth is already in.
function grow(b, f) { for (const key of ['taxable', 'pretax', 'roth']) b[key] *= f; }
function takeOut(b, amount, age, r, timing) {
  if (timing === 'end') { grow(b, 1 + r); return { ...draw(b, amount, age), grown: true }; }
  if (timing !== 'monthly') return { ...draw(b, amount, age), grown: false };
  const m = (1 + r) ** (1 / 12), sum = { pretax: 0, penalty: 0, gains: 0, rothGrowth: 0, short: 0, grown: true };
  for (let i = 0; i < 12; i++) { const d = draw(b, amount / 12, age); for (const key of ['pretax', 'penalty', 'gains', 'rothGrowth', 'short']) sum[key] += d[key]; grow(b, m); }
  return sum;
}

// The run. x:
//   age, planAge, retireAge, realReturn, start: { taxable, pretax, roth, rothFree }
//   work: { saving: { pretax, roth, taxable } a year once the plan is at full speed, wait: { years, pretax } the
//           stretch before that (debt first, emergency cash) when only the paycheck's own saving goes in }
//   spendingAfter (a year), eras, ss: { claimAge, yearly }, partTime: { yearly, untilAge }, blocks: [...]
//   ssCut: { fromAge, payable } every Social Security benefit times payable from that age of the first person on.
//   A block: { fromAge, toAge, spending, income (each a year), once (in the year it starts; under zero is money coming
//   in, once, already taxed), when: 'work' or 'free' (it counts only in those years; blank: in both), taxed (true: its
//   income is taxed on top of pay in a working year, as a pension is; blank: a working year's income is take-home) }.
//   In a free year a block's income is taxed as ordinary income either way.
//   strategy: { id, rate }, tax: { filingStatus, place, fill, health, year } (year: the calendar year of today, for the
//   deduction that ends after 2028; blank: that one is left out)
// returns(k): the real return for year k of the plan (0 = this year); defaults to x.realReturn every year.
//   strategy may be any way of js/math/withdraw.js: its rule sets the year's spending (waySpend), its `timing` says
//   when the money comes out ('start', the default: the first day of the year; 'monthly': a twelfth each month, twelve
//   real steps; 'end': the last day), and its `hold` changes the year's return (wayReturn). x.stocks: the share in stocks.
// returns(k) may also give { r, s, b, i, cape, dy, by, stock } for a year of history: the portfolio's return, and what
// the market-aware ways and the ways of holding money read (stocks, bonds, inflation, the CAPE, the two yields).
// In a free year, income past what the year costs pays that year's tax first. What is then left is taken as spent: it
// is not added to the money saved (the cautious way, and what planning software assumes unless told otherwise).
// Out: { years: [...], ok, ranOutAge, atRetire, atStop (the buckets that day), end, lifetimeTax, lowestSpend (as a share of need), penalties,
//        lowestPaid (the lowest share of what the way aimed to pay), cutYears, firstSpend }.
export function lifetime(x, ref, { returns = null } = {}) {
  const b = { taxable: x.start.taxable ?? 0, pretax: x.start.pretax ?? 0, roth: x.start.roth ?? 0, rothFree: Math.min(x.start.rothFree ?? 0, x.start.roth ?? 0), basis: Math.min(x.start.basis ?? x.start.taxable ?? 0, x.start.taxable ?? 0) };
  const P = x.partner || null, lastAge = x.planAge + (P ? Math.max(0, x.age - P.age) : 0); // with two people, the plan runs until the younger one reaches the last year
  const pSs = P ? (typeof P.ss?.yearly === 'function' ? P.ss.yearly(x.retireAge) : P.ss?.yearly ?? 0) : 0, people = P ? 2 : 1, rmdAge = x.rmdAge ?? 73;
  const total = () => b.taxable + b.pretax + b.roth;
  const years = [], season = []; // season: [{ at: plan year, amount }] conversions waiting five years
  const tax = x.tax || { filingStatus: 'Single' };
  const ssYearly = typeof x.ss?.yearly === 'function' ? x.ss.yearly(x.retireAge) : x.ss?.yearly ?? 0; // stopping work sooner lowers the benefit
  let atRetire = null, atStop = null, ranOutAge = null, lifetimeTax = 0, penalties = 0, lowest = 1, surcharges = 0, lowestPaid = 1, cutYears = 0, firstSpend = null, lastR = null, lastI = null;
  const st = x.strategy || { id: 'fixed' }, timing = st.timing ?? 'start', mem = {}; // mem: what the way remembers from year to year
  const creditHeld = []; // years the premium credit was left out because nothing settled at a line: { age, line }
  const magi = []; // income by plan year, for the Medicare premium two years on (working years are left out: stopping work is a reason Social Security accepts to use the lower income)
  for (let k = 0, age = x.age; age <= lastAge; k++, age++) {
    const given = returns ? returns(k) : x.realReturn, yr = typeof given === 'number' ? { r: given } : given;
    let r = yr.r, grown = false;
    const through = r === 0 || r <= -1 ? 1 : r / (12 * ((1 + r) ** (1 / 12) - 1)) / (1 + r);
    const free = age >= x.retireAge;
    // Who on this year's return is 65 or older, and the calendar year: both go to the tax. A joint return counts both.
    const older = (age >= 65 ? 1 : 0) + (P && tax.filingStatus === 'Married jointly' && age - x.age + P.age >= 65 ? 1 : 0), when = { over65: older, year: tax.year == null ? null : tax.year + k };
    for (const s of season) if (s.at + SEASON === k) b.rothFree += s.amount; // a conversion from five years ago can now come out
    const row = { k, age, phase: free ? 'free' : 'work', need: 0, spend: 0, tax: 0, ss: 0, earned: 0, withdraw: 0, convert: 0, penalty: 0, short: 0, saved: 0 };
    if (!free) {
      const w = x.work, waiting = k < (w.wait?.years ?? 0);
      const s = waiting ? { pretax: w.wait.pretax ?? 0, roth: 0, taxable: 0 } : w.saving;
      let extra = 0; // a block in working years comes out of that year's saving, then out of the buckets
      let onTop = 0; // income taxed on top of the year's pay (a pension that starts before work stops)
      for (const blk of x.blocks || []) {
        if (blk.when === 'free') continue;
        if (age >= blk.fromAge && age <= blk.toAge) { extra += (blk.spending ?? 0) - (blk.income ?? 0); if (blk.taxed) onTop += blk.income ?? 0; }
        if (age === blk.fromAge) extra += blk.once ?? 0;
      }
      if (onTop > 0) { const pay = Math.max(0, (w.income ?? 0) - (s.pretax ?? 0)), t = yearTax({ ordinary: pay + onTop, ss: 0, ...when }, tax, ref) - yearTax({ ordinary: pay, ss: 0, ...when }, tax, ref); extra += t; row.tax += t; lifetimeTax += t; }
      let put = { ...s };
      if (extra > 0) for (const key of ['taxable', 'roth']) { const cut = Math.min(put[key], extra); put[key] -= cut; extra -= cut; }
      else if (extra < 0) put.taxable += -extra;
      // Saving goes in through the year, a twelfth each month, the same as the plan's FI date (M53), so by the year's
      // end it has grown by part of a year, not all of it (Eli, Nov 15 2026: "the more accurate version"). `through` is
      // that part, set so the year's growth below lands on the month-by-month total.
      b.taxable += put.taxable * through; b.basis += put.taxable; b.roth += put.roth * through; b.rothFree += put.roth; b.pretax += put.pretax * through;
      row.saved = put.taxable + put.roth + put.pretax;
      if (extra > 0.5) {
        // A cost bigger than the year's saving comes out of the buckets, and that is income on top of the year's pay:
        // taxed-later money and early Roth growth as pay, gains as gains, plus the 10% where it applies. The tax comes
        // out of the same buckets, so it goes round until it stops moving.
        const pay = waiting ? 0 : Math.max(0, (w.income ?? 0) - put.pretax), owedOnPay = yearTax({ ordinary: pay, ss: 0, gains: 0, ...when }, tax, ref);
        let due = 0;
        for (let i = 0; i < TAX_ROUNDS; i++) {
          const got = draw({ ...b }, extra + due, age);
          const t = yearTax({ ordinary: pay + got.pretax + got.rothGrowth, ss: 0, gains: got.gains, ...when }, tax, ref) - owedOnPay + got.penalty;
          if (Math.abs(t - due) < 0.5) { due = t; break; }
          due = t;
        }
        const d = draw(b, extra + due, age);
        row.withdraw = extra + due - d.short; row.penalty = d.penalty; row.tax += due - d.penalty; row.short = d.short;
        penalties += d.penalty; lifetimeTax += due - d.penalty;
      }
    } else {
      if (atRetire === null) { atRetire = total(); atStop = { ...b }; }
      const gift = blockGift(age, x); if (gift > 0) { b.taxable += gift; b.basis += gift; }
      const start = total(), need = needAt(age, x), stock = yr.stock ?? x.stocks ?? 0.8;
      const rule = waySpend(st, { need, start, k: age - x.retireAge, age, endAge: lastAge, last: lastR, infl: lastI, cape: yr.cape ?? x.cape ?? null, stock, growth: x.realReturn }, mem);
      // A way marked gross sets what leaves the accounts: tax comes out of that amount and other income adds to it.
      const gross = st.gross ? rule.spend : null; let spend = rule.spend;
      const ss = ((age >= (x.ss?.claimAge ?? 200) ? ssYearly : 0) + (P && age - x.age + P.age >= (P.ss?.claimAge ?? 200) ? pSs : 0)) * (x.ssCut && age >= x.ssCut.fromAge ? x.ssCut.payable : 1);
      const rmd = requiredWithdrawal(age, b.pretax, rmdAge), benchmark = x.tax?.aca ? under65(age, x) * (tax.health ?? 0) : 0;
      const earned = (age <= (x.partTime?.untilAge ?? -1) ? x.partTime.yearly ?? 0 : 0) + blockIncome(age, x);
      // Fill the bracket first: move pretax to Roth up to the line (never more than is there).
      let convert = 0; const room = fillRoom(tax.fill, tax, ref, older);
      if (room > 0 && b.pretax > 0) { convert = Math.min(b.pretax, Math.max(0, room - earned)); }
      // What must come out: spending less what comes in, plus this year's tax (found by going round a few times).
      // The premium credit depends on this year's income, which depends on what is taken out, so it goes round too.
      const on65 = (age >= 65 ? 1 : 0) + (P && age - x.age + P.age >= 65 ? 1 : 0), medicare = on65 ? on65 * medicareSurcharge(magi[k - 2] ?? 0, tax.filingStatus, ref) : 0;
      let fromPortfolio = gross ?? Math.max(0, spend + medicare - ss - earned);
      const over = gross != null ? 0 : Math.max(0, ss + earned - spend - medicare), taxOut = due => Math.max(0, due - over); // what comes in past the year's cost pays the tax first
      if (st.hold) r = wayReturn(st, yr, { stock, k: age - x.retireAge, last: lastR, start, w: fromPortfolio }, mem);
      // This year's tax for a given credit. The tax is paid out of the same buckets, which is itself income, so it goes
      // round until it stops moving (to 50 cents). A required withdrawal comes out first: only what is left can convert.
      const settle = c0 => {
        let due = 0, c = 0;
        for (let i = 0; i < TAX_ROUNDS; i++) {
          const snap = { ...b }, got = takeOut(snap, gross != null ? Math.max(gross, due) : Math.max(0, fromPortfolio - c0) + taxOut(due), age, r, timing); // a gross way: the tax comes out of the amount, unless the tax alone is more
          // With the money out at the start, what is left for a required withdrawal and a conversion is today's balance.
          // Out monthly or at the end, it is the balance after the year's growth and the year's withdrawals.
          const must = got.grown ? Math.min(snap.pretax, Math.max(0, rmd - got.pretax)) : 0;
          const pre = got.grown ? got.pretax + must : Math.max(got.pretax, Math.min(rmd, b.pretax)), conv = Math.min(convert, Math.max(0, got.grown ? snap.pretax - must : b.pretax - pre));
          const t = yearTax({ ordinary: pre + conv + earned + got.rothGrowth, ss, gains: got.gains, ...when }, tax, ref) + got.penalty;
          c = benchmark > 0 ? Math.min(benchmark, premiumCredit(pre + conv + earned + got.rothGrowth + got.gains + ss, benchmark, people)) : 0;
          if (Math.abs(t - due) < 0.5) { due = t; break; }
          due = t;
        }
        return { due, c };
      };
      // The premium credit depends on this year's income, which depends on what is taken out, so it goes round too.
      // At a line where the credit stops (four times the poverty line, or under it) taking the credit can itself move
      // income across the line, and then nothing settles: the plan counts no credit that year (second engine, Nov 14 2026).
      let credit = 0, at = settle(0);
      for (let i = 0; i < CREDIT_ROUNDS && Math.abs(at.c - credit) >= 1; i++) { credit = at.c; at = settle(credit); }
      // Which line: with no credit counted, a credit still due means income sits just above the bottom line (with the
      // credit, less comes out and income falls under it); none due means income is past the top line.
      if (Math.abs(at.c - credit) >= 1) { credit = 0; at = settle(0); row.creditHeld = at.c >= 1 ? 'bottom' : 'top'; creditHeld.push({ age, line: row.creditHeld }); }
      const taxDue = at.due;
      if (gross != null) { fromPortfolio = Math.max(0, gross - taxDue); spend = Math.max(0, fromPortfolio + ss + earned + credit - medicare); }
      else fromPortfolio = Math.max(0, fromPortfolio - credit);
      const out = fromPortfolio + taxOut(taxDue), d = takeOut(b, out, age, r, timing); grown = d.grown;
      // A required withdrawal larger than what was needed still comes out: it is taxed and lands in the taxable account.
      const forced = Math.min(b.pretax, Math.max(0, rmd - d.pretax));
      if (forced > 0) { b.pretax -= forced; b.taxable += forced; b.basis += forced; }
      const conv = Math.min(convert, Math.max(0, b.pretax));
      b.pretax -= conv; b.roth += conv; if (conv > 0) season.push({ at: k, amount: conv });
      row.rmd = rmd; row.gains = d.gains; row.credit = credit; row.medicare = medicare; surcharges += medicare;
      const preOut = d.pretax + forced + conv + earned + d.rothGrowth + d.gains; magi[k] = preOut + taxableSocialSecurity(ss, preOut, tax.filingStatus);
      Object.assign(row, { need, spend: d.short ? Math.max(0, spend - d.short) : spend, tax: taxDue - d.penalty, ss, earned, withdraw: out - d.short, convert: conv, penalty: d.penalty, short: d.short });
      lifetimeTax += taxDue - d.penalty; penalties += d.penalty;
      if (need > 0) lowest = Math.min(lowest, row.spend / need);
      row.aim = rule.aim; if (firstSpend === null) firstSpend = row.spend;
      if (rule.aim > 0) { const paid = gross != null ? Math.max(0, gross - d.short) / rule.aim : row.spend / rule.aim; lowestPaid = Math.min(lowestPaid, paid); if (paid < WAY_CUT_LINE) cutYears++; }
    }
    if (row.short > 0.5 && ranOutAge === null) ranOutAge = age;
    if (!grown) for (const key of ['taxable', 'pretax', 'roth']) b[key] *= 1 + r;
    lastR = r; lastI = yr.i ?? null;
    b.rothFree = Math.min(b.rothFree, b.roth); b.basis = Math.min(b.basis, b.taxable);
    years.push({ ...row, taxable: b.taxable, pretax: b.pretax, roth: b.roth, total: total() });
  }
  return { years, ok: ranOutAge === null, ranOutAge, atRetire: atRetire ?? total(), atStop: atStop ?? { ...b }, end: total(), lifetimeTax, penalties, surcharges, lowestSpend: lowest, creditHeld, lowestPaid, cutYears, firstSpend };
}

// The earliest age work can stop and the money still lasts to the plan's last year, on this strategy: the first age
// from today whose run never comes up short. { age, run } or { age: null } when no age to 80 works.
// A way from js/math/withdraw.js (it has a `rule`) is measured against what it aims to pay, with its own tolerance.
export const toleranceOf = x => (x.strategy?.rule ? wayTolerance(x.strategy) : STRATEGIES.find(s => s.id === (x.strategy?.id ?? 'fixed'))?.tolerate ?? 0.999);
export const worked = (run, x) => run.ok && (x.strategy?.rule ? run.lowestPaid : run.lowestSpend) >= toleranceOf(x);
export function earliestFreedom(x, ref, { until = 80 } = {}) {
  for (let a = x.age; a <= until; a++) {
    const run = lifetime({ ...x, retireAge: a }, ref);
    if (worked(run, x)) return { age: a, run };
  }
  return { age: null, run: null };
}
