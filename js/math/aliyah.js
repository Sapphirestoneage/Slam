// SPDX-License-Identifier: AGPL-3.0-only
// Aliyah Math (aliyah.html, ROADMAP Run 8): one household's month in the US next to the same month in Israel, in the
// D.A.I.T.E. order (Debts, Assets, Income, Taxes, Expenses) with Food, Accommodation and Transportation first inside
// Expenses. Every Israeli figure is read from data/sources/israel-2026.json (`il` below), each with its source and how
// sure it is; every US figure from data/reference-2026.json (`ref`) through the tax functions in js/math/income.js.
// Nothing is typed in here as a number. Where the data has no figure (credit points for children, National Insurance with
// no income, a state other than New York) it is listed under `notPriced` and counts as 0.
// Each row carries its own "Show the math" lines. Dollars a month unless a name says otherwise.
import { takeHomeFromGross, grossFromTakeHome, childTaxCredit, federalTax, fica as ficaOf, filingKey } from './income.js';
import { fmt } from './result.js';

const usd = v => fmt.money(Math.round(v));
export const ils = v => `₪${Math.round(v).toLocaleString('en-US')}`;
const pct = v => `${+(v * 100).toFixed(2)}%`;
const has = v => v !== null && v !== undefined && !Number.isNaN(v);

export const ALIYAH_SCENARIOS = [['remote', 'Keep my US job, remotely'], ['salary', 'An Israeli salary'], ['part', 'Part-time work'], ['partSide', 'Part-time plus a side income'], ['none', 'No income for a while']];
export const ALIYAH_LINES = [['food', 'Food'], ['home', 'Accommodation'], ['move', 'Transportation'], ['health', 'Health cover'], ['kids', 'Schooling, childcare and kids'], ['rest', 'Everything else']];
const HEALTH = new Set(['Health insurance', 'Copays', 'Prescriptions']);
const groupOf = l => (l.draftt === 'Food' ? 'food' : l.draftt === 'Accommodation' ? 'home' : l.draftt === 'Transportation' ? 'move' : HEALTH.has(l.category) ? 'health' : l.category === 'Kids' ? 'kids' : 'rest');

// The US side's faded starting amounts: the plan's own typical monthly lines (spendingPresets, levels 1 and 2: the big
// one and the regulars), added up by group. A Guess until the person uses or changes it.
export function aliyahGuesses(ref) {
  const out = Object.fromEntries(ALIYAH_LINES.map(([k]) => [k, 0]));
  for (const l of ref.spendingPresets.lines) if (l.level <= 2) out[groupOf(l)] += l.guess;
  return out;
}

// What the page opens with. Every one is a Guess. The US costs are the person's own monthly total, split the way the
// plan's typical lines split (none until they give the total); the Israeli costs are the data's starting prices for the
// household, with "Everything else" at the US amount; the US pay is worked backwards from the plan's take-home (M13).
export function aliyahStart({ takeHome = null, checking = null, savings = null, filing = 'Single', kids = 0, usSpend = null } = {}, ref, il) {
  const day = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const typical = aliyahGuesses(ref), lines = ALIYAH_LINES.map(([k]) => k).filter(k => k !== 'kids' || kids > 0), all = lines.reduce((a, k) => a + typical[k], 0);
  const joint = filingKey(filing) === 'joint', P = il.startingPrices[kids > 0 ? 'family' : joint ? 'couple' : 'single'];
  return { spend: Object.fromEntries(ALIYAH_LINES.map(([k]) => [k, has(usSpend) && lines.includes(k) ? Math.round(usSpend * typical[k] / all) : null])),
    ilSpend: Object.fromEntries(ALIYAH_LINES.map(([k]) => [k, has(P[k]) ? { ils: P[k] } : { of: 1 }])), arnona: P.arnona,
    rate: il.exchangeRate.shekelsPerDollar, rateDay: day(il.exchangeRate.date), grant: joint ? il.salKlita.couple : il.salKlita.single,
    usGross: takeHome > 0 ? grossFromTakeHome({ takeHome: takeHome * 12, filingStatus: filing }, ref).value : null,
    savings: has(checking) || has(savings) ? (checking ?? 0) + (savings ?? 0) : null,
    resident: { man: il.creditPoints.residentBase.man, woman: il.creditPoints.residentBase.woman }, windowFrom: day(il.olimZeroRate.qualifyingArrival.from), windowTo: day(il.olimZeroRate.qualifyingArrival.to) };
}

// The rough number for each thing a person may not know. The pay comes from a monthly take-home when they know that; the
// spending is a share of what the pay leaves after tax. Every one is shown as a guess.
export function aliyahEstimates({ usGross = null, takeHome = null, self = false, filing = 'Single', place = 'none' } = {}, ref, il) {
  const E = il.roughEstimates, r100 = v => Math.round(v / 100) * 100, where = place === 'NY' ? { state: 'NY' } : place === 'NYC' ? { state: 'NY', nyc: true } : null;
  const pay = takeHome > 0 ? r100(grossFromTakeHome({ takeHome: takeHome * 12, filingStatus: filing, selfEmployed: !!self, place: where }, ref).value) : E.usPay, gross = usGross ?? pay;
  const wage = r100(il.nationalInsurance.reducedBandUpToMonthly / E.reducedBandShareOfAverageWage), stateTax = r100(gross * E.stateTaxShareOfPay);
  const net = takeHomeFromGross({ gross, filingStatus: filing, selfEmployed: !!self, place: where }, ref).value - (place === 'other' ? stateTax : 0);
  return { usGross: pay, usSpend: r100(net / 12 * E.spendShareOfTakeHome), stateTax, salary: wage, partPay: r100(wage * E.partTimeShare), side: E.sideMonthly, moveCost: E.moveCost };
}

// The extra credit points of a new immigrant, averaged over one year in Israel (year 1 is months 1 to 12), from the
// month-by-month schedule: 1 point for 12 months, 3 for 18, 2 for 12, 1 for 12, then none.
export function olimPointsOf(year, il) {
  const from = (year - 1) * 12, to = year * 12;
  let at = 0, sum = 0;
  for (const s of il.creditPoints.olim.schedule) { const a = Math.max(from, at), b = Math.min(to, at + s.months); if (b > a) sum += (b - a) * s.extraPoints; at += s.months; }
  return sum / 12;
}

// Israeli income tax on a year of earned income. `monthly` in shekels. `zeroCeiling`: the yearly amount taxed at 0% for
// an arrival inside the window (null: no 0% rate). The data does not say how income over the ceiling is stacked; here
// it stays in the bands it would sit in anyway (the whole year's tax less the tax on the first `ceiling` shekels),
// which is the higher of the two readings. Credit points come off next and never take the tax below zero. The extra
// tax on high incomes is added last, at the data's rate (marked "confirm" there).
export function ilIncomeTaxOf({ monthly, points = 0, zeroCeiling = null }, il) {
  const bands = il.incomeTax.bracketsMonthly.map(b => ({ upTo: b.upTo == null ? Infinity : b.upTo * 12, rate: b.rate }));
  const on = x => { let tax = 0, floor = 0; for (const b of bands) { if (x > floor) tax += (Math.min(x, b.upTo) - floor) * b.rate; floor = b.upTo; } return tax; };
  const annual = monthly * 12, exempt = zeroCeiling == null ? 0 : Math.min(annual, zeroCeiling);
  const whole = on(annual), spared = on(exempt), before = whole - spared;
  const credit = points * il.creditPoints.valueAnnual, afterCredit = Math.max(0, before - credit);
  const S = il.incomeTax.surtax, surtax = Math.max(0, annual - S.aboveAnnual) * S.rate;
  const tax = afterCredit + surtax;
  const top = bands.find(b => annual <= b.upTo) ?? bands.at(-1);
  const text = [`${ils(monthly)} a month is ${ils(annual)} a year. Through the 2026 bands (10% to ${ils(bands[0].upTo)}, 14% to ${ils(bands[1].upTo)}, 20% to ${ils(bands[2].upTo)}, 31% to ${ils(bands[3].upTo)}, 35% to ${ils(bands[4].upTo)}, 47% above) the tax is ${ils(whole)}.`,
    zeroCeiling == null ? null : `The 0% rate for new arrivals covers the first ${ils(zeroCeiling)} of the year: ${ils(spared)} of that tax is not charged, leaving ${ils(before)}.`,
    `${+points.toFixed(2)} credit points at ${ils(il.creditPoints.valueAnnual)} a year each take off up to ${ils(credit)}: ${ils(afterCredit)} is left.`,
    surtax > 0 ? `The extra ${pct(S.rate)} on income over ${ils(S.aboveAnnual)} adds ${ils(surtax)}.` : null,
    `${ils(tax)} a year is ${ils(tax / 12)} a month.`].filter(Boolean);
  return { annual, whole, spared, before, credit, afterCredit, surtax, tax, monthly: tax / 12, marginal: top.rate, text };
}

// National Insurance and the health tax a salaried worker pays: the reduced rate up to the reduced band, the full rate
// from there to the ceiling, nothing above it. `monthly` in shekels.
export function ilNationalInsuranceOf({ monthly }, il) {
  const N = il.nationalInsurance, E = N.employee;
  const low = Math.min(monthly, N.reducedBandUpToMonthly), high = Math.max(0, Math.min(monthly, N.ceilingMonthly) - N.reducedBandUpToMonthly);
  const insurance = low * E.reduced.nationalInsurance + high * E.full.nationalInsurance, health = low * E.reduced.health + high * E.full.health;
  const text = [`On the first ${ils(low)}: ${pct(E.reduced.total)} (${pct(E.reduced.nationalInsurance)} National Insurance and ${pct(E.reduced.health)} health) = ${ils(low * E.reduced.total)}.`,
    high > 0 ? `On the next ${ils(high)}: ${pct(E.full.total)} (${pct(E.full.nationalInsurance)} and ${pct(E.full.health)}) = ${ils(high * E.full.total)}.` : null,
    monthly > N.ceilingMonthly ? `Nothing on pay over ${ils(N.ceilingMonthly)} a month.` : null,
    `${ils(insurance + health)} a month, at the salaried rates from Jan 1 2026.`].filter(Boolean);
  return { insurance, health, total: insurance + health, text };
}

// What Israel takes for National Insurance and health on income US Social Security tax is paid on (a US employer's pay, or
// self-employment), on top of `job` shekels of Israeli pay that already used up the lower band. For the first years after
// aliyah the law takes only the health part; after that the self-employed rates. Shekels a month.
export function ilUsPaidInsuranceOf({ monthly, job = 0, year = 1 }, il) {
  const N = il.nationalInsurance, S = N.selfEmployed, X = N.usOlimExemption, only = year <= X.years, k = only ? 'health' : 'total';
  const low = Math.min(monthly, Math.max(0, N.reducedBandUpToMonthly - job)), high = Math.max(0, Math.min(monthly, Math.max(0, N.ceilingMonthly - job)) - low);
  const total = low * S.reduced[k] + high * S.full[k];
  return { total, only, text: [only ? `US Social Security tax is paid on this income, so a new immigrant from the US pays only the health tax on it for the first ${X.years} years.` : `After ${X.years} years both parts are due, at the self-employed rates.`,
    `${ils(low)} at ${pct(S.reduced[k])}${high > 0 ? ` and ${ils(high)} at ${pct(S.full[k])}` : ''} = ${ils(total)} a month.`] };
}

// What the US still takes in a year from a citizen living in Israel. usPay: from a US employer; own: self-employment;
// israeli: from an Israeli employer. Dollars a year. Income tax: pay over the exclusion and the standard deduction, taxed
// in the brackets it would sit in had nothing been excluded (IRS Form 2555 worksheet). Social Security and Medicare stay
// due on US pay and on self-employment, because the two countries have no agreement. No foreign tax credit is counted.
export function usTaxAbroadOf({ usPay = 0, own = 0, israeli = 0, filing = 'Single' }, ref, il) {
  const cap = il.usAbroad.exclusionAnnual, std = ref.tax.standardDeduction[filingKey(filing)], earned = usPay + own + israeli;
  const on = taxable => federalTax({ gross: taxable + std, filingStatus: filing }, ref).value;
  const out = Math.min(earned, cap), taxable = Math.max(0, earned - out - std), income = on(taxable + out) - on(out);
  const pay = usPay > 0 ? ficaOf({ gross: usPay, filingStatus: filing }, ref).value : 0, self = own > 0 ? ficaOf({ gross: own, filingStatus: filing, selfEmployed: true }, ref).value : 0;
  return { income, payroll: pay, self, total: income + pay + self, text: [
    `Income tax: up to ${usd(cap)} of pay earned abroad stays out of it. ${taxable > 0 ? `${usd(taxable)} is left over after that and the ${usd(std)} standard deduction: ${usd(income)} a year.` : `On ${usd(earned)} a year nothing is left to tax: $0.`}`,
    pay > 0 ? `Social Security and Medicare still come out of pay from a US employer: ${usd(pay)} a year.` : null,
    self > 0 ? `Self-employment tax is still owed on ${usd(own)} of your own work: ${usd(self)} a year. The US and Israel have no agreement that removes it.` : null,
    `${usd(income + pay + self)} a year is ${usd((income + pay + self) / 12)} a month. It assumes you pass the IRS test for living abroad all year; the foreign tax credit may do better for some.`].filter(Boolean) };
}

// The whole comparison. `x` holds what the person tapped or typed (see aliyah.html); a blank is null.
//   rate: shekels to one dollar. filing: 'Single' | 'Married jointly' | 'Head of household'.
//   place: 'none' | 'NY' | 'NYC' | 'other' (with stateTax, a year, typed). kids: a count.
//   usGross: US pay a year before tax. self: it is self-employment, not a W-2. otherUs / otherIl: other money a month, after tax ($ and shekels).
//   scenario: one of ALIYAH_SCENARIOS. remoteGross ($ a year), remoteTreat 'israeli' | 'foreign'.
//   salary, partPay, side: shekels a month before tax. niOther: shekels a month typed in place of the worked-out insurance on US-paid income.
//   resident: the resident's own credit points. year: the year in Israel (1 is the first). window: arrived inside the 0% window.
//   usTaxAbroad: $ a year still owed to the US, typed in place of the worked-out one. grant: shekels, the absorption basket. debt: $ a month. savings, moveCost: $. landing: months with no pay.
//   kosher, kosherUs, kosherIl: the toggle and the share kosher food adds on each side (0.2 is 20%).
//   spend: { food: { us, il, ilOfUs }, ... }: $ a month in the US; in Israel shekels a month, or a share of the US amount.
//   arnona: shekels a month, typed.
export function aliyahOf(x, ref, il) {
  const need = [];
  if (!(x.rate > 0)) need.push('the exchange rate');
  if (!has(x.usGross)) need.push('your US pay');
  const sc = x.scenario ?? 'remote', remoteGross = x.remoteGross ?? x.usGross;
  if (sc === 'salary' && !has(x.salary)) need.push('the Israeli salary');
  if ((sc === 'part' || sc === 'partSide') && !has(x.partPay)) need.push('the part-time pay');
  if (sc === 'partSide' && !has(x.side)) need.push('the side income');
  const kids = x.kids ?? 0, lines = ALIYAH_LINES.filter(([k]) => k !== 'kids' || kids > 0);
  for (const [k, label] of lines) { const s = x.spend?.[k] ?? {}; if (!has(s.us)) need.push(`${label} in the US`); if (!has(s.il) && !has(s.ilOfUs)) need.push(`${label} in Israel`); }
  if (need.length) return { ready: false, needs: need };

  const rate = x.rate, toUsd = v => v / rate, notPriced = [];
  const filing = x.filing ?? 'Single', joint = filingKey(filing) === 'joint';

  // ---- Income and taxes, the US as it is today
  const place = x.place === 'NY' ? { state: 'NY' } : x.place === 'NYC' ? { state: 'NY', nyc: true } : null;
  const T = takeHomeFromGross({ gross: x.usGross, filingStatus: filing, selfEmployed: !!x.self, place }, ref);
  const fed = T.federal.value, fica = T.fica.value, state = x.place === 'other' ? (x.stateTax ?? 0) : T.stateTax.state + T.stateTax.local;
  if (x.place === 'other' && !has(x.stateTax)) notPriced.push({ key: 'stateTax', side: 'us', text: 'Your state\'s income tax. Only New York is in the data so far; type what you pay in a year.' });
  const ctc = kids > 0 ? childTaxCredit({ kids, magi: x.usGross - (T.fica.deductibleHalf ?? 0), incomeTax: fed, earned: x.usGross - (T.fica.deductibleHalf ?? 0), joint }, ref) : null;
  const usTax = (fed + fica + state - (ctc?.total ?? 0)) / 12, usPay = x.usGross / 12, usOther = x.otherUs ?? 0;

  // ---- Income and taxes, Israel on the scenario tapped
  const year = x.year ?? 1, extra = olimPointsOf(year, il), points = (x.resident ?? il.creditPoints.residentBase.man) + extra;
  const zeroYear = String(il.olimZeroRate.firstYear + year - 1), ceiling = x.window ? il.olimZeroRate.ceilingAnnual[zeroYear] ?? null : null;
  const pay = sc === 'remote' ? remoteGross * rate / 12 : sc === 'salary' ? x.salary : sc === 'part' || sc === 'partSide' ? x.partPay : 0;
  const side = sc === 'partSide' ? x.side : 0, earned = pay + side;
  const foreign = sc === 'remote' && x.remoteTreat === 'foreign';
  const it = foreign || !earned ? null : ilIncomeTaxOf({ monthly: earned, points, zeroCeiling: ceiling }, il);
  const salaried = sc === 'salary' || sc === 'part' || sc === 'partSide';
  const ni = salaried && pay > 0 ? ilNationalInsuranceOf({ monthly: pay }, il) : null;
  const usPaid = sc === 'remote' ? pay : side, paid = usPaid > 0 ? ilUsPaidInsuranceOf({ monthly: usPaid, job: salaried ? pay : 0, year }, il) : null;
  const niRest = has(x.niOther) ? x.niOther : paid?.total ?? 0;
  if (sc === 'none' && !has(x.niOther)) notPriced.push({ key: 'niOther', side: 'il', text: 'The small monthly health and National Insurance payment of a resident with no income. New immigrants are usually let off it at first; type it if you know it.' });
  const yearUsd = v => toUsd(v) * 12, abroad = usTaxAbroadOf({ usPay: sc === 'remote' && !x.self ? remoteGross : 0, own: sc === 'remote' ? (x.self ? remoteGross : 0) : yearUsd(side), israeli: salaried ? yearUsd(pay) : 0, filing }, ref, il);
  if (kids > 0 && it?.tax > 0) notPriced.push({ key: 'kidPoints', side: 'il', text: 'Israeli credit points for children. They would lower the income tax; they are not in the data yet.' });
  const ilTaxIls = (it?.monthly ?? 0) + (ni?.total ?? 0) + niRest, usStill = (x.usTaxAbroad ?? abroad.total) / 12;
  const ilPay = toUsd(earned), ilOther = toUsd(x.otherIl ?? 0), ilTax = toUsd(ilTaxIls) + usStill;
  const pensionRate = il.other.pensionEmployeeTypical.rate, pension = salaried ? pay * pensionRate : 0;

  // ---- Expenses: Food, Accommodation, Transportation first, then the rest
  const E = [];
  for (const [k, label] of lines) {
    const s = x.spend[k], addUs = k === 'food' && x.kosher ? x.kosherUs ?? 0 : 0, addIl = k === 'food' && x.kosher ? x.kosherIl ?? 0 : 0;
    const us = s.us * (1 + addUs), baseIl = has(s.il) ? toUsd(s.il) : s.us * s.ilOfUs, ilv = baseIl * (1 + addIl);
    const math = [addUs ? `In the US: ${usd(s.us)} plus ${pct(addUs)} for kosher = ${usd(us)}.` : `In the US: ${usd(us)} a month.`,
      has(s.il) ? `In Israel: ${ils(s.il)} at ${rate} shekels to the dollar = ${usd(baseIl)}.` : `In Israel: ${s.ilOfUs === 1 ? 'the same as' : `${pct(s.ilOfUs)} of`} the US amount${addUs ? ' before kosher' : ''} = ${usd(baseIl)} (${ils(baseIl * rate)}).`,
      addIl ? `Plus ${pct(addIl)} for kosher = ${usd(ilv)}.` : null].filter(Boolean);
    E.push({ key: k, label, us, il: ilv, ilIls: ilv * rate, math });
    if (k === 'food' && x.kosher) { if (!has(x.kosherUs)) notPriced.push({ key: 'kosherUs', side: 'us', text: 'What keeping kosher adds to food in the US. No figure for it is in the data; tap a share.' }); if (!has(x.kosherIl)) notPriced.push({ key: 'kosherIl', side: 'il', text: 'What keeping kosher adds to food in Israel. No figure for it is in the data; tap a share.' }); }
    if (k === 'home') { E.push({ key: 'arnona', label: 'Arnona (city tax)', sub: true, us: null, il: toUsd(x.arnona ?? 0), ilIls: x.arnona ?? 0, math: [has(x.arnona) ? `${ils(x.arnona)} a month at ${rate} = ${usd(toUsd(x.arnona))}.` : 'Not typed yet, so it counts as $0.'] }); if (!has(x.arnona)) notPriced.push({ key: 'arnona', side: 'il', text: 'Arnona, the city tax a renter or owner pays in Israel. It is not in the data yet; type yours for a month.' }); }
    if (k === 'health' && !has(s.il) && !has(s.ilOfUs)) notPriced.push({ key: 'healthExtra', side: 'il', text: 'Health fund add-on plans in Israel. Basic cover is paid through the health tax on the Taxes rows; what the add-ons cost is not in the data yet, so type yours on the Health cover row.' });
  }
  const sum = (rows, side) => rows.reduce((a, r) => a + (r[side] ?? 0), 0);
  const usSpend = sum(E, 'us'), ilSpend = sum(E, 'il'), debt = x.debt ?? 0;

  // ---- The rows, in D.A.I.T.E. order
  const scName = ALIYAH_SCENARIOS.find(s => s[0] === sc)[1];
  const I = [
    { key: 'pay', label: sc === 'none' ? 'Pay' : sc === 'remote' ? 'Pay (the US job in both)' : 'Pay', us: usPay, il: ilPay, ilIls: earned,
      math: [`In the US: ${usd(x.usGross)} a year before tax is ${usd(usPay)} a month.`,
        sc === 'remote' ? `In Israel: ${usd(remoteGross)} a year from the same job is ${usd(remoteGross / 12)} a month, ${ils(pay)} at ${rate} shekels to the dollar.`
          : sc === 'none' ? 'In Israel: no pay while you land.' : `In Israel: ${ils(pay)} a month${side ? ` from the job plus ${ils(side)} from your own work = ${ils(earned)}` : ''}, which is ${usd(ilPay)} at ${rate}.`] },
    usOther || ilOther ? { key: 'other', label: 'Other money, after tax', us: usOther, il: ilOther, ilIls: x.otherIl ?? 0, math: [`In the US: ${usd(usOther)} a month. In Israel: ${ils(x.otherIl ?? 0)} = ${usd(ilOther)}. Typed as money that already had its tax taken.`] } : null,
  ].filter(Boolean);
  const Tx = [
    { key: 'federal', label: 'Federal income tax', us: fed / 12, il: null, math: [T.federal.text, `${usd(fed)} a year is ${usd(fed / 12)} a month.`] },
    { key: 'fica', label: 'Social Security and Medicare', us: fica / 12, il: null, math: [T.fica.text] },
    x.place && x.place !== 'none' ? { key: 'state', label: x.place === 'NYC' ? 'New York State and City tax' : x.place === 'NY' ? 'New York State tax' : 'State income tax', us: state / 12, il: null, math: [x.place === 'other' ? (has(x.stateTax) ? `${usd(state)} a year, as you typed it.` : 'Not typed yet, so it counts as $0.') : `${usd(state)} a year on New York's 2026 brackets${x.place === 'NYC' ? ', the city\'s included' : ''}.`] } : null,
    ctc ? { key: 'ctc', label: 'Child Tax Credit', us: -ctc.total / 12, il: null, math: [`${kids} ${kids === 1 ? 'child' : 'children'}: ${usd(ctc.total)} a year comes off the tax or back as a refund.`] } : null,
    { key: 'ilIncome', label: 'Israeli income tax', us: null, il: toUsd(it?.monthly ?? 0), ilIls: it?.monthly ?? 0,
      math: foreign ? [`Counted as foreign income: new immigrants pay no Israeli tax on foreign income for ${il.foreignIncomeExemption.years} years. Whether pay for work done while living in Israel counts as foreign is a question for a cross-border accountant.`]
        : !earned ? ['No earned income, so no income tax.'] : [...it.text, `Credit points: ${+(points - extra).toFixed(2)} as a resident plus ${+extra.toFixed(2)} as a new immigrant in year ${year}.`, x.window && ceiling == null ? 'The 0% rate has no ceiling in the data for that year, so it is not applied.' : null].filter(Boolean) },
    { key: 'ilNi', label: 'National Insurance and health tax', us: null, il: toUsd((ni?.total ?? 0) + niRest), ilIls: (ni?.total ?? 0) + niRest,
      math: [...(ni ? ni.text : []), ...(has(x.niOther) ? [`${ils(x.niOther)} a month, as you typed it.`] : paid ? paid.text : ni ? [] : ['Not priced: counts as \u20AA0 until typed.'])] },
    { key: 'usStill', label: 'US tax still owed from Israel', us: null, il: usStill, ilIls: usStill * rate, math: has(x.usTaxAbroad) ? [`${usd(x.usTaxAbroad)} a year, as you typed it, is ${usd(usStill)} a month.`] : abroad.text },
  ].filter(Boolean);
  const D = [{ key: 'debt', label: 'Debt payments', us: debt, il: debt, ilIls: debt * rate, math: [has(x.debt) ? `${usd(debt)} a month in both: a US debt is still paid in dollars from Israel, which is ${ils(debt * rate)} at ${rate}.` : 'Nothing typed, so $0 in both.'] }];

  const usIn = usPay + usOther, ilIn = ilPay + ilOther;
  const usLeft = usIn - usTax - usSpend - debt, pensionUsd = toUsd(pension), ilLeft = ilIn - ilTax - pensionUsd - ilSpend - debt, diff = ilLeft - usLeft;
  const leftMath = (name, inn, tax, spend, left, put = 0) => `${name}: ${usd(inn)} in, less ${usd(tax)} tax, ${put ? `${usd(put)} into your pension, ` : ''}${usd(spend)} costs and ${usd(debt)} debt payments = ${usd(left)} left.`;

  // ---- Assets: what the savings cover, before and after
  const savings = x.savings ?? null, moveCost = x.moveCost ?? 0, grant = toUsd(x.grant ?? 0), burnUs = usSpend + debt, burnIl = ilSpend + debt;
  let cushion = null;
  if (has(savings)) {
    const after = Math.max(0, savings - moveCost + grant), landing = sc === 'none' ? x.landing ?? null : null;
    cushion = { savings, moveCost, grant, after, monthsUs: burnUs > 0 ? savings / burnUs : null, monthsIl: burnIl > 0 ? after / burnIl : null,
      lasts: ilLeft < 0 ? after / -ilLeft : null, grows: ilLeft >= 0 ? ilLeft : null,
      landing, afterLanding: has(landing) ? after + ilLeft * landing : null };
    cushion.math = [`${usd(savings)} over ${usd(burnUs)} a month of US costs and debt payments = ${cushion.monthsUs == null ? 'no costs to cover' : `${cushion.monthsUs.toFixed(1)} months`}.`,
      `${moveCost || grant ? `${usd(savings)}${moveCost ? ` less ${usd(moveCost)} to move` : ''}${grant ? ` plus ${usd(grant)} of sal klita` : ''} = ${usd(after)}; that` : usd(after)} over ${usd(burnIl)} a month of Israel costs and debt payments = ${cushion.monthsIl == null ? 'no costs to cover' : `${cushion.monthsIl.toFixed(1)} months`}.`,
      ilLeft < 0 ? `On this plan ${usd(-ilLeft)} a month comes out of savings: ${usd(after)} lasts ${cushion.lasts.toFixed(1)} months.` : `On this plan ${usd(ilLeft)} a month is left to add to savings.`,
      has(landing) ? `After ${landing} months of landing: ${usd(after)} ${ilLeft < 0 ? 'less' : 'plus'} ${landing} x ${usd(Math.abs(ilLeft))} = ${usd(cushion.afterLanding)}.` : null].filter(Boolean);
  }
  const A = [
    { key: 'savings', label: 'Savings you can reach', us: savings, il: has(savings) ? cushion.after : null, ilIls: has(savings) ? cushion.after * rate : null, stock: true, math: has(savings) ? [`${usd(savings)} today${moveCost ? `, less ${usd(moveCost)} for the move itself` : ''}${grant ? `, plus ${ils(x.grant)} (${usd(grant)}) of sal klita, paid over about the first six months` : ''}, is ${usd(cushion.after)}.${moveCost ? '' : ' No cost for the move itself is typed.'}`] : ['Not typed yet. Add it to see how many months it covers.'] },
    cushion ? { key: 'months', label: 'Months it covers with no pay', us: cushion.monthsUs, il: cushion.monthsIl, months: true, math: cushion.math.slice(0, 2) } : null,
    pension > 0 ? { key: 'pension', label: 'Into your pension from pay', us: null, il: toUsd(pension), ilIls: pension, info: true, math: [`A typical ${pct(pensionRate)} of ${ils(pay)} = ${ils(pension)} a month. It is your money, but it does not land in your account. It is taken off what is left. Your employer adds more on top, and the tax relief on it is not priced.`] } : null,
  ].filter(Boolean);

  const sections = [
    { letter: 'D', name: 'Debts', rows: D, us: debt, il: debt },
    { letter: 'A', name: 'Assets', rows: A, us: null, il: null },
    { letter: 'I', name: 'Income', rows: I, us: usIn, il: ilIn },
    { letter: 'T', name: 'Taxes', rows: Tx, us: usTax, il: ilTax },
    { letter: 'E', name: 'Expenses', rows: E, us: usSpend, il: ilSpend },
  ];
  return { ready: true, rate, scenario: sc, scenarioName: scName, sections, notPriced,
    us: { income: usIn, tax: usTax, spend: usSpend, debt, left: usLeft }, il: { income: ilIn, tax: ilTax, spend: ilSpend, debt, left: ilLeft, leftIls: ilLeft * rate, taxIls: ilTaxIls },
    diff, diffYear: diff * 12, cushion, pension, pensionUsd, abroad, points, extraPoints: extra, zeroCeiling: ceiling,
    math: [leftMath('In the US', usIn, usTax, usSpend, usLeft), leftMath(`In Israel (${scName})`, ilIn, ilTax, ilSpend, ilLeft, pensionUsd), `${usd(ilLeft)} less ${usd(usLeft)} = ${usd(diff)} a month, ${usd(diff * 12)} a year.`, `Every shekel amount is turned into dollars at ${rate} shekels to the dollar, the rate you gave.`] };
}

// The long run, in today's dollars: what is left each month (and, in Israel, the pension saving out of pay) is invested
// at the plan's return after inflation, month by month, from today's age to `to`. The person stays until `moveAge`, then
// lives the Israel side year by year: the immigrant credit points run out, the 0% ceilings step down and end, and the
// National Insurance exemption ends. The 0% window only counts for a move now. Pay and costs stay level. A pile never
// goes under zero; the age it first runs out is given. Points: [{ age, stay, go }], one a year.
export function aliyahLongRun(x, ref, il, { age, moveAge = age, to = Math.max(67, age + 10) } = {}) {
  const now = aliyahOf({ ...x, year: 1 }, ref, il);
  if (!now.ready || !has(age) || (x.scenario ?? 'remote') === 'none') return { ready: false };
  const r = (1 + ref.presets.realReturn.default) ** (1 / 12) - 1, late = moveAge > age, years = {};
  const israel = n => { const k = Math.min(n, 6); return (years[k] ??= aliyahOf({ ...x, year: k, window: late ? false : x.window }, ref, il)); };
  const usLeft = now.us.left, oneOff = (x.grant ?? 0) / x.rate - (x.moveCost ?? 0), start = Math.max(0, x.savings ?? 0);
  let stay = start, go = start, stayOut = null, goOut = null;
  const points = [];
  for (let a = age; a <= to; a++) {
    if (a === moveAge) go = Math.max(0, go + oneOff);
    points.push({ age: a, stay, go });
    if (a === to) break;
    const y = a >= moveAge ? israel(a - moveAge + 1) : null, add = y ? y.il.left + y.pensionUsd : usLeft;
    for (let m = 0; m < 12; m++) {
      stay = stay * (1 + r) + usLeft; if (stay < 0) { stay = 0; stayOut ??= a; }
      go = go * (1 + r) + add; if (go < 0) { go = 0; goOut ??= a; }
    }
  }
  return { ready: true, age, moveAge, to, points, stay, go, diff: go - stay, stayOut, goOut, realReturn: ref.presets.realReturn.default };
}

// All the taxes a month in Israel (US tax included), and what is left, for each of the first six years.
export function aliyahYears(x, ref, il) {
  return [1, 2, 3, 4, 5, 6].map(year => { const r = aliyahOf({ ...x, year }, ref, il); return r.ready ? { year, tax: r.il.tax, left: r.il.left } : null; }).filter(Boolean);
}

// What to look up, ranked by dollars: each number is moved to the ends of its reasonable range (il.lookUpRanges) with
// everything else held still, and `dollars` is the most the answer moves, a year (or once, for `once`). `fx` is the
// shekel's year (js/math/shekel.js). `field` is the box on the page that holds it.
export function aliyahLookUps(x, ref, il, fx = null) {
  const base = aliyahOf(x, ref, il); if (!base.ready) return [];
  const L = il.lookUpRanges, sc = x.scenario ?? 'remote', kids = x.kids ?? 0, who = kids > 0 ? 'family' : filingKey(x.filing ?? 'Single') === 'joint' ? 'couple' : 'single', out = [];
  const move = patch => { const r = aliyahOf({ ...x, ...patch }, ref, il); return r.ready ? Math.abs(r.diffYear - base.diffYear) : 0; };
  const put = (id, field, tries, more = {}) => { const dollars = Math.max(0, ...tries.map(move)); if (dollars >= 1) out.push({ id, field, dollars, ...more }); };
  const cost = v => k => ({ spend: { ...x.spend, [k]: { ...x.spend[k], il: v, ilOfUs: null } } });
  const now = k => { const s = x.spend[k]; return has(s.il) ? s.il : s.us * s.ilOfUs * x.rate; };
  const share = (k, id) => put(id, `il_${k}`, L.costShare.map(q => cost(now(k) * q)(k)));
  // only when the person said they do not know: a fifth more or less pay, a fifth more or less spending
  if (x.guessed?.usGross) put('pay', 'usGross', L.payShare.map(q => ({ usGross: x.usGross * q })));
  if (x.guessed?.usSpend) put('spend', 'usSpend', L.payShare.map(q => ({ spend: Object.fromEntries(Object.entries(x.spend).map(([k, v]) => [k, { ...v, us: v.us == null ? null : v.us * q }])) })));
  put('home', 'il_home', L.home[who].map(v => cost(v)('home')));
  if (sc === 'salary') put('salary', 'salary', L.payShare.map(q => ({ salary: x.salary * q })));
  if (sc === 'part' || sc === 'partSide') put('part', 'partPay', L.payShare.map(q => ({ partPay: x.partPay * q })));
  if (sc === 'partSide') put('side', 'side', L.payShare.map(q => ({ side: x.side * q })));
  if (sc === 'remote') put('remote', 'remoteGross', [{ remoteGross: (x.remoteGross ?? x.usGross) * L.payShare[0] }]);
  if (sc !== 'none') put('window', 'window', [{ window: !x.window }]);
  const usPaid = sc === 'remote' ? (x.remoteGross ?? x.usGross) * x.rate / 12 : sc === 'partSide' ? x.side : 0;
  if (usPaid > 0 && !has(x.niOther) && (x.year ?? 1) <= il.nationalInsurance.usOlimExemption.years) put('insurance', 'niOther', [{ niOther: ilUsPaidInsuranceOf({ monthly: usPaid, job: sc === 'partSide' ? x.partPay : 0, year: il.nationalInsurance.usOlimExemption.years + 1 }, il).total }]);
  const state = base.sections[3].rows.find(r => r.key === 'state'); // still taxed by the old state: that tax follows the move
  if (state?.us > 0) out.push({ id: 'state', field: 'place', dollars: state.us * 12 });
  share('food', 'food'); put('car', 'il_move', [now('move') < L.car ? cost(L.car)('move') : cost(now('move') * L.costShare[0])('move')]);
  if (kids > 0) put('kids', 'il_kids', [cost(L.preschoolPerChild * kids)('kids'), cost(0)('kids')]);
  share('health', 'health'); share('rest', 'rest');
  if (has(x.arnona)) put('arnona', 'arnona', L.arnonaShare.map(q => ({ arnona: x.arnona * q })));
  if (fx) put('rate', 'rate', [{ rate: fx.year.low }, { rate: fx.year.high }]);
  if (!has(x.moveCost)) out.push({ id: 'moveCost', field: 'moveCost', dollars: L.moveCost, once: true });
  if (x.grant > 0) out.push({ id: 'grant', field: 'grant', dollars: x.grant / x.rate, once: true });
  return out.sort((a, b) => b.dollars - a.dollars);
}

// The numbers behind the goals a person taps, for both sides: what is left, months to a first pile toward a home, how much
// of the pay could go before bills stop being covered (0 when they are not covered now), months the savings last, trips
// home a year what is left would pay for, and the kids line. Null where there is nothing to say.
export function aliyahGoals(x, ref, il) {
  const base = aliyahOf(x, ref, il); if (!base.ready) return null;
  const G = il.goalAmounts, sc = x.scenario ?? 'remote', months = left => (left > 0 ? G.homeStart / left : null);
  const paid = { remote: ['remoteGross'], salary: ['salary'], part: ['partPay'], partSide: ['partPay', 'side'], none: [] }[sc], full = { ...x, remoteGross: x.remoteGross ?? x.usGross };
  const leftAt = (side, q) => aliyahOf(side === 'us' ? { ...full, usGross: x.usGross * q } : { ...full, ...Object.fromEntries(paid.map(k => [k, full[k] * q])) }, ref, il)[side].left;
  const slack = side => { if (leftAt(side, 1) <= 0) return 0; let lo = 0, hi = 1; if (leftAt(side, 0) >= 0) return 1; for (let i = 0; i < 30; i++) { const q = (lo + hi) / 2; if (leftAt(side, q) >= 0) hi = q; else lo = q; } return 1 - hi; };
  const kids = base.sections.at(-1).rows.find(r => r.key === 'kids');
  return { us: { left: base.us.left, homeMonths: months(base.us.left), slack: slack('us'), runway: base.cushion?.monthsUs ?? null, kids: kids?.us ?? null },
    il: { left: base.il.left, homeMonths: months(base.il.left), slack: sc === 'none' ? 0 : slack('il'), runway: base.cushion?.monthsIl ?? null, kids: kids?.il ?? null, trips: Math.max(0, Math.floor(base.il.left * 12 / G.flightHome)) },
    homeStart: G.homeStart, flight: G.flightHome };
}
