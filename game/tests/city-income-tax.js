/* ============================================================================
   SLAM the Game, test: tests/city-income-tax.js
   PURPOSE     Examine city income tax in the tax view (run SLAM-GAME-ALL-1, group 3): the copy of the
               web app's math is current, New York City's tax by hand and next to the web app's own
               function, the three filing statuses, the city picked with another state (it waits),
               another city on the player's own rate (and none guessed), what the take-home pay, the
               average rate, Show the math and the spreadsheet rows do with it, the find words and the
               row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes. js/math/income.js and data/reference-2026.json of the web app, to compare.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/citytax.js (made by tools/game_citytax_build.mjs),
               features/citytax.js, features/taxview.js, features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo9 = G.demo,
    ivy = Object.assign(newChar(), { name: "Ivy", led: true, placed: true, age: 31, ret: 62, take: 5000, spend: 4000 });
  G.demo = false;
  G.chars.push(ivy);
  G.active = G.chars.length - 1;
  const text = () =>
      ov()
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " "),
    set = (k, v) => X("kitset", String(v), "taxv|" + k, { t: typeof v === "number" ? "n" : "s" }),
    near = (a, b) => Math.abs(a - b) < 0.01,
    M = v => money(Math.round(v));

  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_citytax_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of the web app's city tax is current", cp.status === 0, cp.stdout + cp.stderr);
  const web = require(GAME_DIR + "../js/math/income.js"),
    ref = JSON.parse(require("fs").readFileSync(GAME_DIR + "../data/reference-2026.json", "utf8"));
  chk(
    "the game carries each city of the reference data, with its source, and no other",
    JSON.stringify(CT_REF.tax.local) === JSON.stringify(ref.tax.local) &&
      Object.keys(CT_REF.tax.local).join() === "NYC" &&
      CT_REF.tax.local.NYC.source.length > 20
  );

  X("taxv");
  set("gross", 80000);
  set("filing", "single");
  set("pre", 0);
  set("state", "NY");
  const T0 = taxvCalc(C());
  chk(
    "no city picked: no city tax, and the sheet asks",
    T0.cityTax === 0 &&
      T0.city.kind === "" &&
      /Does your city tax your pay\?/.test(text()) &&
      !/City tax in it/.test(text())
  );

  /* ---- New York City, by hand ---- */
  set("city", "NYC");
  const T1 = taxvCalc(C()),
    B = ref.tax.local.NYC.brackets.single,
    taxable = 80000 - ref.tax.state.NY.standardDeduction.single;
  let hand = 0;
  B.forEach((b, i) => {
    const top = i + 1 < B.length ? B[i + 1][0] : Infinity;
    if (taxable > b[0]) hand += (Math.min(taxable, top) - b[0]) * b[1];
  });
  const w1 = web.stateTax({ gross: 80000, pretax: 0, filingStatus: "Single", place: { state: "NY", nyc: true } }, ref);
  chk(
    "New York City at $80,000, single: the tax by hand on New York taxable income, and the web app's own number",
    near(T1.cityTax, hand) && near(T1.cityTax, w1.local) && T1.cityTax > 2000 && T1.cityTax < 3500,
    [T1.cityTax, hand, w1.local]
  );
  chk(
    "take-home pay falls by the city tax, and the average rate counts it",
    near(T0.net - T1.net, T1.cityTax) &&
      near(T1.avg, (T1.federal + T1.stateTax + T1.cityTax) / 80000) &&
      T1.avg > T0.avg
  );
  chk(
    "the screen says the city tax a year, and the tile names all three",
    text().includes("City tax in it: " + M(T1.cityTax) + " a year.") &&
      /federal, state and city, of all your pay/.test(text()),
    text().slice(0, 900)
  );
  chk(
    "Show the math: the city's line, and the source of its brackets word for word",
    text().includes(
      "less New York's standard deduction (" + M(ref.tax.state.NY.standardDeduction.single) + ") = " + M(taxable)
    ) &&
      text().includes(
        "City tax (New York City), each slice of that at the rate of the city's bracket: the first $12,000 at 3.078% = $369; $12,000 to $25,000 at 3.762% = $489"
      ) &&
      text().includes("Together " + M(T1.cityTax) + ".") &&
      text().includes("Federal tax, each slice of taxable income at the rate of its bracket: the first ") &&
      text().includes(ref.tax.local.NYC.source.replace(/\s+/g, " ")),
    text().slice(-1500)
  );
  const each = ["joint", "head"].map(f => {
    set("filing", f);
    const t = taxvCalc(C()),
      w = web.stateTax(
        {
          gross: 80000,
          pretax: 0,
          filingStatus: f === "joint" ? "Married jointly" : "Head of household",
          place: { state: "NY", nyc: true },
        },
        ref
      );
    return near(t.cityTax, w.local) && t.cityTax > 0;
  });
  chk(
    "married filing together and head of household: each on its own brackets, as in the web app",
    each.every(Boolean),
    each
  );
  set("filing", "single");
  set("pre", 500);
  const T2 = taxvCalc(C()),
    w2 = web.stateTax({ gross: 80000, pretax: 6000, filingStatus: "Single", place: { state: "NY", nyc: true } }, ref);
  chk("pre-tax contributions come off before the city tax", near(T2.cityTax, w2.local) && T2.cityTax < T1.cityTax);
  set("pre", 0);

  {
    /* the tester's major 17 of sitting 2: the slices on the screen add up to the city tax of the screen */
    const sl = ctSlices(ref.tax.local.NYC.brackets.single, taxable),
      sum = ref.tax.local.NYC.brackets.single.reduce(
        (a, b, i, B) => a + Math.max(0, Math.min(taxable, i + 1 < B.length ? B[i + 1][0] : Infinity) - b[0]) * b[1],
        0
      );
    chk(
      "the slices are the ones the amount reaches, and add to the city tax",
      sl.length >= 1 && Math.abs(sum - T1.cityTax) < 0.01,
      [sl, sum]
    );
    chk(
      "a slice of nothing is not listed",
      ctSlices(
        [
          [0, 0.1],
          [100, 0.2],
        ],
        50
      ).length === 1 && ctSlices([[0, 0.1]], 0).length === 0
    );
    /* the tester's major 15: the take-home pay of these numbers next to the plan's, when they are far apart */
    const take0 = C().take;
    C().take = Math.round((T1.net / 12) * 1.2);
    drawSheet();
    chk(
      "more than 5% apart: the tax view says both numbers",
      /data-fid="tx:gap"/.test(ov()) && text().includes("Your plan uses " + M(C().take) + " a month"),
      text().slice(0, 600)
    );
    C().take = Math.round(T1.net / 12);
    drawSheet();
    chk("the same number: no such line", !/data-fid="tx:gap"/.test(ov()));
    C().take = take0;
    drawSheet();
  }
  /* ---- the city with another state ---- */
  set("state", "NJ");
  const T3 = taxvCalc(C());
  chk(
    "New York City with another state: nothing is counted, and the sheet says what to pick",
    T3.cityTax === 0 &&
      T3.city.wait === "state" &&
      /New York City's tax is for people who live in the city\. Pick NY as your state above/.test(text()) &&
      /City tax: not counted yet, because New York City's tax is for people whose state is New York\./.test(text()),
    text().slice(0, 900)
  );

  /* ---- another city: the player's own rate ---- */
  set("city", "own");
  const T4 = taxvCalc(C());
  chk(
    "another city, no rate yet: none is guessed, and the sheet asks for the rate",
    T4.cityTax === 0 &&
      T4.city.wait === "rate" &&
      /Your city's rate on pay/.test(text()) &&
      /the game has no rate on file for your city, so it guesses none/i.test(text()) &&
      /City tax: tap your city's rate above/.test(text()),
    text().slice(0, 900)
  );
  set("cityRate", 2.5);
  const T5 = taxvCalc(C());
  chk(
    "your own rate of 2.5% on $80,000 of pay is $2,000",
    near(T5.cityTax, 2000) && near(T4.net - T5.net, 2000) && text().includes("City tax in it: $2,000 a year."),
    [T5.cityTax, text().slice(0, 600)]
  );
  chk(
    "Show the math says it is your own rate and the simple way",
    /City tax: your own rate, 2\.5%, × pay before taxes, \$80,000 = \$2,000\. The simple way/.test(text()),
    text().slice(-1200)
  );
  const book = taxvBook(C()).rows,
    rc = book.find(r => r.id === "tx_city"),
    rn = book.find(r => r.id === "tx_net");
  chk(
    "the spreadsheet rows: the city tax with its formula, and take-home pay less the city tax",
    rc &&
      near(rc.v, 2000) &&
      rc.f === "={tx_gross}*{tx_cityrate}" &&
      /-\{tx_city\}\)$/.test(rn.f) &&
      book.some(r => r.id === "tx_cityrate" && near(r.v, 0.025))
  );
  set("city", "");
  const T6 = taxvCalc(C());
  chk(
    "back to no city tax: the numbers are as before",
    T6.cityTax === 0 && taxvBook(C()).rows.find(r => r.id === "tx_city").v === 0 && !/City tax in it/.test(text())
  );
  chk(
    "no em dash, no verdict word, no broken number",
    !/\u2014|NaN|undefined|\bgood\b|\bbad\b|warning|danger/i.test(text()),
    text().match(/\u2014|NaN|undefined|\bgood\b|\bbad\b|warning|danger/i)
  );
  closeSheet();
  const found = q => menuFind(q, menuItems()).map(m => m[1]);
  chk(
    "Find a tool: city tax and nyc find the tax view",
    ["city tax", "nyc", "local tax"].every(q => found(q).includes("taxv")),
    ["city tax", "nyc"].map(q => found(q).join())
  );
  const row = WB.find(r => r[1] === "City income tax in the tax view");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    row && row[2] === "b" && row[3]() === true,
    row && row[2]
  );

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo9;
}
