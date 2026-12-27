/* ============================================================================
   SLAM the Game: features/citytax.js
   PURPOSE     City income tax in the tax view (batch SLAM-GAME-ALL-1, group 3). New York City's tax
               comes from the city's own brackets in the reference data. Any other city is the
               player's own rate: the game guesses no city's rate.
   INPUT       The answers of the tax view (c.x.taxv): city ("", "NYC" or "own") and cityRate (the
               player's own rate, in %). From taxvCalc: pay before taxes, pre-tax contributions, the
               filing status and the state.
   OUTPUT      Math glue: ctInputs, ctCalc (a part of taxvCalc in taxview.js). Views: ctAsk, ctLine and
               ctMath (parts of taxvSheet), ctBookRows (a part of taxvBook).
   DEPENDS ON  core/citytax.js (ctStateTax and CT_REF, made by tools/game_citytax_build.mjs),
               features/kit.js, screens/ui.js.
   RULES       New York City's tax is worked out by the web app's own function on New York taxable
               income, and only when the state is New York. The reference row says how far its source
               was checked, and Show the math repeats it word for word. Another city: the rate the
               player gives, times pay before taxes, and the screen says that this is the simple way
               (most city wage taxes are on pay, with no deduction). No rate is guessed.
   STORED      c.x.taxv.city = { v, cf }, c.x.taxv.cityRate = { v, cf }.
   ========================================================================= */
const CT_CITIES = [
  ["", "No city tax"],
  ["NYC", "New York City"],
  ["own", "Another city"],
];
const CT_RATES = [0.5, 1, 1.5, 2, 2.5, 3, 3.75];
function ctInputs(c) {
  return { city: kitValue(c, "taxv", "city", ""), rate: kitValue(c, "taxv", "cityRate", null) };
}
/* Part of taxvCalc() in taxview.js. x: { gross, pre (a year), filing, state }. */
function ctCalc(c, x) {
  const I = ctInputs(c),
    kind = I.city.v || "";
  if (kind === "NYC") {
    if (x.state !== "NY") return { kind, tax: 0, wait: "state", I };
    const r = ctStateTax(
      {
        gross: x.gross,
        pretax: x.pre,
        filingStatus: x.filing === "head" ? "Head of household" : x.filing,
        place: { state: "NY", nyc: true },
      },
      CT_REF
    );
    return { kind, tax: r.local, taxable: r.taxable, I };
  }
  if (kind === "own") {
    if (I.rate.v == null) return { kind, tax: 0, wait: "rate", I };
    return { kind, tax: (x.gross * I.rate.v) / 100, rate: I.rate.v, I };
  }
  return { kind: "", tax: 0, I };
}
/* Part of taxvSheet() in taxview.js: the question, under the state. */
function ctAsk(c, T) {
  const K = T.city;
  let h = kitAsk(c, "taxv", "city", "Does your city tax your pay?", CT_CITIES, K.I.city.v, {
    help: "Most cities do not. New York City does, and so do some cities in Ohio, Pennsylvania, Michigan and a few other states.",
  });
  if (K.kind === "own")
    h += kitAsk(
      c,
      "taxv",
      "cityRate",
      "Your city's rate on pay",
      CT_RATES.map(v => [v, v + "%"]),
      K.I.rate.v == null ? "" : K.I.rate.v,
      {
        help: "From your pay stub or your city's tax page. The game has no rate on file for your city, so it guesses none.",
      }
    );
  if (K.wait === "state")
    h += `<div class="tile small" data-fid="ct:wait">New York City's tax is for people who live in the city. Pick NY as your state above, and it is counted.</div>`;
  return h;
}
/* Part of taxvSheet(): one line in the take-home tile. */
function ctLine(T) {
  const K = T.city;
  if (!K.kind) return "";
  if (K.wait === "rate") return " City tax: tap your city's rate above, and it is counted.";
  if (K.wait === "state")
    return " City tax: not counted yet, because New York City's tax is for people whose state is New York.";
  return " City tax in it: " + money(Math.round(K.tax)) + " a year.";
}
/* The slices of a bracket table that an amount reaches, as words: "the first $12,000 at 3.078% = $369". The
   rates and the cutoffs are read from the table, so the screen can be redone on a calculator. B: [[start, rate]]. */
function ctSlices(B, taxable) {
  const out = [];
  B.forEach((b, i) => {
    if (taxable <= b[0]) return;
    const end = i + 1 < B.length ? Math.min(taxable, B[i + 1][0]) : taxable,
      part = end - b[0];
    out.push(
      (i === 0 ? "the first " + money(Math.round(part)) : money(b[0]) + " to " + money(Math.round(end))) +
        " at " +
        Math.round(b[1] * 100000) / 1000 +
        "% = " +
        money(Math.round(part * b[1]))
    );
  });
  return out;
}
/* Part of taxvSheet(): the lines of Show the math. */
function ctMath(T) {
  const K = T.city;
  if (K.kind === "NYC" && !K.wait) {
    const key = T.filing === "joint" ? "joint" : T.filing === "head" ? "head" : "single",
      NY = CT_REF.tax.state.NY;
    return [
      "New York taxable income: pay before taxes, less pre-tax money, less New York's standard deduction (" +
        money(NY.standardDeduction[key]) +
        ") = " +
        money(Math.round(K.taxable)) +
        ".",
      "City tax (New York City), each slice of that at the rate of the city's bracket: " +
        ctSlices(CT_REF.tax.local.NYC.brackets[key], K.taxable).join("; ") +
        ". Together " +
        money(Math.round(K.tax)) +
        ".",
      "Source of the city's brackets: " + CT_REF.tax.local.NYC.source,
    ];
  }
  if (K.kind === "own" && !K.wait)
    return [
      "City tax: your own rate, " +
        K.rate +
        "%, × pay before taxes, " +
        money(T.gross) +
        " = " +
        money(Math.round(K.tax)) +
        ". The simple way: most city wage taxes are on pay, with no deduction. Your city's own form is the last word.",
    ];
  return [];
}
/* Part of taxvBook() in taxview.js: the row of the city tax. */
function ctBookRows(T) {
  const K = T.city;
  if (!K.kind || K.wait) return [{ id: "tx_city", label: "City income tax", v: 0, note: "None counted" }];
  return K.kind === "own"
    ? [
        { id: "tx_cityrate", label: "City rate on pay (yours)", v: K.rate / 100, note: "Your answer" },
        { id: "tx_city", label: "City income tax", v: K.tax, f: "={tx_gross}*{tx_cityrate}" },
      ]
    : [
        {
          id: "tx_city",
          label: "City income tax (New York City)",
          v: K.tax,
          note: "The city's brackets on New York taxable income, from the reference data",
        },
      ];
}
MENU_WORDS.taxv =
  (MENU_WORDS.taxv ? MENU_WORDS.taxv + " " : "") + "city tax nyc new york city local tax wage tax pension";
