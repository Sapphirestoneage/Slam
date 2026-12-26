// SPDX-License-Identifier: AGPL-3.0-only
// M9P: the year-by-year projection engine, the core (Phase 5, Batch 50; docs/engines/projection.md). Math only: no
// screen reads it yet, so no number a client has seen moves.
//
// One run walks the household from this month to the end of life: the first 12 months are reported month by month,
// then year by year. Inside, every year is stepped a month at a time, so a phase that ends mid-year (heavy debt gone,
// big e full, work stopping) lands in its own month and the FI month comes out exact.
//
// It reads the household the way every screen does (metrics, M27) and reuses the existing math instead of copying it:
// the one debt plan (M34, debtFirstPlan), the FOO flow (M79, freedFlow), the FI number (M50), SLAM's tax function as
// it is today (householdTax, M10 and M14), the access rules (accessRule) and the limits in the reference data. On top
// it adds what a year-by-year engine is for: each person's age, income that grows and stops, contributions held to the
// legal limit for that person's age in that calendar year, each account's balance by tax type, withdrawals once work
// stops, and flags.
//
// Two modes:
//   'plan' (the default): the engine as designed. Work stops at the stop age (Retire by / FI age, else 65), a debt's
//     payment comes back to the month once the last debt is gone, a shortfall while working is a flag and never a loan.
//   'today': the new features off (no stop, no payment coming back, no limits, no growth), so it must give today's FI
//     date (M53), debt-free date (M31, M34) and Next 12 months to the month. test/projection.test.js checks both.
//
// Batch 56 adds Social Security (M9J, js/math/socialsecurity.js: each person's benefit from their claim month, the
// spousal top-up, a survivor keeping the larger, the trust fund switch), each partner's own stop age (QUESTIONS 406),
// go-go, slow-go and no-go spending once work stops (off by default) and the FI test net of guaranteed income (an
// option, off by default). None of them runs in 'today' mode.
//
// Seams left for later batches, each marked SEAM below: full tax depth (a withdrawal is not taxed yet, nor is the 10%
// penalty applied, nor the tax on benefits; a raise is taxed by today's tax function at today's tables, which is right
// in real dollars because the brackets are indexed), the earnings test (flagged), RMDs, Triple D and Monte Carlo.
import { metrics } from './metrics.js';
import { debtFirstPlan } from './debt.js';
import { freedFlow, taxFreeRoom } from './flow.js';
import { changeAt } from './fi.js';
import { householdTax, householdRates } from './income.js';
import { afterTaxContributions } from './linked.js';
import { accessRule } from './portfolio.js';
import { householdBenefits } from './socialsecurity.js';
import { pensionOf, pensionOn, pensionMonth } from './pension.js';
import { proposedDoc, PROPOSED_KEYS, proposedOf } from './proposed.js';
import { RULES, LISTS } from '../registry/assumptions.js';
import { gatesOf } from '../gates.js';
import { ownerOf } from '../registry/couples.js';
import { addMonths, ymOf } from '../month.js';

const PAYS = { week: 52, '2 weeks': 26, 'twice a month': 24, month: 12 };
const ymIndex = ym => { const [y, m] = ym.split('-').map(Number); return y * 12 + m - 1; };

// Income that stops when its person stops working. Everything else keeps going (rent from a rental, family help, money
// from a partner, a benefit); unemployment ends on its own date (datedChanges, already in the surplus).
export const EARNED_TYPES = ['Job', 'Partner job', 'Side hustle', 'Self-employed', 'Platform'];
const EARNED = new Set(EARNED_TYPES);
// Once work stops, a shortfall is drawn in this order (projection.md step 10). Roth basis and earnings, the Rule of 55,
// 72(t) and seasoned conversions come with the tax batch; for now a draw from pretax money before 59½ is flagged.
export const WITHDRAW_ORDER = ['cash', 'taxable', 'roth', 'hsa', 'pretax'];
const INVESTED = ['taxable', 'pretax', 'roth', 'hsa'];
const PRETAX = new Set([...LISTS.pretaxTypes, 'Rollover IRA', 'SEP', 'Pension']);

// The account's tax type for the projection: cash, taxable, pretax, Roth or HSA (a 529 or Purpose: Goal is earmarked).
export function bucketOf(type, taxType = null) {
  if (type === 'HSA') return 'hsa';
  if (type === 'Roth IRA' || type === 'Roth 401(k)' || taxType === 'Roth') return 'roth';
  if (PRETAX.has(type)) return 'pretax';
  return 'taxable';
}

// The people, read in one place (Batch 49 changes the people model: only this function reads it). Each person: who,
// the month index they were born (year x 12 + month), their age in months today, life expectancy and stop age, and
// for Social Security (batch 56) the statement's number, its level and the claim age. The partner's stop age is their
// own Retire by (QUESTIONS 406), else the same age as the client's.
export function peopleOf(doc, ref, now = new Date()) {
  const p = doc.profile || {}, a = doc.assumptions || {}, ss = p.ss || {};
  const nowI = ymIndex(ymOf(now));
  const le = a.lifeExpectancy ?? ref.defaults.lifeExpectancy;
  const stop = a.fiAge ?? a.retireAge ?? ref.defaults.retireAge; // the same stop age as M54 and Retire by (x.retireAge)
  const born = (y, m, age) => (y != null && y !== '' ? Number(y) * 12 + (Number(m ?? 1) - 1) : age != null && age !== '' ? nowI - Number(age) * 12 : null);
  const out = [{ key: 'Me', name: p.firstName || 'You', bornIndex: born(p.birthYear, p.birthMonth, p.age), lifeExpectancy: le, stopAge: stop,
    ssBenefit: ss.benefit ?? null, ssLevel: ss.level ?? null, ssClaimAge: a.ssClaimAge ?? null }];
  if (gatesOf(p, doc.client).couple) out.push({ key: 'Partner', name: p.partnerName || 'Partner', bornIndex: born(p.partnerBirthYear, p.partnerBirthMonth, null), lifeExpectancy: le, stopAge: a.partnerRetireAge ?? stop,
    ssBenefit: ss.benefitPartner ?? null, ssLevel: ss.levelPartner ?? null, ssClaimAge: a.partnerSsClaimAge ?? null });
  return out.map(x => ({ ...x, ageMonths: x.bornIndex == null ? null : nowI - x.bornIndex }));
}

// A yearly contribution limit for a person by their age at the end of that calendar year (IRS: catch-ups count from the
// year you turn 50, 55 for the HSA; ages 60 to 63 get the larger 401(k) catch-up instead). From limits in reference data.
export function contributionLimit(kind, age, ref, { family = false } = {}) {
  const L = ref.limits, k = L['401k'];
  const catch401 = age >= 60 && age <= 63 ? k.catchUp60to63 : age >= 50 ? k.catchUp50 : 0;
  if (kind === '401k') return k.base + catch401;
  if (kind === 'total') return L.total415c + catch401; // 415(c): employee and employer together; catch-ups ride on top
  if (kind === 'ira') return L.ira.base + (age >= 50 ? L.ira.catchUp50 : 0);
  if (kind === 'hsa') return L.hsa[family ? 'family' : 'self'] + (age >= 55 ? L.hsa.catchUp55 : 0);
  return null;
}

// Current vs Proposed's choices as events (projection.md: "Current vs Proposed's changes become events"). Each choice
// starts this month. Later events the engine also takes: { at, kind: 'spending' | 'income', value } (a monthly change
// from month at on) and { at, kind: 'oneOff', value } (a cost in that one month).
export function eventsFromProposed(doc) {
  const p = proposedOf(doc);
  return PROPOSED_KEYS.filter(k => p[k] != null).map(k => ({ at: 0, kind: k, value: p[k] }));
}
const eventChanges = list => list.flatMap(e => (e.kind === 'spending' ? [{ at: e.at, monthly: -e.value, name: e.name ?? 'Spending changes' }]
  : e.kind === 'income' ? [{ at: e.at, monthly: e.value, name: e.name ?? 'Income changes' }]
    : e.kind === 'oneOff' ? [{ at: e.at, monthly: -e.value, name: e.name ?? 'A one-off cost' }, { at: e.at + 1, monthly: e.value, name: e.name ?? 'A one-off cost' }] : []));

// The FI test net of income that comes in for life (projection.md step 12; Dec 27 2026, tester's N2). Pure.
// target: the FI number with nothing taken off. rate: the share taken out each year. lasting: the income a month
// once all of it has started. paid[k]: the income paid in month k. lastClaim: the month all of it has started.
// Returns from => the invested money needed when work stops being needed from month `from` on.
// How much of the income the test leans on is a choice, from none of it up to all of it, and never more than the
// spending the FI number stands for (target x rate / 12). Leaning on c a month takes 12 x c / rate off the target and
// adds back the months before it is all there (c less what is paid that month, never under 0). The test uses the c
// that needs the least, so more income for life never raises the amount needed for the same month, and the amount is
// never above the target (c = 0). The c worth trying: 0, the most, and each level the income passes on the way.
export function fiNetNeeded({ target, rate, lasting = 0, paid = [], lastClaim = 0, horizon = paid.length } = {}) {
  const most = Math.max(0, Math.min(lasting, target * rate / 12));
  const leans = [...new Set([0, most, ...paid.slice(0, lastClaim).filter(v => v > 0 && v < most)])].map(c => {
    const from = new Array(horizon + 1).fill(0);
    for (let k = horizon - 1; k >= 0; k--) from[k] = from[k + 1] + (k < lastClaim ? Math.max(0, c - (paid[k] ?? 0)) : 0);
    return { c, from };
  });
  return from => Math.min(...leans.map(L => target - 12 * L.c / rate + L.from[Math.max(0, Math.min(horizon, from))]));
}

// What the client's Social Security answer on Plan changes (spec F222), for the row itself: the one engine run three
// times, once for each answer, with the FI test read net of guaranteed income (the benefits, and a pension when one is
// typed). Each row: { choice, picked, monthly (the benefits a month once all are claimed, today's dollars), needed
// (invested money the plan needs on the day work becomes optional; null when it is never reached), fiMonths, fiYm,
// fiAge, lastsToAge }. plain: the FI number with nothing taken off (M50), which the FI card shows.
export const SS_CHOICES = ['Full scheduled', 'Reduced %', 'None'];
export function ssChoices(doc, ref, { now = new Date(), m = null } = {}) {
  const picked = SS_CHOICES.includes(doc.assumptions?.socialSecurity) ? doc.assumptions.socialSecurity : null;
  let plain = null;
  const rows = SS_CHOICES.map(choice => {
    // Dec 27 2026 (tester's N12): the pension is left out here, so each line counts Social Security only and
    // "sooner than with them left out" compares the same plan. What the pension changes is pensionChange, below.
    const d = { ...doc, assumptions: { ...(doc.assumptions || {}), socialSecurity: choice, ssTrustCut: choice === 'Reduced %' ? 1 : 0, pensionMonthly: null } };
    const P = project(d, ref, { now, m, fiNet: true });
    plain = P.fiNumber ?? plain;
    return { choice, picked: choice === (picked ?? 'Full scheduled'), monthly: P.socialSecurity?.on ? P.socialSecurity.lastingMonthly ?? 0 : 0, needed: P.fiTarget, fiMonths: P.fiMonths, fiYm: P.fiYm, fiAge: P.fiAge, lastsToAge: P.lastsToAge };
  });
  return { rows, plain, picked, ready: rows.some(r => r.needed != null), differ: new Set(rows.map(r => `${Math.round(r.needed ?? -1)}|${r.fiMonths}`)).size > 1 };
}
// The row's words. money: a formatter. Each answer is said next to "left out", in months sooner, so the row never
// shows a second FI date beside the FI card's (that card reads M53, the short path; QUESTIONS has the open point).
export function ssChoiceWords(C, money) {
  const none = C.rows.find(r => r.choice === 'None'), said = { 'Full scheduled': 'Benefits as scheduled', 'Reduced %': 'Benefits reduced', None: 'Benefits left out' };
  const span = n => { const y = Math.floor(n / 12), mo = n % 12; return [y ? `${y} ${y === 1 ? 'year' : 'years'}` : null, mo ? `${mo} ${mo === 1 ? 'month' : 'months'}` : null].filter(Boolean).join(' and '); };
  const one = r => {
    if (r.choice === 'None') return `${said.None}: needed stays ${money(C.plain)}.`;
    const sooner = r.fiMonths != null && none?.fiMonths != null ? none.fiMonths - r.fiMonths : null;
    const when = r.needed == null ? '' : sooner > 0 ? `, and work is optional ${span(sooner)} sooner than with them left out` : r.fiMonths != null && none?.fiMonths == null ? ', and work becomes optional inside the plan\'s years' : ', and the date work is optional does not move';
    return r.needed == null ? `${said[r.choice]}: ${money(r.monthly)} a month once claimed. Work is not optional inside this plan's years either way.`
      : `${said[r.choice]}: ${money(r.monthly)} a month once claimed. Needed goes from ${money(C.plain)} to ${money(r.needed)}${when}.`;
  };
  const mine = C.rows.find(r => r.picked) ?? C.rows[0];
  return { lead: one(mine), rows: C.rows.map(r => ({ ...r, text: one(r) })),
    math: [`Needed with nothing taken off: ${money(C.plain)} (a year of spending divided by the share taken out each year). That is the FI number on this screen.`,
      'Money that comes in for life covers part of the spending, so less has to be invested: a year of it divided by the same share comes off, and the years before it starts are added back.',
      'The plan leans on as much of that income as helps, and never on more than the spending it covers, so more of it never raises the amount needed.',
      'Each line is the whole plan walked month by month to the end of life, once for each answer. The benefits are in today\'s dollars and are not taxed here. A pension has its own line below.'] };
}
// What a typed pension changes (spec F209, tester's N12), for the pension row: the one engine run with the client's
// Social Security answer, once without the pension and once with it. counted: the monthly level the FI test leans on
// (one that does not rise with prices is counted at what it buys in the last year of the plan).
export function pensionChange(doc, ref, { now = new Date(), m = null } = {}) {
  const a = doc.assumptions || {};
  if (!pensionOn(pensionOf(a))) return { on: false };
  const ss = SS_CHOICES.includes(a.socialSecurity) ? a.socialSecurity : 'Full scheduled', base = { ...a, socialSecurity: ss, ssTrustCut: ss === 'Reduced %' ? 1 : a.ssTrustCut ?? 0 };
  const W = project({ ...doc, assumptions: base }, ref, { now, m, fiNet: true }), O = project({ ...doc, assumptions: { ...base, pensionMonthly: null } }, ref, { now, m, fiNet: true });
  if (!W.pension?.on) return { on: false };
  return { on: true, ss, monthly: W.pension.monthly, counted: W.pension.lastYear / 12, rises: Math.abs(W.pension.lastYear - W.pension.firstYear) < 0.005, plain: W.fiNumber,
    without: { needed: O.fiTarget, fiMonths: O.fiMonths }, with: { needed: W.fiTarget, fiMonths: W.fiMonths }, sooner: W.fiMonths != null && O.fiMonths != null ? O.fiMonths - W.fiMonths : null };
}
export function pensionChangeWords(E, money) {
  if (!E?.on) return null;
  const span = n => { const y = Math.floor(n / 12), mo = n % 12; return [y ? `${y} ${y === 1 ? 'year' : 'years'}` : null, mo ? `${mo} ${mo === 1 ? 'month' : 'months'}` : null].filter(Boolean).join(' and '); };
  const ssSaid = { 'Full scheduled': 'Social Security as scheduled', 'Reduced %': 'Social Security reduced', None: 'Social Security left out' }[E.ss];
  const flat = E.rises ? '' : ` It does not rise with prices, so it is counted at what it will buy in the last year of the plan: ${money(E.counted)} a month.`;
  if (E.with.needed == null) return { text: `With your pension, work is still not optional inside this plan's years.${flat}`, flat: !E.rises };
  const from = E.without.needed ?? E.plain;
  const when = E.sooner > 0 ? `, and work is optional ${span(E.sooner)} sooner` : E.without.fiMonths == null ? ', and work becomes optional inside the plan\'s years' : ', and the date work is optional does not move';
  return { text: `What your pension changes (with ${ssSaid}): needed goes from ${money(from)} to ${money(E.with.needed)}${when}.${flat}`, flat: !E.rises };
}

const CACHE = new WeakMap();
const keyOf = (now, o) => JSON.stringify([ymOf(now), now.toISOString().slice(0, 10), o.person, o.mode, o.events, o.incomeGrowth, o.socialSecurity, o.fiNet]);

// The engine. Returns { id: 'M9P', value (months to FI), months (the first 12), years, start, people, fiMonths, fiYm,
// fiAge, debtFreeMonths, heavyMonths, shortfallYears, lastsToAge, dualAge, socialSecurity, flags, notIn, text }. Cached
// per input version (doc._rev, bumped by the store on every change) and options. socialSecurity: false leaves the
// benefits out (null: RULES.projectionSocialSecurity); fiNet: true reads the FI test net of guaranteed income (null:
// RULES.projectionFiNet). Neither runs in 'today' mode.
export function project(doc, ref, { now = new Date(), person = null, mode = 'plan', events = [], m = null, incomeGrowth = null, socialSecurity = null, fiNet = null } = {}) {
  const opts = { person, mode, events: events || [], incomeGrowth, socialSecurity, fiNet };
  const key = keyOf(now, opts), rev = doc._rev ?? 0;
  let hit = CACHE.get(doc);
  if (hit && hit.rev === rev && hit.map.has(key)) return hit.map.get(key);
  if (!hit || hit.rev !== rev) { hit = { rev, map: new Map() }; CACHE.set(doc, hit); }
  const out = run(doc, ref, { now, m, ...opts });
  hit.map.set(key, out);
  return out;
}

function run(doc, ref, { now, person, mode, events, m, incomeGrowth, socialSecurity, fiNet }) {
  const today = mode === 'today';
  const at0 = events.filter(e => !e.at), later = events.filter(e => e.at > 0);
  let d = doc, M = m;
  if (at0.length) { // a choice from today: the same copy Current vs Proposed builds (proposedDoc), then its metrics
    d = proposedDoc({ ...doc, program: { ...(doc.program || {}), proposed: Object.fromEntries(at0.map(e => [e.kind, e.value])) } }, ref, { now });
    M = null;
  }
  M = M ?? metrics(d, ref, { now, person });
  const x = M.inputs, inv = M.investing, rule = M.debtRule;
  const people = peopleOf(d, ref, now);
  const base = { id: 'M9P', mode, people, months: [], years: [], flags: [], notIn: NOT_IN };
  if (M.surplus.value == null || x.invested == null || M.fiNumber.value == null) {
    const need = [...new Set([...(M.surplus.needs || []), ...(M.fiNumber.needs || []), ...(x.invested == null ? ['invested'] : [])])];
    return { ...base, value: null, needs: need.length ? need : ['the surplus, invested and spending'], text: 'The projection needs take-home, spending and what is invested.' };
  }
  const nowYm = ymOf(now), nowI = ymIndex(nowYm), year0 = Number(nowYm.slice(0, 4));
  const goal = x.goalSaving ?? 0, contributions0 = inv.contributions ?? 0, surplus0 = M.surplus.value;
  const surplusChanges = x.changes.filter(c => c.surplus).map(c => ({ at: c.at, monthly: c.surplus, name: c.name }));
  const evCh = eventChanges(later);
  const allChanges = [...surplusChanges, ...evCh];

  // ---- The schedule: the one debt plan and the FOO flow, rerun with later events (reused, never re-implemented).
  let plan = M.debtPlan, flow = M.fooFlow;
  if (evCh.length) {
    if (rule.on) plan = debtFirstPlan(x.debts, { order: x.debtOrder, ids: x.debtCustomOrder, first: rule.first ?? [], surplus: rule.toDebt, extra: x.debtExtra, surplusFrom: M.debtPlan.surplusFrom, changes: [...(rule.changes || []), ...evCh], inflation: x.inflation });
    if (flow) flow = { ...flow, ...freedFlow({ surplus: Math.max(0, surplus0 - contributions0 - goal), heavyMonths: rule.on ? plan.heavyMonths : 0, freed: rule.on ? plan.heavyPayments : 0, bigELeft: flow.bigELeft, taxFreeLeft: flow.room.left, firstMonths: rule.on ? plan.surplusFrom : 0, firstLeft: rule.firstLeft, changes: allChanges }) };
  }
  const freed = rule.on ? plan.heavyPayments : 0;
  const F = rule.on ? plan.surplusFrom ?? 0 : 0; // FOO step 1 (the buffer and little e) fills first
  const H = rule.on ? plan.heavyMonths ?? Infinity : 0; // the surplus pays heavy debt
  const W = flow ? flow.waitMonths ?? Infinity : H; // then big e fills (in cash); after W the surplus is invested
  const dest = k => (k < F ? 'cash' : k < H ? 'debt' : k < W ? 'cash' : inv.investSurplus ? 'invest' : 'cash');
  const stepAt = k => (!flow ? (k < H ? '3' : null) : flow.steps.find(s => k >= s.from && (s.to == null || k < s.to))?.id ?? null);
  // Plan mode: once the last debt is gone, each payment the plan was still rolling comes back to the month (a heavy
  // debt's payment already came back through the FOO flow at H).
  const endedPay = (plan.debts || []).filter(q => !(rule.on && q.heavy)).reduce((s, q) => s + (q.payment ?? 0), 0) + (plan.extra ?? 0);

  // ---- Income rows, payroll saving and contributions, each with its person.
  const mode2 = x.mode;
  const rows = x.income.map(i => {
    const v = i.r.values || {}, n = PAYS[v.payFrequency] ?? 26, own = i.r === x.link.job;
    const pct = v.contributionPct ?? (own ? x.link.incomePct : null) ?? 0;
    const perPay = v.contributionPct == null && own ? x.link.incomePerPaycheck ?? 0 : 0;
    return { id: i.r.id, name: i.r.name ?? i.r.type, type: i.r.type, person: ownerOf(i.r, mode2) === 'Partner' ? 'Partner' : 'Me', earned: EARNED.has(i.r.type) && !i.benefit,
      takeHome: i.takeHome?.value ?? 0, gross: i.benefit ? i.benefit.thisYear : i.gross, pretax: i.pretax ?? 0, taxType: i.benefit ? 'Unemployment' : i.taxType, tips: i.tipsYear ?? 0,
      k401: ((i.gross ?? 0) * pct + perPay * n) / 12, hsa: (x.gates.hsa ? v.hsaFsa ?? 0 : 0) * n / 12, own };
  });
  const matchMonthly = Math.max(0, (inv.alreadyIn ?? 0) - (M.pretaxSaving ?? 0));
  const rothPayroll = x.link.acct?.values?.taxType === 'Roth';
  const payroll0 = rows.reduce((s, r) => s + r.k401 + r.hsa, 0) + (rows.some(r => r.own) ? matchMonthly : 0);
  const payrollResidual = (inv.alreadyIn ?? 0) - payroll0; // zero for every household on file; kept so the total is today's
  const recs = new Map((d.records || []).map(r => [r.id, r]));
  const acctRecs = x.accounts.map(a => recs.get(a.id)).filter(Boolean);
  const after = afterTaxContributions(acctRecs, { payFrequency: x.payFrequency, payrollHsa: x.gates.hsa && x.income.some(i => (i.r.values.hsaFsa ?? 0) > 0) });
  const earmarkedId = id => { const r = recs.get(id); return r?.type === '529' || r?.values?.purpose === 'Goal'; };
  const contribParts = after.parts.filter(p => !earmarkedId(p.id)).map(p => { const r = recs.get(p.id); return { bucket: bucketOf(r?.type, r?.values?.taxType), monthly: p.monthly }; });
  const contribResidual = contributions0 - contribParts.reduce((s, p) => s + p.monthly, 0); // Retirement lines on the Budget
  const rothPlanned = contribParts.filter(p => p.bucket === 'roth').reduce((s, p) => s + p.monthly, 0) * 12;
  const hsaPlanned = contribParts.filter(p => p.bucket === 'hsa').reduce((s, p) => s + p.monthly, 0) * 12;

  // ---- People: stop months, horizon.
  const earnedPeople = new Set(rows.filter(r => r.earned).map(r => r.person));
  const stopMonth = Object.fromEntries(people.map(p => [p.key, today || p.bornIndex == null ? Infinity : Math.max(0, p.bornIndex + 12 * p.stopAge - nowI)]));
  const toLE = people.filter(p => p.bornIndex != null).map(p => p.bornIndex + 12 * p.lifeExpectancy - nowI);
  let horizon = toLE.length ? Math.max(12, Math.ceil(Math.max(...toLE) / 12) * 12) : RULES.maxMonths;
  if (today) horizon = Math.max(horizon, Math.ceil(RULES.maxMonths / 12) * 12);
  const ageAt = (p, k) => (p.bornIndex == null ? null : (nowI + k - p.bornIndex) / 12);
  const me = people[0];

  // ---- Social Security (M9J): each person's benefit from their claim month, in today's dollars. Their own from the
  // statement's number or the estimate from pay (today's gross on their earned rows), the spousal top-up, and from the
  // month one reaches Plan to age the other keeps the larger. In one person's view only that person's benefit counts.
  const A0 = d.assumptions || {};
  // The client's own answer on Plan (spec F222): None leaves the benefits out, Reduced % plans for the trust fund
  // shortfall (the same switch as ssTrustCut), Full scheduled or no answer counts them as scheduled.
  const ssOn = !today && !!ref.socialSecurity && (socialSecurity ?? (A0.socialSecurity === 'None' ? false : !!RULES.projectionSocialSecurity));
  const grossOf = key => rows.filter(r => r.earned && r.person === key && r.gross != null).reduce((s, r) => s + r.gross, 0);
  const trustCut = A0.ssTrustCut === 1 || A0.ssTrustCut === true || A0.socialSecurity === 'Reduced %';
  const ssPlan = ssOn ? householdBenefits(people.map(p => ({ ...p, gross: grossOf(p.key), endIndex: p.bornIndex == null ? Infinity : p.bornIndex + 12 * p.lifeExpectancy })), ref.socialSecurity,
    { wageBase: ref.tax.socialSecurityWageBase, widths: { Gut: RULES.rangeIncomeGut, Estimate: RULES.rangeIncomeEstimate }, trustCut }) : null;
  const viewAt = person && person !== 'all' ? people.findIndex(p => p.key === person) : -1;
  const ssArr = new Array(horizon).fill(0);
  if (ssPlan) { // the benefits only change at a claim, a spousal start, a death or the trust fund year: work out each stretch once
    const cuts = [...new Set([0, horizon, ...ssPlan.people.flatMap(p => [p.claimIndex, p.spousalIndex, p.endIndex]), trustCut ? ref.socialSecurity.trustFund.year * 12 : null]
      .filter(i => i != null && Number.isFinite(i)).map(i => Math.min(horizon, Math.max(0, i - nowI))))].sort((p, q) => p - q);
    for (let j = 0; j + 1 < cuts.length; j++) { const v = viewAt >= 0 ? ssPlan.each(nowI + cuts[j])[viewAt] ?? 0 : ssPlan.at(nowI + cuts[j]); ssArr.fill(v, cuts[j], cuts[j + 1]); }
  }
  // A pension the client expects (spec F209, js/math/pension.js): their own monthly amount from its start age, for
  // life, in today's dollars; one that does not rise with prices buys less each year by the plan's inflation. Counted
  // like the benefits above (not taxed here). It is the client's: a partner's view leaves it out.
  const pen = pensionOf(A0, A0.inflation ?? ref.presets?.inflation?.default ?? 0), penArr = new Array(horizon).fill(0);
  if (!today && pensionOn(pen) && people[0]?.bornIndex != null && !(viewAt > 0)) {
    const endK = people[0].bornIndex + 12 * people[0].lifeExpectancy - nowI;
    for (let k = 0; k < horizon && k < endK; k++) penArr[k] = pensionMonth(pen, ageAt(people[0], k), { defaultAge: ref.defaults.retireAge });
  }
  // The FI test net of guaranteed income (projection.md step 12), an option: the FI number less the benefits once all
  // are claimed (their lasting level, after any cut) at the withdrawal rate, plus what the months before them still
  // need, counted at no growth.
  // A pension counts with the benefits: its lowest level once it has started (one that does not rise with prices is
  // counted at what it buys in the last year of the plan, the careful end).
  const penOn = penArr.some(v => v > 0), penFrom = penArr.findIndex(v => v > 0), penEnd = penOn ? penArr.length - [...penArr].reverse().findIndex(v => v > 0) : horizon;
  const paid = penOn ? ssArr.map((v, k) => v + penArr[k]) : ssArr; // Social Security and the pension together
  const fiNetOn = (!!ssPlan || penOn) && !today && (fiNet ?? !!RULES.projectionFiNet);
  const claimKs = [...(ssPlan?.people || []).filter(p => p.claimIndex != null && (p.own > 0 || p.spousal > 0)).flatMap(p => [p.claimIndex, p.spousalIndex ?? p.claimIndex]).map(i => Math.max(0, i - nowI)), ...(penOn ? [penFrom] : [])];
  const lastClaim = claimKs.length ? Math.min(horizon, Math.max(...claimKs)) : horizon;
  const firstEnd = Math.min(horizon, penEnd, ...(ssPlan?.people || []).map(p => p.endIndex - nowI));
  const lasting = lastClaim < firstEnd ? Math.min(...paid.slice(lastClaim, firstEnd)) : 0;
  // Go-go, slow-go and no-go (off by default): once work stops, spending other than debt payments times the share for
  // the client's age. The debt payments inside the spending number keep their own schedule (they come back when paid).
  const phasesOn = !today && (A0.spendingPhases === 1 || A0.spendingPhases === true);
  const RP = ref.retirementPhases || {};
  const ph = { goGo: A0.goGoShare ?? RP.goGo ?? 1, slowGo: A0.slowGoShare ?? RP.slowGo ?? 1, noGo: A0.noGoShare ?? RP.noGo ?? 1, slowAge: A0.slowGoAge ?? RP.slowGoAge ?? Infinity, noAge: A0.noGoAge ?? RP.noGoAge ?? Infinity };
  const phaseOf = k => { const age = ageAt(me, k); return age == null ? 1 : age < ph.slowAge ? ph.goGo : age < ph.noAge ? ph.slowGo : ph.noGo; };
  const living = Math.max(0, (A0.retirementSpending ?? x.spending ?? 0) - (x.debtPaymentsOutsideSpending === 0 ? (plan.debts || []).reduce((s, q) => s + (q.payment ?? 0), 0) : 0));

  // ---- The tax seam: take-home in a month where pay has grown or a job has stopped, by today's tax function.
  const growth = today ? 0 : incomeGrowth ?? RULES.projectionIncomeGrowth ?? 0;
  const taxRows = (list, f) => list.filter(r => r.gross != null && r.taxType).map(r => ({ id: r.id, person: r.person, gross: r.earned ? r.gross * f : r.gross, pretax: r.earned ? r.pretax * f : r.pretax, taxType: r.taxType, tips: r.tips }));
  const taxOpts = { filingStatus: x.filingStatus, place: x.place, year: year0 };
  let hh0 = null;
  const taxOf = (hh, id) => hh?.rows?.[id]?.total ?? 0;
  const thCache = new Map();
  const incomeAt = k => {
    const y = Math.floor(k / 12), f = growth ? (1 + growth) ** y : 1;
    const active = rows.map(r => !r.earned || k < stopMonth[r.person]);
    const ck = `${f}|${active.join('')}`;
    if (thCache.has(ck)) return thCache.get(ck);
    let dTH = 0;
    if (f !== 1 || active.some(a => !a)) {
      hh0 = hh0 ?? householdTax(taxRows(rows, 1), taxOpts, ref);
      const on = rows.filter((r, i) => active[i]);
      const hh = householdTax(taxRows(on, f), taxOpts, ref); // SEAM: full tax depth (later batch) replaces this call
      rows.forEach((r, i) => {
        if (!active[i]) { dTH -= r.takeHome; return; }
        if (r.gross == null || !r.taxType) { if (r.earned) dTH += r.takeHome * (f - 1); return; }
        const g1 = r.earned ? r.gross * f : r.gross, p1 = r.earned ? r.pretax * f : r.pretax;
        dTH += ((g1 - r.gross) - (p1 - r.pretax) - (taxOf(hh, r.id) - taxOf(hh0, r.id))) / 12;
      });
    }
    const v = { f, active, dTH };
    thCache.set(ck, v);
    return v;
  };
  const marginalOf = who => { hh0 = hh0 ?? householdTax(taxRows(rows, 1), taxOpts, ref); const r = householdRates(hh0, ref, { person: who }); return r.marginal ?? 0; };

  // ---- Balances.
  const B = { cash: 0, setAside: 0, taxable: 0, pretax: 0, roth: 0, hsa: 0, earmarked: 0, other: 0 };
  for (const a of x.accounts) {
    const v = a.value ?? 0, r = recs.get(a.id);
    if (a.group === 'cash') B[a.forTaxes ? 'setAside' : 'cash'] += v;
    else if (a.group === 'investment') B[earmarkedId(a.id) ? 'earmarked' : bucketOf(a.type, r?.values?.taxType)] += v;
    else B.other += v;
  }
  const things = x.things.reduce((s, t) => s + (t.value ?? 0), 0);
  const fixedDebt = x.debts.filter(q => (q.balance ?? 0) > 0 && !plan.debts.some(p => p.id === q.id)).reduce((s, q) => s + q.balance, 0); // paid in full, or no APR or payment: stays as it is
  const debtAt = k => { const row = plan.path[Math.min(k, plan.path.length - 1)] || []; return row.reduce((s, v) => s + v, 0) + fixedDebt; };
  const invested = () => INVESTED.reduce((s, b) => s + B[b], 0);
  const netWorth = k => B.cash + B.setAside + invested() + B.earmarked + B.other + things - debtAt(k);
  const snap = k => ({ cash: B.cash, setAside: B.setAside, taxable: B.taxable, pretax: B.pretax, roth: B.roth, hsa: B.hsa, earmarked: B.earmarked, invested: invested(), debt: debtAt(k), netWorth: netWorth(k) });
  const start = snap(0);

  const g = (1 + x.realReturn) ** (1 / 12), gc = (1 + (RULES.projectionCashReturn ?? 0)) ** (1 / 12);
  const target = M.fiNumber.value;
  const netAt = fiNetOn ? fiNetNeeded({ target, rate: x.withdrawalRate, lasting, paid, lastClaim, horizon }) : null;
  const targetAt = k => (netAt ? netAt(k + 1) : target);
  const fiCap = today ? RULES.maxMonths : horizon;
  let fiMonths = invested() >= targetAt(-1) ? 0 : null;
  const family = !!x.gates.couple;
  const room0 = taxFreeRoom(d, x, ref, now);
  const cum = {}; // calendar-year running totals for the limits: `${year}|${person}|${kind}`
  const tfRoom = {}; // Tax-Free Growth room by calendar year
  const roomOf = cy => {
    if (!tfRoom[cy]) {
      if (cy === year0) tfRoom[cy] = { roth: room0.rothLeft, hsa: room0.hsaLeft };
      else {
        const age = me.bornIndex == null ? 0 : cy - Math.floor(me.bornIndex / 12);
        const hsaPay = rows.reduce((s, r) => s + r.hsa, 0) * 12;
        tfRoom[cy] = { roth: Math.max(0, contributionLimit('ira', age, ref) - rothPlanned), hsa: x.gates.hsa ? Math.max(0, contributionLimit('hsa', age, ref, { family }) - hsaPay - hsaPlanned) : 0 };
      }
    }
    return tfRoom[cy];
  };
  const IS_INV = { taxable: true, pretax: true, roth: true, hsa: true };
  let monthIn = 0; // what goes into invested accounts this month
  const add = (bucket, v) => { if (!v) return; B[bucket] += v; yr.in[bucket] = (yr.in[bucket] ?? 0) + v; if (IS_INV[bucket]) { monthIn += v; yr.toInvested += v; } };
  const GROW = [...INVESTED, 'earmarked'];
  const rowWho = rows.map(r => people.find(p => p.key === r.person) ?? me);
  const bornYear = p => (p.bornIndex == null ? null : Math.floor(p.bornIndex / 12));
  const markAt = new Map(); // month -> [person, age] for the age markers
  for (const p of people) if (p.bornIndex != null) for (const a of [50, 55, 59.5, 62, 65, 67, 73]) { const k = p.bornIndex + Math.round(a * 12) - nowI; if (k >= 0 && k < horizon) markAt.set(k, [...(markAt.get(k) || []), [p.key, a]]); }

  const months = [], years = [], flags = [];
  let yr = null, firstUnmet = null;
  const newYear = y => ({ year: y + 1, startYm: addMonths(nowYm, 12 * y), takeHome: 0, payroll: 0, match: 0, contributions: 0, toEarmarked: 0, surplus: 0, toDebt: 0, interest: 0, debtPaid: 0,
    toCash: 0, toInvested: 0, growth: 0, withdrawn: 0, shortfall: 0, unmet: 0, limited: 0, k401: 0, socialSecurity: 0, pension: 0, phaseCut: 0, in: {}, out: {}, start: snap(12 * y), flags: [] });
  const flag = (k, kind, extra = {}) => { const f = { kind, month: k, ym: addMonths(nowYm, k), year: Math.floor(k / 12) + 1, ...extra }; flags.push(f); if (yr) yr.flags.push(f); };
  let stopped = false;
  // Social Security's marks: each claim, and a claim before full retirement age while that person still works (the
  // earnings test can hold some of it back: SEAM, not in yet), and the month a survivor's benefit starts.
  const ssMarks = new Map();
  const mark = (k, v) => { if (k >= 0 && k < horizon) ssMarks.set(k, [...(ssMarks.get(k) || []), v]); };
  for (const [n, p] of (ssPlan?.people || []).entries()) {
    if (viewAt >= 0 && n !== viewAt) continue;
    if (p.claimIndex == null || !(p.own > 0 || p.spousal > 0)) continue;
    const kc = p.claimIndex - nowI;
    if (p.own > 0) mark(kc, [p.key, 'ssStart', { age: p.claimMonths / 12, monthly: p.own + (p.spousalIndex === p.claimIndex ? p.spousal : 0) }]);
    if (p.spousal > 0 && (p.spousalIndex !== p.claimIndex || !(p.own > 0))) mark(p.spousalIndex - nowI, [p.key, 'ssSpousal', { age: (p.spousalIndex - (p.claimIndex - p.claimMonths)) / 12, monthly: p.spousal }]);
    if (p.claimMonths < p.fraMonths && earnedPeople.has(p.key) && kc < stopMonth[p.key]) mark(kc, [p.key, 'earningsTest', { note: 'Claimed before full retirement age while still working: the earnings test can hold some of it back (not in yet)' }]);
  }

  // Income only changes where a person stops or (with a raise) at each plan anniversary.
  const incPoints = new Set(Object.values(stopMonth).filter(Number.isFinite));
  if (growth) for (let k = 12; k < horizon; k += 12) incPoints.add(k);
  let inc = null;
  for (let k = 0; k < horizon; k++) {
    const y = Math.floor(k / 12), cy = Math.floor((nowI + k) / 12);
    if (k % 12 === 0) { yr = newYear(y); years.push(yr); }
    for (const [who, a] of markAt.get(k) || []) flag(k, 'age', { person: who, age: a });
    if (!today) for (const p of people) if (k === stopMonth[p.key] && earnedPeople.has(p.key)) flag(k, 'stop', { person: p.key, age: p.stopAge });
    for (const [who, kind, extra] of ssMarks.get(k) || []) flag(k, kind, { person: who, ...extra });
    if (k === 0 || incPoints.has(k)) inc = incomeAt(k);
    const retired = !today && earnedPeople.size > 0 && rows.every((r, i) => !r.earned || !inc.active[i]);
    const noEarners = earnedPeople.size === 0;
    const someStopped = !today && [...earnedPeople].some(key => k >= stopMonth[key]); // one partner's planned stop is drawn for, never left short
    if (retired && !stopped) stopped = true;
    // 1. Growth for the month (M53's order: grow, then this month's money goes in).
    monthIn = 0;
    for (const b of GROW) { const gr = B[b] * (g - 1); B[b] += gr; yr.growth += gr; }
    B.cash *= gc;
    // 2. Payroll saving: the 401(k), the HSA and the match, to the legal limit for that person's age that calendar year.
    let payroll = 0, back = 0;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!inc.active[i] || (!r.k401 && !r.hsa && !r.own)) continue;
      const by = bornYear(rowWho[i]), age = by == null ? 0 : cy - by;
      const take = (kind, want, limit) => {
        if (today || limit == null || !want) return want;
        const id = `${cy}|${r.person}|${kind}`, got = Math.max(0, Math.min(want, limit - (cum[id] ?? 0)));
        cum[id] = (cum[id] ?? 0) + got;
        return got;
      };
      const k401 = take('401k', r.k401 * inc.f, contributionLimit('401k', age, ref));
      const hsa = take('hsa', r.hsa * inc.f, contributionLimit('hsa', age, ref, { family }));
      const match = r.own ? take('total', matchMonthly * inc.f, Math.max(0, contributionLimit('total', age, ref) - (cum[`${cy}|${r.person}|401k`] ?? 0))) : 0;
      const over = r.k401 * inc.f - k401 + (r.hsa * inc.f - hsa);
      if (over > 0.005) { back += over * (1 - marginalOf(r.person)); yr.limited += over; } // SEAM: pay over the limit comes back taxed at the marginal rate
      add(rothPayroll && r.own ? 'roth' : 'pretax', k401); add('hsa', hsa); add('pretax', match);
      payroll += k401 + hsa + match; yr.match += match; yr.k401 += k401;
    }
    if (payrollResidual && !retired) { add('pretax', payrollResidual * inc.f); payroll += payrollResidual * inc.f; }
    yr.payroll += payroll;
    // 3. The month's surplus: today's (M27) with the known changes ahead, then what the projection moves.
    const ended = !today && plan.months != null && k >= plan.months ? endedPay : 0;
    const dSpend = retired && (d.assumptions || {}).retirementSpending != null && x.spending != null ? x.spending - d.assumptions.retirementSpending : 0;
    const dPhase = retired && phasesOn ? (1 - phaseOf(k)) * living : 0;
    const ssK = ssArr[k], penK = penArr[k];
    const S = surplus0 + changeAt(allChanges, k) + inc.dTH + back + ended + dSpend + dPhase + ssK + penK;
    yr.takeHome += (x.takeHome ?? 0) + inc.dTH + back; yr.surplus += S; yr.socialSecurity += ssK; yr.pension += penK; yr.phaseCut += dPhase;
    // 4. Contributions set on accounts and Retirement lines (out of the surplus), the goal money, then the FOO flow.
    let contrib = 0;
    if (!retired) {
      for (const p of contribParts) add(p.bucket, p.monthly);
      if (contribResidual) add('taxable', contribResidual);
      contrib = contributions0;
      if (goal) { B.earmarked += goal; yr.toEarmarked += goal; }
    }
    yr.contributions += contrib;
    const sf = S - (retired ? 0 : contrib + goal);
    const A = sf + (k >= H ? freed : 0);
    let need = 0;
    const where = dest(k);
    if (where === 'debt') { if (k >= F) yr.toDebt += Math.max(0, sf); if (sf < 0) need = -sf; }
    else if (where === 'cash') { if (A >= 0) { B.cash += A; yr.toCash += A; } else need = -A; }
    else if (A >= 0 && retired) add('taxable', A); // no pay, so no IRA room: what the benefits leave over is invested
    else if (A >= 0) {
      const room = roomOf(cy);
      const r1 = Math.min(A, room.roth); room.roth -= r1; add('roth', r1);
      const r2 = Math.min(A - r1, room.hsa); room.hsa -= r2; add('hsa', r2);
      add('taxable', A - r1 - r2);
    } else if (today) add('taxable', A); // today's M53: a negative month comes off what is invested
    else need = -A;
    // 5. A shortfall: cash first; once work stops (or with no pay at all), the accounts in the withdrawal order.
    if (need > 0.005) {
      yr.shortfall += need;
      const order = !today && (retired || noEarners || someStopped) ? WITHDRAW_ORDER : ['cash'];
      for (const b of order) {
        if (need <= 0.005) break;
        const got = Math.min(need, Math.max(0, B[b]));
        if (got <= 0) continue;
        B[b] -= got; need -= got; yr.out[b] = (yr.out[b] ?? 0) + got; if (b !== 'cash') yr.withdrawn += got;
        if (b === 'pretax' && ageAt(me, k) != null && ageAt(me, k) < 59.5 && !yr.flags.some(f => f.kind === 'early')) flag(k, 'early', { note: 'Pretax money drawn before 59½: the 10% penalty and the tax are not in yet' }); // SEAM
      }
      if (need > 0.005) { yr.unmet += need; if (firstUnmet == null) { firstUnmet = k; flag(k, retired ? 'runsOut' : 'shortfall'); } }
    }
    // 6. Debts: the one plan's month (interest and payments from its path).
    const prev = plan.path[Math.min(k, plan.path.length - 1)] || [], next = plan.path[Math.min(k + 1, plan.path.length - 1)] || [];
    const interest = prev.reduce((s, v, i) => s + (v > 0.005 ? v * (plan.debts[i]?.apr ?? 0) / 12 : 0), 0);
    const paid = prev.reduce((s, v) => s + v, 0) - next.reduce((s, v) => s + v, 0) + interest;
    yr.interest += interest; yr.debtPaid += paid;
    // What the month set aside for debt and the plan did not need (the last payment on a debt, a surplus with nothing
    // left to pay) stays in checking, so net worth keeps it; the FI date never counted it (cash is not invested).
    if (plan.months == null || k < plan.months) {
      const budget = plan.debts.reduce((s, q) => s + (rule.on && q.heavy && k >= H ? 0 : q.payment ?? 0), 0) + (plan.extra ?? 0) + (where === 'debt' && k >= F ? Math.max(0, sf) : 0);
      const unused = budget - paid;
      if (unused > 0.005) { B.cash += unused; yr.toCash += unused; }
    }
    if (plan.months != null && k + 1 === plan.months && plan.debts.length) flag(k, 'debtFree');
    // 7. Close the month: the FI test (M50 against what is invested, earmarked money left out, like M53).
    const tot = invested();
    if (fiMonths == null && tot >= targetAt(k) && k + 1 <= fiCap) { fiMonths = k + 1; flag(k, 'fi'); }
    if (k < 12) months.push({ k, ym: addMonths(nowYm, k), step: stepAt(k), where, surplus: S, socialSecurity: ssK, toDebt: where === 'debt' && k >= F ? Math.max(0, sf) : 0, toInvested: monthIn, payroll, ...snap(k + 1), shortfall: yr.unmet });
    if (k % 12 === 11 || k === horizon - 1) {
      Object.assign(yr, { end: snap(k + 1), step: stepAt(k), ages: Object.fromEntries(people.map(p => [p.key, ageAt(p, k) == null ? null : Math.floor(ageAt(p, k) + 1e-9)])), working: people.filter(p => earnedPeople.has(p.key) && k < stopMonth[p.key]).map(p => p.key) });
    }
  }
  if (plan.debts.length && plan.months == null) flags.push({ kind: 'debtNever' });
  for (const p of people) if (p.bornIndex == null) flags.push({ kind: 'needsAge', person: p.key });

  const fiYm = fiMonths == null ? null : addMonths(nowYm, fiMonths);
  const fiAge = fiMonths == null || me.bornIndex == null ? null : Math.floor(ageAt(me, fiMonths) + 1e-9);
  const shortfallYears = years.filter(q => q.unmet > 0.5).map(q => q.year);
  const runsOut = flags.find(f => f.kind === 'runsOut');
  const lastsToAge = runsOut ? (me.bornIndex == null ? null : Math.floor(ageAt(me, runsOut.month) + 1e-9)) : null;
  const plan55 = x.accounts.some(a => accessRule(a.type)?.includes('55'));
  const dualAge = people.map(p => {
    const age = p.ageMonths == null ? null : p.ageMonths / 12;
    const fiAt = fiMonths == null || age == null ? null : age + fiMonths / 12;
    const optionalAge = fiAt == null ? p.stopAge : Math.min(p.stopAge, Math.floor(fiAt));
    const ssP = ssPlan?.people.find(q => q.key === p.key);
    return { person: p.key, optionalAge, stopAge: p.stopAge, fiAge: fiAt == null ? null : Math.floor(fiAt), reachableAges: { retirementAccounts: 59.5, ...(plan55 ? { ruleOf55: 55 } : {}), medicare: 65, socialSecurity: ssP?.claimMonths != null ? ssP.claimMonths / 12 : null }, gapYears: Math.max(0, 59.5 - optionalAge), sources: null };
  });
  const money = v => `$${Math.round(v).toLocaleString('en-US')}`;
  const end = years.at(-1)?.end;
  const socialSecurityOut = ssPlan ? { on: true, trustCut, fiNet: fiNetOn, lastingMonthly: lasting, fromMonth: claimKs.length ? Math.min(...claimKs) : null,
    people: ssPlan.people.map((p, n) => ({ key: p.key, counted: viewAt < 0 || n === viewAt, source: p.source, level: p.level ?? null, pia: p.pia, low: p.low ?? null, high: p.high ?? null, fraMonths: p.fraMonths ?? null, claimMonths: p.claimMonths ?? null,
      claimYm: p.claimIndex == null ? null : addMonths(nowYm, p.claimIndex - nowI), own: p.own, spousal: p.spousal ?? 0, spousalYm: p.spousalIndex == null ? null : addMonths(nowYm, p.spousalIndex - nowI), words: p.words })) } : { on: false };
  return { ...base, value: fiMonths, needs: [], months, years, start, flags, fiMonths, fiNever: fiMonths == null, fiYm, fiAge, fiNumber: target, fiTarget: fiMonths == null ? null : targetAt(fiMonths - 1), debtFreeMonths: plan.months, heavyMonths: plan.heavyMonths, debtFreeYm: plan.months == null ? null : addMonths(nowYm, plan.months),
    shortfallYears, lastsToAge, dualAge, socialSecurity: socialSecurityOut, pension: penOn ? { on: true, monthly: pen.monthly, fromMonth: penFrom, firstYear: penArr[penFrom] * 12, lastYear: penArr[penEnd - 1] * 12 } : { on: false }, guaranteedMonthly: lasting, fiNet: fiNetOn, coastAge: null, triple: null, horizon, schedule: { F, H, W, freed, endedPay, stopMonths: stopMonth, takeHomeAfterStop: Object.values(stopMonth).some(Number.isFinite) ? (x.takeHome ?? 0) + incomeAt(Math.max(...Object.values(stopMonth).filter(Number.isFinite))).dTH : null,
      takeHomeAt: Object.fromEntries(Object.entries(stopMonth).filter(([, s]) => Number.isFinite(s)).map(([key, s]) => [key, (x.takeHome ?? 0) + incomeAt(s).dTH])) },
    text: `${years.length} years from ${nowYm}, a month at a time: ${fiMonths == null ? 'FI is not reached on this path' : `FI in ${fiMonths} months (${fiYm})`}${plan.debts.length ? `, ${plan.months == null ? 'the debts are never cleared' : `debt free in ${plan.months} months`}` : ''}${today ? '' : `, work stopping at ${me.stopAge}`}${ssPlan && lasting ? `, Social Security ${money(lasting)} a month once claimed` : ''}; net worth at the end ${end ? money(end.netWorth) : 'unknown'}${shortfallYears.length ? `; short in ${shortfallYears.length} ${shortfallYears.length === 1 ? 'year' : 'years'}` : ''}.` };
}

// What the core leaves out (projection.md Status). Also on the result as notIn.
export const NOT_IN = ['full tax depth (capital gains, state brackets by year, the ACA credit, Roth conversions)', 'tax and the 10% penalty on withdrawals', 'the tax on Social Security benefits and the earnings test before full retirement age',
  'Social Security for a third adult or more, and a survivor claiming before their own full retirement age', 'RMDs from 73', 'two IRAs for a couple', 'Triple D and Monte Carlo', 'dated events beyond spending, income and one-off costs'];
