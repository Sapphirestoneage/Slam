/* ============================================================================
   SLAM the Game, test: tests/tax-on-gains-and-social-security.js
   PURPOSE     Examine the tax on the way out with its three parts (What it could be, way 3): traditional money, the
               gains in what is sold from a taxable account, and the part of Social Security that is taxed. The copy of
               the web app's rule is current; two years and one number worked out by hand; the retirement engine's own
               year (which counts Social Security and gains by itself) says the same; a player with neither keeps the
               number of before; the parts add up; the one tap for the gains has one home; the words.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Invented players.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/outtax.js, core/paylayers.js, features/couldbe.js (cbTaxYear, cbParams,
               cbLayerInfo), features/cbtax.js, features/takeout.js (tkoGain).
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    auto0 = CB_AUTO.on,
    row = (k, amt, o) => Object.assign({ k, amt, s: true }, o),
    near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 0.01 : tol),
    plain = h =>
      String(h)
        .replace(/<svg[\s\S]*?<\/svg>/g, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " "),
    make = o => {
      const c = Object.assign(newChar(), { led: true, placed: true }, o);
      syncAll(c);
      G.chars.push(c);
      G.active = G.chars.length - 1;
      D = derive(c);
      return c;
    },
    single = { filing: "single", state: "" };
  G.demo = false;
  CB_AUTO.on = false;
  ERRLOG.length = 0;

  const r = require("child_process").spawnSync(process.execPath, [
    GAME_DIR + "../tools/game_outtax_build.mjs",
    "--check",
  ]);
  chk("core/outtax.js is a current copy of js/math/lifetime.js", r.status === 0, String(r.stdout));

  /* ---- A YEAR BY HAND, a single person at 67, the tables of 2026: 30,000 from a traditional account, 24,000 of Social
     Security, 5,000 of gains. 30,000 + 5,000 + 12,000 = 47,000. 85% of the 13,000 over 34,000 is 11,050, and 4,500 more:
     15,550 of the benefit is taxed. 45,550 less 16,100 and 2,050 is 27,400: 1,240 + 12% of 15,000 = 3,040. The gains end
     at 32,400, under 49,450: no tax on them. With no Social Security: 10% of 11,850 = 1,185. ---- */
  const y67 = cbTaxYear(30000, { ss: 24000, gains: 5000, age: 67 }, single);
  chk(
    "the year at 67 by hand: $15,550 of the benefit is taxed, and the year owes $3,040",
    near(y67.ssTaxed, 15550) && near(y67.tax, 3040) && y67.onGains === 0,
    JSON.stringify(y67)
  );
  chk("the same year with no Social Security owes $1,185", near(cbTaxYear(30000, { age: 67 }, single).tax, 1185));
  /* at 60: 60,000 and 20,000 of gains: 1,240 + 12% of 31,500 = 5,020, and 15% of the 14,450 over 49,450 = 2,167.50 */
  chk(
    "a year over the 0% line by hand: $5,020 on income and $2,167.50 on gains",
    near(cbTaxYear(60000, { gains: 20000, age: 60 }, single).tax, 7187.5)
  );
  chk(
    "from 65 the deduction is $2,050 larger, one person's part",
    OT_REF.older.single === 2050 &&
      cbOlder(64, single) === 0 &&
      cbOlder(65, single) === 2050 &&
      cbOlder(70, { filing: "joint" }) === 1650
  );

  /* the retirement engine counts Social Security and gains in a year of its own (computeFederalTax). In a year with no
     deduction from 65 (it adds the one that ends in 2028 too) the two ways are the same to the dollar. */
  const FS = { single: "single", joint: "married_filing_jointly", head: "head_of_household" },
    off = [];
  let n = 0;
  ["single", "joint", "head"].forEach(filing =>
    [0, 9000, 26000, 61000, 140000].forEach(w =>
      [0, 18000, 36000].forEach(ss =>
        [0, 7000, 80000].forEach(gains => {
          const E = RetireEngine.computeFederalTax({
              ordinaryIncome: w,
              longTermCapGains: gains,
              ssIncome: ss,
              filingStatus: FS[filing],
              selfAge: 60,
              spouseAge: null,
              year: RetireEngine.data.TAX_BASE_YEAR,
              cumulativeInflation: 1,
              stateOfResidence: "",
            }),
            mine = cbTaxYear(w, { ss, gains, age: 60 }, { filing, state: "" });
          n++;
          if (!near(E.federalTax - E.niit, mine.tax, 1) || !near(E.taxableSSIncome, mine.ssTaxed, 1))
            off.push([filing, w, ss, gains, E.federalTax - E.niit, mine.tax]);
        })
      )
    )
  );
  chk(
    "in 135 years of three filing statuses the retirement engine's own year says the same",
    n === 135 && !off.length,
    JSON.stringify(off.slice(0, 3))
  );

  /* ---- ONE NUMBER BY HAND: 48,000 a year of spending, 24,000 of Social Security from today, all traditional, 67.
     A year takes out 24,000 and its tax t. Half of the benefit makes 36,000 + t, so 6,200 + 0.85 t of it is taxed.
     30,200 + 1.85 t less 18,150 is 12,050 + 1.85 t: t = 1,240 + 12% of (1.85 t - 350), so t = 1,198 / 0.778 = 1,539.85.
     25,539.85 a year for good, divided by 4%: 638,496. With no tax on the benefit: t = 650 and 616,250. ---- */
  const T = o =>
    lyTarget(
      Object.assign(
        {
          age: 67,
          spend: 48000,
          needsShare: 0.7,
          workPay: 0,
          save: 0,
          bal: { tax: 0, pre: 600000, roth: 0, hsa: 0 },
          basis: 0,
          saveTo: { pre: 1 },
          grow: 0.07,
          take: 0.04,
          ss: { year: 24000, age: 67 },
          other: [],
          health: null,
          tax: (w, y) => cbTaxYear(w, y, single).tax,
        },
        o
      ),
      67
    );
  chk("the number by hand with the tax on Social Security: $638,496", near(T(), 638496, 2), T());
  chk(
    "the same with Social Security left out of the tax: $616,250",
    near(T({ tax: (w, y) => cbTaxYear(w, { age: y.age }, single).tax }), 616250, 2)
  );

  /* ---- A PLAYER WITH NEITHER: only traditional money, Social Security not counted, under 65 today ---- */
  const c = make({
    name: "Noor",
    age: 45,
    ret: 62,
    take: 6500,
    spends: [row("Home", 1900), row("Food", 700), row("Fun and everything else", 1400)],
    cashes: [row("Savings", 15000)],
    invs: [row("Retirement plan at work", 260000, { tx: "pre" }), row("Roth IRA", 60000, { tx: "roth" })],
    debts: [],
    x: { taxv: { filing: { v: "single", cf: 3 } } },
  });
  cbOpen("taxplan");
  chk(
    "with no taxable account the way asks nothing about gains",
    !/How much of your taxable account is growth/.test(ov()) && /Two taps: how you file, and your state/.test(ov())
  );
  chk("and nothing is taken as a gain", cbTaxYears(c, null).gains.years === 0 && cbTaxYears(c, null).parts.gains === 0);
  let P = cbTaxPlan(c),
    Y = cbTaxYears(c, P.best ? P.best.fill : null);
  chk(
    "the parts of the tax add up to the tax of all the years",
    near(Y.parts.trad + Y.parts.early + Y.parts.gains + Y.parts.ss, Y.taxTotal, 1) && Y.taxTotal > 0,
    JSON.stringify([Y.parts, Y.taxTotal])
  );
  chk(
    "the chart shows Social Security from 67, so some of the tax is on it, and the screen says how much counts as income",
    Y.ss.from === 67 &&
      Y.parts.ss > 0 &&
      Y.ss.share > 0 &&
      Y.ss.share <= 0.85 &&
      new RegExp("about " + Math.round(Y.ss.share * 100) + " cents of each dollar count as income").test(plain(ov())),
    JSON.stringify(Y.ss)
  );

  /* ---- COUNTING SOCIAL SECURITY AND THE TAX: the tax on the benefit is in the number. Vera is 62, all traditional ---- */
  const v = make({
      name: "Vera",
      age: 62,
      ret: 66,
      take: 8500,
      spends: [row("Home", 3000), row("Food", 1000), row("Fun and everything else", 2200)],
      cashes: [row("Savings", 30000)],
      invs: [row("Retirement plan at work", 900000, { tx: "pre" })],
      debts: [],
      x: { taxv: { filing: { v: "single", cf: 3 } } },
    }),
    ssYear = cbParams(v).ss.year;
  cbCount("ss", {});
  const free = cbNumbers(v).could;
  cbCount("wtax", {});
  const both = cbNumbers(v).could,
    p = cbParams(v),
    left = lyNumbers(
      Object.assign({}, p, { tax: (w, y) => cbTaxYear(w, { age: y.age }, single).tax }),
      cbCounted(v)
    ).could;
  chk(
    "with Social Security counted, its tax makes the number higher, and never the age sooner",
    ssYear > 0 && both.target > left.target && left.target > free.target && both.age >= left.age,
    [free.target, left.target, both.target]
  );
  chk(
    "and the number stays under the one with no Social Security at all",
    both.target < lyNumbers(p, { wtax: {} }).could.target
  );
  chk("the top of the screen says which cost is in the number", cbNumbers(v).raisedBy.join() === "wtax");
  G.active = G.chars.indexOf(c);
  D = derive(c);

  /* ---- A TAXABLE ACCOUNT: one tap, one home ---- */
  c.invs.push(row("Brokerage", 120000, { tx: "tax" }));
  syncAll(c);
  D = derive(c);
  cbOpen("taxplan");
  let h = plain(ov());
  chk(
    "with a taxable account there is a third tap, with where to look and the guess it stands on",
    /Three taps: how you file, your state, and your gains/.test(h) &&
      /How much of your taxable account is growth\?/.test(h) &&
      /Your broker shows it as the gain or loss of the account/.test(h) &&
      /about 40 cents of each dollar is growth: SLAM's own guess/.test(h),
    h.slice(0, 1500)
  );
  chk(
    "until the tap, what was paid is the game's own guess: 60%",
    near(cbParams(c).basis, 72000) && !tkoGain(c).given && near(tkoInputs(c).piles.taxBasis, 72000)
  );
  const guess = cbTaxYears(c, null).parts.gains;
  X("kitset", "0.75", "tko|gain", { t: "n" });
  chk(
    "the tap goes to one place, and Take money out reads it too",
    c.x.tko.gain.v === 0.75 && near(cbParams(c).basis, 30000) && near(tkoInputs(c).piles.taxBasis, 30000)
  );
  chk("more growth is never less tax on gains", cbTaxYears(c, null).parts.gains >= guess);
  Y = cbTaxYears(c, null);
  chk(
    "the years with a gain: from the first year after work, while the account lasts",
    Y.gains.years > 0 && Y.gains.from === Y.stop && Y.rows.filter(x => x.gain > 0.5).every(x => x.gain < x.tax)
  );
  h = plain(ov());
  chk(
    "the screen names the parts",
    /all the years after work: about \$/.test(h) && (Y.parts.gains < 0.5 || /on gains you sell/.test(h)),
    h.match(/all the years after work[^.]*\./)
  );
  chk(
    "Show the math has the three rules",
    /Gains: only the growth in what you sell is taxed\. Today 75% of your taxable account counts as growth \(your answer\)/.test(
      h
    ) &&
      /none of it is taxed while half of it plus your other income is under \$25,000/.test(h) &&
      /From 65 the standard deduction is \$2,050 larger/.test(h)
  );
  chk(
    "what is left out is said: dividends, required withdrawals, the deduction that ends in 2028, the 3.8% tax",
    /Not counted: the tax on dividends and interest each year/.test(h) &&
      /ends after 2028/.test(h) &&
      /3\.8% tax/.test(h)
  );
  chk("the screen is clean", clean(ov()) && !/\u2014/.test(ov()), junk(ov()));

  /* ---- THE LAYER of the chart, a pension, a married player ---- */
  const L = cbLayerInfo(c, "wtax");
  chk(
    "the layer is named for all three parts",
    L.name === "Tax on the way out" &&
      /gains you sell/.test(L.covers) &&
      /Social Security/.test(L.covers) &&
      L.math.some(x => /Social Security: none of it is taxed/.test(x)) &&
      !/No tax on Social Security/.test(L.math.join(" "))
  );
  chk(
    "a pension takes its place in the year's income, and its own tax is not counted again",
    near(cbTaxYear(0, { ss: 20000, other: 20000, age: 67 }, single).tax, 250) &&
      cbTaxYear(0, { other: 20000, age: 67 }, single).tax === 0
  );
  c.x.taxv.filing = { v: "joint", cf: 3 };
  chk(
    "married, filing together: the lines are $32,000 and $44,000",
    cbTaxRules(c).some(x => /under \$32,000\. Over that/.test(x) && /past \$44,000/.test(x))
  );
  chk(
    "two people with the same income pay no more than one",
    cbTaxYear(30000, { ss: 24000, age: 67 }, { filing: "joint", state: "" }).tax <=
      cbTaxYear(30000, { ss: 24000, age: 67 }, single).tax
  );

  /* ---- ONE NUMBER EVERYWHERE: the tax plan with Social Security holds the fill line with the taxed part inside ---- */
  c.x.taxv.filing = { v: "single", cf: 3 };
  P = cbTaxPlan(c);
  if (P.best) {
    const Z = cbTaxYears(c, P.best.fill);
    chk(
      "with the plan, traditional money and the taxed part of Social Security stay under the fill line together",
      Z.rows.filter(x => x.tax > 1 && x.gap === 0).every(x => x.ord + x.ssTaxed <= P.best.fill + 1),
      JSON.stringify(Z.rows.find(x => x.tax > 1 && x.ord + x.ssTaxed > P.best.fill + 1))
    );
  } else chk("with the plan, the reason is said", !!cbTaxWhy(P));
  chk("no error went to the log", !ERRLOG.length, ERRLOG[0]);

  closeSheet();
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  CB_AUTO.on = auto0;
  D = derive(C());
}
