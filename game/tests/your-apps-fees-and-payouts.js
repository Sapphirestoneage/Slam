/* ============================================================================
   SLAM the Game, test: tests/your-apps-fees-and-payouts.js
   PURPOSE     Examine Platform P&L, "Your apps" (run SLAM-GAME-ALL-1, order item 2): the copy of the web
               app's math is current and carries only the apps whose own help page was read, an empty
               list, adding an app from typed numbers, the checks of what is typed, a row against the
               math worked out by hand, money on its way, the player's own taps before the help page, an
               app with no timing that waits, remove and undo, cash tips, the menu row, the spreadsheet
               rows and the row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/gigcore.js (made by tools/game_gig_build.mjs),
               features/gigapps.js, features/gig.js (gxMoreBody), features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    kai = Object.assign(newChar(), { name: "Kai", led: true, placed: true, age: 30, ret: 60, take: 4200, spend: 3600 });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  const text = () =>
      ov()
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " "),
    add = (name, o) => {
      X("gapick", name);
      Object.assign(W.o, o);
      X("gaadd");
    };

  /* ---- the copy of the web app's math, and the dated pages ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_gig_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of js/math/gig.js is current", cp.status === 0, cp.stdout + cp.stderr);
  const ref = JSON.parse(require("fs").readFileSync(GAME_DIR + "../data/reference-2026.json", "utf8")).platforms,
    withPage = Object.keys(ref).filter(k => ref[k].own);
  chk(
    "the game carries the apps whose own help page was read, and no other",
    Object.keys(GIG_PLATFORMS).join() === withPage.join() && withPage.length >= 3
  );
  chk(
    "each page has where it is and the day it was read",
    Object.values(GIG_PLATFORMS).every(p => p.own.url && /^\d{4}-\d\d-\d\d$/.test(p.own.read) && p.own.says)
  );
  chk(
    "no fee and no typical figure comes with a page",
    Object.values(GIG_PLATFORMS).every(p => Object.keys(p).join() === "own" && p.own.fee === undefined)
  );
  const src = require("fs").readFileSync(GAME_DIR + "features/gigapps.js", "utf8");
  chk(
    "the screen file calls the math, it has none of its own",
    /gigPayoutsOf\(/.test(src) && !/Math\.min|Math\.max|Math\.pow/.test(src)
  );

  /* ---- an empty list ---- */
  chk(
    "the menu has the row in My money, and the names of the apps find it",
    MENU.some(m => m[1] === "gigapps") &&
      MENU_GROUPS.find(g => g[0] === "money")[3].includes("gigapps") &&
      menuGroups(menuItems())
        .find(g => g.id === "money")
        .items.findIndex(m => m[1] === "gigapps") < 8 &&
      ["uber", "doordash", "etsy", "payout"].every(q => menuFind(q, MENU).some(m => m[1] === "gigapps"))
  );
  X("gigapps");
  let h = ov();
  chk(
    "it opens on Working for yourself, More, Your apps",
    W.kind === "gig" && W.tab === "more" && W.more === "apps" && /Your apps<\/button>/.test(h) && clean(h),
    junk(h)
  );
  chk(
    "an old save has no list: one calm line, and the form",
    gaRead(kai).ready === false && /No app yet/.test(h) && /Add the app/.test(h)
  );
  chk(
    "the apps to tap are the ones with a page, and Another app",
    withPage.every(n => h.includes('data-a="gapick" data-v="' + n + '"')) && /data-v="Another app"/.test(h)
  );

  /* ---- what is typed is checked ---- */
  X("gaadd");
  chk(
    "no app tapped: one line says so, nothing is added",
    /Tap which app it is first\./.test(ov()) && gaGet(kai).list.length === 0
  );
  add("Uber", { gaearned: "", gafee: "" });
  chk(
    "no earnings typed: one line says so",
    /Type what the app shows you earned\./.test(ov()) && gaGet(kai).list.length === 0
  );
  add("Uber", { gaearned: "100", gafee: "250" });
  chk(
    "a fee over the earnings: one line says so",
    /more than what it shows you earned/.test(ov()) && gaGet(kai).list.length === 0
  );

  /* ---- one app, against the math by hand ---- */
  add("Uber", { gaearned: "1,000", gafee: "0", gatips: "120", galanded: "700" });
  h = ov();
  let P = gaRead(kai),
    r = P.rows[0];
  chk(
    "the app is kept with the typed numbers",
    gaGet(kai).list.length === 1 &&
      gaGet(kai).list[0].earned === 1000 &&
      gaGet(kai).list[0].landed === 700 &&
      gaGet(kai).list[0].tips === 120
  );
  chk("the form is empty again", W.o.gaearned === "" && W.ga === null && !W.gaErr);
  chk("should reach you is earned less the fee; the gap is that less the bank", r.expected === 1000 && r.gap === 300);
  chk(
    "the timing comes from the app's own page",
    r.from === "page" &&
      r.holdDays === ref.Uber.own.holdDays &&
      r.payout === ref.Uber.own.payout &&
      r.window === 7 + ref.Uber.own.holdDays
  );
  chk("a week of a weekly app: all of it can still be on its way", r.onWayMax === 1000 && r.state === "onway");
  chk(
    "the row says so in plain words",
    /\$300 is not there yet\. Payout timing can explain a gap of up to \$1,000, so this one can still be on its way\./.test(
      text()
    ) &&
      /After its cut: \$1,000\./.test(text()) &&
      clean(h),
    junk(h)
  );
  chk(
    "the row shows the page and the day it was read",
    h.includes(esc(ref.Uber.own.url)) && h.includes("read " + ref.Uber.own.read)
  );
  chk(
    "the four tiles",
    /Earned/.test(h) && /Kept by the apps/.test(h) && /Reached the bank/.test(h) && /Not in the bank yet/.test(h)
  );
  chk(
    "not in the bank yet is what the app owes after its cut, less what the bank got; the ceiling of timing is named as one",
    gaNotInBank(P) === 300 &&
      gaNotInBank(P) === P.expected - P.landed &&
      /Not in the bank yet<\/span><b class="dknum[^>]*>\$300</.test(h) &&
      /Payout timing can explain a gap of up to \$1,000: pay from the last days/.test(text()) &&
      /That is a ceiling, not money that is coming\./.test(text()) &&
      !/Can be on its way/.test(h) &&
      !/Should reach/.test(h),
    gaNotInBank(P)
  );
  chk(
    "with an app on the list, Add an app is one folded row right under the totals, and the end of the page has no second form",
    /<details class="math" data-fid="ga:add"><summary>Add an app<\/summary>/.test(h) &&
      h.indexOf('data-fid="ga:add"') < h.indexOf('data-fid="ga:row"') &&
      (h.match(/data-a="gaadd"/g) || []).length === 1
  );
  X("gaset", "30", "days");
  P = gaRead(kai);
  r = P.rows[0];
  const want = 1000 * ((7 + ref.Uber.own.holdDays) / 30);
  chk(
    "a month: only the last payout and its days can be on its way",
    Math.abs(r.onWayMax - want) < 1e-9 && r.state === (300 <= want + 0.5 ? "onway" : "short"),
    r.onWayMax
  );
  chk(
    "more than can be on its way: the row says where to look, with no verdict",
    /more than the \$\d+ that payout timing can explain\. The app's list of payouts shows where it is\./.test(text())
  );

  /* ---- the player's own taps come first ---- */
  const id = gaGet(kai).list[0].id;
  X("gatime", "month", "payout", { f: id });
  X("gatime", "5", "hold", { f: id });
  r = gaRead(kai).rows[0];
  chk(
    "own taps: pays each month, 5 days to land",
    r.from === "yours" &&
      r.payout === "month" &&
      r.holdDays === 5 &&
      r.window === 35 &&
      r.onWayMax === 1000 &&
      r.state === "onway"
  );
  chk(
    "the row says the timing is the player's own, and stays open",
    /Pays each month, then about 5 days to land\. Your own taps\./.test(text()) &&
      /<details class="math" open>/.test(ov())
  );
  W.o["galand_" + id] = "1000";
  X("galand", id);
  r = gaRead(kai).rows[0];
  chk(
    "what reached the bank, typed later: the row matches",
    r.landed === 1000 && r.state === "matches" && /The bank got \$1,000\. It matches\./.test(text())
  );

  /* ---- an app with no page waits for a tap ---- */
  add("Another app", { ganame: "Etsy shop", gaearned: "400", gafee: "38" });
  P = gaRead(kai);
  const e = P.rows.find(x => x.name === "Etsy shop");
  chk(
    "an app with no page: no timing, no money on its way, no made-up figure",
    e && e.window == null && e.onWayMax == null && e.from == null && P.untimed.join() === "Etsy shop"
  );
  chk(
    "its fee is the player's own number",
    e.fee === 38 && Math.abs(e.feeShare - 38 / 400) < 1e-9 && /The app kept \$38 \(10%\)/.test(text())
  );
  chk(
    "it waits for the bank and for a tap",
    /Add what reached the bank, and this row checks it\./.test(text()) && /When it pays is not set\./.test(text())
  );
  chk(
    "the totals are the math's",
    P.earned === 1400 && P.fee === 38 && Math.abs(P.feeShare - 38 / 1400) < 1e-9 && clean(ov()),
    junk(ov())
  );

  /* ---- cash tips, remove, undo ---- */
  X("gaset", "50", "cash");
  chk(
    "cash tips join the earned total, not the apps' share",
    gaRead(kai).all === 1450 && gaRead(kai).earned === 1400 && /cash tips in/.test(ov())
  );
  const eid = gaGet(kai).list.find(a => a.name === "Etsy shop").id;
  X("gadel", eid);
  chk(
    "Remove takes the row out and offers Undo",
    gaGet(kai).list.length === 1 && /Undo: put back Etsy shop \(\$400\)/.test(text())
  );
  X("gaundo");
  chk("Undo puts it back", gaGet(kai).list.length === 2 && !/Undo: put back/.test(text()));
  chk("the plan does not change: the numbers of the engine are as before", derive(kai).save === (4200 - 3600) * 12);

  /* ---- the tester's two apps (docs/krug-game-all-1/SITTING-1.md, finding 19): $1,800 earned, $390 kept, $800 in the bank ---- */
  {
    const keep = JSON.stringify(kai.x.gapps);
    kai.x.gapps = {
      days: 7,
      cash: 0,
      list: [
        { id: "u", name: "Uber", earned: 1200, fee: 300, tips: 150, landed: 800 },
        { id: "d", name: "DoorDash", earned: 600, fee: 90, tips: 0, landed: null },
      ],
    };
    const P2 = gaRead(kai);
    X("gigapps");
    chk(
      "two apps, one not checked yet: $610 is not in the bank yet ($100 of Uber and all $510 of DoorDash)",
      gaNotInBank(P2) === 610 && /Not in the bank yet<\/span><b class="dknum[^>]*>\$610</.test(ov()),
      gaNotInBank(P2)
    );
    chk(
      "the tiles add up as money: reached the bank and not in the bank yet make what the apps owe after their cut",
      P2.landed + gaNotInBank(P2) === P2.expected && P2.expected === 1410
    );
    kai.x.gapps = JSON.parse(keep);
    X("gigapps");
  }

  /* ---- words, the spreadsheet, the list of what is built ---- */
  chk("no verdict word, no long dash", !/\bbad\b|mistake|wrong|failed|should|\u2014/i.test(text()));
  const B = gaBook(kai),
    v = k => B.rows.find(x => x.id === k).v;
  chk(
    "the spreadsheet rows, each with its formula",
    BOOK_PARTS.includes(gaBook) &&
      v("ga_expected") === v("ga_earned") - v("ga_fee") &&
      B.rows.find(x => x.id === "ga_share").f === "={ga_fee}/{ga_earned}"
  );
  kai.x.gapps = undefined;
  chk("no app: no spreadsheet rows", gaBook(kai) === null);
  const row = btRows().find(x => x.n === "Platform P&L: fees and payout timing by app");
  chk(
    "What's built: the row is built and opens the screen",
    row && row.st === "b" && row.a === "gigapps",
    row && row.st
  );
  X("close");

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
