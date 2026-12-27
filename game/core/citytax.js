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
               (byBrackets) and js/math/income.js (placeKey, stateTax) of the main SLAM app. To change a
               rule, change the source, then run: node tools/game_citytax_build.mjs. The tests fail when
               this copy is stale. Prettier does not format this file (.prettierignore).
   ========================================================================= */
/* From data/reference-2026.json: New York State's deduction and brackets, and each city on file with its source. */
const CT_REF = {"tax":{"state":{"NY":{"source":"NY 2026 single brackets match NY Tax Law 601(c)(1)(vii) (checked Nov 3 2026). Joint and head of household thresholds match several tax sites (checked Nov 4 2026) and use the same rates as single; not yet checked against the law itself. The recapture over about $107k AGI and the 2027 to 2032 schedule are not modeled (LATER).","standardDeduction":{"single":8000,"joint":16050,"head":11200},"brackets":{"single":[[0,0.039],[8500,0.044],[11700,0.0515],[13900,0.054],[80650,0.059],[215400,0.0685],[1077550,0.0965],[5000000,0.103],[25000000,0.109]],"joint":[[0,0.039],[17150,0.044],[23600,0.0515],[27900,0.054],[161550,0.059],[323200,0.0685],[2155350,0.0965],[5000000,0.103],[25000000,0.109]],"head":[[0,0.039],[12800,0.044],[17650,0.0515],[20900,0.054],[107650,0.059],[269300,0.0685],[1616450,0.0965],[5000000,0.103],[25000000,0.109]]}}},"local":{"NYC":{"source":"NYC resident income tax, on NY taxable income. Rates and the single and joint cutoffs match several tax sites (checked Nov 4 2026); not yet checked against NYC Finance or the law itself.","brackets":{"single":[[0,0.03078],[12000,0.03762],[25000,0.03819],[50000,0.03876]],"joint":[[0,0.03078],[21600,0.03762],[45000,0.03819],[90000,0.03876]],"head":[[0,0.03078],[14400,0.03762],[30000,0.03819],[60000,0.03876]]}}}}};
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
// State and city income tax (B5.1): NY brackets and NYC on NY taxable income. place = { state: 'NY', nyc: true }.
const placeKey = s => (s === 'Married jointly' || s === 'joint' ? 'joint' : s === 'Head of household' ? 'head' : 'single');
function stateTax({ gross, pretax = 0, filingStatus = 'Single', place = null }, ref) {
  const st = place?.state ? ref.tax.state?.[place.state] : null;
  if (!st || gross == null) return { state: 0, local: 0, marginal: 0, taxable: null, applies: false };
  const key = placeKey(filingStatus);
  const taxable = Math.max(0, gross - pretax - st.standardDeduction[key]);
  const s = byBrackets(taxable, st.brackets[key]);
  const city = place.nyc && ref.tax.local?.NYC ? byBrackets(taxable, ref.tax.local.NYC.brackets[key]) : { tax: 0, marginal: 0 };
  return { state: s.tax, local: city.tax, marginal: s.marginal + city.marginal, taxable, applies: true, nyc: !!place.nyc };
}
return { stateTax };
})();
