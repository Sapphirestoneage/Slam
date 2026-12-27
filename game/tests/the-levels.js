/* ============================================================================
   SLAM the Game, test: tests/the-levels.js
   PURPOSE     Examine the levels of the web app in the game (run SLAM-GAME-ALL-1, order item 2): the copy
               of the level list is current, the same names in the same order, a new profile, a level
               done from the game's own facts, a level with nothing to answer, the one tap of a level
               that the game has no fact for, the age tap that changes the plan, the order between jobs,
               the line on the card You are here, the menu row, the spreadsheet rows and the row of
               What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: data/levels.js (made by tools/game_levels_build.mjs),
               features/levels.js, features/results.js (rsRouteCard), features/built.js.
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
      spends: [
        { k: "Home", amt: 1800, s: true },
        { k: "Food", amt: 700, s: false },
      ],
      cashes: [{ k: "Checking", amt: 5400, s: true }],
      debts: [],
      invs: [],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  const text = () =>
      ov()
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " "),
    wlv = id => wlOf(kai).L.find(l => l.id === id);

  /* ---- the copy of the web app's list ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_levels_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of the level list of js/sharpen.js is current", cp.status === 0, cp.stdout + cp.stderr);
  const web = require("fs").readFileSync(GAME_DIR + "../js/sharpen.js", "utf8");
  chk(
    "each name of the game's list is a title of js/sharpen.js",
    WEB_LEVELS.concat(WEB_LEVELS_BETWEEN).every(l => web.indexOf("title: '" + l.title + "'") >= 0),
    WEB_LEVELS.map(l => l.title).join()
  );
  chk(
    "the usual order is 2 to 10, and with level 1 that is 10 levels",
    WEB_LEVELS.map(l => l.n).join() === "2,3,4,5,6,7,8,9,10" && WEB_LEVEL_FIRST.n === 1
  );
  chk(
    "each level says what it unlocks",
    WEB_LEVELS.every(l => l.unlocks.length >= 1 && l.why)
  );
  chk(
    "between jobs: the levels about a job at work are out and the job ahead is in",
    WEB_LEVELS_BETWEEN.some(l => l.id === "ahead") &&
      !WEB_LEVELS_BETWEEN.some(l => l.id === "work" || l.id === "time") &&
      WEB_LEVELS_BETWEEN[0].id === "safety"
  );

  /* ---- the state of each level from the game's own facts ---- */
  let S = wlOf(kai);
  chk("ten levels for a person with a job", S.total === 10 && S.L[0].id === "first", S.total);
  chk("level 1 is done after setup", wlv("first").state === "done");
  chk("a spending line that is a guess leaves Where it goes open", wlv("where").state === "open");
  kai.spends[1].s = true;
  chk("each spending line known: Where it goes is done", wlv("where").state === "done");
  chk(
    "no debt: the level has nothing to answer and counts as done",
    wlv("owe").state === "skip" && /No debt/.test(wlv("owe").note)
  );
  chk("nothing invested: the same for the accounts", wlv("accounts").state === "skip");
  kai.debts = [{ k: "Credit card", amt: 9000, s: true }];
  chk(
    "a debt with no rate and no payment: the level is open, with two facts",
    wlv("owe").state === "open" && wlv("owe").facts.length === 2
  );
  kai.debts = [];
  chk("hours not given: Your time is open", wlv("time").state === "open");
  kai.hrs = { w: 40, cm: 5, s: true };
  chk("hours given on Your real hourly wage: Your time is done", wlv("time").state === "done");
  chk("the count is the done levels and the levels with nothing to answer", wlOf(kai).done === 5, wlOf(kai).done);
  chk("the next open level is the first open one in order", wlOf(kai).next.id === "work", wlOf(kai).next.id);
  kai.sharp = Object.assign({}, kai.sharp, { match: true });
  chk("the match answered: Your plan at work is done", wlv("work").state === "done");

  /* ---- the screen, and the one tap ---- */
  chk("the menu has the row, in My money", MENU.some(m => m[1] === "levels") && MENU_GROUPS[0][3].includes("levels"));
  X("levels");
  let h = ov();
  chk("the sheet opens clean", W.kind === "levels" && clean(h), junk(h));
  chk("the big number is the count", /6 of 10/.test(text()), text().slice(0, 200));
  chk("the era is next to it", /Your era: /.test(text()));
  chk(
    "the next open level is open, with what it unlocks",
    /Unlocks: Your full net worth/.test(text()),
    text().slice(0, 600)
  );
  chk("the car is asked by a tap, here", /data-a="wltap" data-k="car" data-v="yes"/.test(h));
  /* the tester's major 4: a car you have is done only with its worth and what is owed */
  X("wltap", "yes", "car", { t: "s" });
  h = ov();
  chk(
    "a car: the level stays open and asks what it is worth and what is owed",
    wlv("own").state === "open" &&
      /data-k="carVal"/.test(h) &&
      /data-k="carOwe"/.test(h) &&
      /Still open here: about what the car is worth; what is still owed on the car\./.test(text()),
    text().slice(0, 900)
  );
  chk("the answer given stays in view, lit", /class="chip sm on" data-a="wltap" data-k="car" data-v="yes"/.test(h));
  chk("no full net worth before the level is done", wlFullWorth(kai) === null && !/data-fid="wl:worth"/.test(h));
  X("wltap", "15000", "carVal", { t: "n" });
  X("wltap", "5000", "carOwe", { t: "n" });
  const FW = wlFullWorth(kai);
  chk(
    "with both: done, and the full net worth is the game's net worth and the car less what is owed",
    wlv("own").state === "done" && FW.full === derive(kai).nw + 15000 - 5000 && FW.hasCar && !FW.hasHome,
    FW
  );
  X("wlopen", "own");
  chk(
    "the level shows the number it unlocks, and that the car is a Guess",
    /data-fid="wl:worth"/.test(ov()) && text().includes(money(FW.full)) && /so this is a Guess/.test(text()),
    text().slice(0, 900)
  );
  chk("the game's own net worth did not move", derive(kai).nw === FW.nw);
  X("wltap", "no", "car", { t: "s" });
  chk(
    "a tap keeps the answer, and the level is done",
    kai.x.wl.car.v === "no" && wlv("own").state === "done" && wlFullWorth(kai).car === 0
  );
  X("wltap", "no", "car", { t: "s" });
  chk("a second tap on the answer takes it away", !kai.x.wl.car && wlv("own").state === "open");
  X("wltap", "no", "car", { t: "s" });
  X("wlopen", "safety");
  h = ov();
  chk(
    "the safety net: the lowest month opens its own screen, health cover is a tap",
    /data-a="wlgo" data-k="rowedit" data-v="0" data-ak="low"/.test(h) && /data-k="health" data-v="market"/.test(h)
  );
  /* the tester's major 5 of sitting 2: Answer it opens the question of a low month, with its ranges */
  X("wlgo", "0", "rowedit", { ak: "low" });
  chk(
    "Answer it opens Money in, in a low month, with ranges to tap",
    /in a low month/i.test(text()) && /\$1,500 to \$2,500/.test(text()) && clean(ov()),
    text().slice(0, 400)
  );
  chk("one tap goes back to Your level", /data-a="wlback"/.test(ov()));
  X("wlback");
  chk("and lands on the levels", W.kind === "levels", W.kind);
  X("wlopen", "safety");
  X("wltap", "market", "health", { t: "s" });
  kai.sharp.low = true;
  chk("both known: the safety net is done", wlv("safety").state === "done");
  X("wlopen", "finish");
  h = ov();
  chk("the finish line says which age the plan uses today", /Your plan stops work at 60 today/.test(text()));
  chk(
    "the plan's own age is the answer that is lit",
    /class="chip sm on" data-a="wltap" data-k="ret" data-v="60"/.test(h)
  );
  chk(
    "no age at or under the player's age is offered",
    !/data-k="ret" data-v="(30|25)"/.test(h) && /data-k="ret" data-v="45"/.test(h)
  );
  /* the tester's major 3: another age asks first, and says what changes; nothing changes until the yes */
  X("wltap", "55", "ret", { t: "n" });
  chk(
    "another age changes nothing yet, and the sheet says what it would change",
    kai.ret === 60 &&
      wlv("finish").state === "open" &&
      /This changes when your plan stops work, from 60 to 55\./.test(text())
  );
  X("wlretno");
  chk("Keep 60: nothing changed", kai.ret === 60 && !/data-fid="wl:retask"/.test(ov()));
  X("wltap", "60", "ret", { t: "n" });
  chk(
    "a tap on the plan's own age keeps it as the answer",
    kai.ret === 60 && wlv("finish").state === "done" && kai.x.wl.ret.v === 60
  );
  X("wltap", "55", "ret", { t: "n" });
  X("wlretyes");
  chk("the yes changes the age of the plan, as Assumptions does", kai.ret === 55 && wlv("finish").state === "done");
  h = ov();
  chk(
    "after the change: the new age is lit, and the earlier age is one tap away",
    /class="chip sm on" data-a="wltap" data-k="ret" data-v="55"/.test(h) &&
      /It was 60\./.test(text()) &&
      /data-a="wlretback"/.test(h)
  );
  X("wlretback");
  chk("Put 60 back puts it back", kai.ret === 60 && !/data-fid="wl:retwas"/.test(ov()));
  /* an age of the plan that is not one of the six is one of the answers too */
  kai.ret = 62;
  chk(
    "the plan's own age is among the answers when it is not one of the six",
    wlFacts(kai, "finish").facts[0].opts.some(o => o[0] === 62) && wlFacts(kai, "finish").facts[0].cur === 62
  );
  kai.ret = 60;
  X("wltap", "55", "ret", { t: "n" });
  X("wlretyes");
  /* the tester's major 6: when the money gets there after the age tapped, the level says so and why */
  {
    const F = wlFinish(kai);
    chk("the age the money gets there is the one of Your two ages", F.opt === agesOptional(kai) && F.ret === 55);
    drawSheet();
    chk(
      "money later than the age tapped: the level says both, in words",
      !F.late || (/data-fid="wl:retlate"/.test(ov()) && /after the age you tapped/.test(text())),
      F
    );
    const inv0 = kai.inv;
    kai.inv = 9000000;
    drawSheet();
    chk("money there already: no such line", !wlFinish(kai).late && !/data-fid="wl:retlate"/.test(ov()));
    kai.inv = inv0;
    drawSheet();
  }
  X("wltap", "x", "nokey", { t: "s" });
  chk("a tap with a key that is not of this screen keeps nothing", kai.x.wl.nokey === undefined);
  kitStore(kai, "taxv").filing = { v: "single", cf: 2 };
  chk("the filing answer of the tax view: Taxes is done", wlv("taxes").state === "done");
  X("levels");
  chk("every level done", wlOf(kai).done === 10 && /Every level is done/.test(text()), wlOf(kai).done);
  chk("no verdict word, no long dash", !/\bbad\b|mistake|wrong|failed|behind|should have|\u2014/i.test(text()));
  X("close");

  /* ---- between jobs ---- */
  kai.work = "Between jobs";
  S = wlOf(kai);
  chk("between jobs: nine levels, the job ahead is one", S.total === 9 && S.L.some(l => l.id === "ahead"), S.total);
  chk("the job ahead is open until its tap", wlv("ahead").state === "open");
  X("levels");
  X("wltap", "3", "ahead", { t: "n" });
  chk(
    "the tap is kept and changes no number of the plan",
    kai.x.wl.ahead.v === 3 && kai.ret === 55 && wlv("ahead").state === "done"
  );
  X("close");
  kai.work = "First job";

  /* ---- the card You are here, the spreadsheet, What's built ---- */
  const card = rsRouteCard(kai, derive(kai));
  chk(
    "the card You are here has the level next to the era",
    /data-fid="rs:level">10 of 10 levels done</.test(card),
    card.slice(-300)
  );
  const B = wlBook(kai),
    v = k => B.rows.find(x => x.id === k).v;
  chk(
    "the spreadsheet rows, with the formula",
    BOOK_PARTS.includes(wlBook) &&
      v("wl_left") === v("wl_total") - v("wl_done") &&
      B.rows[2].f === "={wl_total}-{wl_done}"
  );
  const src = require("fs").readFileSync(GAME_DIR + "features/levels.js", "utf8");
  chk("no name of a level is written in the screen file", !WEB_LEVELS.some(l => src.indexOf('"' + l.title + '"') >= 0));
  const row = btRows().find(x => x.n === "The 10 levels");
  chk(
    "What's built: the row is built and opens the screen",
    row && row.st === "b" && row.a === "levels",
    row && row.st
  );

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
