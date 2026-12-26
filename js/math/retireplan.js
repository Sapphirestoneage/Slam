// SPDX-License-Identifier: AGPL-3.0-only
// The guided retirement calculator "Am I on track to retire?" (SLAM-TOOLS-1, Part B). One plan, in today's dollars:
//   { age, retireAge, invested, monthly, spendYear, r, wr, fee }
// age: today; retireAge: the age work stops; invested: what is invested today; monthly: what goes in each month;
// spendYear: what the person wants to spend a year once work stops; r: the return a year after inflation; wr: the
// share taken out a year; fee: a yearly fee as a share of the balance (it comes off the return).
// Everything the page shows comes from here: the plan filled in around one starting tap (rpFill), where it lands
// (rpRun), the three solves (rpSaving, rpSpending, rpAge), the gap split into causes that add back to the whole gap
// (rpLeak), the levers by size (rpLevers), and the two-choice cards (rpChoice). No view calculates.
import { qcGrow, qcMonthlyOf } from './quick.js';

// ---------- the rules, each with where it comes from ----------
// ageGuess, retireAgeGuess, spendGuess: the grey starting values, each marked Guess until the person changes it.
// spendGuess is the middle of the goal chips ($40k to $100k); households 65 to 74 spent $65,354 in the BLS Consumer
// Expenditure Survey 2024 (quoted in reference-2026.json retirementPhases.source). retireAgeMin and retireAgeMax: the
// ages the fill and the "work longer" lever stay inside. ageMax: where the search for "the age it gets there" stops.
// nudgeYears, nudgeMonthly, nudgeSpend: one standard step of each lever, used only to rank the levers by size.
// leakStartAge: the age the leak measures "Starting later" against: a first full-time job after school (SLAM-TOOLS-2).
// spendShare: the one-tap "80% of today" for retirement spending: a common planning line, since work costs, payroll
// taxes and saving for retirement itself stop (SLAM-NAV-1, Part 0).
// roundMonthly, roundSpend: a lever's change is rounded up to this, so a card reads "$340 more", not "$338.17".
export const RP_RULES = { ageGuess: 30, retireAgeGuess: 65, spendGuess: 60000, retireAgeMin: 50, retireAgeMax: 80, ageMax: 100, nudgeYears: 1, nudgeMonthly: 100, nudgeSpend: 5000, roundMonthly: 10, roundSpend: 500, closed: 0.5, leakStartAge: 25, spendShare: 0.8 };
export const RP_SOURCE = 'SLAM-TOOLS-1, Part B (Eli, Dec 19 2026): the guided retirement calculator; js/math/retireplan.js';
export const RP_STARTS = ['roth', 'k401', 'both', 'own', 'goal'];
// What someone spends a month today, as one-tap ranges (SLAM-NAV-2, Eli, Dec 20 2026). use: the amount a tap stands
// for: the middle of the range, and for the two open ends a round amount $500 inside the edge and $1,000 past it.
export const RP_SPEND_RANGES = [
  { id: 'u3', label: 'Under $3,000 a month', use: 2500 },
  { id: '3to5', label: '$3,000 to $4,999', use: 4000 },
  { id: '5to8', label: '$5,000 to $7,999', use: 6500 },
  { id: '8up', label: '$8,000 or more', use: 9000 },
];
export const rpSpendOf = id => RP_SPEND_RANGES.find(x => x.id === id)?.use ?? null;
// A cause of the gap, by which way it pushes: [it widens the gap, it narrows the gap].
export const RP_CAUSES = {
  monthly: ['Saving less than the plan needs', 'Saving more than the plan needs'],
  age: ['Starting later', 'Starting earlier'],
  spendYear: ['Wanting more in retirement', 'Wanting less in retirement'],
  invested: ['Less saved so far', 'More saved so far'],
  assume: ['A lower return or withdrawal rate', 'A higher return or withdrawal rate'],
  fee: ['Fees', 'Lower fees'],
  retireAge: ['Stopping work earlier', 'Stopping work later'],
  base: ['Where the starting plan stood', 'Room in the starting plan'],
};
const FACTORS = ['monthly', 'age', 'spendYear', 'invested', 'assume', 'fee', 'retireAge'];

const num = v => typeof v === 'number' && Number.isFinite(v);
const up = (v, step) => Math.ceil((v - 1e-9) / step) * step;

// The 2027 limits (data/reference-2026.json limits2027) for a person of an age, and the plan's own pace (presets).
// From 50 the catch-up is added: more in a 401(k) (a higher amount at 60 to 63) and more in an IRA. No age given: the
// standard limits. iraUp and k401Up are the catch-up inside each total (0 under 50).
export function rpLimits(ref, age = null) {
  const L = ref.limits2027, old = num(age) && age >= L.catchUpAge;
  const iraUp = old ? L.iraCatchUp : 0, k401Up = !old ? 0 : age >= L.k401CatchUpHigherFrom && age <= L.k401CatchUpHigherTo ? L.k401CatchUpHigher : L.k401CatchUp;
  return { year: L.year, ira: L.ira + iraUp, k401: L.k401 + k401Up, both: L.ira + iraUp + L.k401 + k401Up, iraUp, k401Up, catchUpAge: L.catchUpAge, k401CatchUp: L.k401CatchUp, k401CatchUpHigher: L.k401CatchUpHigher, higherFrom: L.k401CatchUpHigherFrom, higherTo: L.k401CatchUpHigherTo, iraCatchUp: L.iraCatchUp,
    rothFrom: L.rothIncomeSingle.from, rothTo: L.rothIncomeSingle.to };
}
export const rpPace = ref => ({ r: ref.presets.realReturn.default, wr: ref.presets.withdrawalRate.default });
// What a starting tap puts in each month: the Roth IRA limit, the 401(k) limit, or both, for the age, over 12 months.
export function rpStartMonthly(start, ref, age = null) {
  const L = rpLimits(ref, age);
  return start === 'roth' ? L.ira / 12 : start === 'k401' ? L.k401 / 12 : start === 'both' ? L.both / 12 : null;
}
// The typical amount invested at an age (Survey of Consumer Finances, reference-2026.json typicalInvested).
export function rpTypicalInvested(age, ref) {
  const rows = ref.typicalInvested.byAge;
  return rows.reduce((got, [from, amount]) => (age >= from ? amount : got), rows[0][1]);
}
// A direct Roth IRA contribution at an income. filing: 'single', 'joint' (married, together), 'apart' (married,
// separately), or null when it is not known. Each range reads 'full' under the phase-out, 'partial' inside it, 'none'
// at its top or over. With the filing known, `ranges` is that one range; not known, the two main ones (single and
// joint). status is the one to speak to: the known filing's, or the single filer's when it is not known.
// The page says so in plain words and gives no advice beyond that.
export const RP_FILINGS = ['single', 'joint', 'apart'];
export function rpRoth(income, ref, filing = null) {
  const L = ref.limits2027, all = { single: L.rothIncomeSingle, joint: L.rothIncomeJoint, apart: L.rothIncomeSeparate };
  const known = RP_FILINGS.includes(filing) ? filing : null;
  const ranges = (known ? [known] : ['single', 'joint']).map(id => ({ filing: id, from: all[id].from, to: all[id].to, status: !num(income) ? null : income < all[id].from ? 'full' : income < all[id].to ? 'partial' : 'none' }));
  return { year: L.year, filing: known, ranges, from: ranges[0].from, to: ranges[0].to, status: ranges[0].status };
}

const yearsOf = P => Math.max(0, P.retireAge - P.age);
const rateOf = P => 12 * qcMonthlyOf(P.r - (P.fee ?? 0)); // the yearly growth as twelve monthly steps
const balanceAt = (P, years) => qcGrow(P.invested, P.monthly, rateOf(P), years * 12);
const needOf = P => P.spendYear / P.wr;

// Solve for saving: the monthly amount that reaches the target by the retirement age. null when no years are left
// and the target is not met (no monthly amount can do it).
export function rpSaving(P) {
  const n = yearsOf(P) * 12, need = needOf(P);
  if (n === 0) return P.invested >= need ? 0 : null;
  const rm = rateOf(P) / 12, g = (1 + rm) ** n;
  return Math.max(0, rm === 0 ? (need - P.invested) / n : (need - P.invested * g) * rm / (g - 1));
}
// Solve for spending: what the balance at the retirement age pays a year.
export const rpSpending = P => balanceAt(P, yearsOf(P)) * P.wr;
// Solve for age: the first whole age at which the balance covers the spending. null when it never does by ageMax.
export function rpAge(P) {
  const need = needOf(P) * (1 - 1e-9);
  for (let a = P.age; a <= RP_RULES.ageMax; a += 1) if (balanceAt(P, a - P.age) >= need) return a;
  return null;
}

// Where a plan lands. gapYear: how far the plan is from the goal, in dollars a year of retirement spending (over 0:
// short; under 0: room to spare). gapYears: how many years later than planned the goal is reached (null: not by 100).
export function rpRun(P) {
  if (![P?.age, P?.retireAge, P?.invested, P?.monthly, P?.spendYear, P?.r, P?.wr].every(num) || !(P.wr > 0) || P.age <= 0) return { ready: false };
  const years = yearsOf(P), at = balanceAt(P, years), need = needOf(P), supports = at * P.wr, gapYear = P.spendYear - supports, ageThere = rpAge(P), monthlyNeeded = rpSaving(P);
  return { ready: true, ...P, fee: P.fee ?? 0, years, at, need, supports, gapYear, closed: gapYear <= RP_RULES.closed, monthlyNeeded, more: monthlyNeeded == null ? null : Math.max(0, monthlyNeeded - P.monthly),
    ageThere, gapYears: ageThere == null ? null : ageThere - P.retireAge, path: Array.from({ length: years + 1 }, (_, y) => balanceAt(P, y)) };
}

// Fill the rest so the plan holds. start: one of RP_STARTS; amount: the monthly amount ('own') or the yearly goal
// ('goal'); known: numbers already on file (age, invested, spendYear or spendMonth with a share of it), used in place of a guess.
// From a contribution: the retirement age is the first age that covers the person's own yearly spending when it is
// known, and that spending is kept. Not known: the aim is the typical guess, and the spending is then set to what the
// balance pays at that age, so the plan holds to the dollar.
// From the goal: the monthly saving is solved so the goal is met at 65.
// Returns { plan, guess } where guess names every value that was filled in, not given.
export function rpFill(start, amount, ref, known = {}) {
  if (!RP_STARTS.includes(start)) return null;
  const { r, wr } = rpPace(ref), age = num(known.age) ? known.age : RP_RULES.ageGuess, invested = num(known.invested) ? known.invested : rpTypicalInvested(age, ref);
  const own = num(known.spendYear) && known.spendYear > 0 ? known.spendYear : num(known.spendMonth) && known.spendMonth > 0 ? known.spendMonth * 12 * (num(known.share) && known.share > 0 ? known.share : 1) : null; // what they spend a month today, over a year; share: all of it, or the 80% chip
  const guess = { age: !num(known.age), invested: !num(known.invested), retireAge: true, r: true, wr: true, spendYear: start !== 'goal' && own == null, monthly: start === 'goal' };
  const P = { age, retireAge: Math.max(RP_RULES.retireAgeGuess, age), invested, monthly: 0, spendYear: own ?? RP_RULES.spendGuess, r, wr, fee: 0 };
  if (start === 'goal') {
    if (!num(amount) || amount <= 0) return null;
    P.spendYear = amount; P.monthly = rpSaving(P) ?? 0;
  } else {
    P.monthly = start === 'own' ? amount : rpStartMonthly(start, ref, age);
    if (!num(P.monthly) || P.monthly < 0) return null;
    const there = rpAge(P), lo = Math.max(RP_RULES.retireAgeMin, age);
    P.retireAge = Math.min(RP_RULES.retireAgeMax, Math.max(lo, there ?? RP_RULES.retireAgeMax));
    if (own == null) P.spendYear = rpSpending(P);
  }
  return { plan: P, guess };
}
// One value of the plan changed by the person. What follows it, while it is still nobody's own number:
//   a new age moves the grey "invested" guess to the typical amount for that age, and a "max" start to the limit for
//   that age (the catch-up from 50). Nothing is solved again here: the grey values are solved once, by the fill, and
//   after that a change moves the chart and shows as a gap (SLAM-NAV-1, Part 0). guess: which values are still a guess. start: the starting tap. maxed: the monthly
//   amount is still the limit the tap put in.
export function rpChange(P, key, value, ref, { guess = {}, start = null, maxed = false } = {}) {
  const plan = { ...P, [key]: value };
  if (key === 'age') {
    if (guess.invested) plan.invested = rpTypicalInvested(value, ref);
    if (maxed && rpStartMonthly(start, ref, value) != null) plan.monthly = rpStartMonthly(start, ref, value);
  }
  if (plan.retireAge < plan.age) plan.retireAge = plan.age;
  return plan;
}
// The plan the leak is measured against: the same starting tap, filled in for a person who starts at leakStartAge
// with the typical amount for that age. It holds to the dollar, so every dollar of gap is a difference from it.
export const rpBase = (start, amount, ref) => rpFill(start, amount, ref, { age: RP_RULES.leakStartAge })?.plan ?? null;

// Find the leak: the gap split into causes. Each cause is one way the plan now differs from `base` (rpBase: the
// same start at 25). The split is the Shapley value of each difference (its effect averaged over every order in
// which the differences could be made), so the causes always add back to the whole gap: sum of causes = gap.
// A starting plan that did not hold to the dollar is its own line ('base').
export function rpLeak(P, base) {
  const now = rpRun(P), was = rpRun(base);
  if (!now.ready || !was.ready) return { ready: false };
  const differs = f => (f === 'assume' ? P.r !== base.r || P.wr !== base.wr : (P[f] ?? 0) !== (base[f] ?? 0));
  const used = FACTORS.filter(differs), n = used.length;
  const take = (plan, f) => (f === 'assume' ? { r: plan.r, wr: plan.wr } : { [f]: plan[f] ?? 0 });
  const gapOf = mask => rpRun(used.reduce((acc, f, i) => ({ ...acc, ...take(mask & (1 << i) ? P : base, f) }), { ...base })).gapYear;
  const gaps = Array.from({ length: 1 << n }, (_, mask) => gapOf(mask)), fact = [1]; for (let i = 1; i <= n; i += 1) fact.push(fact[i - 1] * i);
  const bits = m => { let c = 0; for (let x = m; x; x >>= 1) c += x & 1; return c; };
  const causes = used.map((f, i) => {
    let amount = 0;
    for (let mask = 0; mask < 1 << n; mask += 1) if (!(mask & (1 << i))) { const s = bits(mask); amount += fact[s] * fact[n - s - 1] / fact[n] * (gaps[mask | (1 << i)] - gaps[mask]); }
    return { id: f, amount };
  });
  if (Math.abs(was.gapYear) > RP_RULES.closed) causes.push({ id: 'base', amount: was.gapYear });
  for (const c of causes) c.label = RP_CAUSES[c.id][c.amount >= 0 ? 0 : 1];
  causes.sort((a, b) => b.amount - a.amount);
  // leaks: the causes that widen the gap. working: the ones that give some back, with their total (`back`, over 0).
  const leaks = causes.filter(c => c.amount > RP_RULES.closed), working = causes.filter(c => c.amount < -RP_RULES.closed);
  return { ready: true, gap: now.gapYear, gapYears: now.gapYears, closed: now.closed, causes, leaks, working, back: -working.reduce((t, c) => t + c.amount, 0), leaked: leaks.reduce((t, c) => t + c.amount, 0), sum: causes.reduce((s, c) => s + c.amount, 0) + (Math.abs(was.gapYear) > RP_RULES.closed ? 0 : was.gapYear) };
}

// One lever moved far enough to close `target` dollars a year of the gap. null when the lever cannot do it.
function moveOf(P, id, target, ref) {
  const R = rpRun(P);
  if (id === 'work') {
    for (let k = 1; P.retireAge + k <= RP_RULES.retireAgeMax; k += 1) if (R.gapYear - rpRun({ ...P, retireAge: P.retireAge + k }).gapYear >= target - RP_RULES.closed) return { id, by: k, to: P.retireAge + k, patch: { retireAge: P.retireAge + k } };
    return null;
  }
  if (id === 'save') {
    const m = rpSaving({ ...P, spendYear: P.spendYear - (R.gapYear - target) }); // the saving that supports the spending left after `target` is closed
    if (m == null) return null;
    const by = Math.max(RP_RULES.roundMonthly, up(m - P.monthly, RP_RULES.roundMonthly));
    return { id, by, to: P.monthly + by, patch: { monthly: P.monthly + by } };
  }
  if (id === 'spend') {
    const by = Math.min(P.spendYear, up(target, RP_RULES.roundSpend));
    return by > 0 ? { id, by, to: P.spendYear - by, patch: { spendYear: P.spendYear - by } } : null;
  }
  if (id === 'max401k') {
    const to = rpLimits(ref, P.age).k401 / 12;
    return P.monthly < to - 1 && yearsOf(P) > 0 ? { id, by: to - P.monthly, to, patch: { monthly: to } } : null;
  }
  return null;
}
const landed = (P, move) => { const after = rpRun({ ...P, ...move.patch }); return { ...move, gapAfter: after.gapYear, gapYearsAfter: after.gapYears, closes: after.closed }; };

// The levers a person can move, largest first. closes: the dollars a year of the gap that one standard step closes
// (a year more of work, $100 more a month, $5,000 less a year in retirement). fix: the one change of that lever that
// closes the whole gap, or null when it cannot.
export function rpLevers(P, ref) {
  const R = rpRun(P);
  if (!R.ready || R.closed) return [];
  const step = { work: { retireAge: P.retireAge + RP_RULES.nudgeYears }, save: { monthly: P.monthly + RP_RULES.nudgeMonthly }, spend: { spendYear: Math.max(0, P.spendYear - RP_RULES.nudgeSpend) } };
  return ['work', 'save', 'spend'].map(id => { const fix = moveOf(P, id, R.gapYear, ref); return { id, closes: R.gapYear - rpRun({ ...P, ...step[id] }).gapYear, fix: fix ? landed(P, fix) : null }; })
    .filter(l => l.id !== 'save' || R.years > 0).sort((a, b) => b.closes - a.closes);
}

// This or that: card number `round` (from 0) for a plan with a gap. Two choices, built from the biggest levers first.
// The first two cards each aim at half of what is left; from the third on a card aims at all of it, so the run ends.
// The second card offers the 401(k) limit next to a smaller added amount when the person saves less than the limit
// and the gap is large enough to need it.
// null when the gap is closed. No choice is ranked against the other.
export function rpChoice(P, round, ref) {
  const R = rpRun(P);
  if (!R.ready || R.closed) return null;
  const target = round < 2 ? R.gapYear / 2 : R.gapYear, ranked = rpLevers(P, ref).map(l => l.id);
  const pairs = [[0, 1], [2, 0], [1, 2]], [i, j] = pairs[round % 3], order = [ranked[i % ranked.length], ranked[j % ranked.length], ...ranked];
  let ids = [...new Set(order)];
  // the 401(k) limit is offered only when it is not far more than the gap needs: closing the whole gap by saving
  // takes at least half of the step up to the limit
  const max = moveOf(P, 'max401k', target, ref), whole = max && moveOf(P, 'save', R.gapYear, ref);
  if (round === 1 && whole && whole.by >= max.by / 2 && ranked.includes('save')) ids = ['max401k', 'save', ...ids];
  const moves = [];
  for (const id of ids) { const m = moveOf(P, id, target, ref); if (m && !moves.some(x => x.id === m.id || (x.patch.monthly != null && x.patch.monthly === m.patch.monthly))) moves.push(landed(P, m)); if (moves.length === 2) break; }
  return moves.length ? { round, gap: R.gapYear, target, a: moves[0], b: moves[1] ?? null } : null;
}
