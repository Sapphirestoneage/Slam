/* ============================================================================
   SLAM the Game, test: tests/setup-fast-finish-and-start-over.js
   PURPOSE     Examine two parts of setup that came back on 2026-12-13: the fast finish at the end of a
               round ("Finish now with typical numbers"), and "Start over" on the first screen for a new
               player who left setup in the middle.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/spiral.js (spLevelSheet), screens/planner.js
               (speedfin), features/questlog.js (welcomeStartOver, qlover), screens/ux.js (welcome).
   ========================================================================= */
{
  const G0 = clone(G),
    N = () => {
      if (W && W.sm) W.sm.adv = 0;
      X("wnext");
    },
    toDebtsEnd = () => {
      openSetup("new");
      X("agedec", "30s", "ageDec");
      X("setn", "31", "age");
      X("set", "Established", "work");
      X("tog", "A main job", "incKinds");
      X("smdone", null, "incKinds");
      X("set", "Steady", "steady");
      X("set", "I rent", "homeQ");
      X("tog", "On my own", "live");
      X("smdone", null, "live");
      X("set", "Single by choice", "rel");
      X("set", "None", "deps");
      X("set", "No one", "share");
      X("set", "Mostly fine", "feel0");
      X("tog", "Credit card balance", "debtKinds");
      N();
      N();
      N();
    };
  G.demo = true;
  toDebtsEnd();
  chk("the round D ends on its number", W && W.kind === "setup" && W.sp && W.sp.at === "reveal", W && W.sp);
  let h = ov();
  chk("the screen of the number has no fast finish: the number comes first", !h.includes('data-a="speedfin"'));
  X("spnext");
  h = ov();
  chk(
    "the level change has three ways on: next, stop, and the fast finish",
    h.includes('data-a="spgo"') &&
      h.includes("Stop here, I'll come back") &&
      h.includes('data-a="speedfin"') &&
      h.includes("Finish now with typical numbers")
  );
  chk(
    "the fast finish says what it does",
    h.includes("typical numbers, each marked Guess") && h.includes("Next Steps")
  );
  const n0 = G.chars.length;
  X("speedfin");
  const c = C();
  chk("the fast finish makes the profile", !G.demo && !!c && c.age === 31 && c.work === "Established", [
    G.demo,
    c && c.age,
  ]);
  chk(
    "the rounds that were skipped wait as questions",
    !!(c.x && c.x.later && c.x.later.includes("accts")),
    c.x && c.x.later
  );
  chk("the answers that were given are kept", (c.debtKinds || []).includes("Credit card balance"));
  chk("the numbers of the skipped rounds are typical: each one a Guess", !isSharp(c, "take") && !isSharp(c, "spend"));
  chk("the results open after it", !!SH && clean(ov()), junk(ov()));
  /* Dec 13 2026: on a wide screen the first plan is side by side */
  const css = require("fs").readFileSync(GAME_DIR + "index.html", "utf8");
  chk(
    "the first plan has a left part and a right part, side by side from 900 wide",
    ov().includes('class="rsrevg"') &&
      ov().includes('class="rsrevl"') &&
      ov().includes('class="rsrevr"') &&
      /@media \(min-width:900px\)\{\.sheet:has\(\.rsrevg\)\{max-width:1080px\}/.test(css)
  );
  closeSheet();

  /* START OVER */
  G = clone(G0);
  G.demo = true;
  W = null;
  SH = null;
  UX_NOSAMPLE = true; /* the harness hides the first screen. This part examines it. */
  /* the stand-in storage of the harness keeps nothing: use one that keeps, for this part */
  const ls0 = global.localStorage,
    mem = {};
  global.localStorage = {
    getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, v) => (mem[k] = String(v)),
    removeItem: k => delete mem[k],
  };
  go("home");
  chk("with no setup left in the middle, the first screen has no Start over", !app().includes("Start over"));
  toDebtsEnd();
  closeSheet(); /* the player leaves in the middle: the spot is kept on the device */
  go("home");
  chk("the spot of setup is kept", !!questSetupSpot());
  h = app();
  chk(
    "the first screen then offers Start over, as a button",
    h.includes('data-a="qlover" data-v="ask"') && h.includes(">Start over</button>")
  );
  X("qlover", "ask");
  h = app();
  chk(
    "Start over asks one time",
    h.includes("Clear your answers and start setup again?") && h.includes("No, keep them")
  );
  X("qlover", "no");
  chk("No keeps the answers", !!questSetupSpot() && !app().includes("Clear your answers"));
  X("qlover", "ask");
  X("qlover", "yes");
  chk("Yes clears them, and the button goes away", !questSetupSpot() && !app().includes("Start over"));
  global.localStorage = ls0;
  UX_NOSAMPLE = false;
  G = G0;
}
