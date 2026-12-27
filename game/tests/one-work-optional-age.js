/* ============================================================================
   SLAM the Game, test: tests/one-work-optional-age.js
   PURPOSE     One age and one date for "work is optional" on every screen (docs/krug-app-all-1/SITTING-3.md,
               major 5: "About age 59, in 29 years" on one screen and "About 58, Dec 2054" on another, for the
               same player on the same day). Over the sample players and two made-up ones: each screen that
               names the age, the date or the number of years reads workOptional() (engine-life.js), with the
               same rounding.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. The clock is pinned.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/engine-life.js (workOptional), features/range.js,
               features/firedash.js, features/results.js, features/ages.js, features/lifemap.js,
               core/metrics.js, screens/ui-sheets.js, features/life.js, features/hello.js.
   ========================================================================= */
{
  pinClock("2026-12-27T15:00:00Z");
  const read = f => require("fs").readFileSync(GAME_DIR + f, "utf8"),
    n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    mk = o => Object.assign(newChar(), { led: true, placed: true }, o),
    /* the player of the finding: a card at 24%, the emergency fund still to fill */
    kai = mk({
      name: "Kai",
      age: 30,
      ret: 60,
      take: 4200,
      spend: 3600,
      inv: 20000,
      debt: 9000,
      spends: [{ k: "Home", amt: 3600, s: true }],
      cashes: [{ k: "Checking", amt: 5400, s: true }],
      debts: [{ k: "Credit card", amt: 9000, apr: 24, min: 220, s: true, high: true }],
      high: "yes",
    }),
    noor = mk({
      name: "Noor",
      age: 52,
      ret: 60,
      take: 9000,
      spend: 5000,
      inv: 900000,
      debt: 0,
      spends: [{ k: "Home", amt: 5000, s: true }],
      cashes: [{ k: "Savings", amt: 60000, s: true }],
    }),
    none = mk({ name: "None", take: 3000, spend: 3000, spends: [{ k: "Home", amt: 3000, s: true }] }),
    players = sampleChars("2026-12-27").concat([kai, noor, none]),
    text = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  chk("there are several sample players", players.length >= 6, players.length);
  G.demo = false;
  let apart = 0;
  players.forEach(c => {
    G.chars.push(c);
    G.active = G.chars.length - 1;
    D = derive(c);
    const d = derive(c),
      O = workOptional(c),
      who = c.name + ": ";
    if (d.etaAge != null && O.at != null && Math.round(d.etaAge) !== O.at) apart++;
    chk(who + "freeAt is the same months", freeAt(c) === O.mo);
    chk(
      who + "the age is today's age and the months, to the nearest year",
      O.at === (O.mo == null ? null : Math.round(c.age + O.mo / 12))
    );
    const mid = rgPlan(c).lines.find(L => L.k === "mid"),
      F = fxRead(c),
      say = O.at == null ? "Not yet" : "About " + O.at;
    chk(who + "Best case, likely, worst case: your plan", mid.mo === O.mo && mid.at === O.at);
    chk(
      who + "its words",
      mid.when === (O.mo == null ? "Not in 50 years" : O.mo <= 0 ? "Now" : "About age " + O.at),
      mid.when
    );
    chk(who + "FIRE dashboard", F.own.at === O.at && F.own.age === O.age);
    chk(who + "FIRE dashboard, on the screen", text(fxOwnTiles(F)).includes("FI age " + say), text(fxOwnTiles(F)));
    W = { kind: "firedash", tab: "report" };
    chk(who + "Plan report", text(fxReport(c)).includes("FI age " + say) || text(fxReport(c)).includes("needs your"));
    chk(
      who + "the FI date of the summary",
      fxNow(c).monthsToFi === (O.mo == null || !(d.fi > 0) ? null : Math.round(O.mo))
    );
    chk(who + "Your two ages", agesFor(c).optional === (O.age == null ? null : Math.round(O.age * 10) / 10));
    const M = knMetrics(c, d).find(m => m.id === "yearsfi");
    chk(
      who + "Key numbers: years to freedom",
      M.num === O.yrs && (O.mo == null || O.mo <= 0 || M.zone[0] === "Around age " + O.at),
      JSON.stringify([M.num, O.yrs, M.zone])
    );
    chk(who + "Recalculating", rcgNow(c, d).fi === (O.mo == null ? null : Math.round(O.mo)));
    chk(who + "roots and branches", rbData(c).trunk.at === O.at && rbData(c).trunk.mo === O.mo);
    const step = spRoute(c, d).stops.find(s => s.i === 8);
    chk(who + "the route to work optional", !step || step.m === O.mo);
    const ft = hlFriendText(c).text;
    chk(
      who + "the words for a friend",
      O.at != null && O.at < 67 ? ft.includes("for me at " + O.at + ".") : !/for me at/.test(ft),
      ft
    );
    X("coach");
    chk(
      who + "the coach view",
      text(ov()).includes("Freedom date " + (O.at == null ? "Not yet" : "Age " + O.at)),
      text(ov()).slice(0, 400)
    );
    closeSheet();
  });
  chk("the players of this test would have caught it: the simple count is another age for some", apart > 0, apart);
  chk(
    "no screen reads the simple count of derive() as the date",
    read("index.html")
      .match(/(features|screens|account)\/[\w/]+\.js/g)
      .every(f => !/\betaAge\b|\bd\.yrs\b|\bbefore\.yrs\b/.test(read(f)))
  );
  /* a move: the lines of an idea and of the plan agree before the move */
  G.active = G.chars.indexOf(kai);
  D = derive(kai);
  chk(
    "the time in a sentence",
    igYr(null) === "not on the calendar yet" && igYr(0) === "already there" && igYr(348) === "29 years"
  );
  /* a kept plan from before this fix: the change of method is not shown as a move of the player */
  kai.x.rc = { base: { at: "2026-12-01", df: null, fi: 999, cash: 0 } };
  rcgCalc(kai, derive(kai));
  chk(
    "an older kept plan takes today's date once",
    kai.x.rc.base.fi === rcgNow(kai, derive(kai)).fi && kai.x.rc.base.by === "plan"
  );
  kai.x.rc.base.fi = 999;
  chk("after that it is kept", rcgBase(kai, derive(kai)).fi === 999);

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
