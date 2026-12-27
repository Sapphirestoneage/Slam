/* ============================================================================
   SLAM the Game, test: tests/risk-guesses.js
   PURPOSE     Examine Risk guesses (run SLAM-GAME-ALL-1, order item 3): a guess needs words, a level of
               how sure and a day; nothing is asked before its day; on the day Home has one row and the
               sheet asks; the record counts by level, by hand; luck or skill is the player's tap; a
               checked guess stays; the sample game keeps nothing; the spreadsheet rows; What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/guesses.js, screens/ui-home.js, features/built.js.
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
      inv: 20000,
      spends: [{ k: "Home", amt: 3600, s: true }],
      cashes: [{ k: "Checking", amt: 5400, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    today = todayISO();

  /* ---- the record, by hand ---- */
  const mk = (p, out, why) => ({ id: 0, t: "x", p, made: "2026-01-01", due: "2026-02-01", out, why });
  let R = guRecord([
    mk(8, "yes", "skill"),
    mk(8, "yes"),
    mk(8, "no", "luck"),
    mk(8, "yes", "both"),
    mk(6, "no"),
    mk(9),
    mk(7),
  ]);
  chk("seven guesses, five checked, three happened, two wait", R.checked === 5 && R.yes === 3 && R.open === 2);
  chk("at 8 times of 10: 3 of 4 happened", (l => l && l.n === 4 && l.yes === 3)(R.levels.find(l => l.p === 8)));
  chk("at 6 times of 10: 0 of 1", (l => l && l.n === 1 && l.yes === 0)(R.levels.find(l => l.p === 6)));
  chk("a level with no checked guess is not a row", R.levels.length === 2);
  chk("what 8 of 10 says of 4 guesses: 3.2", Math.abs(R.levels.find(l => l.p === 8).said - 3.2) < 1e-9);
  chk(
    "under ten at a level is marked as few",
    R.levels.every(l => l.few)
  );
  chk(
    "the player's own read is counted, and the rest is left open",
    R.why.skill === 1 && R.why.luck === 1 && R.why.both === 1 && R.whyOpen === 2
  );
  chk("ten checked at one level is not few", !guRecord(Array.from({ length: 10 }, () => mk(7, "yes"))).levels[0].few);
  chk("no guess: an empty record", guRecord([]).checked === 0 && guRecord([]).levels.length === 0);

  /* ---- writing a guess ---- */
  X("guesses");
  let h = ov();
  chk(
    "the sheet opens clean, with no record yet",
    W.kind === "guesses" && clean(h) && /data-fid="gu:norecord"/.test(h),
    junk(h)
  );
  chk(
    "five levels of how sure and four days to check",
    (h.match(/data-a="gup"/g) || []).length === 5 && (h.match(/data-a="gudays"/g) || []).length === 4
  );
  chk("it says the words are kept in the saved game", /Your words are kept in your saved game/.test(text()));
  X("guadd");
  chk("no words: it asks for them, and keeps nothing", /Type the guess first/.test(text()) && guList(kai).length === 0);
  W.o.gu_t = "  My side work brings in <b>$500</b> a month by June  ";
  X("guadd");
  chk("no level: it asks how sure", /Tap how sure you are/.test(text()) && guList(kai).length === 0);
  X("gup", "8");
  X("guadd");
  chk("no day: it asks when to check", /Tap when to check/.test(text()) && guList(kai).length === 0);
  X("gudays", "91");
  chk(
    "the taps stay lit and the words stay typed",
    /class="chip sm on" data-a="gup" data-v="8"/.test(ov()) &&
      /class="chip sm on" data-a="gudays" data-v="91"/.test(ov()) &&
      /value="[^"]*side work/.test(ov())
  );
  X("gup", "4");
  chk("a level that is not offered changes nothing", W.p === 8);
  X("guadd");
  let g = guList(kai)[0];
  chk(
    "the guess is kept: the words trimmed, the level, today, the day to check",
    guList(kai).length === 1 &&
      g.t === "My side work brings in <b>$500</b> a month by June" &&
      g.p === 8 &&
      g.made === today &&
      g.due === addDays(today, 91) &&
      !g.out,
    JSON.stringify(g)
  );
  h = ov();
  chk(
    "the player's words are shown as text, never as markup",
    !/<b>\$500<\/b>/.test(h) && /&lt;b&gt;\$500/.test(h) && clean(h),
    junk(h)
  );
  chk("it says when the game asks", /Written down\. The game asks on /.test(text()));
  chk("the form is empty again", !W.p && !W.days && !W.o.gu_t);
  chk(
    "before its day: nothing is asked, on the sheet or on Home",
    guDue(kai).length === 0 && !/data-fid="gu:due"/.test(h) && !/data-fid="gu:home"/.test(homeGuessNote())
  );
  X("guout", "yes", String(g.id));
  chk("an answer before the day is not taken", !guList(kai)[0].out);
  chk("a guess changes no number of the plan", kai.take === 4200 && kai.spend === 3600 && kai.inv === 20000);

  /* ---- the day comes ---- */
  kai.x.gu.list[0].due = addDays(today, -1);
  kai.x.gu.list[0].made = addDays(today, -92);
  chk("on its day the guess is due", guDue(kai).length === 1);
  const row = homeGuessNote();
  chk(
    "Home has one row, with the player's words as text",
    /data-fid="gu:home"/.test(row) &&
      /A guess you wrote down has reached its day/.test(row) &&
      !/<b>\$500<\/b>/.test(row)
  );
  G.demo = true;
  chk("the sample game has no such row", !/gu:home/.test(homeGuessNote()));
  G.demo = false;
  X("guesses");
  h = ov();
  chk(
    "the sheet asks what happened, with what was said",
    /data-fid="gu:due"/.test(h) && /said it would happen 8 times of 10\. What happened\?/.test(text())
  );
  X("gulater", String(g.id));
  chk("Not known yet: it asks again in a month", guList(kai)[0].due === addDays(today, 30) && guDue(kai).length === 0);
  kai.x.gu.list[0].due = today;
  X("guesses");
  X("guout", "maybe", String(g.id));
  chk("an answer that is not one of the two is not taken", !guList(kai)[0].out);
  X("guout", "yes", String(g.id));
  g = guList(kai)[0];
  chk("It happened: kept, with the day it was checked", g.out === "yes" && g.on === today && guDue(kai).length === 0);
  h = ov();
  chk(
    "the record shows 1 of 1 at 8 times of 10, and says that it tells little yet",
    /You said 8 times of 10/.test(text()) && /1 of 1 happened/.test(text()) && /say little yet/.test(text()),
    text().slice(0, 1200)
  );
  X("guwhy", "luck", String(g.id));
  chk(
    "luck or skill is the player's tap",
    guList(kai)[0].why === "luck" &&
      /Your own read of 1: 0 mostly my reasoning, 1 mostly luck, 0 some of both\./.test(text()),
    text().slice(-900)
  );
  X("guwhy", "luck", String(g.id));
  chk("a second tap takes it away", !guList(kai)[0].why);
  X("gudrop", String(g.id));
  chk("a checked guess stays in the record", guList(kai).length === 1);
  X("guout", "no", String(g.id));
  chk("an answer given is not changed by a second tap", guList(kai)[0].out === "yes");
  chk(
    "no verdict word, no long dash, never the word probability",
    !/\bbad\b|mistake|wrong|failed|behind|should have|probability|\u2014|NaN|undefined/i.test(text()),
    text().match(/\bbad\b|mistake|wrong|failed|behind|should have|probability|\u2014|NaN|undefined/i)
  );

  /* ---- a guess that waits can go ---- */
  W.o.gu_t = "Rent goes up at renewal";
  X("gup", "7");
  X("gudays", "30");
  X("guadd");
  chk(
    "a second guess gets its own id and waits",
    guList(kai).length === 2 && guList(kai)[1].id === 2 && /data-fid="gu:open"/.test(ov())
  );
  X("gudrop", "2");
  chk("Remove takes a waiting guess away", guList(kai).length === 1);

  /* ---- the sample game, the spreadsheet, the menu, What's built ---- */
  G.demo = true;
  X("guesses");
  W.o.gu_t = "x";
  X("gup", "6");
  X("gudays", "30");
  const before = JSON.stringify(C().x && C().x.gu);
  X("guadd");
  chk(
    "the sample game keeps no guess and says why",
    JSON.stringify(C().x && C().x.gu) === before && /This is the sample game/.test(text())
  );
  G.demo = false;
  closeSheet();
  const B = guBook(kai),
    v = k => (B.rows.find(r => r.id === k) || {}).v;
  chk(
    "the spreadsheet has the counts, with a formula for what the level says",
    v("gu_all") === 1 &&
      v("gu_checked") === 1 &&
      v("gu_n8") === 1 &&
      v("gu_y8") === 1 &&
      B.rows.find(r => r.id === "gu_s8").f === "={gu_n8}*8/10" &&
      Math.abs(v("gu_s8") - 0.8) < 1e-9
  );
  chk("no guess: no spreadsheet rows", guBook(newChar()).rows.length === 0);
  const mrow = MENU.find(m => m[1] === "guesses");
  chk(
    "the menu row is in Plans and what-ifs",
    !!mrow && MENU_GROUPS.find(x => x[0] === "plans")[3].includes("guesses")
  );
  const wb = WB.find(r => r[1] === "Risk guesses you write down, checked later: luck or skill");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}

/* ---- the row is on the real Home ---- */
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
      inv: 20000,
    });
  kai.x.gu = {
    n: 1,
    list: [{ id: 1, t: "Rent goes up at renewal", p: 7, made: addDays(todayISO(), -40), due: todayISO() }],
  };
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const more0 = HOME_MORE;
  HOME_MORE = false; /* the short Home: what a player sees first */
  const h = home();
  chk(
    "Home, as it is drawn, has the row of the guess that is due",
    /data-fid="gu:home"/.test(h) && /Rent goes up at renewal/.test(h),
    h.length
  );
  chk(
    "on the first view: above Your next win and above See all of Home, and one time only",
    HOME_MORE === false &&
      h.indexOf('data-fid="gu:home"') < h.indexOf("rswin") &&
      h.indexOf('data-fid="gu:home"') < h.indexOf('data-a="homemore"') &&
      h.split('data-fid="gu:home"').length === 2,
    [HOME_MORE, h.indexOf('data-fid="gu:home"'), h.indexOf("rswin"), h.indexOf('data-a="homemore"')].join()
  );
  kai.x.gu.list[0].out = "yes";
  chk("answered: the row is gone", !/data-fid="gu:home"/.test(home()));
  HOME_MORE = more0;
  X("guesses");
  chk("Show the math names no growth rate: this sheet uses none", !/growth a year/.test(ov()));
  closeSheet();
  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
