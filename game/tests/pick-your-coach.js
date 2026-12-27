/* ============================================================================
   SLAM the Game, test: tests/pick-your-coach.js
   PURPOSE     Examine "Pick your coach" (2026-12-13): the row under My account, the sheet with the coaches
               of the list, Pick and Leave, the words when the database is not ready, and the switch "Let
               players pick you" of the coach page. The database rules have their own test
               (test/doors.test.js of the main app).
   INPUT       The game scripts, loaded by harness.cjs. A stand-in for the database functions.
   OUTPUT      One result for each chk() call.
   DEPENDS ON  tests/harness.cjs. Examines: account/roles.js (cpkParts, cpkSheet, cpkLoad, cpkDo,
               acctCoachRow, roListingHTML), account/supa.js (suAcctSheet).
   ========================================================================= */
{
  const calls = [],
    DB = {
      list: [
        { coach: "c1", name: "Coach Cal", mine: false },
        { coach: "c2", name: null, mine: true },
      ],
      fail: false,
    },
    sb0 = SUPA.sb,
    on0 = SUPA.on;
  SUPA.on = true;
  SUPA.sb = {
    rpc: async (fn, a) => {
      calls.push(fn + (a && a.c ? ":" + a.c : ""));
      if (DB.fail)
        return {
          error: DB.lost
            ? { message: "Failed to fetch" }
            : { code: "PGRST202", message: "Could not find the function" },
        };
      if (fn === "pick_coach") DB.list.forEach(x => x.coach === a.c && (x.mine = true));
      if (fn === "leave_coach")
        DB.list = DB.list
          .filter(x => !(x.coach === a.c && x.name == null))
          .map(x => (x.coach === a.c ? Object.assign({}, x, { mine: false }) : x));
      return { data: fn === "coach_directory" ? DB.list.map(x => Object.assign({}, x)) : null };
    },
  };
  const P = cpkParts(DB.list);
  chk(
    "the list has two parts: your coaches, then the coaches you can pick",
    P.mine.length === 1 && P.others.length === 1 && P.others[0].name === "Coach Cal"
  );
  chk("a coach of yours who gave no name shows as Your coach", P.mine[0].name === "Your coach");
  chk(
    "My account has the row, as a button",
    acctCoachRow().includes('data-a="coachpick"') && acctCoachRow().includes("Pick your coach")
  );
  (async () => {
    X("coachpick");
    chk("the sheet opens and says it is looking", W.kind === "coachpick" && ov().includes("Looking for coaches"));
    await cpkLoad();
    let h = ov();
    chk(
      "it shows each coach by name, with Pick or Leave",
      h.includes("Coach Cal") &&
        h.includes('data-a="cpkpick" data-v="c1"') &&
        h.includes('data-a="cpkleave" data-v="c2"') &&
        clean(h),
      junk(h)
    );
    chk("it says what a coach sees", h.includes('only while "Share with my coach" is on'));
    chk("no email is on the sheet", !h.includes("@"));
    await cpkDo("pick_coach", "c1", "Picked.");
    h = ov();
    chk(
      "Pick ties the player to that coach and reads the list again",
      calls.includes("pick_coach:c1") && h.includes('data-a="cpkleave" data-v="c1"') && h.includes("Picked.")
    );
    await cpkDo("leave_coach", "c2", "You left that coach.");
    h = ov();
    chk(
      "Leave removes that coach",
      calls.includes("leave_coach:c2") && !h.includes('data-v="c2"') && h.includes("You left that coach.")
    );
    DB.fail = true;
    await cpkLoad();
    chk(
      "while the list is not on, the player reads that in plain words, with what works now",
      ov().includes("Picking a coach from a list isn't on yet. An invite link from your coach works now.") &&
        !/database/i.test(ov())
    );
    DB.lost = true;
    await cpkLoad();
    chk(
      "a lost connection is not called a list that is off: it says so, with Try again",
      ov().includes("The list of coaches did not load.") && ov().includes("Try again") && !ov().includes("isn't on yet")
    );
    closeSheet();
    /* the coach page */
    chk(
      "the coach's switch is off at first, with the reason for the name",
      roListingHTML({ listed: false, display: "" }).includes("Show me on the list") &&
        roListingHTML({ listed: false }).includes("never see your email")
    );
    chk(
      "when it is on, the coach can change the name or leave the list",
      roListingHTML({ listed: true, display: "Coach Cal" }).includes("Take me off the list") &&
        roListingHTML({ listed: true, display: "Coach Cal" }).includes('value="Coach Cal"')
    );
    chk(
      "only when the list is not there, the coach reads that, and what works now",
      roListingHTML({ wait: true, missing: true }).includes(
        "Picking a coach from a list isn't on yet. Your invite link works now."
      ) &&
        !roListingHTML({ wait: true }).includes("isn't on yet") &&
        !/database/i.test(roListingHTML({ wait: true }))
    );
    const src = require("fs").readFileSync(
      GAME_DIR + "../supabase/migrations/20261213160000_pick_your_coach.sql",
      "utf8"
    );
    chk(
      "the database file is closed to a person who is not signed in",
      (src.match(/from public, anon;/g) || []).length === 4
    );
    SUPA.sb = sb0;
    SUPA.on = on0;
  })();
}
