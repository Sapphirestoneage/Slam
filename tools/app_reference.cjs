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
      ...pick(t, ['additionalMedicareRate', 'additionalMedicareOver', 'selfEmployedBase']),
      gains: pick(t.capitalGains, ['zeroTo', 'fifteenTo']),
      NY: pick(t.state.NY, ['standardDeduction', 'brackets']),
      NYC: { brackets: t.local.NYC.brackets },
    },
    limits: {
      k401: pick(d.limits['401k'], ['base', 'catchUp50', 'catchUp60to63']),
      ira: pick(d.limits.ira, ['base', 'catchUp50']),
      hsa: pick(d.limits.hsa, ['self', 'family', 'catchUp55']),
      rothIncome: pick(d.limits.rothIncome, ['single', 'joint']),
    },
    socialSecurity: {
      ...pick(ss, ['bendPoint1', 'bendPoint2', 'piaRate1', 'piaRate2', 'piaRate3', 'awi2024', 'computationYears']),
      ...pick(ss, ['careerStartAge', 'earliestAge', 'latestAge', 'earlyFirst36', 'earlyBeyond', 'delayedPerYear', 'fra']),
      trustFund: pick(ss.trustFund, ['year', 'payable']),
    },
    // A month of the benchmark health plan at age 40, before any help with the price (the marketplace's plan year).
    health: { us: d.cliff.aca.benchmarkUs, NY: d.cliff.aca.benchmark40.NY, planYear: d.cliff.aca.planYear },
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
module.exports = { build, history };
if (require.main === module) {
  const out = path.join(__dirname, '../app/js/math/ref.js');
  fs.writeFileSync(out, `${header}export const REF = ${JSON.stringify(build(src), null, 2)};\n`);
  console.log(`wrote ${path.relative(process.cwd(), out)} for ${src.year}`);
  const past = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/history-returns.json'), 'utf8'));
  fs.writeFileSync(path.join(__dirname, '../app/data/history.json'), `${JSON.stringify(history(past))}\n`);
}
