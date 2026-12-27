/* ============================================================================
   SLAM the Game, test: tests/one-plan-one-answer.js
   PURPOSE     Examine what the fourth sitting asked for (docs/krug-game-all-1/SITTING-4.md): one plan gives
               one retirement number, one coast number, one age and one debt-free date on every screen, and a
               number worked another way says what it leaves out; a blank is not a zero; a strategy that cannot
               fit is not under "Read these first"; the 401(k) and HSA rules by age and by plan; the Saver's
               Match by hand; Arrange Home goes back whole; each skill step lands on a tool that can do it;
               Find a tool knows the word pension; the FIRE dashboard prints alone.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Invented players.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/debts.js, results.js, mathcheck.js, firedash.js,
               catch.js, weather.js, shapes.js, ownowe.js, chains.js, prolib.js, arrange.js, receipt.js,
               data/skills2.js, data/rules2027.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    row = (k, amt, o) => Object.assign({ k, amt, s: true }, o),
    text = h =>
      (h || ov())
        .replace(/<[^>]+>/g, " ")
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " "),
    make = o => Object.assign(newChar(), { led: true, placed: true }, o),
    tax = (c, gross, pre, filing) => {
      c.x = c.x || {};
      c.x.taxv = { gross: { v: gross, cf: 3 }, pre: { v: pre, cf: 3 }, filing: { v: filing, cf: 3 } };
      return c;
    },
    play = c => {
      if (!G.chars.includes(c)) G.chars.push(c);
      G.active = G.chars.indexOf(c);
      D = derive(c);
      return c;
    },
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
      invs: [row("Retirement plan at work", 120000)],
      debts: [row("Student loan", 9000, { rate: 5, pay: 180 })],
    }),
    ana = make({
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
      debts: [row("Credit card", 7800, { rate: 26, high: true, pay: 190 })],
    });
  G.demo = false;
  syncAll(ben);
  syncAll(ana);

  /* ---- one plan, one answer ---- */
  play(ben);
  const V = vfyOf(ben),
    of = id => V.list.find(x => x.id === id);
  chk(
    "Check the math shows the retirement number and the coast number of every other screen",
    of("fi").a === D.fi && of("coast").a === D.coastNum && V.apart === 0,
    JSON.stringify(V.list.map(x => [x.id, x.a, x.b]))
  );
  chk("Ben's numbers: $1,029,749 to stop today", Math.round(of("fi").a) === 1029749, of("fi").a);
  {
    /* the fault of blocker 1, put back: the years before each payment filled on their own. The check has to see it */
    const good = fiNeed,
      pv = n => (n <= 0 ? 0 : (1 - Math.pow(1 + SWR, -n)) / SWR);
    ben.x.pen = { amt: 4000, age: 65 };
    chk("with a pension of $4,000 the two ways agree", vfyOf(ben).apart === 0);
    fiNeed = (c, age) => {
      const p = passives(c);
      return (
        (Math.max(0, c.spend - p.ss - p.pen.amt) * 12) / SWR +
        pv(67 - age) * Math.min(p.ss, c.spend) * 12 +
        pv(p.pen.age - age) * Math.min(p.pen.amt, c.spend) * 12
      );
    };
    const F = vfyOf(ben);
    fiNeed = good;
    chk(
      "years counted twice are found: the number of before, 1,240,240, does not come out of the replay",
      F.list.find(x => x.id === "fi").ok === false && Math.round(F.list.find(x => x.id === "fi").a) === 1240240,
      F.list.find(x => x.id === "fi").a
    );
    ERRLOG.length = 0;
    delete ben.x.pen;
  }
  play(ana);
  const df = rsDebtFree(ana, 0).months;
  chk(
    "one debt-free date: Home, Check the math, the debt outlook and the debt plan, at $190 a month",
    df > 0 &&
      vfyOf(ana).list.find(x => x.id === "debt").a === df &&
      debtOutlook(ana, D).mo === df &&
      dbPlan(ana, "avalanche", 0).months === df,
    [df, debtOutlook(ana, D).mo, JSON.stringify(vfyOf(ana).list.find(x => x.id === "debt"))]
  );
  /* by hand: 7,800 at 26% / 12 a month and 190 paid: n = -ln(1 - 7800 x 0.0216667 / 190) / ln(1.0216667) = 102.6 */
  chk("by hand: 103 months", df === 103, df);
  ana.x.dplan = { order: "avalanche", extra: 100 };
  const d2 = rsDebtFree(ana, 0).months;
  chk(
    "with $100 extra kept in the debt plan, every screen moves to the same new date, and Home says why",
    d2 < df &&
      debtOutlook(ana, derive(ana)).mo === d2 &&
      vfyOf(ana).list.find(x => x.id === "debt").a === d2 &&
      /extra a month of your debt plan/.test(dbPace(ana)),
    [d2, debtOutlook(ana, derive(ana)).mo]
  );
  delete ana.x.dplan;
  chk(
    "the route's Debt Free stop: the date of the debt plan first, then the what-if with all the money left; no other stop has one",
    /With all the money left going there/.test(spStopWhen({ i: 3, m: 32, plan: 103 })) &&
      /at today's payments/.test(spStopWhen({ i: 3, m: 32, plan: 103 })) &&
      !/all the money left/.test(spStopWhen({ i: 1, m: 5 }))
  );
  play(ben);
  const F = fxRead(ben);
  chk(
    "the plain number is reached at one age: the FIRE dashboard and What it is",
    F.plainAge === cbNumbers(ben, D).is.age && F.plainAge > 0,
    [F.plainAge, cbNumbers(ben, D).is.age]
  );
  chk(
    "the plain number says what it leaves out, and the plan's own number, right beside it",
    /leaves out Social Security/.test(fxPlainNote(ben, D)) && fxPlainNote(ben, D).includes(money(Math.round(D.fi)))
  );
  ben.x.ss = 0;
  chk(
    "with no Social Security the plain number still leaves out his loan payment, which ends",
    /leaves out payments that end/.test(fxPlainNote(ben))
  );
  {
    const none = clone(ben);
    none.debts = [];
    chk("nothing left out: no note", fxPlainNote(none) === "");
  }
  delete ben.x.ss;
  X("firedash");
  chk(
    "the FIRE dashboard says it on screen, and is a page that prints alone",
    /because it counts Social Security/.test(text()) && /class="summarypage/.test(ov()) && clean(ov()),
    junk(ov())
  );
  X("fxtab", "report");
  chk("no step kept: the report names the next win of Home", text().includes(rsNextWin(ben, D).t));
  closeSheet();

  /* ---- a blank is not a zero ---- */
  play(ana);
  /* no line under investments means none, as in isSharp() and everywhere in the game; no line under cash is no answer */
  chk("Ana's cash is not known, and she has no investments", !balKnown(ana, "cash") && balKnown(ana, "inv"));
  X("ccards");
  chk(
    "Catch cards: her 26% is there, and her cash is not known yet",
    /26%/.test(text()) && /not known yet/i.test(text()) && !/covers 0 months/.test(text())
  );
  chk("One number: a bucket with no answer", shpOf(ana, D, "cushion").known === false);
  chk("One number: what is invested, $0, and not her -$7,800 of net worth", shpOf(ana, D, "fi").have === 0);
  const O = ooOf(ana, D);
  chk(
    "What you own: not known yet, and no difference",
    !O.ownKnown && O.oweKnown && O.gaps.join() === "your cash",
    JSON.stringify(O.gaps)
  );
  X("ownowe");
  chk("What you own on screen: no $0", /Not known yet/.test(text()) && !/You own \$0/.test(text()) && clean(ov()));
  closeSheet();
  const fresh = make({ name: "New", led: false });
  play(fresh);
  chk(
    "a new game: its guesses are not answers on What you own",
    ooOf(fresh, D).own.length === 0 && ooOf(fresh, D).gaps.length === 3,
    JSON.stringify(ooOf(fresh, D).own)
  );

  /* ---- the rules ---- */
  const K = txcOf(tax(ben, 100000, 0, "single")),
    link = K.chains.find(x => x.id === "pretax").links;
  chk(
    "a deducted IRA is added back for the Roth line, and the link says so",
    /does not lower the income for the Roth IRA line/.test(link[1].opens) &&
      /go back into your income/.test(link[2].follow) &&
      link[2].sources.some(s => /590-A/.test(s))
  );
  const know = K.chains.flatMap(ch => ch.links.map(l => l.know + " " + l.follow)).join(" ");
  chk(
    "the chains name the exceptions: Roth catch-up, the child's age and pay, investment income, Social Security, 3.8%",
    [
      /over \$155,000, that extra goes in as Roth/,
      /under 17 at the end/,
      /at least \$2,500/,
      /\$12,600/,
      /Social Security/,
      /3\.8%/,
    ].every(r => r.test(know)),
    [/over \$155,000/, /under 17/, /\$2,500/, /\$12,600/, /Social Security/, /3\.8%/].filter(r => !r.test(know)).join()
  );
  /* by hand: pay of 109,600 less the 16,600 is 93,000 exactly? no: the IRA line reads income, so pay of 93,000 is on it */
  const at = txcOf(tax(ben, 93000, 0, "single")).chains.find(x => x.id === "pretax").links[1];
  chk("on the line: right at it, not $0 over", /right at the second line of \$93,000/.test(txcLineWords(at.line)));

  const cora = make({
      name: "Cora",
      age: 61,
      ret: 66,
      take: 6200,
      spend: 4400,
      inv: 640000,
      invs: [row("Retirement plan at work", 640000)],
      cashes: [row("Savings", 40000)],
      spends: [row("Home", 4400)],
      debts: [],
    }),
    card = (c, id) => prOf(c).list.find(s => s.id === id);
  tax(cora, 100000, 0, "single");
  play(cora);
  /* by hand: 25,500 + 11,750 = 37,250 and 75,000 + 11,750 = 86,750; at 55: 34,000 and 83,500 */
  const big = PR_LIST.find(s => /big backdoor/i.test(s.name)).id,
    solo = PR_LIST.find(s => /one person/i.test(s.name)).id;
  chk(
    "61: the extra is on top of both limits, on both cards",
    [big, solo].every(id => /\$37,250/.test(card(cora, id).you) && /\$86,750/.test(card(cora, id).you)),
    card(cora, big).you
  );
  cora.age = 55;
  chk("55: $34,000 and $83,500", /\$34,000.*\$83,500/.test(card(cora, big).you), card(cora, big).you);
  cora.age = 64;
  chk("64: back to $34,000", /\$34,000/.test(card(cora, big).you));
  cora.age = 49;
  chk("49: no extra", !/with the extra/.test(card(cora, big).you) && prPlan(prOf(cora).you).own === 25500);
  cora.age = 61;
  const hsa = card(cora, "hsalater");
  chk(
    "HSA: bronze and catastrophic plans count, Medicare ends it, 20% before 65, no old receipts",
    /Since January 2026, bronze and catastrophic plans count too/.test(hsa.know) &&
      /Medicare/.test(hsa.know) &&
      /before 65 is taxed, with 20% on top/.test(hsa.watch) &&
      /before the HSA was opened does not count/.test(hsa.watch),
    hsa.know + " | " + hsa.watch
  );
  chk(
    "a 401(k) only: a loss to use and gains to take are not for this player",
    card(cora, "losses").test === false && card(cora, "gains").test === false
  );
  tax(ana, 42000, 0, "single");
  chk(
    "nothing known about investments: not under Read these first",
    ["losses", "gains", "lowyears"].every(id => card(ana, id).test !== true),
    ["losses", "gains", "lowyears"].map(id => card(ana, id).test)
  );
  /* THE SAVER'S MATCH by hand, IRS Notice 2026-48: 50% to 20,500, none from 35,500 (single); 41,000 and 71,000 (joint).
     Single, 30,000: 50 x 9,500 / 15,000 = 31.67, down to 31; 50 - 31 = 19%, of 2,000 is 380.
     Joint, 63,000: 50 x 22,000 / 30,000 = 36.67, down to 36; 14%, 280. */
  const M = (all, filing) => prMatch({ known: true, income: all, all, filing });
  chk("the match, single 30,000: 19%, $380", M(30000, "single").pct === 19 && M(30000, "single").most === 380);
  chk("the match, joint 63,000: 14%, $280", M(63000, "joint").pct === 14 && M(63000, "joint").most === 280);
  chk(
    "the match at the lines: 50% at 20,500 and none at 35,500",
    M(20500, "single").pct === 50 && M(20500, "single").most === 1000 && M(35500, "single").pct === 0
  );
  chk(
    "the match is a card, with its notice and the day, and no longer waits",
    /n-26-48\.pdf\)\. Checked Dec 27 2026/.test(txcSource("matchFrom")) &&
      !PR_WAIT.some(w => /Saver.s Match/.test(w[0]))
  );

  /* ---- Arrange Home, the steps, the words ---- */
  play(ben);
  ben.x.dash = { order: ["home-pyramid"], hide: [] };
  X("dashreset");
  chk("Put it back the way it was: the cards under Your next win too", !ben.x.dash);
  chk(
    "no skill step sends a player to the breakup words or to a ledger that only reads",
    ["job-offers", "renting-well", "health-accounts"].every(t =>
      SKILLS[t].skills.every(s => !s.some(x => Array.isArray(x) && ["hard", "ledger"].includes(x[0])))
    )
  );
  ["cb", "taxv", "firedash"].forEach(a =>
    chk(
      "Find a tool: pension finds " + a,
      menuFind("pension", MENU).some(m => m[1] === a)
    )
  );
  chk(
    "Find a tool: skill tree finds the galaxy",
    menuFind("skill tree", MENU).some(m => m[1] === "galaxy")
  );
  /* a pension answer pays no debt */
  const r0 = rcpNums(ben),
    r1 = Object.assign({}, r0, { era: 3 });
  chk(
    "a pension answer does not open Debt Free",
    !rcpDiff(Object.assign({}, r0, { era: 2 }), r1).some(x => x.k === "era")
  );
  chk(
    "a debt that is paid does",
    rcpDiff(Object.assign({}, r0, { era: 2 }), Object.assign({}, r1, { nw: r0.nw + 100 })).some(x => x.k === "era")
  );
  chk("a 5% student loan: All 8%+ debt gone is already done", nodeRankRaw(ben, D, "cd_gone") >= 1);

  ERRLOG.length = 0;
  closeSheet();
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
