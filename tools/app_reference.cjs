// SPDX-License-Identifier: AGPL-3.0-only
// Writes app/js/math/ref.js from data/reference-2026.json: the tax tables, limits and Social Security numbers the
// app's math needs, and nothing else. Also writes app/data/history.json from data/history-returns.json: each year's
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
      seniorExtra: pick(t.seniorExtra, ['single', 'married', 'age']),
      seniorBonus: pick(t.seniorBonus, ['amount', 'phaseOutSingle', 'phaseOutJoint', 'phaseOutRate', 'through']),
      saver: pick(t.saversCredit, ['maxContribution', 'rates', 'joint', 'head', 'single']),
      care: (({ source, ...rest }) => rest)(t.careCredit),
      giving: { noItemize: t.charity.nonItemizer, floor: t.charity.floor },
      loanInterest: pick(d.studentLoans.interestDeduction, ['max', 'singleFrom', 'singleTo', 'jointFrom', 'jointTo']),
      // Earned income credit rows: [children, pay where it tops out, the most, fade starts (single, joint), ends].
      eitc: pick(d.cliff.eitc, ['rows', 'childlessAgeMin', 'childlessAgeMax', 'nyShare']),
      gains: pick(t.capitalGains, ['zeroTo', 'fifteenTo']),
      NY: pick(t.state.NY, ['standardDeduction', 'brackets']),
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
    typicalPay: { weekly: d.typicalPay.weekly },
    typicalInvested: { byAge: d.typicalInvested.byAge },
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
    },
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
// The reference numbers as a table: a group that fits on one line of 120 characters is written on one line (a
// bracket table reads as rows), and a bigger one gets a line for each of its parts. The formatter leaves the file
// as written (app/.prettierignore).
const name = k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));
const flat = v =>
  Array.isArray(v)
    ? `[${v.map(flat).join(', ')}]`
    : v && typeof v === 'object'
      ? `{ ${Object.entries(v).map(([k, x]) => `${name(k)}: ${flat(x)}`).join(', ')} }`
      : JSON.stringify(v);
function table(v, pad = '', lead = 19) {
  const one = flat(v);
  if (pad.length + lead + one.length <= 119 || !v || typeof v !== 'object') return one;
  const deep = `${pad}  `,
    parts = Array.isArray(v)
      ? v.map(x => table(x, deep, 0))
      : Object.entries(v).map(([k, x]) => `${name(k)}: ${table(x, deep, name(k).length + 2)}`);
  // Short parts share a line, as many as fit; a part that spans lines keeps its own.
  const rows = [];
  for (const x of parts) {
    const last = rows.at(-1);
    if (last != null && !x.includes('\n') && !last.includes('\n') && deep.length + last.length + x.length + 3 <= 119)
      rows[rows.length - 1] = `${last}, ${x}`;
    else rows.push(x);
  }
  const [open, close] = Array.isArray(v) ? '[]' : '{}';
  return `${open}\n${rows.map(x => `${deep}${x},`).join('\n')}\n${pad}${close}`;
}
module.exports = { build, history, places };
if (require.main === module) {
  const out = path.join(__dirname, '../app/js/math/ref.js');
  fs.writeFileSync(out, `${header}export const REF = ${table(build(src))};\n`);
  console.log(`wrote ${path.relative(process.cwd(), out)} for ${src.year}`);
  const past = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/history-returns.json'), 'utf8'));
  fs.writeFileSync(path.join(__dirname, '../app/data/history.json'), `${JSON.stringify(history(past))}\n`);
  fs.writeFileSync(path.join(__dirname, '../app/data/places.json'), `${JSON.stringify(places(src))}\n`);
}
