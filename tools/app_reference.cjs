// SPDX-License-Identifier: AGPL-3.0-only
// Writes app/js/math/core/ref.js from data/reference-2026.json: the tax tables, limits and Social Security numbers the
// app's math needs, and nothing else. Writes app/js/math/core/ref2027.js too: next year's figures, as far as published.
// Also writes app/data/history.json from data/history-returns.json: each year's
// return after inflation for stocks and bonds, for the stress test. One source of truth: change the number in data/reference-2026.json (with its
// source and date), then run `node tools/app_reference.cjs`. app/test/tax.test.js fails when the two differ.
const fs = require('fs');
const path = require('path');
const src = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/reference-2026.json'), 'utf8'));

const pick = (obj, keys) => Object.fromEntries(keys.map(k => [k, obj[k]]));
function build(d) {
  const t = d.tax,
    ss = d.socialSecurity;
  return {
    year: d.year,
    tax: {
      ...pick(t, ['standardDeduction', 'brackets', 'socialSecurityWageBase', 'socialSecurityRate', 'medicareRate']),
      ...pick(t, ['additionalMedicareRate', 'additionalMedicareOver', 'selfEmployedBase', 'saltCap', 'ctc']),
      mortgageDebtLimit: t.mortgageDebtLimit,
      seniorExtra: pick(t.seniorExtra, ['single', 'married', 'age']),
      seniorBonus: pick(t.seniorBonus, ['amount', 'phaseOutSingle', 'phaseOutJoint', 'phaseOutRate', 'through']),
      saver: pick(t.saversCredit, ['maxContribution', 'rates', 'joint', 'head', 'single']),
      care: (({ source, ...rest }) => rest)(t.careCredit),
      giving: { noItemize: t.charity.nonItemizer, floor: t.charity.floor },
      loanInterest: pick(d.studentLoans.interestDeduction, ['max', 'singleFrom', 'singleTo', 'jointFrom', 'jointTo']),
      // Earned income credit rows: [children, pay where it tops out, the most, fade starts (single, joint), ends].
      eitc: pick(d.cliff.eitc, ['rows', 'childlessAgeMin', 'childlessAgeMax', 'nyShare']),
      gains: pick(t.capitalGains, ['zeroTo', 'fifteenTo']),
      NY: pick(t.state.NY, ['standardDeduction', 'brackets', 'recapture']),
      NYC: { brackets: t.local.NYC.brackets },
    },
    limits: {
      k401: pick(d.limits['401k'], ['base', 'catchUp50', 'catchUp60to63']),
      ira: pick(d.limits.ira, ['base', 'catchUp50']),
      hsa: pick(d.limits.hsa, ['self', 'family', 'catchUp55']),
      rothIncome: pick(d.limits.rothIncome, ['single', 'joint']),
      // The most New York unemployment pays in a week: the top chip on "what comes in" by the week.
      unemploymentWeekNY: d.limits.unemployment.NY.maxWeekly,
    },
    // The rough plan: the pay and the invested balance that stand in, greyed, until the person gives their own.
    typicalPay: { weekly: d.typicalPay.weekly, byAge: d.typicalPay.byAge },
    typicalInvested: { byAge: d.typicalInvested.byAge },
    typicalHome: pick(d.typicalHome, ['us', 'NY', 'NYC']),
    socialSecurity: {
      ...pick(ss, ['bendPoint1', 'bendPoint2', 'piaRate1', 'piaRate2', 'piaRate3', 'awi2024', 'computationYears']),
      ...pick(ss, ['careerStartAge', 'earliestAge', 'latestAge', 'earlyFirst36', 'earlyBeyond', 'delayedPerYear', 'fra']),
      ...pick(ss, ['spousalShare', 'spousalFirst36', 'spousalBeyond', 'survivorFloor']),
      trustFund: pick(ss.trustFund, ['year', 'payable']),
      taxation: pick(ss.taxation, ['single', 'joint', 'rate1', 'rate2']),
      earningsTest: pick(ss.earningsTest, ['exempt', 'held']),
    },
    // Federal student loan plans: the poverty line, IBR, RAP, and the standard 10 years.
    loans: {
      ...pick(d.studentLoans, ['poverty', 'ibr', 'rap', 'standardYears', 'pslfPayments', 'idrForgivenessTaxed']),
    },
    // A month of the benchmark health plan at age 40, before any help with the price (the marketplace's plan year).
    // How that price rises with age (the federal curve, from age 21), and where it does not rise at all.
    health: {
      us: d.cliff.aca.benchmarkUs,
      NY: d.cliff.aca.benchmark40.NY,
      planYear: d.cliff.aca.planYear,
      curve: pick(d.cliff.acaAgeCurve, ['from', 'ratios', 'noAgeRating']),
      // From 65, each person: Medicare Part B, a drug plan, a supplement and out of pocket; long-term care a year.
      // Each with the year it is for and the short source line the app shows.
      later: {
        partB: { v: d.cliff.medicare.partB, asOf: String(d.cliff.medicare.year), shown: 'CMS: the standard premium' },
        ...Object.fromEntries(
          ['partD', 'supplement', 'pocket', 'care'].map(k => [k, pick(d.healthAfter65[k], ['v', 'asOf', 'shown'])])
        ),
      },
    },
  };
}

// Next year's figures, as far as they are published: only what data/reference-2026.json holds for that year
// (rules2027, limits2027, benefits.hsa), in the shape of this year's rules, so the app lays one over the other
// (app/js/math/tax/taxrules.js). tax and limits and socialSecurity go over ref.js; pay goes over payref.js.
function next(d) {
  const r = d.rules2027,
    l = d.limits2027;
  return {
    year: r.year,
    tax: {
      ...pick(r, ['standardDeduction', 'brackets', 'ctc', 'socialSecurityWageBase', 'seniorExtra', 'loanInterest']),
      gains: r.capitalGains,
      eitc: r.eitc,
      // From 2027 the saver's credit is for ABLE accounts only: the Saver's Match takes its place (named, no amount).
      saver: { retirement: r.saversCredit.retirementContributions },
      saverMatch: r.saversMatch,
      // New York State's rates for 2027 to 2032. Its deduction, its credits and the city's rates stay this year's.
      NY: r.state.NY,
    },
    pay: {
      dependentStandard: r.dependentStandard,
      qbi: { fullUnder: r.qbiFullUnder },
      iraDeduction: r.iraDeduction,
      // Line 1g of Worksheet 1A (IRS Publication 15-T): what the standard tables take off first. The test reads it.
      withholding: r.withholding,
    },
    limits: {
      k401: { base: l.k401, catchUp50: l.k401CatchUp, catchUp60to63: l.k401CatchUpHigher },
      ira: { base: l.ira, catchUp50: l.iraCatchUp },
      hsa: pick(d.benefits.hsa, ['self', 'family', 'catchUp55']),
      rothIncome: { single: l.rothIncomeSingle.from, joint: l.rothIncomeJoint.from },
      rothIncomeTo: { single: l.rothIncomeSingle.to, joint: l.rothIncomeJoint.to },
    },
    socialSecurity: { earningsTest: { exempt: r.earningsTestExempt } },
  };
}

const header = `// SPDX-License-Identifier: AGPL-3.0-only
// Written by tools/app_reference.cjs from data/reference-2026.json. Do not edit by hand: change the number there
// (with its source and date) and run the tool. The sources for every number are in that file.
`;
// The market history, slimmed to what the stress test reads.
function history(h) {
  return {
    about: 'Returns after inflation for each year, US stocks and 10-year government bonds. Written by tools/app_reference.cjs.',
    source: h.source,
    first: h.first,
    stocks: h.years.map(y => y.stocks),
    bonds: h.years.map(y => y.bonds),
  };
}
// Words in a bank's description and the spending group they point to, in the order they are tried. A category
// not named here lands in "Fun and everything else". pay, transfer and debt are not spending.
const GROUP_OF = {
  spend_home: ['Rent or mortgage', 'Electric, gas, water', 'Renters or home insurance'],
  spend_food: ['Groceries', 'Dining out', 'Coffee and snacks', 'Work lunches'],
  spend_move: ['Transit', 'Rideshare', 'Gas or charging', 'Tolls and parking', 'Car maintenance, registration'],
  spend_bills: ['Internet', 'Phone', 'Streaming', 'Music', 'Apps and cloud', 'Memberships', 'News', 'Gym or fitness'],
};
function places(d) {
  // A word with a kind is not spending: 'pay' (a paycheck), 'transfer', or 'debt' (a card or loan payment).
  const KIND = { paycheck: 'pay', transfer: 'transfer', debt: 'debt' };
  const groupOf = w => (w.kind ? KIND[w.kind] : Object.keys(GROUP_OF).find(g => GROUP_OF[g].includes(w.category)));
  return {
    about: 'Words in a bank description and the spending group they point to. Written by tools/app_reference.cjs.',
    source: d.merchantWords.source,
    words: d.merchantWords.words.flatMap(w => (groupOf(w) ? w.words.map(x => [x, groupOf(w)]) : [])),
  };
}
module.exports = { build, next, history, places };
if (require.main === module) {
  const out = path.join(__dirname, '../app/js/math/core/ref.js');
  fs.writeFileSync(out, `${header}export const REF = ${JSON.stringify(build(src), null, 2)};\n`);
  console.log(`wrote ${path.relative(process.cwd(), out)} for ${src.year}`);
  const out2 = path.join(__dirname, '../app/js/math/core/ref2027.js');
  fs.writeFileSync(out2, `${header}export const NEXT = ${JSON.stringify(next(src), null, 2)};\n`);
  const past = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/history-returns.json'), 'utf8'));
  fs.writeFileSync(path.join(__dirname, '../app/data/history.json'), `${JSON.stringify(history(past))}\n`);
  fs.writeFileSync(path.join(__dirname, '../app/data/places.json'), `${JSON.stringify(places(src))}\n`);
}
