/* ============================================================================
   SLAM the Game, test: tests/best-likely-worst.js
   PURPOSE     Examine Best case, likely, worst case on any plan (run SLAM-GAME-ALL-1, order item 3): the
               plan's line is the number the other screens show, the lower and the higher line are the same
               plan with other growth (worked by hand for a simple profile), the spread the player picks,
               each What if on three lines, the part in What if and in My plan on one page, the words (a
               spread named for what it is, never a forecast), the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/range.js, core/engine-life.js (goalSim with opt.r),
               core/engine-derive.js (grow with r), features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    kai = Object.assign(newChar(), {
      name: "Kai",
      led: true,
      placed: true,
      age: 30,
      ret: 60,
      take: 4200,
      spend: 3000,
      inv: 20000,
      cashes: [{ k: "Checking", amt: 30000, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  /* ---- the engine: another growth for one run ---- */
  chk("grow with no growth given is the game's 7%", grow(1000, 2, 0) === 1000 * 1.07 * 1.07);
  chk(
    "grow with a growth given uses it",
    Math.abs(grow(1000, 2, 100, 0.05) - ((1000 * 1.05 + 100) * 1.05 + 100)) < 1e-9
  );
  const base = goalSim(kai);
  chk(
    "goalSim with the game's growth given is the same run as with none",
    JSON.stringify(goalSim(kai, { r: R })) === JSON.stringify(base)
  );

  /* ---- the three lines of the plan ---- */
  chk("old saves: 2 points", rgSpread(kai) === 2 && rgSpread({}) === 2);
  const rates = rgRates(kai);
  chk(
    "the three growth numbers: 5%, 7%, 9%",
    rates.map(q => q.r).join() === "0.05,0.07,0.09" && rates.map(q => q.k).join() === "low,mid,high"
  );
  const P = rgPlan(kai);
  chk("the plan's line is the month the other screens show", P.lines[1].mo === base.eraAt[8] && P.lines[1].mo > 0);
  chk("the plan's line is the age of Your two ages", Math.abs(P.lines[1].age - agesOptional(kai)) < 1e-9);
  chk(
    "lower growth is later, higher growth is sooner",
    P.lines[0].mo > P.lines[1].mo && P.lines[1].mo > P.lines[2].mo,
    P.lines.map(L => L.mo).join()
  );
  /* by hand: the cushion is full and there is no debt, so each month all the money left is invested; work is
     optional in the first month the invested money reaches the amount needed at that age */
  const hand = r => {
    const rm = Math.pow(1 + r, 1 / 12) - 1;
    let inv = kai.inv;
    for (let m = 1; m <= 600; m++) {
      inv = inv * (1 + rm) + (kai.take - kai.spend);
      if (inv >= fiNeed(kai, kai.age + m / 12)) return m;
    }
    return null;
  };
  chk(
    "each line by hand: the same month",
    P.lines.every(L => L.mo === hand(L.r)),
    P.lines.map(L => L.mo + " " + hand(L.r)).join(" | ")
  );
  chk(
    "each line names its one assumption",
    /grow 5% a year after inflation: 2 points lower than your plan/.test(P.lines[0].assume) &&
      /grow 7% a year after inflation/.test(P.lines[1].assume) &&
      /grow 9% a year after inflation: 2 points higher than your plan/.test(P.lines[2].assume)
  );
  chk("the words for when", P.lines[1].when === "About age " + Math.round(P.lines[1].age));
  chk(
    "work optional today reads Now, and never reads Not in 50 years",
    rgWhen({ mo: 0, age: 30 }) === "Now" && rgWhen({ mo: null }) === "Not in 50 years"
  );

  /* ---- the sheet ---- */
  chk(
    "the menu has the row, next to What if",
    MENU.some(m => m[1] === "range") &&
      MENU_GROUPS.some(g => g[0] === "plans" && g[3].indexOf("range") === g[3].indexOf("moves") + 1)
  );
  X("range");
  let h = ov();
  chk(
    "the sheet opens clean",
    clean(h) && /Lower growth/.test(h) && /Your plan/.test(h) && /Higher growth/.test(h),
    junk(h)
  );
  chk(
    "the three words of the title are on the three cards",
    /the worst case/.test(h) && /the likely case/.test(h) && /the best case/.test(h)
  );
  chk(
    "the three ages are on the sheet",
    P.lines.every(L => text().indexOf(L.when) >= 0)
  );
  chk(
    "the spread is named for what it is, and nothing reads as a forecast of odds",
    /how fast investments grow/.test(text()) &&
      /It is not a forecast/.test(text()) &&
      !/probab|likelihood|chance|confidence/i.test(text())
  );
  chk("no verdict word, no long dash", !/\bbad\b|mistake|failed|should have|\u2014/i.test(text()));
  X("rgspread", "3");
  const P3 = rgPlan(kai);
  chk(
    "a tap on 3 points is kept and moves the outer lines only",
    kai.x.rg.sp === 3 &&
      P3.lines[0].r === 0.04 &&
      P3.lines[2].r === 0.1 &&
      P3.lines[1].mo === P.lines[1].mo &&
      P3.lines[0].mo > P.lines[0].mo &&
      P3.lines[2].mo < P.lines[2].mo
  );
  chk("the sheet follows", /3 points lower \(4%\) and 3 higher \(10%\)/.test(text()), text().slice(-600));
  X("rgspread", "9");
  chk("a spread that is not on the list is not kept", kai.x.rg.sp === 3);
  X("rgspread", "2");

  /* ---- each What if ---- */
  const ms = rgMoves(kai),
    mf = movesFor(kai);
  chk(
    "each What if that fits has its three lines",
    ms.length === mf.length && ms.length >= 3,
    ms.length + " " + mf.length
  );
  chk(
    "the plan's line of each What if is the month What if shows",
    ms.every(m => m.lines[1].mo === mf.find(r => r.id === m.id).f1),
    ms.map(m => m.id).join()
  );
  chk("a move that is not on the list has no lines", rgMove(kai, "nosuch") === null);
  const one = ms[0];
  X("rgmove", one.id);
  chk(
    "a tap on a What if opens its three assumptions",
    W.mv === one.id && (ov().match(/kitcols/g) || []).length === 2 && clean(ov())
  );
  X("rgmove", one.id);
  chk("a second tap closes it", W.mv === null && (ov().match(/kitcols/g) || []).length === 1);

  /* ---- the parts in the other sheets ---- */
  X("moves");
  chk("What if with no open move: no three lines", !/data-fid="rg:short"/.test(ov()));
  X("mvopen", one.id);
  h = ov();
  chk(
    "the open move in What if shows its three lines above the pin button",
    /data-fid="rg:short"/.test(h) && h.indexOf('data-fid="rg:short"') < h.indexOf('data-a="mvpin"') && clean(h),
    junk(h)
  );
  chk(
    "with the three ages of that move",
    one.lines.every(L => text(h).indexOf(L.when) >= 0)
  );
  X("summary");
  h = ov();
  chk("My plan on one page has the card", /data-fid="rg:summary"/.test(h) && clean(h), junk(h));
  chk(
    "with the plan's three ages",
    P.lines.every(L => text(h).indexOf(L.when) >= 0)
  );
  X("range");
  chk("the button See the three lines opens the sheet", W.kind === "range");

  /* ---- goals, a guess, a person for whom work is optional ---- */
  kai.goals = [{ id: "g1", n: "A trip", cost: 6000, fund: 0, era: 0 }];
  const PG = rgPlan(kai);
  chk("a goal paid from monthly money keeps its date on the three lines", PG.goals.length === 1 && PG.goals[0].same);
  X("range");
  chk("the sheet says so in plain words", /keeps the same date on all three lines/.test(text()), text().slice(0, 900));
  kai.goals = [];
  kai.led = false;
  X("range");
  chk("rough numbers: the ages are a Guess", rgPlan(kai).guess && /These ages come from rough numbers/.test(text()));
  kai.led = true;
  const inv0 = kai.inv;
  kai.inv = 5000000;
  chk(
    "work already optional: Now on each line",
    rgPlan(kai).lines.every(L => L.when === "Now")
  );
  X("range");
  chk("that sheet is clean", clean(ov()), junk(ov()));
  kai.inv = inv0;

  /* ---- the spreadsheet rows and What's built ---- */
  const B = rgBook(kai);
  chk(
    "the spreadsheet has the spread, the three growth numbers and the three months",
    B.rows.length === 7 &&
      B.rows.find(r => r.id === "rg_r_low").f === "={rg_r_mid}-{rg_sp}/100" &&
      BOOK_PARTS.includes(rgBook)
  );
  chk(
    "the formula of the lower and the higher growth gives the number of the game",
    Math.abs(R - rgSpread(kai) / 100 - B.rows.find(r => r.id === "rg_r_low").v) < 1e-9 &&
      Math.abs(R + rgSpread(kai) / 100 - B.rows.find(r => r.id === "rg_r_high").v) < 1e-9
  );
  const row = btRows().find(x => x.n === "Best case, likely, worst case on any plan");
  chk("What's built: the row is built and opens the screen", row && row.st === "b" && row.a === "range", row && row.st);
  X("close");

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
