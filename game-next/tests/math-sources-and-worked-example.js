/* ============================================================================
   SLAM the Game: tests/math-sources-and-worked-example.js
   PURPOSE     Two proofs that a reviewer can read in one sitting (game/MATH-GAME.md explains each line):
               1. Each constant of core/engine.js that comes from a law or a published table is the same number
                  as the sourced row in data/reference-2026.json (each row there names its source and date).
               2. One made-up player, worked out by hand with the textbook formulas, gives the same numbers as
                  derive(). The arithmetic is in the comments, so it can be redone on a calculator.
   INPUT       core/engine.js (R, SWR, ROTH, SS_B1, SS_B2, SS_MAX, newChar, derive, fiNeed, passives, ssEst,
               yearsToFi), data/limits2026.js (LIMITS_2026), data/reference-2026.json.
   OUTPUT      Checks only.
   ========================================================================= */
{
  const fs = require("fs"),
    REF = JSON.parse(fs.readFileSync(GAME_DIR + "../data/reference-2026.json", "utf8")),
    SS = REF.socialSecurity;
  const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 0.01 : tol);

  /* ---------- 1. constants against their sources ---------- */
  chk("R (growth after inflation) is the default of the sourced presets, 7%", R === REF.presets.realReturn.default);
  chk("SWR (withdrawal rate) is the default of the sourced presets, 4%", SWR === REF.presets.withdrawalRate.default);
  chk("ROTH ($7,500) is the 2026 IRA limit (IRS Notice 2025-67)", ROTH === REF.limits.ira.base);
  chk("ROTH is the same as the game's own limits table", ROTH === LIMITS_2026.ira);
  chk("SS_B1 is the first 2026 bend point (SSA)", SS_B1 === SS.bendPoint1);
  chk("SS_B2 is the second 2026 bend point (SSA)", SS_B2 === SS.bendPoint2);
  chk("SS_MAX x 12 is the 2026 Social Security wage base", SS_MAX * 12 === REF.tax.socialSecurityWageBase);
  {
    /* The PIA formula rates and the 35 years that start at 22, read back from ssEst itself:
       an AIME inside the first band pays 90% of it. take / 0.8 = AIME when all 35 years count (stop at 57). */
    const a = ssEst(800, 22 + SS.computationYears); // AIME = 800 / 0.8 = 1,000, under the first bend point
    chk("ssEst pays 90% below the first bend point, over 35 years from age 22", a === Math.round(SS.piaRate1 * 1000));
    const b = ssEst(8000, 57); // AIME 10,000: 0.9 x 1,286 + 0.32 x (7,749 - 1,286) + 0.15 x (10,000 - 7,749)
    chk(
      "ssEst uses the 32% and 15% rates above the bend points",
      b === Math.round(SS.piaRate1 * 1286 + SS.piaRate2 * (7749 - 1286) + SS.piaRate3 * (10000 - 7749))
    );
  }

  /* ---------- 2. the worked example ----------
     Age 30, stops by 60, take-home $5,000 a month, spending $3,500 a month, $40,000 invested, 3 months of spending
     in cash, no debt. Social Security counted at 75% (the game's default share). */
  const c = newChar({ age: 30, ret: 60, take: 5000, spend: 3500, inv: 40000, debt: 0, months: 3, high: "no" }),
    d = derive(c),
    p = passives(c);

  // Cash = 3 months x $3,500 = $10,500. Net worth = 10,500 + 40,000 - 0 = $50,500.
  chk("worked: cash is months x spending", d.cash === 10500);
  chk("worked: net worth is own minus owe", d.nw === 50500);
  // Saved a year = (5,000 - 3,500) x 12 = $18,000. Savings rate = 1,500 / 5,000 = 30%.
  chk("worked: saved a year", d.save === 18000);
  chk("worked: savings rate", near(d.rate, 0.3, 1e-12));
  // FI number with no Social Security = 3,500 x 12 / 0.04 = $1,050,000.
  chk("worked: FI number before what pays you anyway (25 x a year of spending)", d.fiBase === 1050000);

  // Social Security: ssEst(5,000, stop at 60). Years worked = 60 - 22 = 38, capped at 35.
  // AIME = 5,000 / 0.8 = 6,250 (take-home taken back to gross at 80%). PIA = 0.9 x 1,286 + 0.32 x (6,250 - 1,286)
  //      = 1,157.40 + 1,588.48 = 2,745.88, rounded $2,746 a month at 67. Counted at 75%: $2,059.50.
  chk("worked: Social Security at 67, full", p.full === 2746);
  chk("worked: Social Security counted (75%)", near(p.ss, 2059.5));

  // FI number if you stop today (age 30):
  //   the part Social Security never covers: (3,500 - 2,059.50) x 12 / 0.04 = $432,150
  //   plus the bridge to 67: the 37 years before Social Security starts, as an annuity at 4%:
  //   (1 - 1.04^-37) / 0.04 = 19.1426 years of payments x 2,059.50 x 12 = $473,090
  //   total about $905,240.
  const ann = n => (1 - Math.pow(1.04, -n)) / 0.04,
    stopToday = ((3500 - 2059.5) * 12) / 0.04 + ann(37) * 2059.5 * 12;
  chk(
    "worked: FI number to stop today (the bridge to 67 included)",
    near(d.fi, stopToday) && Math.round(d.fi) === 905240
  );

  // Years to FI: the first year n where 40,000 x 1.07^n + 18,000 x (1.07^n - 1) / 0.07 reaches the FI number OF AGE
  // 30 + n (fewer bridge years are left each year). Year 19: 40,000 x 3.6165 + 18,000 x 37.379 = $817,476;
  // the FI number at 49 = 432,150 + ann(18) x 24,714 = 432,150 + 12.6593 x 24,714 = $745,012. Year 18 falls short.
  const fv = n => 40000 * Math.pow(1.07, n) + (18000 * (Math.pow(1.07, n) - 1)) / 0.07,
    needAt = age => ((3500 - 2059.5) * 12) / 0.04 + ann(67 - age) * 2059.5 * 12;
  chk("worked: year 19 reaches the FI number of age 49, year 18 does not", fv(19) >= needAt(49) && fv(18) < needAt(48));
  chk("worked: years to FI is 19, FI at 49", d.yrs === 19 && d.etaAge === 49);
  chk("worked: the FI number on the FI date", near(d.fiAt, needAt(49)) && Math.round(d.fiAt) === 745012);
  chk(
    "worked: with the stop-today number the date would be 2 years later (21), the old way",
    yearsTo(c.inv, d.save, d.fi) === 21
  );

  // Coast FI: the FI number at the stop age (60), brought back to today at 7%.
  // FI number at 60 = 432,150 + ann(7) x 24,714 = 432,150 + 6.0021 x 24,714 = $580,485. / 1.07^30 (7.6123) = $76,257.
  chk("worked: FI number at the stop age", Math.round(d.fiRet) === 580485 && near(d.fiRet, needAt(60)));
  chk("worked: Coast FI number", Math.round(d.coastNum) === 76257 && near(d.coastNum, needAt(60) / Math.pow(1.07, 30)));
  // Quiet Quitting FI: $40,000 plus only the $7,500 IRA a year for 30 years at 7%:
  // 40,000 x 7.6123 + 7,500 x 94.461 = 304,490 + 708,456 = $1,012,946, more than $580,485, so reached.
  chk("worked: Quiet Quitting FI is reached", d.qq === true && fv(0) === 40000);
  // Rule of 5: age / 5 = 6 months of spending for big e.
  chk("worked: Rule of 5 target, age / 5 months", d.target === 6);

  // No Social Security, no pension, nothing that ends: the moving number is flat, and both ways give one year.
  {
    const c2 = newChar({ age: 30, ret: 60, take: 5000, spend: 3500, inv: 40000, debt: 0, months: 3, high: "no" });
    c2.x = Object.assign({}, c2.x, { ss: 0 });
    const d2 = derive(c2);
    chk("worked: Social Security off, FI number is 25 x spending", near(d2.fi, 1050000));
    chk("worked: Social Security off, both ways give the same year", d2.yrs === yearsTo(c2.inv, d2.save, d2.fi));
  }
}
