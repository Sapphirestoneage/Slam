/* ============================================================================
   SLAM the Game, test: tests/if-the-pay-stopped.js
   PURPOSE     Examine "If the pay stopped: what to use first" (run SLAM-GAME-ALL-1, group 2): the ladder
               with unemployment pay and help from family counted, by hand; nothing counted until the
               player gives a number; the share of family help; the switch to just the basics; the three
               tripwires with their month and the plan B; the answers shared with Break in case of
               emergency; and the row of What's built.
   INPUT       The game scripts, loaded by harness.cjs in the order of index.html. One sample profile that
               this file makes.
   OUTPUT      One result for each chk() call. The harness prints each failed check.
   DEPENDS ON  tests/harness.cjs. Examines: features/drills.js (ldOf, ldSheet), features/transit.js
               (trCalc, trTrips, trLadderPart), features/built.js.
   ========================================================================= */
{
  const n0 = G.chars.length,
    act0 = G.active,
    demo9 = G.demo,
    lee = Object.assign(newChar(), {
      name: "Lee",
      led: true,
      placed: true,
      age: 34,
      ret: 62,
      take: 4000,
      spend: 3000,
      cashes: [
        { k: "Checking", amt: 3000, s: true, cf: 3 },
        { k: "Savings", amt: 6000, s: true, cf: 3 },
      ],
    });
  G.demo = false;
  G.chars.push(lee);
  G.active = G.chars.length - 1;
  const text = () =>
      ov()
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " "),
    set = (k, v) => X("kitset", String(v), "tr|" + k, { t: typeof v === "number" ? "n" : "s" }),
    near = (a, b) => Math.abs(a - b) < 0.01;

  X("ladder");
  const L0 = ldOf(C(), derive(C()), "full"),
    T0 = trCalc(C(), { level: "full" });
  chk(
    "nothing given: the card says that nothing is counted, and guesses no unemployment pay",
    /With unemployment pay and help from family/.test(text()) &&
      /Nothing is counted yet\. Tap your own numbers below\./.test(text()) &&
      /the game does not guess it/.test(text()) &&
      T0.ui === 0 &&
      T0.fam === 0,
    text().slice(0, 900)
  );
  chk(
    "the ladder itself is as before: the months come from the rungs",
    L0.need === T0.need && L0.months > 0 && /In this order/.test(text())
  );
  chk(
    "the three tripwires are on the sheet, with no plan B yet",
    (ov().match(/data-fid="ld:trip"/g) || []).length === 3 &&
      /No plan B picked yet\./.test(text()) &&
      /Pick what you would do at each one/.test(text())
  );

  /* ---- unemployment pay ---- */
  set("ui", 1500);
  const T1 = trCalc(C(), { level: "full" });
  chk(
    "unemployment pay of $1,500: the gap is the need less $1,500, and the cash lasts cash ÷ gap",
    near(T1.gap, T1.need - 1500) && near(T1.runway, T1.cash / T1.gap) && T1.runway > T0.cash / T0.need,
    [T1.need, T1.gap, T1.cash, T1.runway]
  );
  chk(
    "the screen shows that gap and those months",
    new RegExp(
      "The gap is \\$" +
        Math.round(T1.gap).toLocaleString("en-US") +
        " a month, paid from \\$" +
        Math.round(T1.cash).toLocaleString("en-US") +
        " of cash"
    ).test(text()) &&
      text().includes(trMo(T1.runway)) &&
      /Money in each month: unemployment pay \$1,500 = \$1,500\./.test(text()),
    text().slice(0, 1200)
  );
  chk("the sheet stays the ladder after the tap", W.kind === "ladder" && /If the pay stopped/.test(text()));

  /* ---- help from family, counted at a share ---- */
  set("fam", 500);
  const T2 = trCalc(C(), { level: "full" });
  chk(
    "help from family of $500 counts at its share, and the gap follows",
    T2.share > 0 &&
      T2.share <= 1 &&
      near(T2.famCount, 500 * T2.share) &&
      near(T2.gap, Math.max(0, T2.need - 1500 - T2.famCount)),
    [T2.share, T2.famCount, T2.gap]
  );
  chk(
    "the screen says the share that is counted",
    new RegExp(
      "help from family \\$" +
        Math.round(T2.famCount).toLocaleString("en-US") +
        " \\(" +
        Math.round(T2.share * 100) +
        "% of \\$500 is counted\\)"
    ).test(text()),
    text().slice(0, 1200)
  );

  /* ---- the tripwires ---- */
  const R2 = trTrips(C(), T2);
  chk(
    "each tripwire: the level is its months × the basic costs, and the month is (cash - level) ÷ gap",
    R2.length === 3 &&
      R2.every(
        r => near(r.level, r.k * T2.basic) && (T2.gap > 0 ? near(r.at, (T2.cash - r.level) / T2.gap) : r.at == null)
      ),
    R2
  );
  chk(
    "the screen names each level in dollars and when it is reached",
    R2.every(r => text().includes(r.n + ": " + money(Math.round(r.level)))) &&
      /About month \d+|You are there now|Not reached/.test(text())
  );
  X("trtripopen");
  chk(
    "the button opens Break in case of emergency on its tripwires",
    W.kind === "transit" && W.tab === "trip" && /Decide now what you will do at each cash level/.test(text())
  );
  X("trtrip", "Cut to the basics", "3");
  closeSheet();
  X("ladder");
  chk(
    "a plan B picked there shows on the ladder",
    /Your plan B: Cut to the basics\./.test(text()) && /Change what you would do/.test(text())
  );

  /* ---- just the basics ---- */
  const canLean = ldOf(C(), derive(C()), "lean").canLean;
  if (canLean) {
    X("ldlevel", "lean");
    const T3 = trCalc(C(), { level: "lean" });
    chk(
      "just the basics: the card follows the switch of the ladder",
      T3.level === "lean" &&
        T3.need <= T2.need &&
        (T3.gap > 0 ? text().includes(trMo(T3.runway)) : /The whole time/.test(text())),
      [T3.need, T3.gap]
    );
  } else
    chk(
      "just the basics: this player has no split of the spending, so the switch is not offered",
      !/data-a="ldlevel"/.test(ov())
    );

  /* ---- money in covers it ---- */
  set("ui", 2000);
  X("kitset", "1000", "tr|fam", { t: "n" });
  const T4 = trCalc(C(), { level: W.level || "full" });
  if (T4.gap <= 0)
    chk(
      "money in covers the costs: the cash is not used, and no month is promised",
      /The whole time/.test(text()) &&
        /so the cash is not used/.test(text()) &&
        trTrips(C(), T4).every(r => r.at == null)
    );
  else chk("a smaller gap: more months than before", T4.runway > T2.runway);

  chk(
    "Show the math says that these are the player's own numbers and where the share comes from",
    /Help from family is counted at \d+%/.test(text()) &&
      /These months count no unemployment pay and no help from family\. The card above this one adds them\./.test(
        text()
      )
  );
  chk(
    "no em dash, no verdict word, no broken number",
    !/\u2014|NaN|undefined|\bgood\b|\bbad\b|warning|danger/i.test(text()),
    text().match(/\u2014|NaN|undefined|\bgood\b|\bbad\b|warning|danger/i)
  );
  /* ---- the tester's majors 13 and 14 of sitting 2 ---- */
  {
    const c9 = C(),
      T9 = trCalc(c9, { level: "full" }),
      S9 = trTripSizes(T9),
      R9 = trTrips(c9, T9);
    X("ladder");
    chk(
      "a tripwire is named for what it counts: months of the basics",
      R9[0].n === "Cash for 3 months of the basics" && Math.abs(R9[0].level - 3 * T9.basic) < 1e-6
    );
    chk(
      "two sizes of a month on the card: the card says so, with both amounts",
      !S9.differ ||
        (/data-fid="ld:sizes"/.test(ov()) &&
          text().includes(money(Math.round(S9.need)) + " a month, your spending as now") &&
          text().includes(money(Math.round(S9.basic)) + " a month, the basics") &&
          Math.abs(S9.tripAtNeed - (3 * T9.basic) / T9.need) < 1e-9),
      S9
    );
    X("ldlevel", "lean");
    chk("on Just the basics there is one size, and no such line", !/data-fid="ld:sizes"/.test(ov()));
    X("ldlevel", "full");
    chk(
      "the two folded rows of math have two names",
      (ov().match(/<summary>Show the math<\/summary>/g) || []).length === 1 && /Show the math of the order/.test(ov())
    );
    chk("no line about growth on a card that uses none", !/Assumes \d/.test(text()));
    const mrow = MENU.find(m => m[1] === "ladder");
    chk(
      "the card has its own Menu row, in the group of Break in case of emergency",
      !!mrow &&
        /^If the pay stopped/.test(mrow[0]) &&
        MENU_GROUPS.some(g => g[3].indexOf("ladder") === g[3].indexOf("transit") + 1)
    );
    chk(
      "the other row no longer carries the card's words",
      !/If the pay stopped/.test(MENU.find(m => m[1] === "transit")[3])
    );
    chk(
      "find words: laid off, lost my job, unemployment, job loss",
      ["laid off", "lost my job", "unemployment", "job loss"].every(w => MENU_WORDS.ladder.includes(w))
    );
    X("transit");
    chk("Break in case of emergency has a way to the card", /data-a="ladder" data-fid="tr:toladder"/.test(ov()));
    chk(
      "no severance: the math does not say with severance",
      T9.sev > 0 || !/with the severance|with severance\)/.test(text())
    );
    X("ladder");
  }
  const row = WB.find(r => r[1] === "If the pay stopped: what to use first");
  chk(
    "What's built: the row is built, and its probe finds the parts",
    row && row[2] === "b" && row[3]() === true,
    row && row[2]
  );
  closeSheet();

  G.chars.length = n0;
  G.active = act0;
  G.demo = demo9;
}
