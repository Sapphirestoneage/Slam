/* ============================================================================
   SLAM the Game: core/engine-shapes.js
   PURPOSE     Version 14: the conditions that come from the life questions, and the shapes
               (the forms of a household that change the path).
   OUTPUT      2 functions. Names: lifeConditions, shapes.
   DEPENDS ON  core/engine.js and the files before it. This file was a part of
               core/engine.js until 2026-12-11: the browser loads it right after, in the old
               order, so each name is found as before.
   RULES       The same rules as core/engine.js: no DOM, plain data in and out.
   ========================================================================= */
function lifeConditions(c, d, add, today) {
  const X = c.x || {};
  if (X.limit > 0)
    add(
      "warn",
      "Savings limit",
      "Your benefits can stop if your countable savings pass " +
        m$(X.limit) +
        ". Keep regular accounts under it. An ABLE account can hold more without counting, if your disability began before 46. A benefits counselor can check your case for free."
    );
  if (X.forgive === "yes")
    add(
      "info",
      "Forgiveness track",
      "Your student loans may be forgiven. Extra payments on them can be wasted money. Check your plan with your loan servicer before paying more than you must."
    );
  if (X.forgive === "?")
    add(
      "info",
      "Check for loan forgiveness",
      "Some student loans are forgiven after years of public service or income-based payments. Find out before you pay extra."
    );
  const o = debtOutlook(c, d);
  if (o && o.grow)
    add(
      "warn",
      "Debt is growing",
      "About " +
        m$(o.perMo) +
        " more goes out than comes in each month, so this debt grows. Interest alone adds about " +
        m$(o.int) +
        " a month. A nonprofit credit counselor can look at it with you for free or close to it.",
      { l: "Try a move", a: "moves" }
    );
  else if (o && o.slow)
    add(
      "warn",
      "Debt on the slow road",
      (o.mo == null
        ? "At today's payments your high-interest debt does not end. "
        : "At today's payments your high-interest debt takes about " + fmtDur(o.mo) + ". ") +
        "About " +
        m$(o.five) +
        " more a month clears it in five years. A nonprofit credit counselor can help if that's out of reach.",
      { l: "Try a move", a: "moves" }
    );
  if (d.dryShort)
    add(
      "warn",
      "Slow months aren't covered yet",
      "You get " +
        X.dry +
        " slow month" +
        (X.dry === 1 ? "" : "s") +
        " a year and need about " +
        m$(d.dryNeed) +
        " set aside to ride them out. You have " +
        m$(d.cash) +
        "."
    );
  const dd = drawdown(c, d);
  if (dd && dd.light === "red")
    add(
      "warn",
      "Savings are carrying a lot",
      "You're drawing about " +
        Math.round(dd.rate * 1000) / 10 +
        "% of your savings a year. At that pace they last about " +
        dd.years +
        " years.",
      { l: "Try a move", a: "moves" }
    );
  if (c.age >= 64 && c.age < 65)
    add(
      "info",
      "Medicare is coming",
      "Medicare starts at 65. Your sign-up window opens three months before your birthday month. Signing up late can cost you for life."
    );
  if (c.age >= 73 && txSplit(c).pre > 0)
    add(
      "info",
      "Required withdrawals",
      "From 73, the law makes you take money out of taxed-later accounts every year. Missing it means a penalty. Check this year's amount with whoever holds the account."
    );
  if (c.work !== "Retired" && d.era < 8) {
    const s = goalSim(c),
      f = s.eraAt[8];
    if (f != null && c.age + f / 12 > c.ret + 1)
      add(
        "info",
        "Retirement age check",
        "You picked " +
          c.ret +
          ". At today's pace, work becomes optional around " +
          Math.round(c.age + f / 12) +
          ". A move can pull that back.",
        { l: "Try a move", a: "moves" }
      );
  }
}

/* the same life, shaped four ways */
function shapes(c) {
  const d = derive(c),
    base = goalSim(c),
    age = m => (m == null ? null : Math.round(c.age + m / 12)),
    f0 = d.era >= 8 ? 0 : base.eraAt[8],
    out = [];
  out.push({
    id: "steady",
    n: "Steady",
    d: "Keep today's pace the whole way.",
    age: age(f0),
    cost: "Nothing changes, and it's the long road.",
  });
  const M2 = c.take - Math.min(c.spend, Math.max(c.take * 0.5, c.spend * 0.3)),
    /* the debts get the payments that are inside the spending, as in the plan run (runDebts in engine-life.js) */
    owed = runDebts(c);
  let inv = c.inv,
    m = 0,
    ok = false;
  if (M2 > 0)
    for (m = 0; m <= 300; m++) {
      const left = Math.max(0, d.toRet - m / 12);
      if (!owed.some(x => x.high && x.left > 0.005) && inv >= d.fiRet / Math.pow(1 + R, left)) {
        ok = true;
        break;
      }
      inv = inv * (1 + RM) + Math.min(dbStep(owed, M2, true), c.take);
    }
  out.push({
    id: "sprint",
    n: "Sprint, then ease off",
    d: "Live on half for a stretch. After that your savings grow on their own, and work only has to cover the bills.",
    yrs: ok ? m / 12 : null,
    cost: "A few lean years now, for decades of easier ones.",
  });
  const hop = goalSim(addIncome(c, 0, -1 / 6));
  out.push({
    id: "seasons",
    n: "Seasons",
    d: "Work three years, take six months off, repeat.",
    age: age(d.era >= 8 ? 0 : hop.eraAt[8]),
    cost: "A later finish, with the time off spread through your life.",
  });
  const pt = moveResult(
    c,
    MOVES.find(x => x.id === "parttime"),
    base
  );
  out.push({
    id: "flex",
    n: "Flexible work",
    d: "The goal isn't to stop. It's to choose what you do, when and where. $1,500 a month from work you'd pick anyway.",
    age: age(pt.f1),
    cost: "You keep working, on your terms.",
  });
  return out;
}

if (typeof module !== "undefined")
  module.exports = {
    shapes,
    ownTake,
    ssEst,
    passives,
    endsOf,
    payEnds,
    fiNeed,
    hiRate,
    survival,
    debtOutlook,
    goalNeed,
    monthsUntil,
    MOVES,
    moveResult,
    movesFor,
    MENTORS,
    drawdown,
    txOf,
    txSplit,
    bridge,
    LIFE,
    lifeQs,
    lifeSet,
    lifeAnswered,
    leverLine,
    netWorthHome,
    setTaxPct,
    setTaxHeld,
    LASTCHECK,
    GOAL_K,
    BLOCKS,
    goalTypical,
    goalAmts,
    goalSim,
    fmtDur,
    goalFit,
    goalBlock,
    timeShift,
    shiftLine,
    flexLeft,
    safeSpend,
    debtRate,
    hoursOf,
    timeLedger,
    TP_Q,
    tpAsk,
    tpPrice,
    tpAll,
    BUYBACK,
    constraint,
    newbie,
    bigThree,
    keepRate,
    futureCost,
    RIVALS,
    rivalState,
    roleModel,
    SEASONS,
    seasonItems,
    invDue,
    HZ,
    EFF_HZ,
    EVERY,
    nextDue,
    routineDue,
    routineLabel,
    applyFlow,
    monthSpent,
    flowRow,
    PROT_HELP,
    METHODS,
    NODE_CATCH,
    eraProg,
    better,
    freeToSpend,
    migrate,
    depthLevel,
    spendParts,
    candidates,
    areaLevel,
    refreshDup,
    applyTypical,
    syncDebt,
    syncAll,
    isSharp,
    sharpList,
    sharpPct,
    sharpNext,
    applyMove,
    monthMoves,
    termsIn,
    DEBT_KINDS,
    R,
    SWR,
    ROTH,
    ERAS,
    NODES,
    MUSCLES,
    REGIONS,
    TREES,
    derive,
    newChar,
    conditions,
    bestMove,
    unfinished,
    eraSteps,
    chapterOf,
    identityNow,
    regionScore,
    paySuggest,
    payScore,
    payImpact,
    wrapped,
    sampleChars,
    futureValueMonthly,
    yearsTo,
    grow,
    nodeRankRaw,
    treeGate,
    todayISO,
    addDays,
    daysBetween,
    nextPayAfter,
    snapshot,
  };
