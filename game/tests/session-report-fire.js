/* ============================================================================
   SLAM the Game, test: tests/session-report-fire.js
   PURPOSE     Examine the FIRE dashboard, the session summary and the plan report (run SLAM-GAME-ALL-1,
               order item 2): the copy of the web app's math is current, the rows against the same numbers
               worked out by hand, the tiles read from the rows, the game's own FI number beside them, the
               summary of a first visit and of a later visit (what moved, a later date said as
               Recalculating), the report with its print button, the menu row, the spreadsheet rows, and the
               row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: core/firesheet.js (made by tools/game_firesheet_build.mjs),
               features/firedash.js, features/built.js.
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
      death: 90,
      take: 4200,
      spend: 3600,
      inv: 20000,
      debt: 9000,
    });
  G.demo = false;
  G.chars.push(kai);
  G.active = G.chars.length - 1;
  pinClock("2026-12-27T15:00:00Z");

  /* ---- the copy of the web app's math ---- */
  const cp = require("child_process").spawnSync(
    process.execPath,
    [GAME_DIR + "../tools/game_firesheet_build.mjs", "--check"],
    { encoding: "utf8" }
  );
  chk("the copy of js/math/firesheet.js and js/math/recap.js is current", cp.status === 0, cp.stderr);
  const src = require("fs").readFileSync(GAME_DIR + "features/firedash.js", "utf8");
  chk(
    "the screen file has no math of the rows: it calls the copy",
    /fireSheetRows\(x\)/.test(src) && /sessionRecap\(/.test(src) && !/Math\.pow|\*\* /.test(src)
  );

  /* ---- the rows, against the same numbers by hand ---- */
  const F = fxRead(kai),
    r0 = F.rows[0],
    through = 0.07 / (12 * (Math.pow(1.07, 1 / 12) - 1));
  chk(
    "the input: a year of pay, spending and saving, the game's return and rate",
    F.x.income === 50400 &&
      F.x.spending === 43200 &&
      F.x.contributions[0] === 7200 &&
      F.x.realReturn === R &&
      F.x.safeRate === SWR
  );
  chk(
    "one row for each year, from today's age to the last year",
    F.rows.length === 61 && r0.age === 30 && r0.year === 2026 && F.rows[60].age === 90
  );
  chk(
    "the FI number is spending after work over the rate",
    Math.abs(F.fi - 43200 / 0.04) < 1e-6 && F.fi === r0.fiNumber
  );
  chk("the first working year, by hand", Math.abs(r0.balance - (20000 * 1.07 + 7200 * through)) < 0.01, r0.balance);
  const stop = F.rows.find(r => r.age === 60),
    before = F.rows.find(r => r.age === 59);
  chk(
    "the year work stops: the need comes out first, then the rest grows",
    stop.stage === "Stop work" &&
      Math.abs(stop.balance - (before.balance - 43200) * 1.07) < 0.01 &&
      stop.withdrawal === 43200
  );
  chk(
    "the tiles read the rows",
    F.stop === before &&
      F.cross &&
      F.cross.pctToFi >= 1 &&
      F.rows[F.rows.indexOf(F.cross) - 1].pctToFi < 1 &&
      Math.abs(F.today - 20000 / 1080000) < 1e-9
  );
  chk(
    "the game's own FI number and age are carried beside the rows",
    F.own.fi === derive(kai).fi && F.own.age === derive(kai).etaAge
  );
  const poor = Object.assign(newChar(), {
    age: 58,
    ret: 60,
    death: 90,
    take: 3000,
    spend: 3000,
    inv: 100000,
    led: true,
    placed: true,
  });
  chk(
    "money that runs out: the first year with none left",
    fxRead(poor).dry && fxRead(poor).dry.age > 60 && fxRead(poor).dry.age < 70,
    fxRead(poor).dry && fxRead(poor).dry.age
  );

  /* ---- the FIRE dashboard ---- */
  chk(
    "the menu: the row is in Plans and what-ifs",
    MENU.some(m => m[1] === "firedash") && MENU_GROUPS.find(g => g[0] === "plans")[3].includes("firedash")
  );
  X("firedash");
  let h = ov();
  chk("the dashboard draws clean", clean(h), junk(h));
  chk(
    "the four tiles",
    /FI number/.test(h) &&
      /\$1,080,000/.test(h) &&
      /Invested today/.test(h) &&
      /Reaches it/.test(h) &&
      /Age \d\d/.test(h) &&
      /When work stops/.test(h)
  );
  chk(
    "the chart, and one plain line of what the rows show",
    /<svg class="dkchart"/.test(h) && /On these rows the invested money lasts past age 90\./.test(h)
  );
  chk(
    "the game's own number, and why the two differ",
    /The game's own plan:<\/b> FI number \$/.test(h) && /check each row by hand/.test(h)
  );
  chk(
    "the table has each year, and the math has each step",
    (h.match(/<tr style/g) || []).length === 61 &&
      /Show the math/.test(h) &&
      /7% is the return after inflation/.test(h) &&
      /\/ 4%/.test(h)
  );
  chk(
    "no verdict word, no long dash",
    !/on track|behind|off track|failed|mistake|\u2014/i.test(h.replace(/<[^>]+>/g, " "))
  );
  G.active = G.chars.push(poor) - 1;
  X("firedash");
  chk(
    "money that runs out is said as an age, with what moves it",
    /lasts to age 6\d\. A later stop age, more saved or lower spending moves that age\./.test(ov()) && clean(ov()),
    junk(ov())
  );
  G.chars.pop();
  G.active = G.chars.indexOf(kai);
  const blank = Object.assign(newChar(), { name: "Blank", spend: 0, take: 0, inv: 0, led: true, placed: true });
  G.active = G.chars.push(blank) - 1;
  X("firedash");
  chk(
    "no spending yet: one calm line, no row",
    /needs your spending/.test(ov()) && clean(ov()) && !/<table/.test(ov()),
    junk(ov())
  );
  G.chars.pop();
  G.active = G.chars.indexOf(kai);

  /* ---- the session summary ---- */
  X("firedash", "recap");
  h = ov();
  chk(
    "a first visit: the numbers as they are today",
    fxRecap(kai).first &&
      /Net worth today: \$11,000\./.test(h) &&
      /Savings rate today: 14\.3%\./.test(h) &&
      /FI date: [A-Z][a-z]{2} 20\d\d\./.test(h) &&
      clean(h),
    junk(h)
  );
  chk(
    "a first visit: no step waits, with the way to Next Steps",
    /No step is waiting/.test(h) && /data-a="go" data-v="plan"/.test(h)
  );
  kai.x = kai.x || {};
  kai.x.wb = { d: "2026-12-27", b: { d: "2026-11-20", nw: 9000, debt: 9800 }, n: null };
  kai.x.plan = [
    { id: "t1", t: "Move $200 to the emergency fund", st: "todo" },
    { id: "t2", t: "Old one", st: "done" },
  ];
  const S = fxRecap(kai);
  chk(
    "a later visit: what moved since the start, from the web app's words",
    !S.first &&
      S.recap.takeaways[0].text === "Net worth is $11,000, up $2,000 since the last session." &&
      S.recap.takeaways[1].text === "Debt on file is $9,000, down $800 since the last session.",
    JSON.stringify(S.recap.takeaways.slice(0, 2))
  );
  chk(
    "a later visit: two lines say that a number moved; a first visit has none",
    S.moved === 2 && fxRecap(poor).moved === 0,
    S.moved
  );
  chk(
    "a later visit: the open task is a next step, the finished one is not",
    S.recap.steps.includes("Move $200 to the emergency fund") && !S.recap.steps.includes("Old one")
  );
  chk(
    "the text to copy: a title, the takeaways, the steps",
    /^Kai: summary of Dec 27\n\nTop \d takeaways:\n1\. Net worth is/.test(S.text) &&
      /Your next step:\n1\. Move \$200/.test(S.text),
    S.text.slice(0, 200)
  );
  chk(
    "a later date is said as Recalculating, never a verdict",
    /^Recalculating: the FI date is now/.test(
      recapNumbers({ monthsToFi: 10 }, { monthsToFi: 14 }, { at: "2026-12", beforeAt: "2026-12" })[0].text
    )
  );
  X("firedash", "recap");
  X("fxcopy");
  chk("Copy the summary says Copied", /Copied ✓/.test(ov()));

  /* ---- the plan report ---- */
  X("fxtab", "report");
  h = ov();
  chk(
    "the report draws clean, as one page to print",
    clean(h) && /class="summarypage/.test(h) && /data-a="summaryprint"/.test(h) && /Print or save as a PDF/.test(h),
    junk(h)
  );
  chk(
    "the report: where you stand, what moved, next steps, top gaps, the years ahead, what it rests on",
    [
      "Plan report: Kai",
      "Where you stand",
      "What moved",
      "Next steps",
      "Top gaps",
      "The years ahead",
      "What this rests on",
    ].every(t => h.includes(t))
  );
  chk(
    "the report: the trust line and the date",
    /Coaching and education, not investment advice\./.test(h) && /Dec 27 2026/.test(h)
  );
  chk(
    "the report: each fifth year, the stop year and the last year",
    (h.match(/<tr style/g) || []).length === 13 && /Stop work/.test(h)
  );
  chk("the report: what is still a guess is said as a count", /still a Guess|Close or Exact/.test(h));
  X("close");

  /* ---- the spreadsheet of the plan, and the list of what is built ---- */
  const B = fxBook(kai),
    v = id => B.rows.find(r => r.id === id).v;
  chk(
    "the spreadsheet rows: the FI number and the share today, each with its formula",
    BOOK_PARTS.includes(fxBook) &&
      Math.abs(v("fx_fi") - v("fx_need") / v("fx_rate")) < 1e-6 &&
      Math.abs(v("fx_today") - v("fx_inv") / v("fx_fi")) < 1e-9 &&
      B.rows.find(r => r.id === "fx_fi").f === "={fx_need}/{fx_rate}"
  );
  chk("the spreadsheet rows: none with no spending", fxBook(blank) === null);
  const row = btRows().find(r => r.n === "Session summary, plan report and FIRE dashboard");
  chk(
    "What's built: the row is built and opens the screen",
    row && row.st === "b" && row.a === "firedash",
    row && row.st
  );

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo0;
  save();
  go("home");
}
