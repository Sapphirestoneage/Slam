/* ============================================================================
   SLAM the Game: core/citytax.js
   PURPOSE     City income tax for the tax view: New York City's tax on New York taxable income, from the
               city's own brackets in the reference data.
   INPUT       Numbers: pay before taxes a year, pre-tax contributions a year, the filing status, the
               place ({ state, nyc }). CT_REF: the reference rows. It reads no profile.
   OUTPUT      CT_REF (tax.state.NY and tax.local, each with its source) and ctStateTax (stateTax of the
               web app: { state, local, marginal, taxable, applies, nyc }; the game uses local).
   DEPENDS ON  Nothing.
   RULES       GENERATED FILE. Do not edit it. The parts are cut, word for word, from js/math/taxcore.js
               (byBrackets, takenBack) and js/math/income.js (placeKey, stateTax) of the main SLAM app. To change a
               rule, change the source, then run: node tools/game_citytax_build.mjs. The tests fail when
               this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
/* From data/reference-2026.json: New York State's deduction and brackets, and each city on file with its source. */
const CT_REF = {"tax":{"state":{"NY":{"source":"New York State 2026 Form IT-201-I, the tax rate schedules for single, married filing jointly and head of household (https://www.tax.ny.gov/forms/current-forms/it/it201i.htm): starts, rates and the dollar amounts of each line, checked Dec 27 2026 (read through a web search, the site does not open from the build machine). The same as NY Tax Law 601(a), (b) and (c) for 2026. recapture: New York takes the gain from the lower rates back once New York adjusted gross income is over the first line, across the next stretch of income, and again above each higher bracket (Tax Law 601(d); the tax computation worksheets of the same form). Worked by takenBack in js/math/taxcore.js, which gives the form's own amounts: joint $333, then $807, $3,071 and $60,350; single $568, then $2,047 and $30,172; head of household $787, then $2,559 and $45,260. Income over $25,000,000 is taxed at the top rate in full by New York; here the top rate counts on taxable income over that line.","recapture":{"over":107650,"span":50000},"standardDeduction":{"single":8000,"joint":16050,"head":11200},"brackets":{"single":[[0,0.039],[8500,0.044],[11700,0.0515],[13900,0.054],[80650,0.059],[215400,0.0685],[1077550,0.0965],[5000000,0.103],[25000000,0.109]],"joint":[[0,0.039],[17150,0.044],[23600,0.0515],[27900,0.054],[161550,0.059],[323200,0.0685],[2155350,0.0965],[5000000,0.103],[25000000,0.109]],"head":[[0,0.039],[12800,0.044],[17650,0.0515],[20900,0.054],[107650,0.059],[269300,0.0685],[1616450,0.0965],[5000000,0.103],[25000000,0.109]]}}},"local":{"NYC":{"source":"New York State 2026 Form IT-201-I, the New York City tax rate schedule (https://www.tax.ny.gov/forms/current-forms/it/it201i.htm): starts, rates and the dollar amounts of each line for single, married filing jointly and head of household, checked Dec 27 2026 (read through a web search). NYC resident income tax, on New York taxable income. The city takes no lower rates back.","brackets":{"single":[[0,0.03078],[12000,0.03762],[25000,0.03819],[50000,0.03876]],"joint":[[0,0.03078],[21600,0.03762],[45000,0.03819],[90000,0.03876]],"head":[[0,0.03078],[14400,0.03762],[30000,0.03819],[60000,0.03876]]}}}}};
/* One global scope in the game: the short names of the source stay inside one function. */
const { stateTax: ctStateTax } = (() => {
// Tax on an amount by brackets: [[from, rate], ...]. Gives the tax and the rate on the last dollar.
const byBrackets = (taxable, brackets) => {
  let tax = 0, marginal = brackets[0][1];
  for (let i = 0; i < brackets.length; i++) {
    const [floor, rate] = brackets[i];
    const ceil = brackets[i + 1]?.[0] ?? Infinity;
    if (taxable > floor) { tax += (Math.min(taxable, ceil) - floor) * rate; marginal = rate; }
  }
  return { tax, marginal };
};
// What New York takes back of the lower rates at higher income (Tax Law 601(d); the tax computation worksheets of Form
// IT-201-I). Over rule.over of New York adjusted gross income (agi) the lower rates stop counting: across the next
// rule.span of income the taxable income moves to one flat rate, the rate of the bracket that line falls in. Each
// higher bracket the taxable income reaches then takes back its own step (its rate less the one before, times its
// start) across the first rule.span of income above that start. Below the line, or with no rule: nothing.
function takenBack(taxable, agi, brackets, rule) {
  if (!rule || agi <= rule.over) return 0;
  let back = 0;
  for (let i = 1; i < brackets.length; i++) {
    const [start, rate] = brackets[i], low = start <= rule.over;
    if (!low && taxable <= start) break;
    const share = Math.min(1, (agi - Math.max(start, rule.over)) / rule.span);
    back += Math.min(taxable, start) * (rate - brackets[i - 1][1]) * Math.max(0, share);
  }
  return back;
}
// State and city income tax (B5.1): NY brackets and NYC on NY taxable income. place = { state: 'NY', nyc: true }.
// Over $107,650 of income New York takes the gain from its lower rates back (BL.23, takenBack in taxcore.js). gross
// less pretax is New York adjusted gross income here: it starts from the federal one, so for self-employed pay the
// caller's pretax holds half of the self-employment tax too. marginal is the bracket's rate, without the take-back.
const placeKey = s => (s === 'Married jointly' || s === 'joint' ? 'joint' : s === 'Head of household' ? 'head' : 'single');
function stateTax({ gross, pretax = 0, filingStatus = 'Single', place = null }, ref) {
  const st = place?.state ? ref.tax.state?.[place.state] : null;
  if (!st || gross == null) return { state: 0, local: 0, marginal: 0, taxable: null, applies: false };
  const key = placeKey(filingStatus);
  const taxable = Math.max(0, gross - pretax - st.standardDeduction[key]);
  const s = byBrackets(taxable, st.brackets[key]), back = takenBack(taxable, gross - pretax, st.brackets[key], st.recapture);
  const city = place.nyc && ref.tax.local?.NYC ? byBrackets(taxable, ref.tax.local.NYC.brackets[key]) : { tax: 0, marginal: 0 };
  return { state: s.tax + back, takenBack: back, local: city.tax, marginal: s.marginal + city.marginal, taxable, applies: true, nyc: !!place.nyc };
}
return { stateTax };
})();
