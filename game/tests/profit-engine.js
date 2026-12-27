/* ============================================================================
   SLAM the Game, test: tests/profit-engine.js
   PURPOSE     Examine the profit engine of a one-person business (the tab "Profit" of "Working for yourself") and the
               shared part "one small question at a time" (oneq.js): the copy of js/math/profit.js is current; a tutor
               worked out by hand; a tap is Close, a typed number is Exact, "I don't know yet" stays blank; a skipped
               answer never becomes a zero; the levers; a full month; the floor and the profit tab agree; nothing in the
               plan moves; the spreadsheet rows; the Menu row and the words that find it; the row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Invented players.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/profitcore.js, features/profit.js, features/oneq.js, features/gig.js.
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
    make = o => {
      const c = Object.assign(newChar(), { led: true, placed: true }, o);
      syncAll(c);
      G.chars.push(c);
      G.active = G.chars.length - 1;
      D = derive(c);
      return c;
    },
    tap = words => {
      const o = oqNow().x.opts;
      X(
        "oqset",
        o.findIndex(x => plain(x[1]).trim() === words)
      );
    },
    type = n => {
      X("oqtype");
      String(n)
        .split("")
        .forEach(x => X("key", x, "oq"));
      X("oqput");
    };
  G.demo = false;
  ERRLOG.length = 0;

  const r = require("child_process").spawnSync(process.execPath, [
    GAME_DIR + "../tools/game_profit_build.mjs",
    "--check",
  ]);
  chk("core/profitcore.js is a current copy of js/math/profit.js", r.status === 0, String(r.stdout));

  /* ---- A NEW PLAYER: the first question, and no number made from nothing ---- */
  const tess = make({
    name: "Tess",
    age: 34,
    ret: 62,
    take: 3200,
    incs: [row("A main job", 1200), row("Side gigs", 2000)],
    spends: [row("Home", 1300), row("Food", 500), row("Fun and everything else", 800)],
    cashes: [row("Checking", 2500)],
    invs: [],
    debts: [],
  });
  const plan0 = JSON.stringify(derive(tess));
  X("profit");
  chk(
    "the tab opens on question 1 of 7",
    W.tab === "profit" && /Question 1 of 7/.test(ov()) && clean(ov()),
    junk(ov())
  );
  chk(
    "each question has why and where to look",
    bzQs(tess).every(x => x.why && x.find && x.q && x.n) && /Why we ask:/.test(ov()) && /Where to look:/.test(ov())
  );
  chk(
    "nothing is known yet, and no number stands in",
    bzCalc(tess).P.missing.length === 6 && !/\$150|\$20\b/.test(plain(ov()))
  );
  tap("client");
  chk(
    "the player's own word is in the next question",
    /someone ask you for a client\?/.test(plain(ov())) && gxAns(tess, "n").cf === 3
  );
  X("oqback");
  tap("session");
  chk("Back one, then a new answer", tess.x.gig.n === "session" && /Question 2 of 7/.test(ov()));
  X("oqput");
  chk("a typed number that was not typed changes nothing", tess.x.gig.asks === undefined);
  X("oqtype");
  X("oqput");
  chk(
    "Use this number with nothing typed: still the question, no zero",
    tess.x.gig.asks === undefined && /Question 2 of 7/.test(ov())
  );
  X("oqback");
  type(10);
  chk(
    "a typed number is Exact",
    tess.x.gig.asks === 10 && gxAns(tess, "asks").cf === 3 && /Question 3 of 7/.test(ov())
  );

  /* ---- THE TUTOR BY HAND. 10 ask, 4 of 10 say yes: 4 sessions. Room for 12. $150 less $20 is $130 each.
     4 x 130 = 520, less 100 a month = $420. Every spot: 12 x 130 - 100 = $1,460. 25% aside leaves $315.
     10% more: price 4 x 15 = $60; people 0.4 x 130 = $52; costs 4 x 2 + 10 = $18; room nothing, 8 spots are open.
     At $165 the same 520 takes 520 / 145 = 3.59 sessions, so 10 of each 100 could say no.
     Her job pays 1,200 of the 2,600 she spends: 1,400 is left. 1,400 / 0.75 = 1,866.67, plus 100, over 130 = 15.1. ---- */
  gxKeep(tess, "yes", 0.4, 2); /* the chips have 3 and 5; the engine takes 4 */
  W.oq = { id: "biz", k: "per" };
  drawSheet();
  tap("12");
  chk("a tap is Close", gxAns(tess, "per").cf === 2 && gxAns(tess, "per").v === 12);
  tap("$150");
  tap("$20");
  chk("six of seven: the last question", /Question 7 of 7/.test(ov()));
  tap("$100");
  const t = plain(ov()),
    R = bzCalc(tess);
  chk(
    "after the last question: the profit, $420",
    R.P.profit === 420 && /Your profit in a month Close \$420/.test(t),
    t.slice(0, 400)
  );
  chk("after 25% for tax, marked as SLAM's own guess", /\$315 25% set aside, SLAM's own guess/.test(t));
  chk("with every spot taken: $1,460", /With every spot taken \$1,460/i.test(t));
  chk(
    "what holds it back: how many ask",
    /What holds it back: How many people ask\. 4 sessions a month are wanted and you have room for 12, so 8 spots are open\./.test(
      t
    )
  );
  chk(
    "the levers, the biggest first: price $60, people $52, costs $18, room nothing yet",
    /A 10% higher price \+\$60 a month 10% more people who want in \+\$52 a month 10% lower costs \+\$18 a month 10% more room in your month Nothing yet/.test(
      t
    ),
    t.slice(400, 900)
  );
  chk(
    "a higher price: 10 of every 100 could say no",
    /At \$165 instead of \$150, about 10 of every 100 people who say yes now could say no/.test(t)
  );
  chk(
    "to cover the month: 16 sessions, 38 who ask, more than the room",
    /about 16 sessions, from about 38 who ask/.test(t) && /more than the 12 you have room for/.test(t)
  );
  chk(
    "Show the math has each step",
    [
      "10 ask, and 4 of 10 say yes: 4 are wanted",
      "4 × $130 = $520, less $100",
      "$1,867 before tax, plus $100",
      "= 15.1",
    ].every(x => t.includes(x)),
    t.slice(-1500)
  );
  chk(
    "the answers are folded, with how sure each one is",
    /Your answers \(7 of 7 known\)/.test(t) &&
      /How many ask Exact 10 a month/.test(t) &&
      /Your price Close \$150/.test(t)
  );
  chk("the plan did not move", JSON.stringify(derive(tess)) === plan0);
  chk("and the tab says so", /It does not change your plan/.test(t));

  /* ---- ONE ANSWER CHANGES, AND A SKIPPED ONE IS NOT A ZERO ---- */
  X("oqopen", "biz", "fixed");
  chk(
    "Change opens that one question, with the answer it has",
    /Question 7 of 7/.test(ov()) && /Your answer · Close/.test(ov()) && /Keep this answer</.test(ov())
  );
  X("oqidk");
  const u = plain(ov());
  chk("I don't know yet takes the answer out", gxAns(tess, "fixed") === null && !("fixed" in tess.x.gig));
  chk(
    "the profit is not known, and the part that is known has its own name",
    /Before your monthly costs Close \$520/.test(u) && !/Your profit in a month/.test(u),
    u.slice(0, 400)
  );
  chk(
    "the list says Not known yet, not $0",
    /What the business costs each month Not known yet Tap to answer/.test(u) && /6 of 7 known/.test(u)
  );
  X("oqopen", "biz", "fixed");
  tap("Nothing");
  chk("Nothing is an answer: $520", bzCalc(tess).P.profit === 520);
  X("oqopen", "biz", "asks");
  X("oqidk");
  chk(
    "with how many ask not known: every spot taken is what can be said",
    /With every spot taken Close \$1,560/.test(plain(ov())) && !/What holds it back/.test(ov())
  );
  gxKeep(tess, "asks", 10, 3);
  gxKeep(tess, "fixed", 100, 2);

  /* ---- A FULL MONTH, A PRICE UNDER THE COST ---- */
  gxKeep(tess, "asks", 30, 2);
  gxKeep(tess, "yes", 0.5, 2);
  drawSheet();
  chk(
    "a full month: 15 wanted, room for 12, 3 cannot get in",
    /Your room\. 15 sessions a month are wanted and you have room for 12, so 3 cannot get in\./.test(plain(ov()))
  );
  chk(
    "then more people add nothing, and the line says why",
    /10% more people who want in Nothing yet You have no room for them now\./.test(plain(ov()))
  );
  gxKeep(tess, "charge", 15, 3);
  drawSheet();
  chk(
    "a price under the cost is said plainly, with no levers",
    /The price\. One session costs you \$20 and pays \$15/.test(plain(ov())) &&
      !/What a little more would add/.test(ov()) &&
      clean(ov())
  );
  chk(
    "a month that costs more than it brings in has a minus",
    bzCalc(tess).P.profit === -160 && /−\$160|-\$160/.test(plain(ov())),
    plain(ov()).slice(0, 300)
  );
  gxKeep(tess, "charge", 150, 2);
  gxKeep(tess, "asks", 10, 3);
  gxKeep(tess, "yes", 0.4, 2);

  /* ---- ONE ANSWER, ONE HOME: the price, the cost and the room are the ones of the other two tabs ---- */
  X("gxtab", "floor");
  chk("the floor tab asks only what the profit tab did not: the weeks off", W.oq.k === "off", W.oq && W.oq.k);
  X("oqidk");
  const F = gxFloor(tess, gxGig(tess), gxPct(tess));
  chk(
    "the floor tab and the profit tab need the same number of sessions: 16",
    F.units === 16 && /takes 16 sessions a month/.test(plain(ov())),
    F.units
  );
  /* the floor by hand: (1,400 / 0.75 + 12 x 20 + 100) / 12 = 183.9, up to the next $5: 185. Without the $100: 175.6, 180 */
  chk(
    "the floor holds the monthly costs too: $185, and $180 without them",
    F.floor === 185 && gxFloor(tess, Object.assign(gxGig(tess), { fixed: null }), 25).floor === 180,
    F.floor
  );
  oneSay("gxfloor", "charge", 200);
  chk("a price tapped on the other tab is the price here", bzCalc(tess).x.price === 200 && tess.x.gig.asks === 10);
  oneSay("gxfloor", "charge", 150);
  /* an old save: the game kept its starting guesses beside the one answer, so none of them reads as known */
  const old = make({
    name: "Old",
    take: 2000,
    spends: [row("Home", 1500)],
    x: { gig: { n: "shift", charge: 150, cost: 20, paid: 1, unpaid: 1, per: 12, off: 0, gpay: null } },
  });
  chk("an answer from an older save reads as a Guess", gxAns(old, "charge").cf === 1 && bzCalc(old).st === "Guess");
  oneSay("gxfloor", "charge", 100);
  chk(
    "one tap makes that one Close, and leaves the others",
    gxAns(old, "charge").cf === 2 && gxAns(old, "cost").cf === 1 && old.x.gig.charge === 100
  );
  const fresh = make({ name: "Fresh", take: 2000, spends: [row("Home", 1500)], x: {} });
  oneSay("gxfloor", "charge", 100);
  chk(
    "one tap keeps one answer: no starting guess is kept as an answer",
    JSON.stringify(fresh.x.gig) === JSON.stringify({ charge: 100, cf: { charge: 2 } }),
    JSON.stringify(fresh.x.gig)
  );

  /* ---- THE SPREADSHEET, THE MENU, WHAT'S BUILT ---- */
  G.active = G.chars.indexOf(tess);
  const B = bzBook(tess).rows,
    val = id => B.find(x => x.id === id);
  chk(
    "the spreadsheet has the inputs and three formulas",
    B.length === 9 &&
      val("bz_profit").v === 420 &&
      val("bz_do").f &&
      val("bz_full").v === 1460 &&
      BOOK_PARTS.includes(bzBook)
  );
  chk("with no answers there are no rows", !bzBook(fresh).rows.length);
  chk(
    "the Menu has the row in Tools and calculators",
    MENU.some(m => m[1] === "profit") && MENU_GROUPS.find(g => g[0] === "tools")[3].includes("profit")
  );
  chk(
    "words a person would type find it",
    ["leads", "clients", "capacity", "pricing", "profit", "freelance business"].every(w =>
      menuFind(w, MENU).some(m => m[1] === "profit")
    )
  );
  const wb = WB.find(x => /^A profit engine for a one-person business/.test(x[1]));
  chk(
    "What's built: built, with a probe that passes and a way in",
    wb[2] === "b" && wb[3]() === true && typeof ACT[wb[5]] === "function"
  );
  X("profit");
  const all = [tess, old, fresh]
    .map(c => ((G.active = G.chars.indexOf(c)), (D = derive(c)), X("profit"), X("oqclose"), ov()))
    .concat(bzQs(tess).map(x => [x.n, x.q, x.what, x.why, x.find].join(" ")))
    .join(" ");
  chk(
    "plain words: no em dash, no verdict word",
    !/\u2014/.test(all) && !/\b(bad|wrong|fail|failed|behind|too low|mistake|lazy)\b/i.test(plain(all)),
    (plain(all).match(/\b(bad|wrong|fail|failed|behind|too low|mistake|lazy)\b/i) || [])[0]
  );
  chk("no error went to the log", !ERRLOG.length, ERRLOG[0]);

  closeSheet();
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
