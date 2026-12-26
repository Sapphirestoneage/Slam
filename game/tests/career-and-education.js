/* ============================================================================
   SLAM the Game, test: tests/career-and-education.js
   PURPOSE     Examine the screen "Career and education" on the shared engine: the copy of the engine,
               a course priced (the payback years, the lifetime value, the freedom date change), a
               preset that is a sample, empty answers that wait, three paths side by side, the credential
               stack with an overlap, the match that stays with the job on each schedule, the three moves of the
               launch window in days, the link from Two job offers, and the rows of the spreadsheet.
   INPUT       The game scripts, loaded by harness.cjs. One fixed test profile.
   OUTPUT      One result for each chk() call.
   DEPENDS ON  tests/harness.cjs. Examines: core/career.js, features/career.js, core/engine.js (goalSim).
   ========================================================================= */
{
  const n0 = G.chars.length,
    R0 = r => Object.assign({ s: true }, r),
    a = Object.assign(newChar(), {
      name: "Career",
      led: true,
      placed: true,
      age: 28,
      ret: 65,
      take: 4200,
      spend: 3000,
      inv: 20000,
      incs: [R0({ k: "A main job", amt: 4200 })],
      spends: [R0({ k: "Home", amt: 1800 }), R0({ k: "Food", amt: 1200 })],
      cashes: [R0({ k: "Checking", amt: 15000 })],
      invs: [R0({ k: "Retirement plan at work", amt: 20000 })],
      debts: [],
    });
  G.demo = false;
  G.tourSeen = true;
  G.chars.push(a);
  G.active = n0;
  syncAll(a);
  save();
  const c = C(),
    cp = require("child_process").spawnSync(
      process.execPath,
      [GAME_DIR + "../tools/game_career_build.mjs", "--check"],
      {
        encoding: "utf8",
      }
    );
  chk("core/career.js is the same code as js/math/career.js of the main app", cp.status === 0, cp.stdout);
  /* the engine: 20,000 of tuition, a year out on 40,000, a raise to 55,000 at 22% */
  const R = crRoi({
    cost: 20000,
    months: 12,
    keepPct: 0,
    payBefore: 40000,
    payAfter: 55000,
    taxPct: 22,
    age: 30,
    endAge: 65,
  });
  chk("the whole price counts the pay given up after tax", Math.abs(R.total - (20000 + 40000 * 0.78)) < 0.01);
  chk("payback: the price over the raise after tax", Math.abs(R.paybackYears - 51200 / 11700) < 1e-9);
  chk("lifetime value to the age you work until", Math.abs(R.lifetime - (11700 * 34 - 51200)) < 0.01);
  chk(
    "an answer not given waits, it is not zero",
    crRoi({ cost: 1000, months: 0, payBefore: 40000, taxPct: 22 }).needs.join() === "payAfter"
  );
  /* the freedom date: a raise brings it closer */
  const F = crgFi(c, crHop({ raise: 10000, taxPct: 22 }));
  chk("a job hop moves the freedom date sooner", F && F.days < 0, F);
  chk("a move with nothing in it leaves the date", crgFi(c, { once: 0, changes: [] }).days === 0);
  /* the screen */
  X("career");
  let h = ov();
  chk(
    "the screen opens with a stat row and five tabs",
    /dkstats/.test(h) && /Launch window/.test(h) && /Pays back/.test(h),
    h.slice(0, 300)
  );
  chk("with nothing tapped it waits for taps", /Tap yours/.test(h) && clean(h), junk(h));
  X("crset", "trade", "career|path", { t: "s" });
  h = ov();
  chk("a preset says it is a sample", /A sample/.test(h));
  X("crset", "15000", "career|trade_cost", { t: "n" });
  X("crset", "65000", "career|trade_payAfter", { t: "n" });
  h = ov();
  chk(
    "the answer shows the payback and its math",
    /covers the price/.test(h) && /Show the math|mathbox|Payback:/.test(h) && clean(h),
    junk(h)
  );
  chk("a tapped answer is not Exact", !/kitst">Exact/.test(h));
  X("crtab", "side");
  h = ov();
  chk("side by side shows both paths", /Trade school/.test(h) && /A 4-year degree/.test(h) && clean(h), junk(h));
  /* three paths side by side (run SLAM-GAME-ALL-1) */
  let S3 = crgSide(c);
  chk(
    "three paths: staying, trade school and a 4-year degree to start",
    S3.ids.join() === "stay,trade,four" && S3.cols.length === 3
  );
  chk(
    "three columns, each with its name",
    /Path 1: Stay as I am/.test(h) && /Path 2: Trade school/.test(h) && /Path 3: A 4-year degree/.test(h)
  );
  chk(
    "staying costs nothing and moves nothing",
    S3.cols[0].X.R.total === 0 && S3.cols[0].X.R.gainNet === 0 && S3.cols[0].fi.days === 0 && /No change/.test(h)
  );
  chk(
    "a path with its answers shows its four rows, the freedom date too",
    S3.cols[1].X.R.total > 0 && S3.cols[1].fi && /The whole price/.test(h) && /Freedom date/.test(h)
  );
  chk(
    "a path with no answers waits and offers its questions",
    /Still needed/.test(h) && /data-a="crsidego" data-v="four"[^>]*>Answer its questions/.test(h)
  );
  const K3 = crCompare(S3.cols[0].X.R, S3.cols[1].X.R);
  chk(
    "each ready pair says what differs the most, from the engine",
    S3.pairs.length === 1 &&
      S3.pairs[0].K.top.k === K3.top.k &&
      S3.pairs[0].K.top.diff === K3.top.diff &&
      h.includes("Stay as I am and Trade school: the biggest difference is " + K3.top.n)
  );
  X("crsidepick", "cert", "career|side3", { t: "s" });
  h = ov();
  S3 = crgSide(c);
  chk(
    "a tap picks another path for a column, and the picker stays open",
    S3.ids[2] === "cert" && /Path 3: A certificate/.test(h) && /<details class="math" open>/.test(h) && clean(h),
    junk(h)
  );
  X("crset", "4000", "career|cert_cost", { t: "n" });
  X("crset", "60000", "career|cert_payAfter", { t: "n" });
  S3 = crgSide(c);
  chk(
    "three ready paths give three pairs",
    S3.pairs.length === 3 && S3.cols.every(k => !k.X.R.needs.length),
    S3.pairs.length
  );
  c.x.career.side2 = { v: "nothing-like-this", cf: 2 };
  chk("a pick that is not on the list falls back", crgSide(c).ids[1] === "trade");
  delete c.x.career.side2;
  X("crsidego", "four");
  h = ov();
  chk(
    "Answer its questions opens Pays back on that path",
    W.tab === "roi" && c.x.career.path.v === "four" && /What it costs, in all/.test(h) && clean(h),
    junk(h)
  );
  X("crset", "trade", "career|path", { t: "s" });
  X("crtab", "side");
  chk(
    "no verdict word on the three paths",
    !/best|worst|winner|better|should|\u2014/i.test(ov().replace(/<[^>]+>/g, " ")),
    ov()
      .replace(/<[^>]+>/g, " ")
      .match(/best|worst|winner|better|should/i)
  );
  /* the findings of the tester on Side by side (docs/krug-game-all-1/SITTING-1.md, 14 to 18, 34 to 36) */
  {
    h = ov();
    const S9 = crgSide(c),
      box = h.slice(h.indexOf('data-fid="cr:sidediff"'), h.indexOf("Pick the three paths"));
    chk(
      "what differs the most: each line is its own short block, so no line is folded away",
      /class="tile stack"[^>]*data-fid="cr:sidediff"/.test(h) &&
        (box.match(/<div class="small">/g) || []).length === S9.pairs.length &&
        S9.pairs.length === 3 &&
        !/class="tile small[^"]*"[^>]*data-fid="cr:sidediff"/.test(h)
    );
    const p0 = S9.pairs[0];
    chk(
      "each line says which path has the higher one",
      box.includes((p0.K.a[p0.K.top.k] > p0.K.b[p0.K.top.k] ? p0.a : p0.b) + " has the higher one.") &&
        /The raise is an amount for one year/.test(box)
    );
    chk(
      "each column shows the pay the math uses, now and after",
      S9.cols.every(k => h.includes(money(Math.round(k.X.x.payBefore)) + " a year")) &&
        /Your pay now/.test(h) &&
        /Your pay after/.test(h)
    );
    chk(
      "the columns sit in the block that goes three across on a wide screen, and the four tiles of one path are not above them",
      /<div class="crside3"><div class="kitcols">/.test(h) && !/class="dkstats"/.test(h.slice(0, h.indexOf("crside3")))
    );
    chk(
      "no date yet says why: the plan has no date, or the path takes it out of the years the game looks at",
      crgFiWhy(null) === "" &&
        crgFiWhy({ a: 100, b: 90, days: -300 }) === "" &&
        /your plan as it is today has no freedom date/.test(crgFiWhy({ a: null, b: null, days: null })) &&
        /does not reach a freedom date in the years the game looks at/.test(
          crgFiWhy({ a: 100, b: null, days: null })
        ) &&
        S9.cols.every(k => !k.fi || k.fi.days != null || h.includes(crgFiWhy(k.fi)))
    );
    X("close");
    X("career", "career");
    chk(
      "from the Menu (which hands over its own word): the first tab is lit, with its content",
      W.tab === "roi" && /class="on" data-a="crtab" data-v="roi"/.test(ov()) && /What are you weighing/.test(ov())
    );
    X("close");
    X("careerside");
    chk(
      "the Menu row Three paths side by side opens on that tab, lit",
      W.tab === "side" && /class="on" data-a="crtab" data-v="side"/.test(ov()) && /Path 1:/.test(ov())
    );
    chk(
      "Find a tool: college, compare and side by side find it",
      ["college", "compare", "side by side"].every(q => menuFind(q, MENU).some(m => m[1] === "careerside")) &&
        menuFind("college", MENU).some(m => m[1] === "career")
    );
    X("crsidego", "four");
    chk(
      "from a column to its questions, there is a button back to Side by side",
      W.tab === "roi" && /data-a="crtab" data-v="side" data-fid="cr:backside"/.test(ov())
    );
    const pb = crgPath(c, "four").I.payBefore;
    chk(
      "Your pay now: the number the math uses is written under the question",
      ov().includes("The math uses " + money(pb.v) + " a year") &&
        /The raise is measured from this number\./.test(ov()),
      pb.v
    );
    X("crtab", "side");
    X("crtab", "roi");
    chk("opened by its own tab, Pays back has no button back", !/cr:backside/.test(ov()));
    X("crset", "trade", "career|path", { t: "s" });
  }
  /* the stack */
  X("crtab", "stack");
  X("crstackadd");
  X("crstackadd");
  X("crstackset", "12", "1|len");
  X("crstackset", "5000", "0|raise");
  h = ov();
  chk("two credentials that run at the same time are flagged", /at the same time/.test(h) && clean(h), junk(h));
  const S = crStack([
    { name: "A", from: "2027-01", to: "2027-06" },
    { name: "B", from: "2027-07", to: "2027-09" },
  ]);
  chk("back to back is no overlap", S.overlaps.length === 0 && S.busy === 9);
  /* vesting */
  chk("graded: 20% after 2 years, 40% after 3", crVested("graded6", 2) === 20 && crVested("graded6", 3.5) === 40);
  chk("cliff: nothing before 3 years, all after", crVested("cliff3", 2.9) === 0 && crVested("cliff3", 3) === 100);
  const V = crVestLeft({ match: 10000, years: 2, schedule: "graded6" });
  chk(
    "the dollars that stay with the job and the next step",
    V.left === 8000 && V.next.years === 3 && V.next.more === 2000 && V.next.months === 12
  );
  X("crtab", "vest");
  X("crset", "10000", "career|vMatch", { t: "n" });
  X("crset", "2", "career|vYears", { t: "n" });
  X("crset", "cliff3", "career|vSchedule", { t: "s" });
  h = ov();
  chk(
    "the vesting tab says what stays with the job",
    /\$10,000 of the match stays with the job/.test(h) && clean(h),
    junk(h)
  );
  chk("a match from a chip is a Guess", /kitst">Guess/.test(h));
  /* the launch window */
  X("crtab", "launch");
  X("crset", "10000", "career|hRaise", { t: "n" });
  X("crset", "6000", "career|rYearly", { t: "n" });
  X("crset", "1200", "career|kRent", { t: "n" });
  X("crset", "100", "career|kCosts", { t: "n" });
  X("crset", "2", "career|kYears", { t: "n" });
  h = ov();
  chk(
    "each move is days on the freedom date",
    (h.match(/days (sooner|later)|No change/g) || []).length >= 3 && clean(h),
    junk(h)
  );
  chk("the hop counts the match that stays with the job", /stays with the job/.test(h));
  const T = crRothTrad({ yearly: 12000, nowPct: 22, laterPct: 12 });
  chk("traditional at a higher rate now leaves more to invest", T.lead === "trad" && Math.abs(T.monthly - 100) < 1e-9);
  /* Two job offers links to vesting */
  X("offers");
  chk("Two job offers opens the match that stays with the job", /data-a="career" data-v="vest"/.test(ov()));
  /* the spreadsheet */
  const B = careerBook(c);
  chk(
    "the spreadsheet has the rows of the path",
    B.rows.some(r => r.id === "cr_payback"),
    B.rows.map(r => r.id)
  );
  chk(
    "What's built lists it",
    WB.some(r => r[5] === "career")
  );
  X("close");
  G.chars.splice(n0, 1);
  G.active = 0;
  save();
}
