/* ============================================================================
   SLAM the Game, test: tests/lever-link.js
   PURPOSE     Examine the biggest lever as a link: no money number and no name in it unless the player ticks the
               amount, a guess says so, an address with anything else is not read, and the landing shows the
               result with one button to find your own.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One profile that this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: account/leverlink.js, features/lever.js, account/door.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo0 = G.demo,
    from0 = LKF.from,
    R = r => Object.assign({ s: true, cf: 3 }, r),
    ivy = Object.assign(newChar(), {
      name: "Ivy",
      led: true,
      placed: true,
      age: 33,
      take: 4000,
      spend: 3000,
      incs: [R({ k: "A main job", amt: 4000 })],
      spends: [R({ k: "Home", amt: 3000 })],
      cashes: [R({ k: "Checking", amt: 2000 })],
      invs: [],
      debts: [],
      x: {},
    });
  G.demo = false;
  G.chars.push(ivy);
  G.active = G.chars.length - 1;
  syncAll(ivy);
  save();
  go("home");
  X("lever");
  chk("the levers have one button to share", (ov().match(/data-a="lvopen" data-v="share"/g) || []).length === 1);
  X("lvopen", "share");
  const p = lkfPick(lvRank(C(), derive(C()))),
    link = () => /id="lkurl"[^>]*value="([^"]*)"/.exec(ov())[1].replace(/&amp;/g, "&");
  chk("the share screen draws clean", clean(ov()) && ov().includes(LKF_NAMES[p.x.k][0]), junk(ov()));
  chk(
    "no money number and no name are in the link or on the screen",
    !/yr=|\$\d|Ivy/.test(link() + ov()) && link().includes("?lever=" + p.x.k),
    link()
  );
  X("lkfamt");
  chk(
    "ticked: the amount is in the link, and the screen says which",
    link().endsWith("&yr=" + Math.round(p.x.yr)) && ov().includes(money(Math.round(p.x.yr))),
    link()
  );
  X("lkfamt");
  chk("unticked: it is out again", !/yr=/.test(link()));
  /* by hand: spending $3,000 a month, a tenth is $300, times 12 */
  chk(
    "by hand: a tenth of $36,000 is $3,600",
    lkfUrl({ k: "spend", yr: 3600 }, true, true, "https://x.y/game/?a=1#b") ===
      "https://x.y/game/?lever=spend&guess=1&yr=3600"
  );
  const r = lkfRead("?lever=spend&guess=1&yr=3600");
  chk("a link reads back as it was made", r.k === "spend" && r.guess && r.yr === 3600);
  chk(
    "anything else in an address is not read",
    lkfRead("?lever=<b>x") === null &&
      lkfRead("?lever=constructor") === null &&
      lkfRead("") === null &&
      lkfRead("?lever=earn&yr=<i>").yr === null &&
      lkfRead("?lever=earn&yr=99999999").yr === null &&
      lkfRead("?lever=earn&yr=0").yr === null
  );
  LKF.from = null;
  chk("no link: the landing is as before", lkfPeek() === "" && /Example result/.test(doorHtml(false)));
  LKF.from = r;
  const d = doorHtml(false);
  chk(
    "with a link: the landing shows the result, says it is a guess, and leads to the page with no account",
    /Spend less/.test(d) &&
      /\$3,600 a year/.test(d) &&
      /stands on a guess/.test(d) &&
      !/Example result/.test(d) &&
      d.includes('href="../biggest-lever.html?from=share"') &&
      /data-door="start"/.test(d)
  );
  chk("that page is there", require("fs").existsSync(GAME_DIR + "../biggest-lever.html"));
  X("lever");
  chk("inside a game: one line above the player's own levers", /data-fid="lk:from"/.test(ov()) && clean(ov()));
  X("close");
  LKF.from = from0;
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
