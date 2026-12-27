/* ============================================================================
   SLAM the Game, test: tests/after-the-retest.js
   PURPOSE     Examine what the re-test of the fourth sitting asked for (docs/krug-game-all-1/SITTING-4.md,
               "Re-test"): the income of the Saver's Match with pre-tax money added back; one debt-free date
               and one Coast date on Home, the Map, the journey and You and people like you; the real reason
               of an age next to a plan with no age; a balance nobody answered is never a zero, a Done, an
               Exact or a full score; and the six minors.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Invented players.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/engine-profile.js (balKnown), core/engine-life.js,
               core/metrics.js, features/prolib.js, chains.js, coast.js, spiral.js, lifemap.js, trip.js,
               peers.js, firedash.js, couldbe.js, range.js, okay.js, cover.js, life.js, dep.js, house.js,
               drills.js, element.js, nextacct.js, owed.js, debts.js, quest.js, ledger.js, look.js,
               screens/ui-money.js, data/skills2.js, data/rules2027.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    row = (k, amt, o) => Object.assign({ k, amt, s: true }, o),
    plain = h =>
      String(h)
        .replace(/<[^>]+>/g, " ")
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " "),
    text = () => plain(ov()),
    make = o => Object.assign(newChar(), { led: true, placed: true }, o),
    play = c => {
      if (!G.chars.includes(c)) G.chars.push(c);
      G.active = G.chars.indexOf(c);
      D = derive(c);
      return c;
    },
    open = (a, v) => {
      X(a, v || "");
      const t = text();
      closeSheet();
      return t;
    },
    tax = (gross, pre, filing) => {
      const c = make({ name: "Match", age: 30, take: 2400, spend: 2000, debts: [], debt: 0 });
      c.x = { taxv: { gross: { v: gross, cf: 3 }, pre: { v: pre / 12, cf: 3 }, filing: { v: filing, cf: 3 } } };
      return c;
    },
    has = (t, re) => (t.match(re) || [""])[0];

  /* ---- blocker: THE SAVER'S MATCH, IRS Notice 2026-48, Q&A B-3 (page 16): the income is adjusted gross income plus
     elective deferrals plus a deducted IRA. By hand:
     single, 36,000 of pay with 3,600 before tax: 32,400 + 3,600 = 36,000, over 35,500: none.
     joint, 75,000 with 6,000: 69,000 + 6,000 = 75,000, over 71,000: none.
     single, 30,000 with 2,400: 27,600 + 2,400 = 30,000; 50 x 9,500 / 15,000 = 31.67, down to 31; 19%, of 2,000 is 380. */
  const match = c => prOf(c).list.find(s => s.id === "saversmatch"),
    m36 = match(tax(36000, 3600, "single")),
    m75 = match(tax(75000, 6000, "joint")),
    m30 = match(tax(30000, 2400, "single"));
  chk("single 36,000 with 3,600 before tax: no match, not under Read these first", m36.test === false, m36.you);
  chk("joint 75,000 with 6,000 before tax: no match", m75.test === false, m75.you);
  chk("single 30,000 with 2,400 before tax: 19%, up to $380", /19%/.test(m30.you) && /\$380/.test(m30.you), m30.you);
  chk(
    "the card names the add-back, the Roth rule and the refund under $100 (B-3, D-1, D-2)",
    /Income here has your pre-tax money into a plan at work and a deducted IRA in it/.test(m36.know) &&
      /\$100/.test(plain(JSON.stringify(m36))) &&
      /cannot go straight into a Roth account/.test(m36.steps.join(" ")),
    m36.know + " | " + m36.watch
  );

  /* ---- major 1: ONE DEBT-FREE DATE, ONE COAST DATE ---- */
  const ana = make({
      name: "Ana",
      age: 26,
      ret: 60,
      take: 3100,
      spend: 2900,
      inv: 0,
      debt: 7800,
      months: 0,
      spends: [row("Home", 2900)],
      cashes: [],
      invs: [],
      debts: [row("Credit card", 7800, { rate: 26, high: true, min: 190, pay: 190 })],
    }),
    ben = make({
      name: "Ben",
      age: 38,
      ret: 60,
      take: 5600,
      spend: 4300,
      inv: 120000,
      debt: 9000,
      spends: [row("Home", 4300)],
      cashes: [row("Savings", 14000)],
      invs: [row("401(k)", 120000)],
      debts: [row("Student loan", 9000, { rate: 5, min: 180, pay: 180 })],
    }),
    cora = make({
      name: "Cora",
      age: 61,
      ret: 66,
      take: 6200,
      spend: 4400,
      inv: 640000,
      debt: 0,
      high: "no",
      spends: [row("Home", 4400)],
      cashes: [row("Savings", 40000)],
      invs: [row("401(k)", 640000)],
      debts: [],
    }),
    duo = make({
      name: "Dee and Lee",
      age: 35,
      ret: 62,
      take: 8200,
      spend: 6400,
      inv: 90000,
      debt: 14500,
      rel: "Married",
      spends: [row("Home", 6400)],
      cashes: [row("Savings", 22000)],
      invs: [row("401(k)", 90000)],
      debts: [
        row("Credit card", 2500, { rate: 21, high: true, min: 80, pay: 200 }),
        row("Car loan", 12000, { rate: 6, min: 320, pay: 320 }),
      ],
    });
  for (const c of [ana, ben, cora, duo]) {
    play(c);
    const home = c.debts.some(x => x.high) ? rsDebtFree(c, 0).months : null,
      map = ltMap(c, D).eras,
      status = stGame(c, D).list.find(s => s.key === "Coast"),
      stops = spRoute(c, D).stops,
      stages = tpgJourney(c).J.stages,
      debtStage = stages.find(s => s.id === "debt"),
      coastStage = stages.find(s => s.id === "coast"),
      e3 = map.find(e => e.i === 3) || map[3],
      e7 = map.find(e => e.i === 7) || map[7];
    if (home != null) {
      const costly = Math.max(
        ...dbMine(c)
          .debts.filter(x => c.debts[x.i].high)
          .map(x => x.off)
      );
      chk(c.name + ": the Map's debt-free date is the one of the debt plan", e3.months === costly, [e3.months, costly]);
      chk(c.name + ": the route's too", (stops.find(s => s.i === 3) || { plan: costly }).plan === costly);
      if (c === ana) chk("Ana: 103 months on Home and the Map", home === 103 && e3.months === 103, [home, e3.months]);
    }
    if (D.era < 7 && status.months > 0)
      chk(
        c.name + ": one Coast date, on the status, the Map and the route",
        e7.months === status.months && (stops.find(s => s.i === 7) || { m: status.months }).m === status.months,
        [e7.months, status.months]
      );
    /* You and people like you reads the same stages (peers.js) */
    chk(
      c.name + ": the journey has the same two dates",
      (home == null || debtStage.months === e3.months) &&
        (coastStage.done || !(status.months > 0) || coastStage.months === status.months),
      [debtStage.months, coastStage.months, status.months]
    );
  }
  play(cora);
  chk("Cora: the Coast number is reached, and the Map says so", /Coast number/i.test(plain(ltMapHtml(cora, D))));

  /* ---- major 2: ANA'S 75 ----
     Her own plan had no age until Dec 27 2026: the run left out the $190 a month she pays on the card, which is a part
     of her spending. With it the card is gone in month 31 and $390 a month is left from then on: age 62 (the hand sums
     are in debt-payment-in-spending.js). The line "no age yet" is for a plan that has none: the same person with
     $20,000 on the card. Its interest is 20,000 x 26% / 12 = $433 a month, and her $190 with the $200 left is $390. */
  play(ana);
  const isAge = cbNumbers(ana, D).is.age,
    why = t =>
      /Your own plan has no age yet/.test(t) &&
      /pays your costly debt \(\$20,000\) first, and today's payment with all the money left does not end it/.test(t);
  chk("Ana: the plain way has an age, and her plan has its own", isAge === 75 && workOptional(ana).at === 62, isAge);
  chk("a plan with an age gets no line about a missing one", fxNoAge(ana, null, isAge) === "");
  const stuck = make(
    Object.assign({}, ana, {
      name: "Stuck",
      debt: 20000,
      debts: [row("Credit card", 20000, { rate: 26, high: true, min: 190, pay: 190 })],
      x: {},
    })
  );
  play(stuck);
  chk(
    "a card that does not end: the plain way has an age and the plan has none",
    cbNumbers(stuck, D).is.age === 75 && workOptional(stuck).mo === null
  );
  cbIsView && (W = { kind: "cb" });
  chk(
    "What it is says that this plan has no age yet, and why",
    why(plain(cbIsView())),
    plain(cbIsView()).slice(0, 700)
  );
  chk("the FIRE dashboard says the same", why(open("firedash")));
  play(ana);
  /* the reason is the real one: with the card gone and the fund full, her plan has an age */
  const free = make(
    Object.assign({}, ana, { name: "Free", debts: [], debt: 0, cashes: [row("Savings", 25000)], x: {} })
  );
  chk("with no card and a full fund her plan has an age", workOptional(free).mo > 0, workOptional(free).at);
  chk("a plan with an age gets no such line", typeof fxNoAge === "function" && fxNoAge(ben, null, 60) === "");

  /* ---- major 3: A BLANK IS NOT A ZERO ---- */
  chk("cash not answered, the rest answered", !balKnown(ana, "cash") && balKnown(ana, "inv") && balKnown(ana, "debt"));
  const met = id => knMetrics(ana, D).find(m => m.id === id);
  chk(
    "key number: months of cushion waits",
    met("cushion").num === null && met("cushion").st === "Guess" && !met("cushion").zone
  );
  chk(
    "key number: net worth is a Guess, and says what is left out",
    met("nw").st === "Guess" && /not known yet/.test(met("nw").math.join(" "))
  );
  chk(
    "Home: net worth is a Guess, without your cash",
    lkNwText(ana, D).st === "Guess" && lkNwText(ana, D).gap === "without your cash"
  );
  go("home");
  const home = plain(app());
  chk("Home: the tile says what is missing", /own minus owe · Guess, without your cash/.test(home));
  chk(
    "Home: no 0 months of cushion",
    !/\b0 mo\b/.test(home) && !/\b0 months\b/.test(home),
    has(home, /.{50}\b0 mo.{20}/)
  );
  const zero =
    /(?<![\d,.])\$0 (cash|owed)|\b0 months|\b0\.0 months|under a month|less than a month|cushion of \$0|Cash (cushion |is )?\$0/;
  for (const [a, name] of [
    ["okay", "Am I okay"],
    ["cover", "Insurance needs"],
    ["dep", "What depends on what"],
    ["house", "Our household"],
    ["ladder", "If the pay stopped"],
    ["drills", "Fire drills"],
    ["transit", "Break in case of emergency"],
    ["blocks", "Life event blocks"],
    ["windfall", "Got extra money"],
    ["qmode", "Quest mode"],
    ["ledger", "Ledger"],
    ["onepage", "One page for a planner"],
  ]) {
    if (typeof ACT[a] !== "function") {
      chk("a screen with the name " + a, false);
      continue;
    }
    const t = open(a);
    chk(
      name + ": cash is not a zero",
      t.length > 40 && !zero.test(t.replace(/3 months of the basics.*?as now/, "")),
      has(t, zero) + " | " + t.slice(0, 80)
    );
  }
  chk("Am I okay says it in words", /not known yet/i.test(open("okay")));
  chk(
    "the daily challenge asks for the cash",
    !/0\.0 months/.test(plain(lsRun(ana))) && /not known yet/.test(plain(lsRun(ana))),
    plain(lsRun(ana)).slice(0, 300)
  );

  /* a new player after the four taps of the opening: the game did not ask about debts */
  const neu = make({
    name: "Neu",
    age: 27,
    take: 3625,
    spend: 3500,
    inv: 0,
    debt: 0,
    high: "no",
    months: 0.1,
    spends: [row("Home", 3500, { s: false })],
    cashes: [row("Checking", 350, { s: false })],
    invs: [],
    debts: [],
    x: { cb: { a: { age: "20s" } } },
  });
  play(neu);
  chk("debts not asked: not known", !balKnown(neu, "debt"));
  chk(
    "the screens do not say that nothing is owed",
    ["ownowe", "owed", "debtplan", "nxa", "house", "ledger"]
      .filter(a => typeof ACT[a] === "function")
      .every(a => !/\$0 owed|You owe \$0|You don't owe anything|debt Done|debt i Done/.test(open(a))),
    ["ownowe", "owed", "debtplan", "nxa", "house", "ledger"]
      .filter(
        a =>
          typeof ACT[a] === "function" &&
          /\$0 owed|You owe \$0|You don't owe anything|debt Done|debt i Done/.test(open(a))
      )
      .join()
  );
  chk(
    "Which account next: Not asked yet, and not Done",
    /High-interest debt[^$]{0,6}Not asked yet/.test(open("nxa")),
    has(open("nxa"), /High-interest debt.{40}/)
  );
  chk(
    "the journey: Debt free is not reached",
    tpgJourney(neu).J.stages.find(s => s.id === "debt").done === null,
    JSON.stringify(tpgJourney(neu).J.stages.find(s => s.id === "debt"))
  );
  go("money");
  chk(
    "My Money: what is owed is not known yet",
    !/You owe \$0/.test(plain(app())) && /You owe Not known yet/.test(plain(app())),
    has(plain(app()), /You owe.{30}/)
  );
  chk(
    "key numbers: costly debt waits, with no zone",
    knMetrics(neu, D)
      .filter(m => ["highdebt", "debtload"].includes(m.id))
      .every(m => m.num === null && !m.zone)
  );
  /* "I have none" is an answer */
  neu.x.none = { debt: true };
  chk(
    "I have none is an answer: $0 is then right",
    balKnown(neu, "debt") && /You don't owe anything/.test(open("owed"))
  );

  /* ---- the minors ---- */
  chk(
    "renting well: no button that promises a notice date",
    SKILLS["renting-well"].skills.every(
      s => !s.some(x => Array.isArray(x) && /notice date|Put it on the calendar/.test(x[2] || ""))
    )
  );
  const card = id => PR_LIST.find(s => s.id === id),
    f = k => prMoney(k);
  play(ben);
  ben.x.taxv = { gross: { v: 90000, cf: 3 }, pre: { v: 0, cf: 3 }, filing: { v: "single", cf: 3 } };
  const L = id => {
    const s = prOf(ben).list.find(x => x.id === id);
    return [s.know, s.watch, s.you].join(" ");
  };
  chk(
    "a loss bought back in an IRA is gone, and not added to the price",
    /IRA/.test(L("losses")) && /gone/.test(L("losses")),
    L("losses")
  );
  const solo = PR_LIST.find(s => /one person/i.test(s.name)).id;
  chk(
    "the 401(k) total also stops at your pay",
    /your pay/.test(L(solo)) && /at your pay/.test(L("bigbackdoor")),
    L(solo)
  );
  chk(
    "from 65 the standard deduction is larger",
    /65/.test(L("lowyears")) && /\$2,100/.test(L("lowyears")),
    L("lowyears")
  );
  chk("the link of the low-income chain says it too", /\$2,100/.test(JSON.stringify(txcOf(ben))));
  const RG = rgPlan(ben),
    N = RG.lines.filter(l => l.mo > 0).map(l => fiNeed(ben, l.age));
  chk("the amount needed is not the same on the three lines", new Set(N.map(Math.round)).size > 1, N);
  const rt = open("range");
  chk(
    "Best case, likely, worst case: Show the math has each amount, and no longer says they are the same",
    !/is the same on all three lines/.test(rt) && N.every(v => rt.includes(money(Math.round(v)))),
    rt.slice(-600)
  );
  const built = JSON.stringify(btRows().map(r => [r.n, r.note || r.w || r.x || ""]));
  chk(
    "What's built: 10 levels, and no city tax in the web app only",
    /The 10 levels/.test(built) && !/The 20 levels/.test(built)
  );
  chk(
    "What's built: the source has no stale line",
    !/City tax is in the web app only|20 levels/.test(
      require("fs").readFileSync(GAME_DIR + "features/built.js", "utf8")
    )
  );

  ERRLOG.length = 0;
  closeSheet();
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
