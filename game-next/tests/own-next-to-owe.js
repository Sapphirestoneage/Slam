/* ============================================================================
   SLAM the Game, test: tests/own-next-to-owe.js
   PURPOSE     Examine What you own next to what you owe, as a picture (run SLAM-GAME-ALL-1, group 4): the two
               sums by hand, with and without a home; the heights of the two stacks have one scale; every
               number is in words too; a blank is not known yet; the way from the ledger.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/ownowe.js, features/ledger.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    kai = Object.assign(newChar(), {
      name: "Kai",
      led: true,
      placed: true,
      age: 30,
      ret: 60,
      take: 4200,
      spend: 3600,
      cashes: [{ k: "Checking", amt: 5000, s: true }],
      invs: [{ k: "Retirement plan at work", amt: 20000, s: true }],
      debts: [
        { k: "Credit card", amt: 4000, rate: 24, s: true },
        { k: "Car loan", amt: 6000, rate: 6, s: true },
      ],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  syncAll(kai);
  D = derive(kai);
  let O = ooOf(kai);
  /* by hand: 5,000 + 20,000 = 25,000 owned; 4,000 + 6,000 = 10,000 owed; 15,000 between */
  chk(
    "own 25,000, owe 10,000, 15,000 between them",
    O.ownSum === 25000 && O.oweSum === 10000 && O.diff === 15000,
    JSON.stringify(O)
  );
  chk(
    "with no home, the difference is the net worth of the other screens",
    O.diff === ledgWorth(kai).nw && ooBook(kai).rows.length === 0
  );
  const H = h => (h.match(/<rect[^>]*height="([\d.]+)"/g) || []).map(x => +x.match(/height="([\d.]+)"/)[1] + 1.5),
    hs = H(ooPicture(O));
  chk("one bar for each line", hs.length === 4);
  chk(
    "one scale: the owed stack is 10 / 25 of the owned one",
    Math.abs((hs[2] + hs[3]) / (hs[0] + hs[1]) - 10 / 25) < 0.01,
    hs.join()
  );
  X("ownowe");
  chk(
    "the screen: both sums, each line and the difference in words",
    clean(ov()) &&
      ["$25,000", "$10,000", "$15,000", "Credit card", "Car loan", "Checking"].every(x => text().includes(x)),
    junk(ov())
  );
  kai.home = "Owning";
  chk(
    "owns a home with no value yet: it says not known yet",
    ooOf(kai).homeAsk && /Its value is not known yet/.test(text(ooSheet()))
  );
  kai.x = kai.x || {};
  kai.x.home = { val: 300000, bal: 240000, pmt: 1500, yrs: 25 };
  O = ooOf(kai);
  /* by hand: 325,000 less 250,000 = 75,000 */
  chk("with the home: 325,000 next to 250,000", O.ownSum === 325000 && O.oweSum === 250000 && O.diff === 75000);
  chk(
    "the screen says that the other screens leave the home out: 15,000 there",
    /leaves that out: there it is \$15,000/.test(text(ooSheet()))
  );
  chk(
    "the spreadsheet rows",
    ooBook(kai).rows.find(r => r.id === "oo_diff").v === 75000 && BOOK_PARTS.includes(ooBook)
  );
  kai.debts.push({ k: "Student loan", amt: 100000, rate: 5, s: true });
  syncAll(kai);
  const w = text(ooSheet());
  chk(
    "owes more than owned: said plainly, no verdict",
    /You owe \$25,000 more than you own/.test(w) && !/\u2014|underwater|negative|too much|bad/i.test(w),
    w.slice(0, 400)
  );
  const zed = Object.assign(newChar(), { name: "Zed", led: true, cashes: [], invs: [], debts: [] });
  G.chars.push(zed);
  G.active = G.chars.length - 1;
  syncAll(zed);
  D = derive(zed);
  chk(
    "nothing known: no picture and no zero",
    !ooOf(zed).known && !/<svg class="oosvg"/.test(ooSheet()) && /not known yet/.test(text(ooSheet()))
  );
  G.active = G.chars.length - 2;
  D = derive(C());
  X("ledger", "worth");
  chk("the ledger has the way to it", ov().includes('data-a="ownowe"'));
  closeSheet();
  chk(
    "the menu row and its find words",
    MENU.some(m => m[1] === "ownowe") && menuFind("assets", MENU).some(m => m[1] === "ownowe")
  );
  const wb = WB.find(q => q[1] === "What you own next to what you owe, as a picture");
  chk("What's built: built, and its probe finds the parts", wb && wb[2] === "b" && wb[3]() === true);
  const er = WB.find(q => q[1] === "60-second find-your-era demo");
  chk("What's built: the era demo has its probe", er && er[2] === "b" && er[3]() === true);
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
