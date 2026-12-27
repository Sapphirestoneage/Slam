// SPDX-License-Identifier: AGPL-3.0-only
// From a household to a whole-life plan: reads what the journey already knows (the plan from js/journey.js and its
// metrics) into the engine's input, runs it, and returns what the Whole life screen shows. The choices that are about
// the future (strategy, claim age, conversions, stock share, health cost, scenario blocks) are passed in as settings;
// the screen keeps them. Pure: no DOM, no storage.
import { lifetime, earliestFreedom, STRATEGIES, FILLS, needAt, bracketRoom, seniorDeduction, worked } from '../math/lifetime.js';
import { lcNeeded } from '../math/lifechange.js';
import { replay, shuffle, safeFreedom } from '../math/stress.js';
import { householdBenefits } from '../math/socialsecurity.js';
import { pensionOf, pensionBlocks } from '../math/pension.js';
import { placeOf } from '../math/metrics.js';
import { defaultFilingStatus, isBenefitRow } from '../math/income.js';
import { ownerOf, MODES } from '../registry/couples.js';
import { gatesOf } from '../gates.js';
import { RULES } from '../registry/assumptions.js';
import { paperGaps } from '../math/taxreturn.js';
import { onFile } from '../journey.js';
import { BUCKET_KIND } from '../sharpen.js';
import { raSsReplace } from '../math/ratios.js';
import { EARNED, stoppedWork as retiredFrom } from '../math/retired.js';

export const DEFAULTS = { strategy: 'fixed', rate: 0.04, claimAge: 67, fill: 'none', stocks: 0.8, health: 0, eras: true, blocks: [], retireAge: null, target: 0.95, aca: true, partnerGap: null, partnerSs: 0 };
// partnerGap: the second person's age less yours (null: planning for one). partnerSs: their benefit a month, today's
// dollars (null: read from the plan's own answers). partnerFromFile: the second person is the partner on About you.
const BUCKET = { 'Taxed later': 'pretax', 'Never taxed again': 'roth', 'Reachable any time': 'taxable' };

const LAST = 130; // "for life": past any plan's last year

// What this plan leaves out of state tax, by state. New York's tax is counted (its brackets), the others' is not yet; a
// state's own breaks for people over 65 or on a pension are counted for none, so the real tax can be lower there.
const stateNote = (p, ref) => (!p.state ? 'State income tax is not counted: no state is on About you.' : ref.tax.state?.[p.state] ? 'New York\'s own tax rules for people over 65 are not applied, so your state tax may be lower than what is counted here.'
  : (ref.tax.noWageTax?.states || []).includes(p.state) ? null : `State income tax is not counted here for ${p.state}, and neither are its rules for people over 65.`);
// Investment accounts with no balance yet: they are left out, and every screen that shows an age says so.
const blankNote = held => { const b = held.filter(q => q.value == null); return b.length ? `${b.map(q => q.name).join(', ')}: no balance yet, so ${b.length === 1 ? 'it is' : 'they are'} not counted.` : null; };
const heldOf = x => (x.accounts || []).filter(q => q.group === 'investment');

// Pay today, before tax: null when none is on file, and for someone who has stopped work (a filled-in amount is not pay).
const grossNow = (plan, doc, ref) => { const i = plan?.m?.inputs?.income?.[0]; return !i || (i.r?.prior && retiredFrom(plan.m.inputs.income, doc.profile || {}, plan.age, ref)) ? null : i.gross ?? null; };

// THE ENGINE'S INPUT for this household: the one place a file becomes js/math/lifetime.js's x. The Lifetime plan
// (start.html), the FIRE sheet and Plan, Goals (planInputOf below) all use it. notes: what had to be assumed, in words.
// What it reads of the answers on Plan, Goals: the Social Security pick (Full scheduled, Reduced %, None), the pension,
// Life expectancy. Social Security is the statement's number when one is typed, else the estimate from pay.
export function lifeInputOf(plan, doc, ref, settings = {}, { now = new Date() } = {}) {
  const s = { ...DEFAULTS, ...settings }, m = plan.m, x = m.inputs, a = doc.assumptions || {}, p = doc.profile || {}, notes = [], retired = retiredFrom(x.income, p, plan.age, ref);
  const start = { taxable: 0, pretax: 0, roth: 0, rothFree: 0 };
  const counted = x.accounts ? new Set(x.accounts.map(q => q.id)) : null; // the rows the plan counts (a row set aside is not one)
  const accounts = (plan.filled?.records || doc.records || []).filter(r => r.kind === 'account' && r.values?.group === 'investment' && (!counted || counted.has(r.id))
    && r.type !== '529' && r.values?.purpose !== 'Goal'); // money kept for school or a goal is not for this, the same as the FI date
  let untyped = 0;
  for (const r of accounts) { const k = BUCKET[BUCKET_KIND[r.type]]; if (k) start[k] += r.values.balance ?? 0; else { start.pretax += r.values.balance ?? 0; untyped += r.values.balance ?? 0; } }
  if (untyped > 0) notes.push('Your investments are not split by account yet, so they are all counted as taxed-later money. Level "Where your investments sit" fixes that.');
  if (start.roth > 0) notes.push('Roth money you have today is counted as growth, which waits until 59 and a half. What you put in from now on can come out any time.');
  const inv = m.investing || {}, fromPay = Math.max(0, (inv.alreadyIn ?? 0) * 12);
  const later = (inv.changes || []).reduce((t, c) => t + (c.monthly ?? 0), 0), lastChange = Math.max(0, ...(inv.changes || []).map(c => c.at ?? 0));
  const full = Math.max(0, ((inv.monthly ?? 0) + later) * 12), own = Math.max(0, full - fromPay);
  const roth = Math.min(own, ref.limits?.ira?.base ?? 0);
  const waitMonths = Math.max(inv.before?.months ?? 0, lastChange);
  // Someone who has stopped work has no pay: the typical pay the self-serve plan fills in for a blank is not theirs.
  const rows = (x.income || []).filter(i => !(retired && i.r?.prior)).map(i => ({ who: i.r && ownerOf(i.r, x.mode) === 'Partner' ? 'Partner' : 'Me', type: i.r?.type, gross: i.gross ?? null, yearly: i.gross ?? (i.takeHome?.value == null ? 0 : i.takeHome.value * 12), earned: !i.r || EARNED.has(i.r.type), forLife: !!i.r && i.r.type === 'Benefits' && !isBenefitRow(i.r) && !i.r.values?.benefitEnd }));
  const work = { income: (x.income || []).filter(i => !(retired && i.r?.prior)).reduce((t, i) => t + (i.gross ?? 0), 0), saving: { pretax: fromPay, roth, taxable: own - roth }, wait: { years: Math.round(waitMonths / 12), pretax: Math.max(0, (inv.before?.monthly ?? 0) * 12) } };
  const two = s.partnerGap != null, fromFile = two && !!s.partnerFromFile, partnerAge = two ? plan.age + s.partnerGap : null;

  // Social Security, each person's own (a year, today's dollars), by the age work stops. A benefit already on the
  // Income list is the one being paid: it is used as it is, from today.
  const thisYear = now.getFullYear(), bornAt = (year, month, age) => (year != null && year !== '' ? Number(year) * 12 + (month ?? 7) - 1 : age == null ? null : (thisYear - age) * 12 + 6);
  const payOf = who => rows.filter(q => q.who === who && q.earned && q.gross != null).reduce((t, q) => t + q.gross, 0);
  const paidNow = (who, age) => { const list = rows.filter(q => q.who === who && q.forLife); return list.length && (age >= ref.socialSecurity.earliestAge || !payOf(who)) ? list.reduce((t, q) => t + q.yearly, 0) : 0; };
  const nowMe = paidNow('Me', plan.age), nowPartner = fromFile ? paidNow('Partner', partnerAge) : 0;
  const married = fromFile && !!(MODES[x.mode]?.merged || x.mode === 'Married separate' || p.filingStatus === 'Married jointly');
  const claimPartner = Math.round(fromFile ? a.partnerSsClaimAge ?? s.claimAge : s.claimAge), ssCache = new Map();
  const benefitsAt = stopAge => {
    if (ssCache.has(stopAge)) return ssCache.get(stopAge);
    const people = [{ key: 'Me', bornIndex: bornAt(p.birthYear, p.birthMonth, plan.age), stopAge, gross: payOf('Me'), ssBenefit: p.ss?.benefit ?? null, ssLevel: p.ss?.level ?? null, ssClaimAge: s.claimAge },
      ...(fromFile ? [{ key: 'Partner', bornIndex: bornAt(p.partnerBirthYear, p.partnerBirthMonth, partnerAge), stopAge: stopAge + s.partnerGap, gross: payOf('Partner'), ssBenefit: p.ss?.benefitPartner ?? null, ssLevel: p.ss?.levelPartner ?? null, ssClaimAge: claimPartner }] : [])];
    const list = householdBenefits(people, ref.socialSecurity, { wageBase: ref.tax.socialSecurityWageBase, widths: { Gut: RULES.rangeIncomeGut, Estimate: RULES.rangeIncomeEstimate } }).people;
    const yearly = q => ((q?.own ?? 0) + (married && !nowMe && !nowPartner ? q?.spousal ?? 0 : 0)) * 12; // the spousal top-up is for a married couple
    const out = { me: nowMe || yearly(list[0]), partner: nowPartner || yearly(list[1]) };
    ssCache.set(stopAge, out); return out;
  };
  const ssOff = a.socialSecurity === 'None', cut = a.socialSecurity === 'Reduced %' || (!a.socialSecurity && (a.ssTrustCut === 1 || a.ssTrustCut === true)), trust = ref.socialSecurity.trustFund;
  const partnerSs = age => (ssOff ? 0 : s.partnerSs != null ? s.partnerSs * 12 : benefitsAt(age).partner);
  if (ssOff) notes.push('Social Security is left out, as you picked on Plan, Goals.');
  else if (!benefitsAt(plan.age).me) { if (!(payOf('Me') > 0)) notes.push('No pay on file, so Social Security is not counted.'); }
  if (cut && !ssOff && trust) notes.push(`Social Security is counted at ${Math.round(trust.payable * 100)}% from ${trust.year}, as you picked on Plan, Goals.`);
  if (start.taxable > 0) notes.push('Money in taxable accounts today is counted as already taxed. Growth from here is taxed when it is sold.');
  const filing = two && !fromFile ? 'Married jointly' : doc.taxes?.filingStatus ?? defaultFilingStatus(p);
  if (two) notes.push(`Planning for two: both of you are counted to the last year, ${filing === 'Married jointly' ? 'taxes are filed jointly, ' : ''}and required withdrawals follow your age.`);
  start.basis = start.taxable;

  // What goes on after work stops: rent, and the pension from its start age (it rises with prices or it does not).
  { const st = stateNote(p, ref); if (st) notes.push(st); }
  const goesOn = [], rent = rows.filter(q => q.type === 'Rental').reduce((t, q) => t + q.yearly, 0);
  if (rent > 0) { goesOn.push({ id: 'rent', name: 'Rent', fromAge: plan.age, toAge: LAST, income: rent, when: 'free' }); notes.push('Rent you collect is counted as going on after work stops.'); }
  const planAge = Math.max(plan.age, a.lifeExpectancy ?? ref.defaults?.lifeExpectancy ?? 90), lastAge = planAge + Math.max(0, -(s.partnerGap ?? 0));
  const pension = pensionBlocks(pensionOf(a, a.inflation ?? ref.presets?.inflation?.default ?? 0), { age: plan.age, lastAge, defaultAge: ref.defaults?.retireAge ?? 65 });
  if (pension.length) notes.push('Your pension on Plan, Goals is counted from the age it starts, and taxed.');
  const ph = ref.retirementPhases || {}, part = a.partTimeIncome;
  return { notes, retired, x: {
    partner: two ? { age: partnerAge, ss: { claimAge: nowPartner ? partnerAge : claimPartner, yearly: partnerSs } } : null,
    rmdAge: bornAt(p.birthYear, null, plan.age) >= 1960 * 12 ? 75 : 73,
    age: plan.age, planAge, retireAge: s.retireAge ?? plan.age, realReturn: x.realReturn, start, work,
    spendingAfter: (x.retirementSpending ?? x.spending ?? 0) * 12,
    eras: s.eras ? { slowGoAge: ph.slowGoAge, noGoAge: ph.noGoAge, slowGo: ph.slowGo, noGo: ph.noGo } : null,
    ss: { claimAge: nowMe ? Math.min(plan.age, s.claimAge) : s.claimAge, yearly: age => (ssOff ? 0 : benefitsAt(age).me) },
    ssCut: cut && trust ? { fromAge: plan.age + trust.year - thisYear, payable: trust.payable } : null,
    partTime: part ? { yearly: part * 12, untilAge: 64 } : null,
    blocks: [...(s.blocks || []).filter(q => q.fromAge != null && ((q.spending ?? 0) || (q.income ?? 0) || (q.once ?? 0))), ...goesOn, ...pension],
    strategy: { id: s.strategy, rate: s.rate },
    tax: { filingStatus: filing, place: placeOf(p), year: thisYear, fill: s.fill, health: (s.health ?? 0) * 12, aca: s.aca !== false },
  } };
}

// THE SAME INPUT for the web planner (Plan, Goals), from the household as it stands. Nothing is filled in here: a blank
// stays a blank, so the result says what it needs instead of taking it as zero. m: metrics(doc, ref).
// Returns { needs: [names S.needLinks knows], notes, x, retired (no pay from work: the question is how long the money
// lasts, not when work can stop), left: the accounts with no balance that are not counted, in words, or null }.
export function planInputOf(doc, ref, m, { now = new Date() } = {}) {
  const x = m.inputs, p = doc.profile || {}, needs = [], notes = [];
  const retired = retiredFrom(x.income, p, x.age, ref);
  if (x.age == null) needs.push('age');
  if (!((x.retirementSpending ?? x.spending) > 0)) needs.push('spending');
  const held = heldOf(x), blank = held.filter(q => q.value == null);
  if (x.invested == null || (held.length && blank.length === held.length)) needs.push('invested');
  if (!retired && x.takeHome == null) needs.push('take-home');
  if (needs.length) return { needs, notes, x: null, retired };
  const s = lifeSettingsOf(doc);
  if (gatesOf(p, doc.client).couple && s.partnerGap == null && !(p.birthYear > 0 && p.partnerBirthYear > 0)) notes.push('This plans for one person. Add both birth years on About you to plan for both of you.');
  const built = lifeInputOf({ m, age: x.age, filled: doc }, doc, ref, { ...s, retireAge: null }, { now });
  // A way of taking money out that cuts spending when markets are poor can turn a cost into an earlier age (less is
  // spent, so it lasts). Held steady, a cost never helps and money in never hurts, so one change is read against another.
  if (built.x.strategy.id !== 'fixed') { built.x.strategy = { ...built.x.strategy, id: 'fixed' }; notes.push('Spending is held steady here, so changes can be compared. The way of taking money out you picked on your Lifetime plan is not used.'); }
  if (s.blocks?.length) notes.push('The scenarios on your Lifetime plan are counted here too.');
  return { needs, notes: [...notes, ...built.notes], x: built.x, retired, left: blankNote(held) };
}

// The cautious call, said out loud (Eli, Nov 15 2026): the years the plan left the health insurance credit out, and why.
// held: lifetime().creditHeld, [{ age, line: 'top' | 'bottom' }]. Returns sentences for the plan's notes.
export function creditNotes(held = []) {
  const ages = line => held.filter(c => c.line === line).map(c => c.age);
  const said = list => (list.length === 1 ? `${list[0]}` : list.length === 2 ? `${list[0]} and ${list[1]}` : list.length === 3 ? `${list[0]}, ${list[1]} and ${list[2]}` : `${list[0]}, ${list[1]} and ${list.length - 2} more years`);
  const top = ages('top'), bottom = ages('bottom'), out = [];
  if (top.length) out.push(`At ${said(top)} the plan counts no health insurance credit. Your income ${top.length === 1 ? 'that year' : 'those years'} lands right at the line where the credit stops (four times the poverty line), and taking the credit would itself carry you across it. So the plan pays the full premium ${top.length === 1 ? 'that year' : 'those years'}. That is the cautious way to count it: keep your income under the line and the real cost is lower.`);
  if (bottom.length) out.push(`At ${said(bottom)} the plan counts no health insurance credit. With the credit, so little would need to come out of your accounts that your income falls under the poverty line, where the credit stops and Medicaid is the route. So the plan pays the full premium ${bottom.length === 1 ? 'that year' : 'those years'}. That is the cautious way to count it: the real cost is the same or lower.`);
  return out;
}

// The headline: the earliest age work can stop if markets were smooth, the earliest age history would have carried
// (the one to plan on), the run at the chosen age (the person's own pick, else the history age), and how much is
// needed then next to 25 times spending.
// Someone retired (retired: true) has one age, today's: the run says how long the money lasts from it. guesses: the
// typical amounts standing in for answers this person has not given, each { key, label, amount, per }.
export function lifeOf(plan, doc, ref, hist, settings = {}, { now = new Date() } = {}) {
  const s = { ...DEFAULTS, ...settings }, built = lifeInputOf(plan, doc, ref, s, { now }), x = built.x, retired = built.retired;
  const guesses = guessesOf(plan, retired), left = guesses.some(g => g.key === 'invested') ? null : blankNote(heldOf(plan.m.inputs)); // one amount guessed for all of them: that is what is said
  let notes = built.notes;
  if (!(x.spendingAfter > 0)) return { ready: false, notes: ['Needs your spending.'] };
  if ((plan.priors || []).some(q => q.key === 'card')) notes = [...notes, 'No card debt or other debt is counted, because that question has no answer yet.'];
  if (retired) s.retireAge = null;
  const { smooth, safe } = freedomOf(x, ref, hist, s, retired);
  const age = retired ? x.age : s.retireAge ?? safe.age ?? smooth.age;
  if (age == null) return { ready: true, x, notes, smooth, safe, age: null, run: null, retired, guesses, left };
  const at = { ...x, retireAge: age }, run = lifetime(at, ref);
  const first = needAt(age, at);
  const held = creditNotes(run.creditHeld);
  if (held.length) notes = [...notes, ...held];
  return { ready: true, x: at, notes, smooth, safe, age, run, retired, guesses, left, need: run.atRetire, rule25: x.spendingAfter * 25, multiple: first > 0 ? run.atRetire / first : null, firstYear: first, ssYearly: x.ss.yearly(age), settings: s };
}

// The two ages of one plan: on a steady market, and the first one market history would have carried. For someone
// retired only today's age is asked: smooth.age is null when the money runs short, safe.age when history held less
// often than the target. safe.replay is there either way.
export function freedomOf(x, ref, hist, s, retired) {
  if (retired) {
    const run = lifetime({ ...x, retireAge: x.age }, ref), lasts = worked(run, x), r = replay({ ...x, retireAge: x.age }, ref, hist, { stocks: s.stocks });
    return { smooth: { age: lasts ? x.age : null, run }, safe: { age: lasts && r.success !== null && r.success >= s.target ? x.age : null, replay: r } };
  }
  const smooth = earliestFreedom(x, ref);
  return { smooth, safe: smooth.age == null || !hist ? { age: null, replay: null } : safeFreedom(x, ref, hist, { stocks: s.stocks, target: s.target, from: smooth.age }) };
}
// The typical amounts the self-serve plan filled in for blanks, with the number used. Pay is not one for someone who
// has stopped work, and a typical card balance of $0 is said in the notes instead.
const GUESS_PER = { income: 'a year before tax', spending: 'a month', cash: null, invested: null, card: null };
const guessesOf = (plan, retired) => (plan.priors || []).filter(q => q.likely > 0 && !(retired && q.key === 'income')).map(q => ({ key: q.key, label: { income: 'your pay', spending: 'what you spend', cash: 'cash in the bank', invested: 'what you have invested', card: 'card debt' }[q.key] ?? q.label, amount: q.likely, per: GUESS_PER[q.key] ?? null }));
// What has to be there on the day work stops (retired: today) for the money to last, on a steady market: the least
// that works, the same figure Plan, Goals gives (lcNeeded). Null with no age.
export const leastOf = (life, ref) => (life?.age == null ? null : lcNeeded(life.x, ref, life.age));

// History and chance at the chosen age: { replay, shuffle }.
export function stressOf(life, ref, hist) {
  if (!life?.run) return null;
  return { replay: replay(life.x, ref, hist, { stocks: life.settings.stocks }), shuffle: shuffle(life.x, ref, hist, { stocks: life.settings.stocks }) };
}
// Each withdrawal strategy on this household: the earliest age history would have carried, what is needed then, and
// the deepest cut it ever asked for.
export function strategiesOf(life, ref, hist) {
  if (!life?.x) return [];
  return STRATEGIES.map(st => {
    const x = { ...life.x, strategy: { id: st.id, rate: life.settings.rate } };
    const { safe } = freedomOf(x, ref, hist, life.settings, life.retired);
    const run = safe.age == null ? null : lifetime({ ...x, retireAge: safe.age }, ref);
    const lasted = safe.replay ? safe.replay.cycles.filter(c => c.ranOutAge === null) : []; // the deepest cut among the histories where the money lasted
    const cut = lasted.length ? Math.min(...lasted.map(c => c.lowest)) : null;
    return { id: st.id, name: st.name, plain: st.plain, age: safe.age, need: run?.atRetire ?? null, lasted: safe.replay?.success ?? null, deepestCut: cut };
  });
}
// Conversions side by side, at the chosen age. For each choice: lifetime income tax, early penalties, the extra Medicare
// premium, the three together (cost), what is left at the end, and the age it has paid for itself: the first age where
// everything paid so far is no more than under "no conversions". payback is null when that never happens in the plan.
// end is every dollar left in the last year; endTaxedLater is the part of it still to be taxed when it comes out.
export function fillsOf(life, ref) {
  if (!life?.run) return [];
  const runs = FILLS.map(f => ({ f, run: lifetime({ ...life.x, tax: { ...life.x.tax, fill: f.id } }, ref) }));
  const paid = run => { let t = 0; return run.years.map(y => (t += (y.tax ?? 0) + (y.penalty ?? 0) + (y.medicare ?? 0))); };
  const base = paid(runs[0].run);
  return runs.map(({ f, run }) => { const mine = paid(run), first = run.years.findIndex(y => y.convert > 0);
    const i = f.id === 'none' || first < 0 ? -1 : mine.findIndex((v, k) => k > first && v <= base[k] + 0.5);
    return { id: f.id, name: f.name, plain: f.plain ?? null, tax: run.lifetimeTax, penalties: run.penalties, medicare: run.surcharges, cost: run.lifetimeTax + run.penalties + run.surcharges, ok: run.ok, end: run.end, endTaxedLater: run.years.at(-1)?.pretax ?? 0,
      converted: run.years.reduce((t, y) => t + (y.convert ?? 0), 0), payback: i >= 0 ? run.years[i].age : null, saves: f.id === 'none' ? 0 : base.at(-1) - mine.at(-1) }; });
}
// Dates to know on the chosen plan, in age order: each is one year where a rule starts to bite.
export function cliffsOf(life) {
  if (!life?.run) return [];
  const ys = life.run.years.filter(y => y.phase === 'free'), x = life.x, out = [], add = (y, id, amount = null) => y && out.push({ age: y.age, id, amount });
  const conv = ys.find(y => y.convert > 0);
  if (conv && conv.age + 5 < 60) out.push({ age: conv.age + 5, id: 'seasoned', amount: conv.convert });
  add(ys.find(y => x.tax?.aca && x.tax?.health > 0 && y.age < 65 && !(y.credit > 0)), 'credit');
  if (ys.some(y => y.age === 65)) out.push({ age: 65, id: 'medicare', amount: null });
  if (x.ss?.claimAge != null && ys.some(y => y.age === x.ss.claimAge)) out.push({ age: x.ss.claimAge, id: 'claim', amount: ys.find(y => y.age === x.ss.claimAge).ss });
  add(ys.find(y => y.medicare > 0), 'extra', ys.find(y => y.medicare > 0)?.medicare);
  add(ys.find(y => y.rmd > 0), 'rmd', ys.find(y => y.rmd > 0)?.rmd);
  return out.sort((a, b) => a.age - b.age);
}
// This year, while working: the federal bracket the next dollar lands in, and how many dollars fit before the next one.
export function taxNowOf(plan, doc, ref, { now = new Date() } = {}) {
  const m = plan?.m, gross = grossNow(plan, doc, ref); if (gross == null) return null;
  const fs = doc.taxes?.filingStatus ?? defaultFilingStatus(doc.profile || {}), key = fs === 'Married jointly' ? 'joint' : fs === 'Head of household' ? 'head' : 'single';
  const income = Math.max(0, gross - (m.pretaxSaving ?? 0) * 12), older = seniorDeduction({ over65: plan.age >= 65 ? 1 : 0, income, year: now.getFullYear() }, fs, ref).total;
  const taxable = Math.max(0, income - (ref.tax.standardDeduction[key] ?? 0) - older);
  return { taxable, filingStatus: fs, ...bracketRoom(taxable, fs, ref) };
}
// Social Security: the same plan claiming at 62, 67 and 70, each with the share of today's pay it replaces (Part 14,
// raSsReplace, the same function as Ratios).
export function claimsOf(plan, doc, ref, hist, settings = {}) {
  const gross = grossNow(plan, doc, ref);
  return [62, 67, 70].map(claimAge => { const l = lifeOf(plan, doc, ref, hist, { ...settings, claimAge, retireAge: null }); return { claimAge, yearly: l.ssYearly ?? 0, replace: raSsReplace({ ssYear: l.ssYearly ?? null, grossYear: gross, claimAge, levels: ['Guess'] }), age: l.age, need: l.need ?? null }; });
}

// The lifetime choices a plan carries (the Lifetime screen keeps them in the plan): the settings lifeOf takes.
const KEPT = { strategy: 'lifeStrategy', rate: 'lifeRate', claimAge: 'lifeClaimAge', fill: 'lifeFill', stocks: 'lifeStocks', health: 'lifeHealth', eras: 'lifeEras', retireAge: 'lifeRetireAge' };
export function lifeSettingsOf(doc) {
  const a = doc.assumptions || {}, p = doc.profile || {}, out = { ...(doc.settings?.start?.life || {}) };
  for (const [k, f] of Object.entries(KEPT)) if (a[f] !== undefined && a[f] !== null) out[k] = a[f];
  if (out.claimAge == null && a.ssClaimAge > 0) out.claimAge = Math.round(a.ssClaimAge); // the claim age typed on the sheet
  // A couple on About you, with both birth years: planned for two, unless the Lifetime plan was told otherwise.
  if (out.partnerGap === undefined && p.birthYear > 0 && p.partnerBirthYear > 0 && gatesOf(p, doc.client).couple) Object.assign(out, { partnerGap: p.birthYear - p.partnerBirthYear, partnerFromFile: true, partnerSs: out.partnerSs ?? null });
  return out;
}
// The tax page for one plan: this year's bracket room, the conversion choices side by side with the chosen one named,
// and the dates to know. plan is planOf(doc, ...). ready is false until the plan has an age and spending.
export function taxSheetOf(plan, doc, ref, hist) {
  if (!plan?.m) return { ready: false };
  const s = { ...DEFAULTS, ...lifeSettingsOf(doc) }, life = lifeOf(plan, doc, ref, hist, s);
  if (!life.ready || !life.run) return { ready: false, now: taxNowOf(plan, doc, ref) };
  const fills = fillsOf(life, ref), least = fills.filter(f => f.ok).reduce((b, f) => (b == null || f.cost < b.cost - 0.5 ? f : b), null);
  return { ready: true, now: taxNowOf(plan, doc, ref), age: life.age, planAge: life.x.planAge, chosen: String(s.fill), fills, least: least?.id ?? null, marks: cliffsOf(life) };
}

// The papers kept in a plan (a return, a W-2, a pay stub, a state return) against what the plan itself works from:
// the gaps worth pointing out. plan is planOf(doc, ...) or null; without it only the paper-to-paper gaps can show.
export const papersIn = doc => { const st = doc?.settings?.start || {}; return { ret: st.return ?? null, w2: st.w2 ?? null, stub: st.stub ?? null, state: st.state ?? (st.ny ? { ...st.ny, state: 'NY', name: 'New York' } : null) }; }; // a New York return kept before other states were read sits under its old name
export function gapsOf(plan, doc, ref) {
  const P = papersIn(doc); if (!P.ret && !P.w2 && !P.stub) return [];
  let takeHome = null; try { takeHome = onFile(doc, 'income', { ref }).takeHome ?? null; } catch { takeHome = null; }
  return paperGaps({ ret: P.ret?.lines ?? null, w2: P.w2?.lines ?? null, stub: P.stub?.lines ?? null, perYear: P.stub?.perYear ?? null }, { planGross: plan?.m?.inputs?.income?.[0]?.gross ?? null, takeHome });
}
