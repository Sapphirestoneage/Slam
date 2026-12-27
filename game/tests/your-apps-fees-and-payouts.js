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
    /* a new app, answered one small question at a time, then added */
    add = (name, o) => {
      X("ganew");
      if (W.oq.k === "days") X("oqset", "0");
      const known = Object.keys(GIG_PLATFORMS).includes(name);
      oneSay("gaadd", "app", known ? name : "Another app");
      if (!known) oneSay("gaadd", "name", name);
      ["earned", "fee", "tips", "landed"].forEach(k => {
        if (o[k] != null) oneSay("gaadd", k, o[k]);
      });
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
    "an old save has no list: one calm line, and one button",
    gaRead(kai).ready === false && /No app yet/.test(h) && (h.match(/data-a="ganew"/g) || []).length === 1
  );
  X("ganew");
  chk(
    "the first question of the first app: the stretch the numbers cover, with why and where",
    W.oq.k === "days" && /Why we ask:/.test(ov()) && /Where to look:/.test(ov()) && clean(ov()),
    junk(ov())
  );
  X("oqset", "0");
  h = ov();
  chk(
    "the apps to tap are the ones with a page, and Another app",
    W.oq.k === "app" && withPage.every(n => h.includes(">" + n + "</button>")) && />Another app<\/button>/.test(h)
  );
  X("gano");
  chk("Leave it: nothing is kept", W.ga === null && gaGet(kai).list.length === 0 && gaGet(kai).said.days === null);

  /* ---- what is typed is checked ---- */
  X("ganew");
  X("oqclose");
  X("gaadd");
  chk(
    "no app tapped: one line says so, nothing is added",
    /Tap which app it is first\./.test(ov()) && gaGet(kai).list.length === 0
  );
  add("Uber", {});
  chk(
    "no earnings typed: one line says so",
    /Type what the app shows you earned\./.test(ov()) && gaGet(kai).list.length === 0
  );
  add("Uber", { earned: 100 });
  chk(
    "what the app kept is asked, a blank is not $0",
    /Say what the app kept\. Nothing is an answer too\./.test(ov()) && gaGet(kai).list.length === 0
  );
  add("Uber", { earned: 100, fee: 250 });
  chk(
    "a fee over the earnings: one line says so",
    /more than what it shows you earned/.test(ov()) && gaGet(kai).list.length === 0
  );
  X("ganew");
  X("oqset", "0");
  oneSay("gaadd", "app", "Uber");
  X("oqopen", "gaadd", "earned");
  chk(
    "an amount with nothing to tap opens its keypad at once",
    /class="pad"/.test(ov()) && /data-a="oqput"/.test(ov()) && !/data-a="oqidk"/.test(ov()) && clean(ov()),
    junk(ov())
  );

  /* ---- one app, against the math by hand ---- */
  add("Uber", { earned: 1000, fee: 0, tips: 120, landed: 700 });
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
  chk("the entry is closed", W.ga === null && !W.gaErr && !W.oq);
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
    "with an app on the list, Add an app is one button right under the totals, and there is no second one",
    h.indexOf('data-a="ganew"') > 0 &&
      h.indexOf('data-a="ganew"') < h.indexOf('data-fid="ga:row"') &&
      (h.match(/data-a="ganew"/g) || []).length === 1
  );
  oneSay("gastretch", "days", 30);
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
  X("garow", id);
  chk(
    "a row asks when it pays, one question at a time",
    W.oq.id === "garow" && W.oq.k === "payout" && /How often does Uber pay out\?/.test(ov()) && clean(ov()),
    junk(ov())
  );
  X("oqset", "2");
  X("oqset", String(GA_HOLDS.indexOf(5)));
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
    "the row says the timing is the player's own, and the list is back: the bank was answered before",
    /Pays each month, then about 5 days to land\. Your own taps\./.test(text()) && !W.oq
  );
  W.gaopen = id;
  oneSay("garow", "landed", 1000);
  r = gaRead(kai).rows[0];
  chk(
    "what reached the bank, typed later: the row matches",
    r.landed === 1000 && r.state === "matches" && /The bank got \$1,000\. It matches\./.test(text())
  );

  /* ---- an app with no page waits for a tap ---- */
  add("Etsy shop", { earned: 400, fee: 38 });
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
  chk(
    "cash tips nobody gave are not known yet, not $0",
    gaGet(kai).said.cash === null && /Cash tips<div class="tiny muted">Not known yet</.test(ov())
  );
  oneSay("gastretch", "cash", 50);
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
