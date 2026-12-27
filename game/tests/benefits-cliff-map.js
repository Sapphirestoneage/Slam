/* ============================================================================
   SLAM the Game, test: tests/benefits-cliff-map.js
   PURPOSE     Examine the benefits cliff map (run SLAM-GAME-ALL-1, group 2): the copy of the web app's
               math is current, each program gives the same number as the web app's own module for the
               same household, the tab with no answers says what it needs, a New York family with two
               children (food help, the EITC, child care help, the children's coverage), what a raise
               keeps and the raise that gets back to even, a benefit counts only when tapped, a state
               with no rule on file, the tax seam, the Menu rows and the row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes. js/math/cliff.js and data/reference-2026.json of the web app, to compare.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/cliffcore.js (made by tools/game_cliff_build.mjs),
               features/cliffmap.js, features/benefits.js, features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo9 = G.demo,
    ana = Object.assign(newChar(), { name: "Ana", led: true, placed: true, age: 30, ret: 62, take: 2100, spend: 2000 });
  G.demo = false;
  G.chars.push(ana);
  G.active = G.chars.length - 1;
  const text = () =>
      ov()
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " "),
    set = (k, v) => X("bhset", String(v), "ben|" + k, { t: typeof v === "number" ? "n" : "s" }),
    near = (a, b) => Math.abs(a - b) < 0.01;

  /* ---- the copy, and the same numbers as the web app's module ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_cliff_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of js/math/cliff.js is current", cp.status === 0, cp.stdout + cp.stderr);
  const web = require(GAME_DIR + "../js/math/cliff.js"),
    ref = JSON.parse(require("fs").readFileSync(GAME_DIR + "../data/reference-2026.json", "utf8")),
    fam = o =>
      Object.assign(
        {
          state: "NY",
          nyc: true,
          adults: 1,
          kids: 2,
          others: 0,
          ages: [],
          size: 3,
          age: 30,
          elderly: false,
          care: true,
          joint: false,
          filing: "head",
          earned: 30000,
          unearned: 0,
          gross: 30000,
          magi: 30000,
          rentMonthly: 1200,
          utilitiesMonthly: 100,
          snapTyped: null,
          careKids: 2,
          careAges: [null, null],
          careFull: 1500,
        },
        o || {}
      ),
    same = [];
  [
    fam(),
    fam({ earned: 52000, gross: 52000, magi: 52000 }),
    fam({ earned: 99000, gross: 99000, magi: 99000 }),
    fam({
      state: "NJ",
      nyc: false,
      kids: 0,
      size: 1,
      careKids: 0,
      careAges: [],
      careFull: null,
      care: false,
      earned: 21000,
      gross: 21000,
      magi: 21000,
    }),
    fam({
      state: null,
      nyc: false,
      adults: 2,
      joint: true,
      kids: 3,
      size: 5,
      careKids: 3,
      careAges: [null, null, null],
      earned: 41000,
      gross: 41000,
      magi: 41000,
    }),
  ].forEach(H => {
    const a = web.programsAt(H, ref, 0),
      b = programsAt(H, CL_REF, 0);
    same.push(
      near(a.snap.monthly, b.snap.monthly) &&
        a.snap.eligible === b.snap.eligible &&
        near(a.eitc.total, b.eitc.total) &&
        JSON.stringify(a.ccap) === JSON.stringify(b.ccap) &&
        JSON.stringify(a.kids) === JSON.stringify(b.kids) &&
        a.health.on === b.health.on &&
        near(a.health.cost, b.health.cost)
    );
  });
  chk("five households: each program gives the web app's own number", same.every(Boolean), same);
  const H1 = fam(),
    b1 = programsAt(H1, CL_REF, 0);
  chk(
    "the family of three in New York City at $30,000: food help $503 a month, the EITC about $7,838 with New York's 30%, child care share 50 cents a week",
    b1.snap.monthly === 503 &&
      Math.round(b1.eitc.total) === 7838 &&
      near(b1.eitc.state, b1.eitc.federal * 0.3) &&
      b1.ccap.weekly === 0.5,
    [b1.snap.monthly, b1.eitc, b1.ccap]
  );

  /* ---- the tab with nothing tapped ---- */
  X("benefits", "raise");
  chk(
    "no answers yet: the tab works on the game's own guesses, and says that they are a Guess",
    /Where you stand at \$[\d,]+ a year Guess/.test(text()) &&
      /Food help \(SNAP\)/.test(text()) &&
      !/NaN|undefined/.test(text()),
    text().slice(0, 500)
  );
  chk("the tab is lit", /class="on" data-a="bhtab" data-v="raise"/.test(ov()));

  /* ---- a New York family ---- */
  set("state", "NY");
  set("size", 3);
  set("adults", 1);
  set("magi", 30000);
  set("clKids", 2);
  set("clRent", 1200);
  set("clUtil", 100);
  set("clNyc", 1);
  set("clCare", 1500);
  const G1 = clRead(C(), bhRead(C()));
  chk(
    "the household the engine reads comes from the taps",
    G1.ready &&
      G1.H.state === "NY" &&
      G1.H.nyc &&
      G1.H.kids === 2 &&
      G1.H.careKids === 2 &&
      G1.H.size === 3 &&
      G1.H.care &&
      G1.H.careFull === 1500 &&
      G1.H.gross === 30000,
    G1.H
  );
  chk(
    "the screen shows the engine's numbers: $503 a month, the EITC, the share of 50 cents a week, Medicaid for the children",
    /Food help \(SNAP\) about \$503 a month/.test(text()) &&
      /about \$7,838 a year/.test(text()) &&
      /With 2 children it runs out at \$58,629 a year\. New York adds 30% of the federal amount\./.test(text()) &&
      /your share: about \$0\.50 a week/.test(text()) &&
      /Children's coverage Medicaid, free/.test(text()),
    text().slice(0, 1400)
  );
  chk(
    "the line of food help is said with its reason and where you are",
    /New York: 200% of the line with child care paid out of pocket or someone 60 or older at home: \$[\d,]+ a month before tax\. You are at \$2,500\./.test(
      text()
    ),
    text().slice(0, 900)
  );

  /* ---- a raise: nothing tapped, then tapped ---- */
  set("raise", 10000);
  const G2 = clRead(C(), bhRead(C()));
  chk(
    "nothing tapped: the raise counts no benefit, and the screen says so",
    G2.R &&
      G2.R.lost.length === 0 &&
      G2.counted.size === 0 &&
      /Nothing is tapped under What you get now, so no benefit is counted yet\./.test(text()) &&
      near(G2.R.net, G2.R.afterTax),
    text().slice(0, 600)
  );
  const t0 = clTaxOf(G2.H, 0),
    t1 = clTaxOf(G2.H, 10000),
    xt = retireTax(40000, 0, G2.H.filing, "NY", 30);
  chk(
    "the tax seam: the game's own tax engine, federal and payroll and the state, on the pay with the raise",
    near(t1.all, xt.federal + xt.fica + xt.state + t1.city) && near(G2.R.tax, t1.all - t0.all) && t1.all > t0.all,
    [t0, t1]
  );
  /* the tester's blocker of sitting 2: New York City's tax is in the tax on the raise, by the tax view's function */
  {
    const cityAt = g =>
        ctStateTax({ gross: g, pretax: 0, filingStatus: G2.H.filing, place: { state: "NY", nyc: true } }, CT_REF).local,
      cityOnRaise = cityAt(40000) - cityAt(30000),
      yes = G2.R;
    chk(
      "New York City: the city's tax on the raise is counted",
      cityOnRaise > 300 && near(t1.city - t0.city, cityOnRaise),
      cityOnRaise
    );
    /* by hand, a single filer: New York taxable income goes from 22,000 to 32,000 (standard deduction 8,000) */
    chk(
      "by hand: 3,000 at 3.762% and 7,000 at 3.819%",
      G2.H.filing !== "single" || near(cityOnRaise, 3000 * 0.03762 + 7000 * 0.03819),
      cityOnRaise
    );
    chk(
      "Show the math names the city tax and its amount",
      /New York City's income tax is counted/.test(text()) &&
        text().indexOf(money(Math.round(cityOnRaise)) + " of the tax on this raise") >= 0
    );
    set("clNyc", 0);
    const no = clRead(C(), bhRead(C())).R;
    chk(
      "city yes keeps less than city no by the city tax on the raise",
      near(no.afterTax - yes.afterTax, cityOnRaise) && near(no.tax, yes.tax - cityOnRaise),
      [no.afterTax, yes.afterTax, cityOnRaise]
    );
    chk("with no city: Show the math says that no city tax is counted", /No city income tax is counted/.test(text()));
    /* with no answer on this tab, the city of the tax view is the answer */
    const ben = C().x.ben,
      keep = ben.clNyc;
    delete ben.clNyc;
    C().x.taxv = Object.assign(C().x.taxv || {}, { city: { v: "NYC", cf: 2 } });
    chk("no answer here: the city of the tax view", clRead(C(), bhRead(C())).H.nyc === true);
    delete C().x.taxv.city;
    chk("and no city in the tax view: no city", clRead(C(), bhRead(C())).H.nyc === false);
    ben.clNyc = keep;
    set("clNyc", 1);
    /* the tester's majors 11 and 12: the tab says what it counts, and how the household is taxed */
    drawSheet();
    chk(
      "the tab names the state, the people, the pay and the tap to change them",
      /State New York, New York City/.test(text()) &&
        /People in the home 3 \(1 adult, 2 children\)/.test(text()) &&
        /Pay before taxes, a year \$30,000/.test(text()) &&
        /data-a="bhtab" data-v="cover">Change state, people or pay/.test(ov()) &&
        /data-a="taxv">Change how you file/.test(ov()),
      text().slice(0, 1500)
    );
    const TA = clTaxedAs(C(), G2.H);
    chk(
      "it says how the household is taxed, and when the game does not know",
      text().indexOf("Taxed as " + TA.words) >= 0 &&
        (TA.given
          ? /How you file comes from Your tax view/.test(text())
          : /The game does not know how you file/.test(text())),
      TA
    );
    C().x.taxv = Object.assign(C().x.taxv || {}, { filing: { v: "head", cf: 2 } });
    const GH = clRead(C(), bhRead(C()));
    chk(
      "head of household from the tax view: the raise is taxed that way, and less than as a single filer",
      GH.H.filing === "head" && clTaxedAs(C(), GH.H).given && GH.R.tax < yes.tax,
      [GH.R.tax, yes.tax]
    );
    delete C().x.taxv.filing;
  }
  X("cltog", "snap");
  X("cltog", "eitc");
  X("cltog", "health");
  const G3 = clRead(C(), bhRead(C())),
    w3 = web.raiseOf(Object.assign({ taxRows: [], filingStatus: "Single" }, G3.H), ref, 10000, {
      counted: G3.counted,
      base: web.programsAt(G3.H, ref, 0),
      tax0: { all: 0, ctc: 0, kids: 0, phaseStart: null },
    });
  chk(
    "tapped: food help, the EITC and the coverage count, and each loss is the web app's own number",
    G3.counted.has("snap") &&
      G3.counted.has("eitc") &&
      G3.counted.has(G3.base.health.on) &&
      G3.R.lost.length >= 2 &&
      near(G3.R.lostTotal, w3.lostTotal),
    [[...G3.counted], G3.R.lost, w3.lost]
  );
  chk(
    "you keep = after tax less the benefits that change",
    near(G3.R.net, G3.R.afterTax - G3.R.lostTotal) &&
      new RegExp("\\$" + Math.abs(Math.round(G3.R.net)).toLocaleString("en-US")).test(text()),
    [G3.R.net, text().slice(0, 900)]
  );
  chk(
    "each line that moves is on the screen in the engine's words",
    G3.R.lost.every(l => text().includes(lostText(l, G3.H, CL_REF, G3.R.at))) && /SNAP (drops by|ends)/.test(text()),
    G3.R.lost.map(l => lostText(l, G3.H, CL_REF, G3.R.at))
  );
  /* the raise that leaves less: find one by the engine, then the screen names the way back to even */
  let bad = null;
  for (let r = 500; r <= 40000 && !bad; r += 500) {
    const q = raiseOf(G3.H, CL_REF, r, { counted: G3.counted, base: G3.base, tax0: clTaxOf(G3.H, 0) });
    if (q.net < -0.5) bad = r;
  }
  if (bad) {
    set("raise", bad);
    const G4 = clRead(C(), bhRead(C()));
    chk(
      "a raise that leaves less says by how much, and the raise that gets back to even",
      G4.R.net < 0 &&
        G4.even > bad &&
        new RegExp(
          "This raise leaves you with \\$[\\d,]+ less a year, until the raise is \\$" + G4.even.toLocaleString("en-US")
        ).test(text()) &&
        /less a year than now/.test(text()),
      text().slice(0, 900)
    );
  } else chk("a raise that leaves less: none up to $40,000 for this family (the check above covers the lines)", true);
  X("cltog", "snap");
  chk(
    "a second tap takes food help out of the raise",
    !clRead(C(), bhRead(C())).counted.has("snap") && !C().x.cliffget.snap
  );
  X("cltog", "nothing");
  chk(
    "a tap on a thing that is not on the list changes nothing",
    Object.keys(C().x.cliffget).sort().join() === "eitc,health"
  );

  /* ---- a state with no rule on file ---- */
  set("state", "other");
  set("raise", 5000);
  const G5 = clRead(C(), bhRead(C()));
  chk(
    "another state: the federal food line, no New York credit, and child care help said as not on file",
    G5.H.state === null &&
      G5.base.eitc.state === 0 &&
      G5.base.ccap === null &&
      /The federal 130% line/.test(text()) &&
      /Child care help not on file for your state/.test(text()) &&
      /Each state has its own line\. New York's is the one on file\./.test(text()) &&
      !/New York City\?/.test(text()),
    text().slice(0, 1200)
  );
  chk(
    "Show the math names each source with its dates, and says the Child Tax Credit is not counted",
    /Oct 1 2026 to Sep 30 2027 \(USDA, read Nov 6 2026\)/.test(text()) &&
      /tax year 2026/.test(text()) &&
      /June 1 2026 to May 31 2027/.test(text()) &&
      /The Child Tax Credit is not counted/.test(text()) &&
      /HHS 2026/.test(text())
  );
  chk(
    "no em dash, no verdict word, no broken number",
    !/\u2014|NaN|undefined|\bgood\b|\bbad\b|warning|danger/i.test(text()),
    text().match(/\u2014|NaN|undefined|\bgood\b|\bbad\b|warning|danger/i)
  );

  /* ---- the doors ---- */
  closeSheet();
  X("menugo", "benefits");
  chk(
    "Benefits and health from the Menu opens its first tab, lit (the Menu hands over its own word)",
    W.kind === "benefits" && W.tab === "worth" && /class="on" data-a="bhtab" data-v="worth"/.test(ov())
  );
  X("bhtab", "cover");
  chk(
    "Coverage points to the whole raise",
    /data-a="bhtab" data-v="raise"/.test(ov()) &&
      /The tab A raise adds tax, food help, the EITC and child care/.test(text())
  );
  closeSheet();
  X("menugo", "cliffmap");
  chk(
    "the Menu row A raise and your benefits opens the tab",
    W.kind === "benefits" && W.tab === "raise" && /Where you stand at/.test(text())
  );
  const found = q => menuFind(q, menuItems()).map(m => m[1]);
  chk(
    "Find a tool: snap, eitc, cliff and child care find the row",
    ["snap", "eitc", "cliff", "child care", "raise"].every(q => found(q).includes("cliffmap")),
    ["snap", "eitc", "cliff", "child care", "raise"].map(q => found(q).join())
  );
  const row = WB.find(r => r[1] === "Benefits cliff map");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    row && row[2] === "b" && row[3]() === true,
    row && row[2]
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo9;
}
