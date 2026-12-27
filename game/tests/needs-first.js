/* ============================================================================
   SLAM the Game, test: tests/needs-first.js
   PURPOSE     Examine Needs first, the life pyramid lens (run SLAM-GAME-ALL-1, order item 4): the copy
               of the web app's lens is current and gives the same result as the web app's own file; the
               levels by hand; where a kind of spending starts; the player's taps, a second tap; a kind
               that waits is "not on a level yet" and is in no level; the lowest level with nothing on
               it; no spending is "not known yet"; no verdict word and no color for a level; the card
               for Home; the menu row, the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Sample profiles that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/pyramid.js, core/lenscore.js, features/built.js.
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
        { k: "Home", amt: 1500, s: true },
        { k: "Food", amt: 600, s: true },
        { k: "Getting around", amt: 300, s: true },
        { k: "Bills and subscriptions", amt: 400, s: true },
        { k: "Fun and everything else", amt: 800, s: true },
      ],
      cashes: [{ k: "Checking", amt: 5400, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    fs = require("fs"),
    cpx = require("child_process"),
    src = fs.readFileSync(GAME_DIR + "features/pyramid.js", "utf8");

  /* ---- the copy of the web app ---- */
  const cp = cpx.spawnSync(process.execPath, [GAME_DIR + "../tools/game_lenses_build.mjs", "--check"], {
    encoding: "utf8",
  });
  chk("the copy of the web app's lens is current", cp.status === 0, cp.stdout + cp.stderr);
  const cats = pyrCats(kai),
    place = { "Fun and everything else": "belonging" },
    web = cpx.spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { lnPyramid } from ${JSON.stringify("file://" + require("path").resolve(GAME_DIR + "../js/math/lenses.js"))}; console.log(JSON.stringify(lnPyramid(${JSON.stringify(cats)}, ${JSON.stringify(place)})));`,
      ],
      { encoding: "utf8" }
    );
  chk(
    "the game's copy gives the same result as js/math/lenses.js for the same lines",
    web.status === 0 && web.stdout.trim() === JSON.stringify(lnPyramid(cats, place)),
    web.stderr.slice(0, 300)
  );
  chk(
    "the feature file adds nothing up and names no level of its own",
    !/reduce\(|\+=/.test(src) && !/"Basics"|"Safety"|"Belonging"/.test(src)
  );

  /* ---- the lens, by hand ---- */
  chk(
    "the lines handed in: the five kinds, with the web app's group for three of them",
    cats.length === 5 &&
      cats[0].key === "Accommodation" &&
      cats[1].key === "Food" &&
      cats[2].key === "Transportation" &&
      cats[3].key === null &&
      cats[4].key === null
  );
  let P = pyrOf(kai);
  chk(
    "the start: Home, Food and Getting around on Basics; the two mixed kinds wait",
    P.cats.slice(0, 3).every(x => x.at === "basics" && !x.own) &&
      P.cats[3].at === null &&
      P.cats[4].at === null &&
      P.waiting.length === 2
  );
  chk(
    "by hand: Basics 1,500 + 600 + 300 = 2,400, all of what is placed; 1,200 waits",
    P.ready &&
      P.levels[0].amt === 2400 &&
      P.base === 1 &&
      P.placedTotal === 2400 &&
      P.unplaced === 1200 &&
      P.total === 3600
  );
  chk(
    "a kind that waits is in no level",
    P.levels.slice(1).every(l => l.amt === 0 && l.cats.length === 0)
  );
  chk("the lowest level with nothing on it: Safety", P.open && P.open.id === "safety");

  /* ---- the sheet and the taps ---- */
  X("pyramid");
  let h = ov();
  chk(
    "the sheet opens clean, with five levels and five kinds",
    W.kind === "pyramid" &&
      clean(h) &&
      (h.match(/data-level="/g) || []).length === 5 &&
      (h.match(/data-cat="/g) || []).length === 5 &&
      (h.match(/data-a="pyrset"/g) || []).length === 25,
    junk(h)
  );
  chk("Purpose is on top and Basics at the base", h.indexOf('data-level="purpose"') < h.indexOf('data-level="basics"'));
  chk("it says there is no right shape", /There is no right shape/.test(text()));
  chk(
    "the two kinds that wait say Not on a level yet, and the words say what waits",
    (h.match(/Not on a level yet/g) || []).length === 2 && /\$1,200 a month is not on a level yet\./.test(text())
  );
  chk(
    "the three that start are marked A start",
    (h.match(/>A start</g) || []).length === 3 && /0 of 5 placed by you/.test(text())
  );
  chk(
    "a level with nothing says nothing yet, and shows no $0 and no 0%",
    /nothing yet/.test(text()) && !/\$0\b|\b0%/.test(text().replace(/Show the math.*$/, ""))
  );
  chk(
    "the lowest level with nothing on it is named with its words",
    /The lowest level with nothing on it: Safety \(cover for when something breaks\)\./.test(text())
  );
  X("pyrset", "safety", "Bills and subscriptions");
  X("pyrset", "belonging", "Fun and everything else");
  P = pyrOf(kai);
  chk(
    "two taps: Safety 400, Belonging 800, nothing waits",
    kai.x.pyr["Bills and subscriptions"] === "safety" &&
      P.levels[1].amt === 400 &&
      P.levels[2].amt === 800 &&
      P.unplaced === 0 &&
      P.own === 2
  );
  chk(
    "by hand: the base is 2,400 of 3,600 = 67%, and 800 a month is above safety",
    Math.round(P.base * 100) === 67 &&
      P.above === 800 &&
      /67% of what is on a level is the base, and \$800 a month goes to your people, growth and purpose\./.test(text()),
    text().slice(300, 900)
  );
  chk(
    "the lowest level with nothing on it is now Growth",
    P.open.id === "growth" && /The lowest level with nothing on it: Growth/.test(text())
  );
  X("pyrset", "growth", "Home");
  chk(
    "a kind with a start moves to the player's level",
    pyrOf(kai).cats[0].at === "growth" && pyrOf(kai).cats[0].own === true && pyrOf(kai).levels[0].amt === 900
  );
  X("pyrset", "growth", "Home");
  chk(
    "a second tap on the player's own level takes it back to the start",
    !("Home" in kai.x.pyr) && pyrOf(kai).cats[0].at === "basics" && pyrOf(kai).cats[0].own === false
  );
  X("pyrset", "nosuch", "Home");
  X("pyrset", "growth", "No such kind");
  chk("a level or a kind that does not exist changes nothing", Object.keys(kai.x.pyr).length === 2);
  chk(
    "the bars: Basics is 67 wide, Safety 11, Belonging 22",
    /data-level="basics"[^]*?width:67%/.test(ov()) &&
      /data-level="safety"[^]*?width:11%/.test(ov()) &&
      /data-level="belonging"[^]*?width:22%/.test(ov())
  );
  chk(
    "the picture says the month aloud",
    ov().includes('aria-label="Your month by level: Basics $2,400, Safety $400, Belonging $800, Growth $0, Purpose $0"')
  );
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|\bonly\b|should|too much|too little|healthy|ideal|\u2014|\bNaN\b|undefined/i.test(
      text()
    ),
    text().match(
      /\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|\bonly\b|should|too much|too little|healthy|ideal|\u2014|\bNaN\b|undefined/i
    )
  );
  chk(
    "one color for each level, and no red in the file",
    !/var\(--(bad|red|warn|good)\)|#f00|color:\s*red/i.test(src) &&
      (ov().match(/background:var\(--sap\)/g) || []).length === 5
  );
  chk(
    "Show the math: the sum by level, what is left out, the source of the levels, and no line about growth of money",
    /Basics \$2,400 \+ Safety \$400 \+ Belonging \$800 \+ Growth \$0 \+ Purpose \$0 = \$3,600\./.test(text()) &&
      /Payments to a debt and money saved are not spending/.test(text()) &&
      /Abraham Maslow's pyramid of needs \(1943\), used as a loose picture/.test(text()) &&
      !/Assumes \d/.test(text())
  );
  chk("a tap changes no number of the plan", kai.spend === 3600 && kai.spends[0].amt === 1500);
  kai.spends[1].s = false;
  drawSheet();
  chk(
    "a line that is a guess marks the picture Guess",
    pyrOf(kai).guess === true && /data-fid="pyr:words"[^]*?>Guess</.test(ov())
  );
  kai.spends[1].s = true;

  /* ---- the card for Home, the spreadsheet, the menu, What's built ---- */
  const card = pyrHomeCard(kai);
  chk(
    "the card for Home: the picture, the words and the way to the sheet",
    /data-sec="home-pyramid"/.test(card) &&
      (card.match(/data-level="/g) || []).length === 5 &&
      /67% base/.test(text(card)) &&
      /data-a="pyramid"/.test(card)
  );
  chk(
    "the card is on the list of Arrange Home, and the mode Basics first shows it first",
    arrCards().some(x => x[0] === "pyramid") &&
      (() => {
        kai.x.dash = { mode: "needs" };
        const a = arrOf(kai).show[0];
        delete kai.x.dash;
        return a === "pyramid";
      })()
  );
  const B = pyrBook(kai);
  chk(
    "the spreadsheet has each level's month and the share on the base as a formula",
    B.rows.find(r => r.id === "pyr_basics").v === 2400 &&
      B.rows.find(r => r.id === "pyr_safety").v === 400 &&
      B.rows.find(r => r.id === "pyr_base").f ===
        "={pyr_basics}/({pyr_basics}+{pyr_safety}+{pyr_belonging}+{pyr_growth}+{pyr_purpose})" &&
      Math.abs(B.rows.find(r => r.id === "pyr_base").v - 2 / 3) < 1e-9 &&
      BOOK_PARTS.includes(pyrBook)
  );
  chk(
    "the menu row is in My money",
    MENU.some(m => m[1] === "pyramid") && MENU_GROUPS.find(g => g[0] === "money")[3].includes("pyramid")
  );
  chk(
    "find words: needs, maslow, basics",
    ["needs", "maslow", "basics"].every(w => MENU_WORDS.pyramid.includes(w))
  );
  const wb = WB.find(r => r[1] === "Needs first: the life pyramid lens");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );
  closeSheet();

  /* ---- a profile with no spending ---- */
  const nobody = newChar();
  nobody.take = 0;
  nobody.spend = 0;
  nobody.spends = [];
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  X("pyramid");
  chk(
    "no spending: the sheet says not known yet, with a way to add it, and no picture and no $0",
    clean(ov()) &&
      /data-fid="pyr:empty"/.test(ov()) &&
      /Not known yet\. This fills in when the game has your spending for one month\./.test(text()) &&
      !/data-level=/.test(ov()) &&
      !/\$0\b/.test(text()) &&
      /data-a="sharp" data-v="spend"/.test(ov()),
    junk(ov())
  );
  chk(
    "no spending: the card for Home says not known yet, and the spreadsheet has no row",
    /not known yet/i.test(text(pyrHomeCard(nobody))) && pyrBook(nobody).rows.length === 0
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
