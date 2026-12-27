/* ============================================================================
   SLAM the Game: core/cliffcore.js
   PURPOSE     The math of the benefits cliff map: food help (SNAP), the earned income credit (EITC),
               child care help (New York's CCAP), the children's coverage in New York, and what a raise
               keeps after the benefits it changes. The health chain itself is core/benefitsplan.js.
   INPUT       H, a plain household (state, nyc, adults, kids, others, ages, size, age, elderly, care,
               joint, earned, unearned, gross, magi, rentMonthly, utilitiesMonthly, snapTyped, careKids,
               careAges, careFull), and CL_REF (the reference rows). It reads no profile.
   OUTPUT      CL_REF, CLIFF_PROGRAMS, RAISE_PICKS, fplOf, snapLine, snapBenefit, healthAt, kidsAt,
               eitcOf, ccapLine, ccapAt, careTypical, programsAt, raiseOf, breakEven, lostText.
   DEPENDS ON  core/benefitsplan.js (bpRules, bpFpl, bpCoverage, BP_REF), money() of the game.
               clTaxOf (features/cliffmap.js), called when a raise is worked out, not when this loads.
   RULES       GENERATED FILE. Do not edit it. Each part is cut, word for word, from js/math/cliff.js
               (eitcOf from js/math/taxcore.js) of the main SLAM app, so the web app and the game have
               one copy of each rule. One seam: the web app works out the tax on a raise with its own
               household tax; here taxOf hands that to the game's own tax engine (clTaxOf), and the
               Child Tax Credit is not counted. To change a rule, change the source, then run:
               node tools/game_cliff_build.mjs. The tests fail when this copy is stale. Prettier does
               not format this file (.prettierignore).
   SOURCE-HASH  a8443ef282197368
   ========================================================================= */
/* The rows of data/reference-2026.json these parts read: the ones of BP_REF, and SNAP, the EITC and child care. */
const CL_REF = Object.assign({}, BP_REF, { cliff: Object.assign({}, BP_REF.cliff, {"snap":{"gross":[1729,2345,2960,3575,4191,4806,5421,6037],"grossEach":616,"net":[1330,1804,2277,2750,3224,3697,4170,4644],"netEach":474,"maxAllotment":[306,562,808,1023,1217,1463,1616,1841],"allotmentEach":225,"minimum":25,"minimumUpTo":2,"standardDeduction":[217,217,217,229,268,308],"shelterCap":769,"earnedShare":0.2,"benefitShare":0.3,"shelterShare":0.5,"nyEarnedMultiple":1.5,"nyCareMultiple":2,"baseMultiple":1.3,"states":{"NJ":{"multiple":1.85,"netTest":false,"period":"2026-10-01 to 2027-09-30","source":"NJ Department of Human Services, Who is Eligible for SNAP? (nj.gov/humanservices/njsnap/apply/eligibility): gross monthly income up to 185% of the poverty level for October 2026 to September 2027 ($2,461 for one, $5,088 for four, $876 for each more), with broad-based categorical eligibility and no net income test. Read through a web search on Nov 26 2026; the dollars are 185% of the 2026 HHS guideline a month"}},"nySua":{"nyc":1062,"rest":877}},"eitc":{"rows":[[0,8680,664,10860,18140,19540,26820],[1,13020,4427,23890,31160,51593,58863],[2,18290,7316,23890,31160,58629,65899],[3,18290,8231,23890,31160,62974,70224]],"childlessAgeMin":25,"childlessAgeMax":64,"nyShare":0.3},"ccap":{"smi85":[60576,79214,97853,116492,135131,153770,157264,160759],"smi85Each":3495,"effective":"2026-06-01 to 2027-05-31","shareRate":0.01,"shareRoundWeekly":0.5,"ageUnder":13,"ageBands":[1.5,3,6,13],"weekly":{"nyc":[500,450,439,325],"rest":[385,365,340,286]}}}) });
const { CLIFF_PROGRAMS, RAISE_PICKS, fplOf, snapLine, snapBenefit, healthAt, kidsAt, eitcOf, ccapLine, ccapAt, careTypical, programsAt, raiseOf, breakEven, lostText } = (() => {
/* The seam: the tax on a raise comes from the game's own tax engine (features/cliffmap.js). */
const taxOf = (H, ref, add) => clTaxOf(H, add);
/* In place of js/format.js: the game's own way to write money, and cents for a weekly share. */
const fmt = { money: (v, o) => (o && o.cents ? '$' + (Math.round(v * 100) / 100).toFixed(2) : money(v)) };
const CLIFF_PROGRAMS = [
  { id: 'snap', label: 'SNAP (food)', short: 'SNAP' },
  { id: 'medicaid', label: 'Medicaid', short: 'Medicaid' },
  { id: 'essential', label: 'The Essential Plan', short: 'the Essential Plan' },
  { id: 'aca', label: 'Marketplace premium help', short: 'the premium help' },
  { id: 'kids', label: 'Children\'s coverage (Medicaid, Child Health Plus)', short: 'the children\'s coverage' },
  { id: 'ccap', label: 'Child care help (CCAP)', short: 'child care help' },
  { id: 'eitc', label: 'Earned income credit (EITC)', short: 'the EITC' },
];
const RAISE_PICKS = [1000, 5000, 10000];
const HEALTH = new Set(['medicaid', 'essential', 'aca']);
const bySize = (list, each, size) => (size <= list.length ? list[size - 1] : list.at(-1) + (each ?? 0) * (size - list.length));
// The poverty guideline a year for a household of this size (HHS 2026, the 48 states and DC). Run of Nov 26 2026, Part
// 10: the health chain is the one engine js/math/benefitsplan.js (bpFpl, bpApplicable, bpBenchmark, bpCoverage), which
// the game uses too; these names stay for the callers of this file.
const fplOf = (ref, size) => bpFpl(bpRules(ref), size);
// The gross monthly line for this household: its multiple of the guideline and where the rule comes from.
function snapLine(H, ref) {
  const S = ref.cliff.snap, f = fplOf(ref, H.size) / 12;
  if (H.state === 'NY') {
    if (H.care || H.elderly) return { multiple: S.nyCareMultiple, monthly: f * S.nyCareMultiple, why: 'New York: 200% of the line with child care paid out of pocket or someone 60 or older at home' };
    if (H.earned > 0) return { multiple: S.nyEarnedMultiple, monthly: f * S.nyEarnedMultiple, why: 'New York: 150% of the line for a household with earnings' };
  }
  // Run of Nov 26 2026, Part 10: a state added one at a time, only with its own dated rule (ref.cliff.snap.states).
  const st = S.states?.[H.state];
  if (st) return { multiple: st.multiple, monthly: f * st.multiple, netTest: st.netTest, why: `${H.state}: ${Math.round(st.multiple * 100)}% of the line (${st.period})${st.netTest ? '' : ', with no net income test'}` };
  return { multiple: S.baseMultiple, monthly: bySize(S.gross, S.grossEach, H.size), why: H.state === 'NY' ? 'New York: the federal 130% line with no earnings' : 'The federal 130% line (many states lift it; the state\'s own page has its line)' };
}
// The SNAP benefit a month at a gross and earned income a year.
function snapBenefit(H, ref, { gross = H.gross, earned = H.earned } = {}) {
  const S = ref.cliff.snap, line = snapLine({ ...H, earned }, ref);
  const g = gross / 12, e = earned / 12;
  const adj = Math.max(0, g - S.earnedShare * e - bySize(S.standardDeduction, 0, H.size));
  const utilities = H.state === 'NY' ? (H.utilitiesMonthly > 0 ? S.nySua[H.nyc ? 'nyc' : 'rest'] : 0) : H.utilitiesMonthly;
  const shelter = H.rentMonthly + utilities;
  const excessAll = Math.max(0, shelter - S.shelterShare * adj);
  const excess = H.elderly ? excessAll : Math.min(excessAll, S.shelterCap);
  const net = Math.max(0, adj - excess);
  const netLine = bySize(S.net, S.netEach, H.size);
  const eligible = g <= line.monthly + 1e-9 && (H.state === 'NY' || line.netTest === false || net <= netLine + 1e-9);
  let monthly = Math.max(0, Math.floor(bySize(S.maxAllotment, S.allotmentEach, H.size) - Math.ceil(S.benefitShare * net)));
  if (eligible && H.size <= S.minimumUpTo) monthly = Math.max(monthly, S.minimum);
  if (!eligible) monthly = 0;
  return { eligible, monthly, gross: g, net, adj, shelter, utilities, excess, line, netLine };
}
const healthAt = (H, ref, magi) => bpCoverage(H, bpRules(ref), magi);
// New York's children's coverage: what it costs a month for all the children at this MAGI (null over 400%: full price,
// not priced here).
function kidsAt(H, ref, magi) {
  const N = ref.cliff.ny, ratio = magi / fplOf(ref, H.size);
  if (H.state !== 'NY' || !H.kids) return null;
  let cost = 0, on = 'medicaid', unpriced = false;
  for (let i = 0; i < H.kids; i++) {
    const age = H.ages[i] ?? 5;
    if (ratio <= (age < 1 ? N.infantMedicaidMultiple : N.kidsMedicaidMultiple) + 1e-9) continue;
    if (on === 'medicaid') on = 'chp';
    if (ratio <= N.chpFreeMultiple + 1e-9) continue;
    const band = N.chpBands.find(([upTo]) => ratio <= upTo + 1e-9);
    if (!band) { unpriced = true; on = 'full'; continue; }
    cost += band[1] * 12;
  }
  return { on, cost: unpriced ? null : cost, ratio };
}
// The earned income credit (the federal amount, and New York's share of it): it grows with pay to a top, then
// fades. Without children it is for ages 25 to 64. H: { kids, joint, age, state, earned, magi }.
function eitcOf(H, ref, { earned = H.earned, agi = H.magi } = {}) {
  const E = ref.cliff.eitc, n = Math.min(3, H.kids);
  const [, earnedAmount, max, thrS, thrJ, endS, endJ] = E.rows[n];
  const thr = H.joint ? thrJ : thrS, end = H.joint ? endJ : endS;
  const tooYoung = n === 0 && H.age !== null && (H.age < E.childlessAgeMin || H.age > E.childlessAgeMax);
  if (tooYoung || earned <= 0) return { federal: 0, state: 0, total: 0, end, thr, kids: n, ageOut: tooYoung };
  const phased = Math.min(max, earned * max / earnedAmount);
  const federal = Math.max(0, phased - Math.max(0, Math.max(earned, agi) - thr) * max / (end - thr));
  const state = H.state === 'NY' ? federal * E.nyShare : 0;
  return { federal, state, total: federal + state, end, thr, kids: n, ageOut: false };
}
// The line a year for this family's size: 85% of the state median income.
const ccapLine = (H, ref) => bySize(ref.cliff.ccap.smi85, ref.cliff.ccap.smi85Each, H.size);
// The family share a year at this gross: 1% of the income over the State Income Standard (the poverty line), paid
// weekly, rounded down to the half dollar (as OCFS's examples are). Null over the line: no help.
function ccapAt(H, ref, gross) {
  const A = ref.cliff.ccap, line = ccapLine(H, ref);
  if (H.state !== 'NY' || !H.careKids) return null;
  if (gross > line + 0.5) return { eligible: false, line, weekly: null, share: null };
  const weekly = Math.floor(A.shareRate * Math.max(0, gross - fplOf(ref, H.size)) / 52 / A.shareRoundWeekly) * A.shareRoundWeekly;
  return { eligible: true, line, weekly, share: weekly * 52 };
}
// What care costs at full price a month, typical for the children's ages (OCFS market rates for a day care center,
// weekly, New York City or the rest of the state): a starting point the client confirms, never counted until typed.
function careTypical(H, ref) {
  const A = ref.cliff.ccap;
  if (H.state !== 'NY' || !H.careKids) return null;
  const rates = A.weekly[H.nyc ? 'nyc' : 'rest'];
  const weekly = H.careAges.filter(a => a === null || a < A.ageUnder).reduce((s, a) => s + rates[Math.max(0, A.ageBands.findIndex(b => (a ?? 4) < b))], 0);
  return Math.round(weekly * 52 / 12);
}
// add: a raise or a new income a year (earned, a paycheck).
function programsAt(H, ref, add = 0) {
  const gross = H.gross + add, earned = H.earned + add, magi = H.magi + add;
  const snap = snapBenefit(H, ref, { gross, earned });
  return { snap, health: healthAt(H, ref, magi), kids: kidsAt(H, ref, magi), eitc: eitcOf(H, ref, { earned, agi: magi }), ccap: ccapAt(H, ref, gross), gross, earned, magi };
}
// The raise (or new income) a year: what it keeps after tax, what each counted benefit loses, and the net.
function raiseOf(H, ref, raise, { counted, base = programsAt(H, ref, 0), tax0 = taxOf(H, ref, 0) } = {}) {
  const at = programsAt(H, ref, raise);
  const t1 = taxOf(H, ref, raise);
  const afterTax = raise - (t1.all - tax0.all);
  // The Child Tax Credit (batch 53): it comes with the return, so it always counts; it grows while the tax it comes
  // off grows, and fades slowly past $200,000 ($400,000 joint).
  const ctc = tax0.kids ? { change: t1.ctc - tax0.ctc, base: tax0.ctc, at: t1.ctc, phaseStart: tax0.phaseStart } : null;
  const lost = [];
  if (counted.has('snap')) {
    const typed = H.snapTyped, est = base.snap.monthly - at.snap.monthly;
    const was = (typed ?? base.snap.monthly) * 12, now = at.snap.eligible ? Math.max(0, (typed ?? base.snap.monthly) - est) * 12 : 0;
    if (was - now > 0.5) lost.push({ id: 'snap', amount: was - now, ends: !at.snap.eligible });
  }
  const health = [...HEALTH].find(id => counted.has(id));
  if (health) {
    const d = at.health.cost - base.health.cost;
    if (d > 0.5 || at.health.on !== base.health.on) lost.push({ id: health, amount: Math.max(0, d), ends: at.health.on !== base.health.on, from: base.health.on, to: at.health.on });
  }
  if (counted.has('kids') && base.kids) {
    const unpriced = at.kids?.cost === null;
    const d = unpriced ? null : (at.kids?.cost ?? 0) - (base.kids.cost ?? 0);
    if (unpriced || d > 0.5) lost.push({ id: 'kids', amount: d, ends: at.kids?.on !== base.kids.on, unpriced });
  }
  if (counted.has('ccap') && base.ccap?.eligible) {
    if (!at.ccap?.eligible) lost.push({ id: 'ccap', amount: H.careFull !== null ? Math.max(0, H.careFull * 12 - base.ccap.share) : null, ends: true, unpriced: H.careFull === null });
    else { const d = at.ccap.share - base.ccap.share; if (d > 0.5) lost.push({ id: 'ccap', amount: d, ends: false, weekly: at.ccap.weekly, was: base.ccap.weekly }); }
  }
  if (counted.has('eitc')) { const d = base.eitc.total - at.eitc.total; if (d > 0.5) lost.push({ id: 'eitc', amount: d, ends: at.eitc.total <= 0 }); }
  const lostTotal = lost.reduce((s, l) => s + (l.amount ?? 0), 0);
  const ctcChange = ctc?.change ?? 0;
  return { raise, afterTax, tax: raise - afterTax, lost, lostTotal, ctc, net: afterTax - lostTotal + ctcChange, unpriced: lost.some(l => l.unpriced), at };
}
// The smallest raise at or above this one that leaves the household no worse off (steps of $100), or null past $150,000.
function breakEven(H, ref, raise, opts) {
  for (let r = Math.ceil(raise / 100) * 100; r <= raise + 150000; r += 100) if (raiseOf(H, ref, r, opts).net >= 0) return r;
  return null;
}
const label = id => CLIFF_PROGRAMS.find(p => p.id === id)?.label ?? id;
const ON = { medicaid: 'Medicaid', essential: 'the Essential Plan (free)', aca: 'a marketplace plan with help', full: 'a marketplace plan at full price', gap: 'a marketplace plan with no help' };
function lostText(l, H, ref, at) {
  if (l.id === 'snap') return l.ends ? `SNAP ends: ${fmt.money(l.amount)} a year` : `SNAP drops by ${fmt.money(l.amount)} a year`;
  if (HEALTH.has(l.id)) {
    if (l.from === l.to) return `Health coverage costs ${fmt.money(l.amount)} more a year (the share of income you pay rises)`;
    return `${label(l.id)} ends: you move to ${ON[l.to]}${l.amount > 0.5 ? `, about ${fmt.money(l.amount)} a year` : ''}`;
  }
  if (l.id === 'kids') return l.unpriced ? 'Child Health Plus goes to full price (not priced here)' : `The children's coverage costs ${fmt.money(l.amount)} more a year`;
  if (l.id === 'ccap') return l.ends ? (l.unpriced ? 'Child care help ends: care goes to full price (add its price under Your benefits now to count it)' : `Child care help ends: care goes to full price, ${fmt.money(l.amount)} more a year`)
    : `Child care costs ${fmt.money(l.amount)} more a year (your share goes from ${fmt.money(l.was, { cents: true })} to ${fmt.money(l.weekly, { cents: true })} a week)`;
  return l.ends ? `The EITC ends: ${fmt.money(l.amount)} a year` : `The EITC drops by ${fmt.money(l.amount)} a year`;
}
return { CLIFF_PROGRAMS, RAISE_PICKS, fplOf, snapLine, snapBenefit, healthAt, kidsAt, eitcOf, ccapLine, ccapAt, careTypical, programsAt, raiseOf, breakEven, lostText };
})();
