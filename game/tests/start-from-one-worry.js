/* ============================================================================
   SLAM the Game, test: tests/start-from-one-worry.js
   PURPOSE     Examine Start from one worry (run SLAM-GAME-ALL-1, order item 2): the copy of the web app's
               worries is current, each worry leads to one screen of the game that exists, the three
               groups, a tap on a worry, the button that opens its screen, the steps ticked and unticked,
               a second worry, the menu row and the row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: data/worries.js (made by tools/game_worries_build.mjs),
               features/worry.js, features/built.js.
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
      .replace(/\s+/g, " ");

  /* ---- the copy, and where each worry leads ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_worries_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of js/worries.js is current", cp.status === 0, cp.stdout + cp.stderr);
  chk(
    "three groups, and each worry is in one of them",
    WEB_WORRY_GROUPS.length === 3 && WEB_WORRIES.every(w => WEB_WORRY_GROUPS.some(g => g[0] === w.group))
  );
  chk(
    "each worry has words and first steps",
    WEB_WORRIES.length >= 20 && WEB_WORRIES.every(w => w.label && w.steps.length >= 2)
  );
  const none = WEB_WORRIES.filter(w => !wrGo(w.id)).map(w => w.id);
  chk("each worry of the web app's list leads to one screen of the game that exists", none.length === 0, none.join());
  chk(
    "no screen is named for a worry that is not on the list",
    Object.keys(WR_GO).every(id => WEB_WORRIES.some(w => w.id === id))
  );
  chk(
    "each name on a button is plain words",
    Object.values(WR_GO).every(g => g[1] && !/[_{}]/.test(g[1]))
  );
  const src = require("fs").readFileSync(GAME_DIR + "features/worry.js", "utf8");
  chk("no worry's words are written in the screen file", !WEB_WORRIES.some(w => src.indexOf(w.label) >= 0));

  /* ---- the screen ---- */
  chk("the menu has the row, in My money", MENU.some(m => m[1] === "worry") && MENU_GROUPS[0][3].includes("worry"));
  chk("nothing picked: no worry", wrOf(kai) === null);
  X("worry");
  let h = ov();
  chk(
    "the sheet opens clean on the group Money",
    clean(h) && /My debt feels out of control/.test(h) && !/I lost my job/.test(h),
    junk(h)
  );
  X("wrgroup", "work");
  chk("a tap on a group opens it", /I lost my job/.test(ov()) && !/My debt feels out of control/.test(ov()));
  X("wrpick", "nosuch");
  chk("a worry that is not on the list is not kept", !(kai.x && kai.x.worry));
  X("wrpick", "lostJob");
  h = ov();
  chk("a tap keeps the worry", kai.x.worry.id === "lostJob");
  chk(
    "the one screen is one button",
    (h.match(/data-a="wropen"/g) || []).length === 1 && /Open: If the pay stopped: what to use first/.test(text())
  );
  const w = WEB_WORRIES.find(x => x.id === "lostJob");
  chk(
    "the first steps are the web app's, each one a tap",
    w.steps.every(s => text().indexOf(s) >= 0) && (h.match(/data-a="wrstep"/g) || []).length === w.steps.length
  );
  chk("none ticked yet", /First steps, 0 of 4 ticked/.test(text()));
  const before = JSON.stringify(derive(kai).nw);
  X("wrstep", "0");
  X("wrstep", "2");
  chk(
    "two ticks are kept and counted",
    wrOf(kai).n === 2 && /First steps, 2 of 4 ticked/.test(text()) && /aria-pressed="true"/.test(ov())
  );
  X("wrstep", "0");
  chk("a second tap unticks", wrOf(kai).n === 1 && !kai.x.worry.done[0]);
  chk("a tick changes no number of the plan", JSON.stringify(derive(kai).nw) === before);
  X("wropen");
  chk("the button opens that one screen", W.kind !== "worry" && SH && clean(ov()), W.kind);
  X("worry");
  chk(
    "back on the sheet, the worry and its ticks are still there",
    /I lost my job/.test(text()) && /1 of 4 ticked/.test(text())
  );
  X("wrother");
  chk("Something else is on my mind: the list again", /data-a="wrpick"/.test(ov()));
  X("wrgroup", "money");
  X("wrpick", "wholeLife");
  h = ov();
  chk("a new worry starts with no ticks", kai.x.worry.id === "wholeLife" && wrOf(kai).n === 0);
  chk(
    "a worry with reasons shows them folded",
    /Why this is on the list/.test(h) && /Open: Insurance needs/.test(text())
  );
  chk(
    "clean, no verdict word, no long dash",
    clean(h) && !/\bbad\b|mistake|failed|should have|\u2014/i.test(text()),
    junk(h)
  );
  /* each worry opens its screen with no error */
  const bad = [];
  WEB_WORRIES.forEach(x => {
    X("worry");
    X("wrother");
    X("wrpick", x.id);
    try {
      X("wropen");
      if (!clean(ov()) || W.kind === "worry") bad.push(x.id);
    } catch (e) {
      bad.push(x.id + ": " + e.message);
    }
  });
  chk("each of the worries opens its screen clean", bad.length === 0, bad.join(" | "));
  const row = btRows().find(x => x.n === "Start from one worry");
  chk("What's built: the row is built and opens the screen", row && row.st === "b" && row.a === "worry", row && row.st);
  X("close");

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
