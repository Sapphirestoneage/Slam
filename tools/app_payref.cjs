// SPDX-License-Identifier: AGPL-3.0-only
// Writes app/js/math/core/payref.js from app/data/payroll-2026.json: the paycheck and tax-view rules, without their
// source lines (those stay in the data file, and docs/REVIEW-PACK.md lists them). One source of truth: change the
// number in the data file, with its source and date, then run `node tools/app_payref.cjs`.
// app/test/paycheck.test.js fails when the two differ.
const fs = require('fs');
const path = require('path');
const src = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/data/payroll-2026.json'), 'utf8'));

// Drop the words meant for people (about, source, date, rule, checked): the math needs the numbers only.
const WORDS = ['about', 'source', 'date', 'rule', 'checked', 'extraMedicareSource'];
function build(d) {
  if (Array.isArray(d)) return d.map(build);
  if (d && typeof d === 'object')
    return Object.fromEntries(
      Object.entries(d)
        .filter(([k]) => !WORDS.includes(k))
        .map(([k, v]) => [k, build(v)])
    );
  return d;
}
module.exports = { build };
if (require.main === module) {
  const out = path.join(__dirname, '../app/js/math/core/payref.js');
  const header = `// SPDX-License-Identifier: AGPL-3.0-only
// Written by tools/app_payref.cjs from app/data/payroll-2026.json. Do not edit by hand: change the number there
// (with its source and date) and run the tool. The sources for every number are in that file.
`;
  fs.writeFileSync(out, `${header}export const PAY = ${JSON.stringify(build(src), null, 2)};\n`);
  console.log(`wrote ${path.relative(process.cwd(), out)} for ${src.year}`);
}
