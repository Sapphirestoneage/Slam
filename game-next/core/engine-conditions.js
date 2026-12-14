/* ============================================================================
   SLAM the Game: core/engine-conditions.js
   PURPOSE     conditions(): the test of each node of the path for one profile (done, or
               what is missing).
   OUTPUT      1 functions. Names: conditions.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
function conditions(c, d, today) {
  const out = [],
    add = (t, n, x, fix) => out.push({ t, n, d: x, fix });
  const uf = unfinished(c, d);
  lifeConditions(c, d, add, today);
  if (c.peakEra > d.era)
    add(
      "debuff",
      "Dark Age",
      "Life knocked you back from " + ERAS[c.peakEra].n + ". It happens. Climbing back is a Heroic comeback.",
      { l: "See what broke", a: "tab", v: "map" }
    );
  if (d.realm === "Underground")
    add("info", "Underground", "You owe more than you own. Every dollar of debt you pay is a step toward the surface.");
  if (c.work === "Between jobs")
    add(
      "info",
      "Runway mode",
      "Between jobs. Your cushion covers about " +
        (c.spend > 0 && c.take < c.spend ? (d.cash / (c.spend - c.take)).toFixed(1) : "many") +
        " months at this pace. The plan is to stretch it.",
      { l: "Update my numbers", a: "month" }
    );
  if (d.varies && d.lowGap > 0)
    add(
      "warn",
      "Bumpy income",
      "In a low month you're short about $" +
        Math.round(d.lowGap).toLocaleString() +
        ". Your cash covers " +
        (d.lowCover >= 10 ? "10 or more" : d.lowCover.toFixed(1)) +
        " low months. Plan your bills around the low month.",
      { l: "Open cushion steps", a: "node", v: "sf_buffer" }
    );
  if (c.work === "Self-employed")
    add(
      "info",
      "Self-employed",
      "No employer match, and taxes aren't taken out for you. Set tax money aside from every payment."
    );
  if (d.ahead && d.rawEra < 9)
    add(
      "warn",
      "Ahead, but with a gap",
      "Your numbers already pass the test for " +
        ERAS[d.ahead].n +
        ", but " +
        ERAS[d.rawEra + 1].n +
        " is still open: " +
        ERAS[d.rawEra + 1].gate.toLowerCase() +
        ". Close that gap and you jump ahead.",
      { l: "See the path", a: "tab", v: "map" }
    );
  if (uf.weak && sharpPct(c) >= 100)
    add(
      "debuff",
      "Unfinished foundation",
      "You moved up with " +
        uf.list.length +
        " earlier step" +
        (uf.list.length === 1 ? "" : "s") +
        " still open. They're on your Unfinished list.",
      { l: "Show the list", a: "unf" }
    );
  if (c.tax !== "no" && c.months < 2 && c.inv > 0 && d.era < 4)
    add(
      "debuff",
      "Glass cannon",
      "You're investing with under 2 months of cushion. One layoff could force you to sell at a bad time.",
      { l: "Build the cushion", a: "node", v: "sf_bige" }
    );
  if (c.bonus === "yes" && c.high === "yes")
    add(
      "debuff",
      "Points chaser",
      "Chasing card or bank bonuses while carrying 8%+ debt. The interest costs more than the points earn.",
      { l: "Open debt steps", a: "node", v: "cd_gone" }
    );
  if (d.nw > 100000 && d.acDone < 2)
    add("debuff", "Paper tiger", "Strong net worth, thin protection. One bad event could take a big bite.", {
      l: "Check protection",
      a: "node",
      v: "sf_disab",
    });
  if (c.months > d.target * 2 && d.era >= 4)
    add(
      "warn",
      "Cash hoarder",
      "Your cash is well past your emergency fund. Some of it could be working for future you."
    );
  if (d.pct >= 100 && c.ret > c.age && c.work !== "Retired")
    add(
      "warn",
      "One More Year",
      "You've reached Freedom but still plan more working years. What is the extra year for?"
    );
  if (c.inv >= 10000 && !c.muscles[5])
    add(
      "warn",
      "Sell fear",
      "You've never sold an investment. Selling a tiny amount once makes it a skill instead of a fear.",
      { l: "Open Muscles", a: "tab", v: "play" }
    );
  const h = c.hist;
  if (h.length >= 2) {
    const a = h[h.length - 2],
      b = h[h.length - 1];
    if (typeof enStepCreep === "function" && enStepCreep(a, b))
      add(
        "info",
        "Recalculating: spending and income",
        "Spending grew faster than income since your last session. Lifestyle creep in the Menu shows which line and the one next turn.",
        { l: "Open Lifestyle creep", a: "enough" }
      ); /* core/enough.js: the one creep check */
  }
  if (!c.demo) {
    if (c.lastDaily && daysBetween(c.lastDaily, today) > 14)
      add("warn", "Been a while", "No daily check in over two weeks. One tiny check today is enough to restart.", {
        l: "Do today's check",
        a: "tab",
        v: "play",
      });
  }
  if (c.viewed >= 10 && d.skillsDone + d.nodesDone <= 1)
    add(
      "warn",
      "Analysis paralysis",
      "Lots of looking, not much doing. Pick the one pulsing step and ignore the rest."
    );
  if (c.plate.length > c.slots) add("debuff", "Fatigue", "More active steps than you have energy for. Pause one.");
  if (c.prot && c.prot.health === "None right now")
    add("warn", "No health insurance", "One hospital visit can undo years of progress. Worth pricing a plan.", {
      l: "Open Money",
      a: "tab",
      v: "money",
    });
  if (c.garden.length > c.slots)
    add("debuff", "Too much at once", "You're focused on more tracks than you have energy for. Pause one.", {
      l: "Open my focus",
      a: "tab",
      v: "map",
    });
  if (c.age < 35 && d.rate >= 0.3 && c.inv > 0)
    add(
      "buff",
      "SPARKS",
      "Pursuing freedom early, on purpose." +
        (d.sparksGain
          ? " Starting now instead of from zero at 35 gets you there about " +
            d.sparksGain +
            " years sooner with the same habits."
          : "")
    );
  if (c.home === "With family")
    add(
      "buff",
      "Family safety net",
      "Living with family lowers your costs and backs you up. Your freedom number already includes what life costs once you move out."
    );
  if ((c.rel === "Partnered" || c.rel === "Married") && c.samePage === "Yes")
    add("buff", "Supportive partner", "You and your partner are on the same page about money.");
  if (c.streak >= 4) add("buff", "Momentum", c.streak + " daily checks in a row.");
  if (c.adv && c.adv !== "None") add("buff", "Unfair advantage", c.adv + ". Use it on purpose.");
  return out;
}
