/* ============================================================================
   SLAM the Game, test: tests/read-my-papers.js
   PURPOSE     Examine Read my papers (run SLAM-GAME-ALL-1, order item 2): the copy of the web app's
               reader and math is current, a pay stub typed and worked out by hand, the checks of what is
               typed, how often the pay comes, the gap next to the plan with both numbers, the two taps
               that change the plan (each one says what it changes), Keep and Remove, a W-2 and a return,
               two papers that do not agree, a PDF file through the reader (the PDF step is a stand-in
               here), a file with no text, the menu row and the row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/papers.js (made by tools/game_papers_build.mjs),
               features/papers.js, features/built.js.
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
      spend: 3600,
      incs: [{ k: "A main job", amt: 4200, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  if (typeof syncAll === "function") syncAll(kai);
  const text = () =>
      ov()
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " "),
    type = o => Object.keys(o).forEach(k => (W.o["pp_" + k] = String(o[k])));

  /* ---- the copy of the web app's reader and math ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_papers_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of the web app's paper reader is current", cp.status === 0, cp.stdout + cp.stderr);
  const src = require("fs").readFileSync(GAME_DIR + "features/papers.js", "utf8");
  chk(
    "the screen file calls the math of the copy, it has no reader of its own",
    /PAPERS\.stubPicture\(/.test(src) && /PAPERS\.paperGaps\(/.test(src) && /PAPERS\.readPaper\(/.test(src)
  );
  chk(
    "the short names of the reader stay inside PAPERS, and the game's own rowsOf is still the game's",
    typeof read1040 === "undefined" &&
      typeof W2_BOXES === "undefined" &&
      rowsOf.length === 2 &&
      PAPERS.rowsOf !== rowsOf
  );
  chk("the game's own esc is still the game's", esc("<b>") === "&lt;b&gt;");
  chk(
    "the brackets come from the reference data, with where they are from",
    PAPERS_REF.year >= 2026 &&
      /reference-2026\.json/.test(PAPERS_REF.source) &&
      PAPERS_REF.tax.brackets.single.length >= 5
  );

  /* ---- a pay stub, typed ---- */
  chk(
    "the menu has the row",
    MENU.some(m => m[1] === "papers")
  );
  X("papers");
  let h = ov();
  chk(
    "the sheet opens clean, with the three papers",
    clean(h) && /A pay stub/.test(h) && /A W-2/.test(h) && /A tax return/.test(h),
    junk(h)
  );
  chk(
    "it says the file stays on the device and nothing is kept until Keep",
    /never sent anywhere/.test(text()) && /Nothing is kept until you tap Keep/.test(text())
  );
  X("ppread");
  chk("no paper picked: it asks which paper", /Tap which paper it is first/.test(text()));
  X("pppick", "stub");
  h = ov();
  chk(
    "a stub asks gross and net first, the rest under More lines",
    /id="pp_gross"/.test(h) && /id="pp_net"/.test(h) && /More lines/.test(h)
  );
  chk("the file button takes a PDF only", /type="file" accept="application\/pdf,\.pdf" data-paper="1"/.test(h));
  X("ppread");
  chk("nothing typed: it names the two lines", /Type gross pay and net pay first/.test(text()), text().slice(-200));
  type({ gross: "1,000", net: "1200" });
  X("ppread");
  chk("net above gross is asked about, with no verdict", /Net pay is more than gross pay/.test(text()) && !W.res);
  type({ gross: "$2,000.00", net: "1,500", fedTax: "200", ssTax: "124", medTax: "29", k401: "100" });
  X("ppread");
  h = ov();
  /* the tester's major 9 of sitting 2: no result on an assumed rhythm */
  chk(
    "a stub asks how often you are paid first, and shows no result before the tap",
    W.per === null &&
      /First: how often are you paid\?/.test(text()) &&
      !/Lands, a month/.test(text()) &&
      !/Nothing here is far from your plan/.test(text()) &&
      !/data-a="ppkeep"/.test(h) &&
      !/class="chip sm on" data-a="ppper"/.test(h),
    text().slice(0, 500)
  );
  X("ppkeep");
  chk("and Keep keeps nothing before the tap", !(kai.x && kai.x.papers));
  X("ppper", "26");
  h = ov();
  const P = ppPicture(kai, W.res, 26);
  chk(
    "the stub by hand: 2,000 every 2 weeks is 4,333 a month before taxes",
    Math.round(P.grossMonth) === 4333 && Math.round((2000 * 26) / 12) === 4333
  );
  chk("1,500 lands: 3,250 a month, 75% of the pay", P.netMonth === 3250 && P.keptShare === 0.75);
  chk("the share to taxes is (200 + 124 + 29) / 2,000", Math.abs(P.taxShare - 353 / 2000) < 1e-9);
  chk(
    "the screen shows those numbers",
    /\$4,333/.test(text()) && /\$3,250/.test(text()) && /18%/.test(text()) && clean(h),
    junk(h)
  );
  let G2 = ppGaps(kai, W.res, 26);
  chk(
    "the plan uses 4,200 and the stub says 3,250: one gap, with both numbers",
    G2.some(g => g.id === "takeHome" && g.paper === 3250 && g.plan === 4200) &&
      /\$3,250 a month\. Your plan uses \$4,200/.test(text()),
    JSON.stringify(G2)
  );
  chk("the gap has no verdict word", !/\bbad\b|mistake|wrong|failed|behind|should have|\u2014/i.test(text()));
  X("ppper", "24");
  chk("paid twice a month: 3,000 a month", ppPicture(kai, W.res, 24).netMonth === 3000 && /\$3,000/.test(text()));
  X("ppper", "26");

  /* ---- the two taps that change the plan ---- */
  chk("nothing changed yet", kai.incs[0].amt === 4200 && !(kai.x && kai.x.taxPct) && !(kai.x && kai.x.papers));
  h = ov();
  chk(
    "each tap says what it changes, with the number now",
    /Use \$3,250 a month as my take-home pay \(now \$4,200\)/.test(text()) &&
      /Use 25% as what comes off my pay/.test(text())
  );
  X("ppusetax");
  chk("the tax tap sets the same answer as Key numbers, as Exact", kai.x.taxPct === 25 && knGot(kai, "tax").cf === 3);
  X("ppusetake");
  chk(
    "the take-home tap changes the one line of money coming in",
    kai.incs[0].amt === 3250 && kai.take === 3250,
    kai.take
  );
  chk(
    "it says Recalculating, from and to",
    /Recalculating\. Your take-home pay went from \$4,200 to \$3,250/.test(text())
  );
  chk("with the plan on the stub's number the gap is gone", !ppGaps(kai, W.res, 26).some(g => g.id === "takeHome"));
  X("ppkeep");
  chk(
    "Keep keeps numbers only, with the pays a year and the day",
    kai.x.papers.stub.lines.gross === 2000 &&
      kai.x.papers.stub.per === 26 &&
      /^\d{4}-\d\d-\d\d$/.test(kai.x.papers.stub.at) &&
      /Kept ✓/.test(text())
  );
  /* the tester's major 8: after Keep the sheet says where the numbers went, and the tax view uses them */
  chk(
    "after Keep: where the numbers went, in words",
    /data-fid="pp:keptnote"/.test(ov()) &&
      /They are listed under Kept in your game on this sheet, with Open to read them again\./.test(text()) &&
      /Your tax view now starts from \$52,000 a year before taxes \(\$2,000 x 26 pays\)/.test(text()),
    text().slice(-900)
  );
  {
    const KG = ppKeptGross(kai),
      TI = taxvInputs(kai);
    chk("the kept stub's year of pay: 2,000 x 26", KG.v === 52000 && KG.per === 26);
    chk(
      "the tax view starts from it and counts it as your number",
      TI.gross.v === 52000 && TI.gross.given && TI.gross.from === "stub"
    );
    X("taxv");
    chk(
      "the tax view says where the number came from, and does not ask for it",
      /From the pay stub you kept in Read my papers: \$2,000 x 26 pays = \$52,000 a year/.test(text()),
      text().slice(0, 700)
    );
    kitStore(kai, "taxv").gross = { v: 60000, cf: 2 };
    chk("an answer in the tax view stays the answer", taxvInputs(kai).gross.v === 60000 && !taxvInputs(kai).gross.from);
    delete kitStore(kai, "taxv").gross;
    X("papers");
    X("ppopen", "stub");
    chk(
      "Open shows the kept paper again, with its numbers and its rhythm",
      W.res &&
        W.res.from === "kept" &&
        W.per === 26 &&
        /kept in your game/.test(text()) &&
        /\$4,333/.test(text()) &&
        clean(ov()),
      text().slice(0, 500)
    );
    chk(
      "the day it was kept reads as a date in words",
      /kept [A-Z][a-z]{2} \d{1,2} \d{4}/.test((X("ppclear"), text())),
      text().slice(-400)
    );
  }

  /* ---- a W-2 next to the kept stub ---- */
  X("ppclear");
  chk(
    "the kept paper is listed, with Remove",
    /Kept in your game/.test(text()) &&
      /data-a="ppdrop" data-v="stub"/.test(ov()) &&
      /data-a="ppopen" data-v="stub"/.test(ov())
  );
  X("pppick", "w2");
  type({ wages: "40000", fedTax: "4000", medWages: "42000", k401: "2000" });
  X("ppread");
  const Wp = ppPicture(kai, W.res, 26);
  chk(
    "the W-2: 10% held for federal tax, 2,000 into the plan at work",
    Wp.withheldShare === 0.1 && Wp.saved === 2000 && /10%/.test(text())
  );
  G2 = ppGaps(kai, W.res, 26);
  chk(
    "the stub over a year (52,000) next to last year's wages (40,000): said, with what can explain it",
    G2.some(g => g.id === "stubYear" && g.paper === 52000 && g.plan === 40000) &&
      /A raise, a new job or different hours can explain it/.test(text()),
    JSON.stringify(G2)
  );
  chk("a W-2 offers no tap that changes the plan", !/data-a="ppusetake"|data-a="ppusetax"/.test(ov()));

  /* ---- a return ---- */
  X("ppclear");
  X("pppick", "return");
  type({ agi: "60000", taxable: "44000", totalTax: "6000", refund: "600" });
  X("ppread");
  const R = ppPicture(kai, W.res, 26);
  chk(
    "the return: 10% of income went to tax, a refund of 50 a month",
    R.effective === 0.1 && R.refund.perMonth === 50 && /10\.0%/.test(text()) && /\$50 a month/.test(text())
  );
  chk(
    "the bracket is the reference table's for the filing of the tax view",
    R.bracket.rate === PAPERS.bracketRoom(44000, "Single", PAPERS_REF).rate &&
      /Room before the next bracket/.test(text())
  );
  chk("the sheet is clean", clean(ov()), junk(ov()));
  X("ppclear");
  X("ppdrop", "stub");
  chk("Remove takes the kept paper out", !kai.x.papers.stub && !/Kept in your game/.test(text()));

  /* ---- the reader on pieces laid out like a stub, and a PDF file (the PDF step is a stand-in) ---- */
  const row = (y, a, b, c2) =>
      [
        { str: a, x: 40, y, w: 80 },
        { str: b, x: 300, y, w: 50 },
      ].concat(c2 ? [{ str: c2, x: 400, y, w: 60 }] : []),
    pages = [
      [].concat(
        row(700, "Earnings Statement", ""),
        row(650, "Gross Pay", "2,000.00", "24,000.00"),
        row(630, "Federal Income Tax", "200.00", "2,400.00"),
        row(600, "Net Pay", "1,500.00", "18,000.00")
      ),
    ],
    rd = PAPERS.readPaper(pages);
  chk(
    "the reader finds a stub: this pay, not the year so far",
    rd.kind === "stub" && rd.lines.gross === 2000 && rd.lines.net === 1500 && rd.lines.fedTax === 200,
    JSON.stringify(rd.lines)
  );
  /* ---- the tester's minors 29, 31 and 33 of sitting 2 ---- */
  {
    X("papers");
    X("pppick", "w2");
    W.o = { pp_wages: "000-00-0000" };
    X("ppread");
    const t = ov()
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
    chk(
      "typed text that is not an amount: said by name, nothing read",
      !W.res && /is not an amount of money/.test(t) && /box 1/i.test(t),
      t.slice(-300)
    );
    W.o = { pp_wages: "52,000" };
    W.res = null;
    X("ppread");
    W.res.lines.extra1 = 5;
    drawSheet();
    const t2 = ov()
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
    chk(
      "the count is of the lines shown",
      /A W-2 : 1 number typed/.test(t2) || /A W-2: 1 number typed/.test(t2),
      t2.slice(0, 400)
    );
    chk(
      "find words: w2, paystub, upload",
      ["w2", "paystub", "upload"].every(w => MENU_WORDS.papers.includes(w))
    );
    chk("find word: worried", MENU_WORDS.worry.includes("worried"));
  }
  const realPdf = PAPERS.pdfPages;
  PAPERS.pdfPages = () => Promise.resolve(pages);
  X("papers");
  ppFile(new ArrayBuffer(8))
    .then(() => {
      chk(
        "a PDF file: the paper is found and shown, marked as read from the file",
        W.res && W.res.kind === "stub" && W.res.from === "file" && /read from the file/.test(text())
      );
      chk("it asks to check the numbers against the paper", /Check them against the paper/.test(text()));
      chk("a file keeps nothing until Keep", !kai.x.papers.stub);
      PAPERS.pdfPages = () => Promise.resolve([[{ str: "hello", x: 1, y: 1, w: 10 }]]);
      X("papers");
      return ppFile(new ArrayBuffer(8));
    })
    .then(() => {
      chk(
        "a file with no lines: it says so and offers typing",
        !W.res && /No lines were found in this file/.test(text())
      );
      PAPERS.pdfPages = () => Promise.reject(new Error("no reader"));
      const n = ERRLOG.length;
      X("papers");
      return ppFile(new ArrayBuffer(8)).then(() => n);
    })
    .then(n => {
      chk(
        "a file that cannot be opened: calm words, and the error is recorded",
        /could not be opened here/.test(text()) && ERRLOG.length === n + 1
      );
      PAPERS.pdfPages = realPdf;
      const wb = btRows().find(x => x.n === "Read my papers: a tax return, a W-2, a pay stub");
      chk("What's built: the row is built and opens the screen", wb && wb.st === "b" && wb.a === "papers", wb && wb.st);
      X("close");
      G.chars.length = n0;
      G.active = act0;
      G.demo = demo0;
      save();
      go("home");
    });
}
