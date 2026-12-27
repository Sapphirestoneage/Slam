/* ============================================================================
   SLAM the Game, test: tests/money-weather.js
   PURPOSE     Examine Money weather (run SLAM-GAME-ALL-1, order item 4): the copy of the web app's
               statements, levels and score is current; the level by hand at each edge; nothing shows
               under four answers; a line that is turned around; the taps, a second tap, Clear today;
               one entry for a day and the days before; the three numbers next to the feeling, with "not
               known yet" for a blank; the words describe and never judge, no red; the card for Home; the
               menu row, the spreadsheet rows, What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. Sample profiles that
               this file makes. The clock is pinned.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/weather.js, core/weathercore.js, features/built.js.
   ========================================================================= */
{
  pinClock("2026-12-10T15:00:00Z");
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
      debts: [{ k: "Credit card", amt: 9000, apr: 24, min: 220, high: true, s: true }],
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  D = derive(kai);
  const text = h => (h || ov()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "),
    fs = require("fs");

  /* ---- the copy of the web app ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_weather_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of the web app's weather is current", cp.status === 0, cp.stdout + cp.stderr);
  const reg = fs.readFileSync(GAME_DIR + "../js/registry/identity.js", "utf8");
  chk(
    "each statement and each level word of the game is in js/registry/identity.js",
    WEATHER_QUESTIONS.length === 6 &&
      WEATHER_QUESTIONS.every(q => reg.includes("'" + q.text + "'")) &&
      WEATHER_LEVELS.every(l => reg.includes("'" + l.word + "'"))
  );
  const src = fs.readFileSync(GAME_DIR + "features/weather.js", "utf8");
  chk(
    "the feature file writes no statement and no level of its own",
    !WEATHER_QUESTIONS.some(q => src.includes(q.text)) && !WEATHER_LEVELS.some(l => src.includes('"' + l.word + '"'))
  );

  /* ---- the level, by hand ---- */
  const lv = a => weatherScore(a).level;
  chk(
    "by hand: all calm (0,0,0,2,0,2) counts 0: Clear",
    lv([0, 0, 0, 2, 0, 2]) === "Clear" && weatherScore([0, 0, 0, 2, 0, 2]).score === 0
  );
  chk(
    "by hand: 1,1,0,2,0,2 counts 2: still Clear; one more makes Fair",
    lv([1, 1, 0, 2, 0, 2]) === "Clear" && lv([1, 1, 1, 2, 0, 2]) === "Fair"
  );
  chk(
    "by hand: 1,1,1,1,1,1 counts 6: Overcast",
    lv([1, 1, 1, 1, 1, 1]) === "Overcast" && weatherScore([1, 1, 1, 1, 1, 1]).score === 6
  );
  chk(
    "by hand: 2,2,2,0,2,0 counts 12: Storm",
    lv([2, 2, 2, 0, 2, 0]) === "Storm" && weatherScore([2, 2, 2, 0, 2, 0]).score === 12
  );
  chk(
    "by hand: lines 4 and 6 are turned around: a lot of clear thinking is calm",
    lv([0, 0, 0, 0, 0, 0]) === "Fair" && weatherScore([0, 0, 0, 0, 0, 0]).score === 4
  );
  chk("three answers: no weather yet", lv([2, 2, 2, null, null, null]) === null);
  chk(
    "four answers: scaled to six lines (2,2,null,0,null,2 counts 6 of 8, so 9: Storm)",
    weatherScore([2, 2, null, 0, null, 2]).score === 9 && lv([2, 2, null, 0, null, 2]) === "Storm"
  );

  /* ---- the sheet and the taps ---- */
  X("weather");
  let h = ov();
  chk(
    "the sheet opens with six lines and three answers each, clean",
    W.kind === "weather" &&
      clean(h) &&
      (h.match(/data-fid="wx:q"/g) || []).length === 6 &&
      (h.match(/data-a="wxset"/g) || []).length === 18,
    junk(h)
  );
  chk(
    "it says the two weeks and that the weather shows after four",
    text().includes("Over the last two weeks") && /0 of 6 answered\. The weather shows after 4\./.test(text())
  );
  chk("nothing is kept before a tap", !kai.x.wx);
  X("wxset", 1, 0);
  X("wxset", 1, 1);
  X("wxset", 0, 2);
  chk(
    "three taps: three answers kept for today, and still no word",
    wxToday(kai).a.join() === "1,1,0,,," &&
      wxOf(kai).level === null &&
      /3 of 6 answered/.test(text()) &&
      !/data-fid="wx:word"/.test(ov())
  );
  X("wxset", 2, 3);
  let Wx = wxOf(kai);
  chk(
    "the fourth answer: 1,1,0 and a calm line 4 count 2 on four lines, so 3 on six: A few clouds",
    Wx.level &&
      Wx.level.id === "Fair" &&
      Wx.level.word === "A few clouds" &&
      /data-fid="wx:word"/.test(ov()) &&
      text().includes("A few clouds")
  );
  X("wxset", 2, 4);
  X("wxset", 0, 5);
  Wx = wxOf(kai);
  chk(
    "six answers 1,1,0,2,2,0: counts 1+1+0+0+2+2 = 6: Clouds that stay a while",
    Wx.level.id === "Overcast" && Wx.answered === 6 && text().includes("Clouds that stay a while")
  );
  chk(
    "what the clouds are made of: the two lines that count the most, in the player's own answers",
    Wx.heavy.length === 2 &&
      /What the clouds are made of: Money came up in a tense moment with someone close \(a lot\); I feel I have a handle on what is coming this month \(not lately\)\./.test(
        text()
      ),
    text().slice(600, 1500)
  );
  chk(
    "where the sky is open: the lines that count nothing",
    Wx.light.length === 2 &&
      /Where the sky is open: I feel a knot when money comes up \(not lately\); I can think clearly about a money choice \(a lot\)\./.test(
        text()
      )
  );
  chk(
    "the sheet says it is a reading, not a grade",
    /It is not a grade, and it says nothing about what you did\./.test(text())
  );
  chk(
    "the score is not shown as a number of 12",
    !/\b6 of 12\b|out of 12|score/i.test(text().replace(/Show the math.*$/, ""))
  );
  X("wxset", 2, 4);
  chk("a second tap on the same answer takes it away", wxToday(kai).a[4] === null && wxOf(kai).answered === 5);
  X("wxset", 2, 4);
  X("wxset", 7, 0);
  X("wxset", 1, 9);
  X("wxset", "", 0);
  chk("an answer or a line that does not exist changes nothing", wxToday(kai).a.join() === "1,1,0,2,2,0");
  chk("one entry for the day", kai.x.wx.log.length === 1 && kai.x.wx.log[0].at === "2026-12-10");

  /* ---- the numbers next to the feeling ---- */
  chk(
    "three numbers of the game sit next to the feeling: free to spend, the emergency fund in months, high-interest debt",
    /Free to spend this month: \$\d/.test(text()) &&
      /Emergency fund: 1\.5 months of your spending/.test(text()) &&
      /High-interest debt: \$9,000/.test(text()),
    text().slice(-1400)
  );
  chk(
    "a feeling and a number are both named as real",
    /A feeling and a number can point different ways\. Both are real/.test(text())
  );
  chk(
    "the numbers do not move the weather",
    (() => {
      const a = wxOf(kai).level.id;
      kai.debts[0].amt = 90000;
      const b = wxOf(kai, derive(kai)).level.id;
      kai.debts[0].amt = 9000;
      return a === b;
    })()
  );
  chk(
    "no verdict word, no long dash, no broken number",
    !/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|should|healthy|unhealthy|\u2014|\bNaN\b|undefined/i.test(text()),
    text().match(/\bbad\b|\bgood\b|mistake|wrong|failed|\bbehind\b|should|healthy|unhealthy|\u2014|\bNaN\b|undefined/i)
  );
  chk(
    "no red, and no color that marks a level",
    !/red|#f00|#e5|#d3|var\(--bad\)|var\(--warn\)/i.test((ov().match(/style="[^"]*"/g) || []).join(" ")) &&
      !/var\(--(bad|red)\)/.test(src)
  );
  chk(
    "Show the math names the four levels with their ranges, from the copy, and has no line about growth",
    /Clear skies: 0 to 2\. A few clouds: 3 to 5\. Clouds that stay a while: 6 to 8\. Rough weather today: 9 to 12\./.test(
      text()
    ) && !/Assumes \d/.test(text())
  );

  /* ---- a storm ---- */
  [2, 2, 2, 0, 2, 0].forEach((v, i) => {
    if (wxToday(kai).a[i] !== v) X("wxset", v, i);
  });
  chk(
    "a storm: the word, one small step, and the way to Start from one worry; no alarm",
    wxOf(kai).level.id === "Storm" &&
      /data-fid="wx:storm"/.test(ov()) &&
      /one small step and nothing more/.test(text()) &&
      /data-a="worry"/.test(ov()) &&
      typeof ACT.worry === "function" &&
      !/danger|crisis|emergency!|urgent/i.test(text())
  );

  /* ---- the days before ---- */
  pinClock("2026-12-24T15:00:00Z");
  closeSheet();
  X("weather");
  chk(
    "two weeks later: today is empty, and the last reading is in the list of days before",
    wxToday(kai).kept === false &&
      wxOf(kai).level === null &&
      wxOf(kai).last.at === "2026-12-10" &&
      /Your weather before \(1\)/.test(text()) &&
      /Dec 10 2026: Rough weather today/.test(text())
  );
  [0, 0, 0, 2].forEach((v, i) => X("wxset", v, i));
  chk(
    "a new day is a new entry; the old one stays",
    kai.x.wx.log.length === 2 && wxOf(kai).level.id === "Clear" && wxOf(kai).past.length === 2
  );
  X("wxclear");
  chk(
    "Clear today's answers: today goes, the day before stays",
    kai.x.wx.log.length === 1 && kai.x.wx.log[0].at === "2026-12-10" && wxToday(kai).kept === false
  );
  kai.x.wx.log = Array.from({ length: 70 }, (_, i) => ({
    at: "2026-" + String(1 + Math.floor(i / 28)).padStart(2, "0") + "-" + String(1 + (i % 28)).padStart(2, "0"),
    a: [1, 1, 1, 1, 1, 1],
  }));
  X("wxset", 1, 0);
  chk("at most 60 days are kept, the newest last", kai.x.wx.log.length === 60 && kai.x.wx.log[59].at === "2026-12-24");
  kai.x.wx.log = [{ at: "2026-12-10", a: [2, 2, 2, 0, 2, 0] }, { bad: 1 }, null];
  chk("an entry that is not an entry is left out", wxOf(kai).past.length === 1);

  /* ---- the card for Home, the spreadsheet, the menu, What's built ---- */
  const card = wxHomeCard(kai, derive(kai));
  chk(
    "the card for Home: the last reading in words, and the way to the sheet",
    /data-sec="home-weather"/.test(card) &&
      text(card).includes("Rough weather today") &&
      /data-a="weather"/.test(card) &&
      text(card).includes("Dec 10 2026")
  );
  chk(
    "the card is on the list of Arrange Home, and the mode I go by how it feels shows it first",
    arrCards().some(x => x[0] === "weather") &&
      (() => {
        kai.x.dash = { mode: "feel" };
        const a = arrOf(kai).show[0];
        delete kai.x.dash;
        return a === "weather";
      })()
  );
  const B = wxBook(kai);
  chk(
    "the spreadsheet has the latest reading in words and its day",
    B.rows.find(r => r.id === "wx_level").v === "Rough weather today" &&
      B.rows.find(r => r.id === "wx_day").v === "Dec 10 2026" &&
      BOOK_PARTS.includes(wxBook)
  );
  chk(
    "the menu row is in My money, right after Am I okay?",
    (g => g.includes("weather") && g.indexOf("weather") === g.indexOf("okay") + 1)(
      MENU_GROUPS.find(g => g[0] === "money")[3]
    ) && MENU.some(m => m[1] === "weather")
  );
  chk(
    "find words: feel, stress, storm",
    ["feel", "stress", "storm"].every(w => MENU_WORDS.weather.includes(w))
  );
  const wb = WB.find(r => r[1] === "Money weather: how it feels, Clear to Storm");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    wb && wb[2] === "b" && wb[3]() === true,
    wb && wb[2]
  );
  chk("a tap changes no number of the plan", kai.take === 4200 && kai.spend === 3600 && kai.inv === 20000);
  closeSheet();

  /* ---- a profile with no numbers ---- */
  const nobody = newChar();
  nobody.take = 0;
  nobody.spend = 0;
  G.chars.push(nobody);
  G.active = G.chars.length - 1;
  D = derive(nobody);
  X("weather");
  const N0 = wxOf(nobody, D).nums;
  chk(
    "no numbers: each of the three is not known, never zero",
    N0.free === null && N0.cashMonths === null && N0.hiDebt === null
  );
  chk(
    "no numbers: the sheet says not known yet three times, and shows no $0",
    clean(ov()) && (text().match(/not known yet/g) || []).length === 3 && !/\$0\b/.test(text()),
    junk(ov())
  );
  chk(
    "no reading: the card for Home says not answered yet, and the spreadsheet has no row",
    /not answered yet/.test(text(wxHomeCard(nobody, D))) && wxBook(nobody).rows.length === 0
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  D = derive(C());
}
