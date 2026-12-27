/* ============================================================================
   SLAM the Game: features/couldbe.js
   PURPOSE     What it is / What it could be (run A, Nov 27 2026): the one opening of a new player.
               Four answers by taps (age, spending a month, invested, saved a month), then one number:
               the FI number the standard way ("What it is": 25 times a year of spending, and the age
               the investments reach it at today's pace). Two numbers stay pinned at the top of the
               flow: "What it is" and "What it could be". They start equal. The layer chart shows, for
               each age from today to 95, what the year costs and which layer pays for it: Work,
               Investments (or the four kinds of account), Social Security, Other. What no layer
               reaches is hatched: "Not covered yet". A player switches layers off, counts a cost or
               an income in the number, and sees the top number move.
   INPUT       The profile (c.age, c.take, c.spend, c.spends, c.invs, c.x.cb) and the numbers of
               derive(). The open sheet (W.kind cb): W.step (entry, is, chart, layer, a step that a
               later file adds, end), W.q (the question of the entry), W.id (the layer of the layer
               sheet), W.n (the first age of the 5 years that are open as single years), W.o (the
               answers of the entry before the profile exists, and the typed number).
   OUTPUT      Math: cbRng, cbRows, cbHas, cbState, cbHealth, cbParams, cbCounted, cbNumbers, cbChart,
               cbLayerInfo, cbCount, cbToggle, cbReceipt, cbTaps, cbBook, cbWaySets, cbWayPick, cbPreview,
               cbWayDo, cbWayState, cbLife (the lifetime spending total), cbPartShare, cbWays, cbWayNo,
               cbCountedRaw, cbLy (the two numbers, kept for the same input), cbFiling, cbTypical (the
               typical value of a question for an age, from the reference data), cbTypUsed, cbTypBookRows,
               cbSlim, cbNumsMove (the one short animation of a number that changed), cbTaxTables, cbTaxRules (the
               2027 tables and the rules on gains and Social Security for core/outtax.js), cbTaxYear (the tax of one
               year of taking money out), cbOlder (the player is 65 or over in a year). Views: cbTop (two big numbers, or one slim strip from the first way screen on), cbFoot,
               cbSheet, cbWayView (a strategy step), cbEndView,
               cbStepAdd (a later file adds a step), cbChartHtml. Parts of functions in other files:
               cbStart (doorBegin in door.js, ACT.start in ui.js, clFirstGame in cloud.js),
               finishSetupCb (finishSetupBase in ui.js), openSetupCb (openSetup in ui.js),
               drawSheetCb (drawSheetOnce in ui.js), planTabCb (planTab in planner.js). Actions (ACT):
               cb, cbset, cbknow, cbuse, cbgo, cbtog, cbsplit, cbzoom, cblayer, cbcount, cbrest,
               cbpick, cbdo, cbback, cbtyp (I'm not sure), cbmine (Make it mine).
   DEPENDS ON  core/report.js, core/paylayers.js (lyNumbers, lyYears, lyBars, lyNeedsAge, lyLayerSum,
               lyCoverage, lyReceipt, lyShapeBands, lyLifetime, LY_LAYERS, LY_ACCOUNTS, LY_SPENDING, LY_END,
               LY_MEDICARE, LY_SHAPE_REF, LY_SS_REF),
               core/engine.js (derive, newChar, passives, txSplit, syncAll, R, SWR, SPEND_K, SPLIT),
               core/benefitsplan.js (BP_REF, bpRules, bpBenchmark), core/metrics.js (knSt),
               account/trust.js (TRUST_LINE), screens/ui.js, screens/dash.js (dkBars, dkCard),
               features/kit.js (kitPill, kitInfo, kitTerms, kitMenu, kitScreen, kitValue),
               features/retire.js (retireTax, retireReady), features/look.js (lkK), features/taxview.js
               (taxvInputs: the one home of the filing status and the state).
               USES LATER, behind a typeof test: features/cbtax.js (cbTaxFill: the fill line of the tax plan),
               features/cbflex.js (cbFlexTake: the starting rate of flexible withdrawals), features/cbstack.js
               (cbStackView: the list of all the ways, cbStackLine, cbBackupRow), features/cbmoves.js (cbMoveView),
               features/cbyesbut.js (cbYbBookRows: the rows of the Yes, but card in the spreadsheet),
               features/wants.js (wnView, wnTags, wnBack, wnGoals: What you want), features/cbreveal.js
               (cbFirstMove: the first move of the last screen), core/peers.js (peInBand: a row for an age),
               core/paylayers.js (LY_TYP_REF: the typical values with their sources).
   RULES       A view shows what the math functions return. The four answers go to the rows that setup
               writes (c.incs, c.spends, c.invs) as a Guess; a typed amount is Exact. No verdict on a
               guess. The line of account/trust.js is on each screen of the flow, from cbFoot() only.
               "What it could be" changes only by what the player counted (c.x.cb.count); with nothing
               counted it equals "What it is". A cost that is counted can raise it, and the screen then
               says which cost. The rest of setup (the spiral rounds and the payoff reveal) stays, and
               the last screen and Next Steps open it.
               The two strategy steps (run A, step 4): the spending shape (go-go, slow-go, no-go years)
               and Social Security. Each has Count this, Already doing it, Not for me. The share of
               Social Security has one home: c.x.ss, the same key that setup and the odds use.
   COMPAT      One new optional key on a profile: c.x.cb { a (the four answers), count, off, split,
               health, setup (true when the rest of setup is done), how (the answer of each strategy
               step: count, did, no) }. An old saved game has none.
               Batch B, phases 2b to 2f: a way gives info(c) ({ applies, why, receipt, st, backup }) and
               set(how) with cbStepAdd. Next and Back pass over a way that cannot apply to this player. The
               chart leads to the stack (W.step stack: every way, sorted, in features/cbstack.js); a way of
               the accumulation stack is W.step move (features/cbmoves.js). Neither is in CB_STEPS.
               Run SLAM-ONBOARD-1 (Nov 27 2026): the first screen of a new player is What you want
               (features/wants.js, W.step wants), then the four questions. An answer of the four can be a
               typical value: c.x.cb.a[q] { v, cf: 1, typ: true, band }. The picks of What you want are
               goals (c.goals); the rest of setup keeps them.
               Run CC-1, item 10 (Nov 27 2026): a starting point (features/starter.js: W.step starter and
               stok, W.o.st, c.x.cb.st) fills answers of the four questions with typical values.
   STATE       CB (the numbers that the header showed last, for the short animation; the flag of the
               rest of setup), CB_STEPS (the steps after the entry).
   ========================================================================= */
const CB = { last: null, rest: false, taps: 0, memo: new Map(), fwd: [], said: null };
/* The steps after the entry, in order. A later file adds a step before "end" with cbStepAdd(). A step with
   way: true is a way to shrink the number: it is numbered ("Way 2 of 5") and it is a row on the last screen. */
const CB_STEPS = [
  { id: "is", view: () => cbIsView() },
  { id: "chart", view: () => cbChartView() },
  {
    id: "shape",
    way: true,
    view: () => cbWayView("shape"),
    info: c => cbWayInfo(c, "shape"),
    set: h => cbWaySet("shape", h),
  },
  { id: "ss", way: true, view: () => cbWayView("ss"), info: c => cbWayInfo(c, "ss"), set: h => cbWaySet("ss", h) },
  { id: "end", view: () => cbEndView() },
];
/* The range chips of the four questions: [low, high]. The amount of a chip is the middle. A last chip with no
   high end counts as its low end times 1.5. */
const CB_RNG = {
  age: [
    [18, 24],
    [25, 29],
    [30, 34],
    [35, 39],
    [40, 44],
    [45, 49],
    [50, 54],
    [55, 59],
    [60, 64],
    [65, 69],
  ],
  spend: [
    [1000, 2000],
    [2000, 3000],
    [3000, 4000],
    [4000, 5000],
    [5000, 7000],
    [7000, 10000],
    [10000, null],
  ],
  inv: [
    [0, 0],
    [0, 10000],
    [10000, 50000],
    [50000, 100000],
    [100000, 250000],
    [250000, 500000],
    [500000, 1000000],
    [1000000, null],
  ],
  save: [
    [0, 0],
    [0, 250],
    [250, 500],
    [500, 1000],
    [1000, 2000],
    [2000, 4000],
    [4000, null],
  ],
  /* health insurance of your own, a month */
  health: [
    [0, 300],
    [300, 600],
    [600, 900],
    [900, 1300],
    [1300, null],
  ],
};
const CB_QS = [
  {
    id: "age",
    l: "How old are you?",
    h: "Pick the group your age is in.",
    y: "Your age sets how many years your money can grow.",
    zero: "",
  },
  {
    id: "spend",
    l: "How much money do you spend in one month?",
    h: "Count it all: rent, food, bills and fun. " + DEBT_IN_SPEND + " Your best guess is fine.",
    y: "Your number is 25 times what you spend in a year.",
    zero: "",
  },
  {
    id: "inv",
    l: "How much money do you have in investments?",
    h: "Investments are money in a 401(k), an IRA, or stocks and funds. Do not count checking or savings.",
    y: "This is your head start toward your number.",
    zero: "Nothing yet",
  },
  {
    id: "save",
    l: "How much money do you put away each month?",
    h: "Count money you move into savings, a 401(k), an IRA or other investments.",
    y: "This sets how fast you get to your number.",
    zero: "Nothing right now",
  },
];
/* The colors of the layers and of the parts of the line (DESIGN.md tokens; a name goes with each color). A color
   theme of the game has one hue, so the four layers differ by how light they are: Other is the darkest, then
   Investments, then Work, and Social Security is the palest. */
const CB_COL = {
  work: "var(--muted)",
  inv: "var(--sap)",
  tax: "var(--sap)",
  pre: "var(--a3)",
  roth: "color-mix(in srgb, var(--a3) 50%, var(--gold))",
  hsa: "var(--a1)",
  ss: "var(--gold)",
  other: "var(--n1)",
  needs: "var(--muted)",
  wants: "var(--line)",
  health: "var(--warn)",
  wtax: "var(--a3)",
};

/* ---------- THE MATH ---------- */
/* One range chip: { lo, hi, v (the amount it counts as), zero }. */
function cbRng(q, i) {
  const r = (CB_RNG[q] || [])[i];
  if (!r) return null;
  const hi = r[1] == null ? Math.round(r[0] * 2) : r[1];
  return {
    lo: r[0],
    hi,
    open: r[1] == null,
    zero: r[0] === 0 && r[1] === 0,
    v: r[1] == null ? r[0] * 1.5 : Math.round((r[0] + hi) / 2),
  };
}
/* The rows that setup writes, from the four answers. A chip is a Guess (s false); a typed amount is known. The one
   spending total is spread over the five groups by the stock split of the game, so the split stays a guess. */
function cbRows(a) {
  const ex = k => !!a[k] && a[k].cf === 3,
    spend = Math.max(1, Math.round(a.spend.v)),
    both = ex("spend") && ex("save");
  let left = spend;
  return {
    incs: [Object.assign({ k: "A main job", amt: spend + Math.round(a.save.v), s: both }, both ? { cf: 3 } : {})],
    spends: SPEND_K.map((k, i) => {
      const amt = i === SPEND_K.length - 1 ? left : Math.round((spend * SPLIT[i]) / 10) * 10;
      left -= amt;
      return Object.assign({ k, amt, s: ex("spend"), h: true }, ex("spend") ? { cf: 2 } : {});
    }),
    invs:
      a.inv.v > 0
        ? [
            Object.assign(
              { k: "Retirement plan at work", amt: Math.round(a.inv.v), s: ex("inv") },
              ex("inv") ? { cf: 3 } : {}
            ),
          ]
        : [],
  };
}
/* THE TYPICAL VALUE of one question for an age (the chip "I'm not sure", NOT_SURE; run SLAM-ONBOARD-1 and run 16). q: spend, inv
   or save. It comes from the reference data (LY_TYP_REF in core/paylayers.js), never from a guess of the game:
   spend: what households of that age spend in a year, over 12 (BLS). inv: the median balance of the families of that
   age that have a retirement account (the Fed's survey). save: the typical spending of the age times the share of
   income after tax that the country saves (BEA): spending x rate / (1 - rate). Returns { v, band, who, source, date,
   math }, or null when the data has no row for the age. */
function cbTypical(q, age) {
  if (typeof LY_TYP_REF === "undefined" || typeof peInBand !== "function" || !(age > 0)) return null;
  const T = LY_TYP_REF,
    S = T.spend.rows.find(r => peInBand(r, age)) || null,
    month = S ? S.year / 12 : null,
    r10 = v => Math.round(v / 10) * 10;
  if (q === "spend")
    return S
      ? {
          v: r10(month),
          band: S.band,
          who: T.spend.who,
          source: T.spend.source,
          date: T.spend.date,
          math: [cbM(S.year) + " a year for ages " + S.band + ", over 12, to the nearest $10."],
        }
      : null;
  if (q === "inv") {
    const I = T.inv.rows.find(r => peInBand(r, age)) || null;
    return I
      ? {
          v: I.median,
          band: I.ages[0] == null ? "under " + (I.ages[1] + 1) : I.ages[0] + " to " + I.ages[1],
          who: T.inv.who,
          source: T.inv.source,
          date: T.inv.date,
          math: ["The median balance of the families of that age that have a retirement account."],
        }
      : null;
  }
  if (q === "save") {
    const rate = T.saveRate.share;
    return S && rate > 0 && rate < 1
      ? {
          v: r10((month * rate) / (1 - rate)),
          band: S.band,
          who: "the whole country, on the typical spending of ages " + S.band,
          source: T.saveRate.source + ". The spending: " + T.spend.source,
          date: T.saveRate.date,
          rate,
          month,
          math: [
            "The country saves " +
              Math.round(rate * 1000) / 10 +
              "% of its income after tax. Typical spending for ages " +
              S.band +
              ": " +
              cbM(month) +
              " a month.",
            "Saving = spending x rate / (1 - rate) = " +
              cbM((month * rate) / (1 - rate)) +
              " a month, to the nearest $10.",
          ],
        }
      : null;
  }
  return null;
}
/* THE MOST LIKELY CHIP of a question (run 14, item 6): the range that holds the typical value for the age. -1 when
   the reference data has no typical value (the age itself, the health price, an age with no row). */
function cbLikely(q, age) {
  const T = ["spend", "inv", "save"].includes(q) && age > 0 ? cbTypical(q, age) : null;
  if (!T) return -1;
  return CB_RNG[q].findIndex((x, i) => {
    const r = cbRng(q, i);
    return !r.zero && T.v >= r.lo && (r.open || T.v < r.hi);
  });
}
/* The rule of each question for smart.js (smOrder): the most likely chip first, the other ranges pale. o: { age }. */
function cbLikelyRule(q, o) {
  const i = cbLikely(q, o && o.age);
  return i < 0
    ? {}
    : { first: [cbLab(q, i)], dim: CB_RNG[q].map((x, k) => cbLab(q, k)).filter((l, k) => k !== i), why: "of your age" };
}
if (typeof SM !== "undefined")
  ["age", "spend", "inv", "save", "health"].forEach(q => {
    SM["cb_" + q] = o => cbLikelyRule(q, o);
  });
/* ONE LINE ABOUT THE CHOICE THE PLAYER TAPPED (run 14, item 6): what the game counts for it. q: the question. ans: the
   answer as cbAnswer() keeps it ({ v, i, cf, typ, band }). */
function cbOptWords(q, ans) {
  if (!ans || ans.v == null) return "";
  const r = ans.cf === 3 || ans.typ || ans.i == null ? null : cbRng(q, ans.i),
    name = ans.typ
      ? "Typical for ages " + ans.band
      : ans.cf === 3
        ? "Your own number"
        : q === "age"
          ? cbLab(q, ans.i)
          : cbLab(q, ans.i) + (q === "inv" || (r && r.zero) ? "" : " a month"),
    tail = ans.typ ? " It counts as a Guess." : "";
  if (q === "age") return name + ": the game counts you as " + ans.v + ".";
  if (q === "inv") return name + ": the game counts " + cbM(ans.v) + " invested." + tail;
  return (
    name +
    ": the " +
    (q === "health" ? "chart uses " : "game counts ") +
    cbM(ans.v) +
    " a month, " +
    cbM(ans.v * 12) +
    " a year." +
    tail
  );
}
/* The answers of the four questions that are a typical value now: [{ q, name, v, per, band, source }]. None after the
   rest of setup: the rows are then the player's own. */
function cbTypUsed(c) {
  const s = (c && c.x && c.x.cb) || {},
    a = s.a || {},
    names = { spend: "What you spend", inv: "What you have invested", save: "What you save or invest" };
  if (s.setup) return [];
  return ["spend", "inv", "save"]
    .filter(q => a[q] && a[q].typ)
    .map(q => {
      const T = cbTypical(q, c.age) || {};
      return {
        q,
        name: names[q],
        v: a[q].v,
        per: q === "inv" ? "" : " a month",
        band: a[q].band || T.band || "",
        source: T.source || "",
      };
    });
}
/* True when the profile has what the two numbers need, so the entry is passed over. */
function cbHas(c) {
  return !!(c && !G.demo && c.age > 0 && c.spend > 0 && c.take != null && c.inv != null);
}
/* The flow's own notes on the profile. */
function cbStore(c) {
  c.x = c.x || {};
  c.x.cb = c.x.cb || {};
  const s = c.x.cb;
  s.count = s.count || {};
  s.off = s.off || {};
  return s;
}
/* Guess, Close or Exact: from the rows the numbers stand on. */
function cbState(c) {
  return knSt(
    c.incs || [],
    c.spends || [],
    (c.invs || []).length ? c.invs : [{ s: !!(c.x && c.x.cb && c.x.cb.a && c.x.cb.a.inv.cf === 3), cf: 3 }]
  );
}
/* Health insurance of your own before 65, a year: the player's tap, or the typical plan as a Guess. The typical
   plan is the benchmark silver plan of the marketplace for a 40-year-old (KFF, plan year 2027), before any help
   with the price. */
function cbHealth(c) {
  const own = c.x && c.x.cb && c.x.cb.health,
    st = typeof kitValue === "function" ? kitValue(c, "taxv", "state", "").v : "",
    adults = c.rel === "Married" ? 2 : 1,
    typ =
      typeof bpBenchmark === "function" && typeof BP_REF !== "undefined"
        ? bpBenchmark({ state: st, adults }, bpRules(BP_REF))
        : null;
  return {
    year: own && own.v != null ? own.v * 12 : typ,
    typ: !(own && own.v != null),
    st: own && own.v != null ? (own.cf === 3 ? "Exact" : "Close") : "Guess",
    typical: typ,
    adults,
    until: LY_MEDICARE,
    source:
      "KFF, Marketplace Average Monthly Benchmark Premiums, plan year " +
      (typeof BP_REF !== "undefined" ? BP_REF.cliff.aca.planYear : "") +
      " (the second-lowest silver plan for a 40-year-old, before any help with the price), read Nov 6 2026",
  };
}
/* The profile as the plain numbers of core/paylayers.js. */
function cbParams(c, d) {
  d = d || derive(c);
  const s = (c.x && c.x.cb) || {},
    split = txSplit(c),
    sum = split.tax + split.pre + split.roth + split.hsa,
    bal = sum > 0 && Math.abs(sum - c.inv) < 1 ? split : { tax: 0, pre: Math.max(0, c.inv || 0), roth: 0, hsa: 0 },
    tot = bal.tax + bal.pre + bal.roth + bal.hsa,
    P = passives(c),
    rows = c.led ? c.spends || [] : [],
    g = k => rows.filter(r => r.k === k).reduce((t, r) => t + (r.amt || 0), 0),
    all = rows.reduce((t, r) => t + (r.amt || 0), 0),
    H = cbHealth(c),
    F = cbFiling(c),
    off = s.off || {};
  return {
    age: c.age,
    end: LY_END,
    spend: d.fiSpend,
    /* the FAT split: food, accommodation, transportation are the needs */
    needsShare: all > 0 ? (g("Home") + g("Food") + g("Getting around")) / all : SPLIT[0] + SPLIT[1] + SPLIT[2],
    workPay: (c.take || 0) * 12,
    save: d.save,
    bal,
    saveTo: tot > 0 ? { tax: bal.tax / tot, pre: bal.pre / tot, roth: bal.roth / tot, hsa: bal.hsa / tot } : { pre: 1 },
    /* one growth rate for the whole chart (the owner's choice, 2026-11-27): the game's R. The 4% (SWR) is what is
       taken out: it sizes the two numbers. It is not a growth rate. */
    grow: R,
    take: SWR,
    ss: P.full > 0 ? { year: P.full * 12 * (c.x && c.x.ss != null ? c.x.ss : 1), age: 67, full: P.full * 12 } : null,
    other: [].concat(
      P.now > 0 ? [{ year: P.now * 12, from: c.age }] : [],
      P.pen ? [{ year: P.pen.amt * 12, from: P.pen.age }] : []
    ),
    /* payments that end (Batch B, phase 2c): the game's own list (endsOf: a mortgage, and what setup noted) */
    ends: endsOf(c).map(e => ({ year: e.amt * 12, from: c.age + e.yrs, k: e.k, loan: e.k === "Mortgage" })),
    /* the home that is sold one day (cbhome.js): null until the player says so and the numbers are known */
    home: typeof cbHomeOf === "function" ? cbHomeOf(c).param : null,
    health: H.year > 0 ? { year: H.year, until: H.until } : null,
    tax: typeof retireReady === "function" && retireReady() ? (w, y) => cbTaxYear(w, y, F).tax : null,
    /* how much traditional money fits under a fill line when Social Security is in the same year (core/outtax.js) */
    room: (line, y) => otRoom(line, y, F.filing),
    /* what was paid for the taxable account: the rest is growth, and it is taxed when it is sold (takeout.js) */
    basis: bal.tax * (1 - tkoGain(c).v),
    /* what the tax function stands on, in words: cbLy() tells two inputs apart by it */
    taxKey: F.filing + "|" + F.state,
    off: {
      work: !!off.work,
      tax: !!off.tax,
      pre: !!off.pre,
      roth: !!off.roth,
      hsa: !!off.hsa,
      ss: !!off.ss,
      other: !!off.other,
    },
  };
}
/* The filing status and the state: their one home is the tax view (c.x.taxv, read by taxvInputs). Until the player
   taps, the filing status is the game's guess from the profile and no state is counted. */
function cbFiling(c) {
  const I = typeof taxvInputs === "function" ? taxvInputs(c) : null;
  return {
    filing: I ? I.filing.v : c.rel === "Married" ? "joint" : "single",
    state: I ? I.state.v || "" : "",
    given: !!(I && I.filing.given),
    stateGiven: !!(I && I.state.given),
    st: I && typeof kitState === "function" ? kitState([I.filing, I.state]) : "Guess",
  };
}
/* THE INCOME TAX OF ONE YEAR ON THE WAY OUT, federal and the state when one is picked: on the traditional money w
   (taken out and moved to Roth), on the gains in what is sold from the taxable account, and on the part of Social
   Security that is taxed. y: the rest of the year { ss, other, gains, age, pre
   (the traditional money taken out to spend: before 59 and a half it has the 10% extra tax too, OT_REF.early) }. How the parts stack is the web app's own
   function (core/outtax.js, otOut); the tables of ordinary income are the game's one tax engine (retireTax). From 65
   the standard deduction is larger, one person's part (OT_REF). Returns { tax, fed, onGains, state, ssTaxed, ordinary, early }. */
function cbTaxYear(w, y, F) {
  y = y || {};
  const X = otOut(
      { ordinary: w, ss: y.ss || 0, gains: y.gains || 0, other: y.other || 0, older: () => cbOlder(y.age, F) },
      cbTaxTables(F)
    ),
    early = y.pre > 0 && y.age != null ? otEarly(y.pre, y.age, OT_REF.early.rate, OT_REF.early.age) : 0;
  return Object.assign({}, X, { tax: X.tax + early, early });
}
/* What the standard deduction is larger by at an age. The added deduction of 2025 to 2028 is not counted: it ends. */
function cbOlder(age, F) {
  return age >= OT_REF.older.age ? OT_REF.older[F.filing] || 0 : 0;
}
/* The tables of one filing status and one state, kept: a target with a tax counted asks for many years. */
const CB_TT = {};
function cbTaxTables(F) {
  const st = F.state || "",
    k = F.filing + "|" + st;
  if (!CB_TT[k])
    CB_TT[k] = {
      key: F.filing,
      std: retireTax(0, 0, F.filing, "", 40).std,
      fed: (gross, off) => retireTax(gross, off, F.filing, "", 40).federal || 0,
      state: st ? income => retireTax(income, 0, F.filing, st, 40).state || 0 : null,
    };
  return CB_TT[k];
}
/* What the player counted, as the profile holds it. */
function cbCountedRaw(c) {
  return (c.x && c.x.cb && c.x.cb.count) || {};
}
/* What the player counted in "What it could be", as the math reads it. The tax plan (Batch B, phase 2a) holds no
   dollars on the profile: its fill line is the best line for the player now (cbtax.js, cbTaxFill). */
function cbCounted(c) {
  const raw = cbCountedRaw(c);
  if (!raw.taxplan && !raw.flex) return raw;
  const out = Object.assign({}, raw);
  if (raw.taxplan) {
    const fill = raw.wtax && typeof cbTaxFill === "function" ? cbTaxFill(c) : null;
    if (fill == null) delete out.taxplan;
    else out.taxplan = { fill };
  }
  /* flexible withdrawals (Batch B, phase 2b): the starting rate is found again from market history (cbflex.js) */
  if (raw.flex) {
    const take = typeof cbFlexTake === "function" ? cbFlexTake(c) : null;
    if (take == null) delete out.flex;
    else out.flex = { take };
  }
  return out;
}
/* The two numbers of core/paylayers.js for one input, kept: the same input is asked for many times in one screen,
   and a target with a tax counted is a year-by-year run. p: cbParams(). cnt: what is counted. */
function cbLy(p, cnt) {
  const key = JSON.stringify([p, cnt]);
  if (!CB.memo.has(key)) {
    if (CB.memo.size > 60) CB.memo.clear();
    CB.memo.set(key, lyNumbers(p, cnt));
  }
  return clone(CB.memo.get(key));
}
/* THE TWO NUMBERS: { is, could, counted, raisedBy, st, same, above }. Targets also as round thousands (shown). */
function cbNumbers(c, d) {
  const N = cbLy(cbParams(c, d), cbCounted(c)),
    k = v => (v == null ? null : Math.round(v / 1000) * 1000);
  N.is.shown = k(N.is.target);
  N.could.shown = k(N.could.target);
  N.st = cbState(c);
  N.same = N.is.shown === N.could.shown && N.is.age === N.could.age;
  N.above = N.could.target > N.is.target + 0.5;
  return N;
}
/* THE CHART: the two numbers, the year-by-year rows, the bars, the single years of an open bar, what each layer
   and each part of the line does, the first age the needs are met by steady income, and the gaps. */
function cbChart(c, zoom, o) {
  o = o || {};
  const d = derive(c),
    p = cbParams(c, d),
    cnt = cbCounted(c),
    N = cbNumbers(c, d),
    s = (c.x && c.x.cb) || {};
  p.stop = N.could.age != null ? N.could.age : N.is.age;
  if (cnt.shape && cnt.shape.bands) p.shape = cnt.shape.bands;
  if (cnt.ss && cnt.ss.share != null && p.ss) p.ss = Object.assign({}, p.ss, { year: p.ss.full * cnt.ss.share });
  /* a payment that ends lowers the line of the chart only when it is counted; a counted flexible rate is the rate
     the words of the cushion name */
  const Q = lyCounted(p, { ends: cnt.ends, home: cnt.home });
  p.ends = Q.ends;
  /* a home that is sold: the money that year, and the rent from then on */
  p.once = Q.once;
  p.more = Q.more;
  if (cnt.flex && cnt.flex.take > p.take) p.take = cnt.flex.take;
  /* the tax plan (Batch B, phase 2a): the order the money comes out, and what moves to Roth. o.plan: a fill line
     to show before it is counted (null: the plain order). */
  const fill = o.plan !== undefined ? o.plan : cnt.taxplan ? cnt.taxplan.fill : null,
    split = o.split != null ? !!o.split : !!s.split;
  if (fill != null) p.plan = { fill };
  const rows = lyYears(p),
    bars = lyBars(rows, 5),
    ids = ["work", "tax", "pre", "roth", "hsa", "inv", "ss", "other", "needs", "wants", "health", "wtax", "conv"],
    sums = {};
  ids.forEach(id => {
    const S = lyLayerSum(rows, id);
    S.avg = S.years ? S.total / S.years : 0;
    sums[id] = S;
  });
  /* the gaps, as runs of years: [{ from, to, avg }] */
  const gaps = [];
  rows.forEach(r => {
    const last = gaps[gaps.length - 1];
    if (!(r.gap > 0)) return;
    if (last && last.to === r.age - 1) {
      last.to = r.age;
      last.total += r.gap;
    } else gaps.push({ from: r.age, to: r.age, total: r.gap });
  });
  gaps.forEach(g2 => {
    g2.avg = g2.total / (g2.to - g2.from + 1);
  });
  const layers = (split ? ["work", "tax", "pre", "roth", "hsa", "ss", "other"] : ["work", "inv", "ss", "other"]).map(
    id => {
      const def = LY_LAYERS.find(l => l.id === id) || LY_ACCOUNTS.find(l => l.id === id),
        isOff = id === "inv" ? p.off.tax && p.off.pre && p.off.roth && p.off.hsa : !!p.off[id];
      return { id, name: def.name, what: def.what, off: isOff, sum: sums[id], color: CB_COL[id] };
    }
  );
  return {
    p,
    N,
    rows,
    bars,
    layers,
    sums,
    gaps,
    split,
    fill,
    cnt,
    /* what is still invested at the last age of the chart: the cushion (0 when a year is not covered) */
    leftEnd: rows.length ? rows[rows.length - 1].left : 0,
    needsAge: lyNeedsAge(rows),
    cover: lyCoverage(rows),
    max: Math.max.apply(
      null,
      rows.map(r => r.line)
    ),
    zoom: zoom != null ? rows.filter(r => r.age >= zoom && r.age < zoom + 5) : null,
    health: cbHealth(c),
  };
}
/* One layer or one part of the line, for its sheet: the name, what it is, the years it pays for, which expenses
   it covers, and the lines of Show the math. */
function cbLayerInfo(c, id) {
  const K = cbChart(c),
    def = LY_LAYERS.concat(LY_ACCOUNTS, LY_SPENDING).find(l => l.id === id),
    S = K.sums[id],
    p = K.p,
    M = v => money(Math.round(v)),
    needsYear = K.rows.length ? K.rows[0].needs : 0;
  let covers = "",
    math = [];
  if (id === "work") {
    covers = "Everything you spend, while you work.";
    math = [
      "Take-home pay from work: " + M(p.workPay) + " a year.",
      "It pays the year's spending first. What is left is what you save: " +
        M(p.save) +
        " a year goes into your investments.",
      p.stop != null
        ? "The chart stops work at " + p.stop + ", the age of What it could be."
        : "At this pace the investments do not reach the number yet, so work stays on the chart.",
    ];
  } else if (id === "ss") {
    covers = "Needs first: food, a place to live, getting around. What is left after the needs goes to wants.";
    math = [
      p.ss
        ? "The estimate: " +
          M(p.ss.year / 12) +
          " a month from age " +
          p.ss.age +
          ", from your pay today and the years you work (the game's own estimate, the bend points of " +
          SS_YEAR +
          ")."
        : "No estimate yet: it needs your pay from work.",
      "Your needs: " + M(needsYear) + " a year. Social Security is matched to them first.",
      "This is a Guess until you put in the figure from your own Social Security statement.",
    ];
  } else if (id === "other") {
    covers = "Needs first, like Social Security. What is left goes to wants.";
    math = p.other.length
      ? p.other.map(o => M(o.year) + " a year from age " + o.from + ".")
      : [
          "Nothing here yet. A pension, rent you collect or retirement income you already get shows here once you add it.",
        ];
  } else if (id === "inv" || ["tax", "pre", "roth", "hsa"].includes(id)) {
    covers =
      id === "hsa"
        ? "Health insurance before 65 first. Then whatever the other accounts do not reach."
        : "What steady income does not reach: your wants, and your needs in the years before Social Security starts.";
    math = [
      "Today: " + M(id === "inv" ? p.bal.tax + p.bal.pre + p.bal.roth + p.bal.hsa : p.bal[id]) + ".",
      "While you work it grows " +
        Math.round(p.grow * 100) +
        "% a year and your saving goes in. After work stops, what is left keeps growing " +
        Math.round(p.grow * 100) +
        "% a year.",
      cbCushionWords(p),
      K.fill != null
        ? "The order money comes out follows your tax plan: traditional first up to the fill line, then taxable, then Roth. The HSA pays health insurance first."
        : "The order money comes out: taxable, then traditional, then Roth. The HSA pays health insurance first.",
      "Until you list your accounts, the game counts all of it as a traditional plan at work.",
    ];
  } else if (id === "health") {
    covers = "A plan of your own, from the year work stops until Medicare starts at " + LY_MEDICARE + ".";
    math = [
      K.health.year != null
        ? M(K.health.year / 12) +
          " a month, " +
          M(K.health.year) +
          " a year" +
          (K.health.typ ? " (typical, a Guess)." : " (your number).")
        : "Needs your number.",
      "Source of the typical price: " + K.health.source + ".",
      "Your own price can be lower with help from the marketplace, and it rises with age.",
      "The 25 times rule does not have this cost. Counting it can raise the number.",
    ];
  } else if (id === "wtax") {
    covers =
      "Income tax on the money you take out of a traditional 401(k) or IRA, on the gains you sell, and on part of Social Security.";
    math = [
      "Each year: the federal tax on the traditional money taken out that year, on the gains in what is sold from a taxable account, and on the part of Social Security that is taxed, with the " +
        cbFiling(c).filing +
        " standard deduction (the game's tax engine, 2026 tables).",
      ...cbTaxRules(c),
      cbFiling(c).state
        ? "State tax (" +
          cbFiling(c).state +
          ") is counted too, from the state's regular income tax table. Many states tax retirement income more lightly: that is not counted."
        : "No state is picked, so no state tax is counted.",
      cbEarlyRule(),
      "The 25 times rule does not have this cost. Counting it can raise the number.",
    ];
  } else if (id === "needs") {
    covers = "Food, a place to live, getting around.";
    math = [
      "Home, food and getting around are " +
        Math.round(p.needsShare * 100) +
        "% of your spending: " +
        M(needsYear) +
        " a year.",
    ];
  } else {
    covers = "Everything else you spend on.";
    math = ["Spending less the needs: " + M(K.rows.length ? K.rows[0].wants : 0) + " a year."];
  }
  return { id, name: def.name, what: def.what, cost: !!def.cost, steady: !!def.steady, sum: S, covers, math, K };
}
/* The rule of the 10% extra tax, in one line for each math box. */
function cbEarlyRule() {
  return (
    "Before 59 and a half: " +
    Math.round(OT_REF.early.rate * 100) +
    "% extra tax on the traditional money you take out to spend, and it is counted. The year of 59 counts for half. Some people do not owe it, for example on the plan of a job they leave at " +
    TAKEOUT_2026.early.rule55Age +
    " or later: that is not counted, because it depends on the account. Roth growth taken early is not counted either. " +
    OT_REF.early.source +
    "."
  );
}
/* The rules for gains, Social Security, the larger deduction from 65 and other income, as lines for Show the math. */
function cbTaxRules(c) {
  const F = cbFiling(c),
    g = tkoGain(c),
    L = otSsLines[F.filing === "joint" ? "joint" : "single"],
    B = LY_TAX_REF.zeroGainsTo[F.filing];
  return [
    "Gains: only the growth in what you sell is taxed. Today " +
      Math.round(g.v * 100) +
      "% of your taxable account counts as growth (" +
      (g.given ? "your answer" : "SLAM's own guess") +
      "), and all it grows from now on is growth too. 0% while taxable income is under " +
      money(B) +
      ", then 15% and 20%.",
    "Social Security: none of it is taxed while half of it plus your other income is under " +
      money(L[0]) +
      ". Over that, more of it counts as income, up to 85% past " +
      money(L[1]) +
      ". These two lines are set in the law and do not rise with prices.",
    "From " +
      OT_REF.older.age +
      " the standard deduction is " +
      money(OT_REF.older[F.filing]) +
      " larger, for one person. A pension or rent takes its place in the year's income, and is counted as if its own tax is already paid.",
  ];
}
/* The receipt of a change of the two numbers: { off (dollars off your number), months (sooner) }. */
function cbReceipt(before, after) {
  return lyReceipt(before.could, after.could);
}
/* COUNT one thing in "What it could be", or take it out again. id: ss, other, shape, health, wtax (a later file can
   count more: core/paylayers.js lyCounted reads the keys). opts: what the count holds ({ share } for ss, { bands } for
   shape); false takes it out. Returns { before, after, receipt }. */
function cbCount(id, opts) {
  const c = C(),
    s = cbStore(c),
    before = cbNumbers(c);
  if (opts === false) delete s.count[id];
  else s.count[id] = opts && typeof opts === "object" ? opts : {};
  /* the tax plan is a plan for the tax: with the tax taken out of the number, the plan goes too */
  if (id === "wtax" && opts === false) delete s.count.taxplan;
  save();
  const after = cbNumbers(c);
  return { before, after, receipt: cbReceipt(before, after) };
}
/* THE STRATEGY STEPS (run A, step 4). The words of each step. */
const CB_WAYS = {
  shape: {
    title: "Spending eases as you age",
    why: "Most people spend less in their late 70s and 80s than in the first years after work. The 25 times rule counts today's spending for every year.",
    term: "cbshape",
    ask: "How much less will you spend when you are older?",
  },
  ss: {
    title: "Social Security pays part of it",
    why: "A monthly payment for life from 67 means your investments have less to pay for. The 25 times rule leaves it out.",
    term: "cbss",
    ask: "How much of your Social Security should the plan count?",
  },
};
/* The share of "Count part of it": a part share the profile already holds (setup offers 75%; c.x.ss is its one
   home), else the share the trust fund report says can still be paid (LY_SS_REF). */
function cbPartShare(c) {
  const held = c && c.x && c.x.ss;
  return held > 0 && held < 1 ? held : LY_SS_REF.payable;
}
/* The tap presets of a step: [{ v (the value of the chip), l (its words), bands or share }]. The spending shape
   comes from the reference data (LY_SHAPE_REF: the BLS survey), in full or at half. Social Security has three
   (Batch B, phase 1): none, a part (cbPartShare), all of it. c: the profile, for the part share. */
function cbWaySets(id, c) {
  if (id === "shape")
    return [
      { v: "1", l: "The typical shape", scale: 1 },
      { v: "0.5", l: "Half as much easing", scale: 0.5 },
    ].map(o => Object.assign(o, { bands: lyShapeBands(LY_SHAPE_REF, o.scale) }));
  const part = cbPartShare(c);
  return [
    { v: "0", l: "Not counting on it", share: 0 },
    { v: String(part), l: "Count part of it", share: part, part: true, pct: Math.round(part * 100) },
    { v: "1", l: "Count all of it", share: 1, pct: 100 },
  ];
}
/* The steps that are ways to shrink the number, in the order of the flow: [{ id, title, n (1, 2, ...), of }]. */
function cbWays() {
  const ways = CB_STEPS.filter(s => s.way);
  return ways.map((s, i) => ({
    id: s.id,
    title: s.title || (CB_WAYS[s.id] || {}).title || s.id,
    n: i + 1,
    of: ways.length,
  }));
}
/* The small heading of a way: "Way 2 of 5". */
function cbWayNo(id) {
  const w = cbWays().find(x => x.id === id);
  return w ? "Way " + w.n + " of " + w.of : "";
}
/* The lifetime spending total of "What it is": what the years from today to the end of the chart cost at today's
   spending (core/paylayers.js lyLifetime), with the round figure the screen shows, a month of spending, and whether
   it is more than the FI number. */
function cbLife(c, d, N) {
  d = d || derive(c);
  N = N || cbNumbers(c, d);
  const L = lyLifetime({ age: c.age, spend: d.fiSpend, end: LY_END });
  /* true when the total is more than the FI number (it is for anyone under about 70) */
  L.aboveFi = N.is.target != null && L.total > N.is.target;
  L.shown = Math.round(L.total / 1000) * 1000;
  L.month = L.year / 12;
  L.st = cbState(c);
  return L;
}
/* The preset that is chosen: the tap on this screen (pick), else what the profile holds, else the first shape, or
   all of Social Security. */
function cbWayPick(c, id, pick) {
  const sets = cbWaySets(id, c),
    cnt = cbCounted(c),
    cur =
      pick != null
        ? String(pick)
        : id === "shape"
          ? cnt.shape && cnt.shape.pre
          : c.x && c.x.ss != null
            ? String(c.x.ss)
            : null;
  return sets.find(o => o.v === cur) || (id === "ss" ? sets[sets.length - 1] : sets[0]);
}
/* What a step does for this player, with nothing saved: the two numbers without it (before) and with it (after),
   and the receipt. has: false when there is nothing to count (no Social Security estimate). For the words under the
   chips: shown (each band of the shape: { from, pct, year }), ssMonth (the estimate a month) and ssCount (the part
   of it this choice counts, a month). */
function cbPreview(c, id, pick) {
  const set = cbWayPick(c, id, pick),
    p = cbParams(c),
    cnt = Object.assign({}, cbCounted(c));
  delete cnt[id];
  let opts = {},
    has = true;
  if (id === "shape") opts = { bands: set.bands, pre: set.v };
  else {
    has = !!(p.ss && p.ss.full > 0);
    if (p.ss) p.ss = Object.assign({}, p.ss, { year: p.ss.full * set.share });
    p.off = Object.assign({}, p.off, { ss: false });
  }
  const before = cbLy(p, cnt),
    after = has && (id === "shape" || set.share > 0) ? cbLy(p, Object.assign({}, cnt, { [id]: opts })) : before;
  return {
    set,
    has,
    before,
    after,
    receipt: lyReceipt(before.could, after.could),
    ss: p.ss,
    shown: (set.bands || []).map(b => ({ from: b.from, pct: Math.round(b.f * 100), year: p.spend * b.f })),
    ssMonth: p.ss ? p.ss.full / 12 : null,
    ssCount: p.ss ? (p.ss.full * (set.share || 0)) / 12 : null,
  };
}
/* The answer of a step. how: count (Count this), did (Already doing it: it is true of this player, so it is
   counted too), no (Not for me: it is taken out). Social Security writes its share to c.x.ss. Returns the preview
   of what is now held. */
function cbWayDo(id, how, pick) {
  const c = C(),
    s = cbStore(c),
    set = cbWayPick(c, id, pick),
    out = how === "no" || (id === "ss" && !(set.share > 0));
  s.how = s.how || {};
  c.x = c.x || {};
  if (id === "ss") {
    c.x.ss = out ? 0 : set.share;
    if (!out) delete s.off.ss;
  }
  if (out) delete s.count[id];
  else s.count[id] = id === "shape" ? { bands: set.bands, pre: set.v } : {};
  s.how[id] = out ? "no" : how === "did" ? "did" : "count";
  save();
  return cbPreview(c, id);
}
/* Where a step stands: { how (count, did, no or null), counted }. A count that was made on the chart has no how. */
function cbWayState(c, id) {
  const s = (c.x && c.x.cb) || {},
    counted = !!(s.count || {})[id],
    how = (s.how || {})[id] || null;
  return { counted, how: how === "no" ? (counted ? null : "no") : counted ? how : null };
}
/* What a built-in way gives the stack (Batch B, phase 2e): { applies, why, receipt, st, backup: { words, auto } }.
   receipt: the drop with the way counted against the same numbers without it. A player who counts no Social
   Security sees the drop for all of it. backup.auto: true when the backup is in place by the choice made. */
function cbWayInfo(c, id) {
  const none = id === "ss" && c.x && c.x.ss === 0,
    V = cbPreview(c, id, none ? "1" : null);
  return {
    applies: !!V.has,
    why: V.has ? "" : "There is no Social Security estimate yet: it needs your pay from work.",
    receipt: V.receipt,
    st: id === "ss" ? "Guess" : cbState(c),
    backup:
      id === "ss"
        ? { words: "Count part of it, not all of it.", auto: V.set.share > 0 && V.set.share < 1 }
        : { words: "Count half as much easing. The difference stays as a cushion for care.", auto: V.set.scale < 1 },
  };
}
/* The ways counted from the start (Nov 30 2026): each built-in way that applies, at its careful choice (the typical
   shape; the part of Social Security the game counts, not all of it). Marked auto, so a later screen can say so. */
/* The line under the two numbers when they differ by what is counted: names the two ways the game counted from the
   start while they are still its own choice (Nov 30 2026). */
function cbAutoWords(c) {
  const s = (c && c.x && c.x.cb) || {},
    a = s.auto || {},
    how = s.how || {},
    on = ["shape", "ss"].filter(id => a[id] && (s.count || {})[id] && how[id] === "count");
  return on.length
    ? "Counted for you: " +
        on.map(id => (id === "shape" ? "spending that eases with age" : "part of Social Security")).join(" and ") +
        ". Tap See it step by step to change it."
    : "What you counted moved it.";
}
const CB_AUTO = { on: true }; /* off only in tests that check counting from a clean slate */
function cbAutoCount() {
  if (!CB_AUTO.on) return;
  try {
    const c = C();
    if (!c) return;
    const s = cbStore(c);
    ["shape", "ss"].forEach(id => {
      if (s.how && s.how[id]) return; /* the player already chose */
      if (!cbStepInfo(c, id).applies) return;
      cbWayDo(id, "count", id === "ss" ? String(cbPartShare(c)) : "1");
      s.auto = Object.assign({}, s.auto, { [id]: true });
    });
    save();
  } catch (e) {
    report(e, "couldbe.js: cbAutoCount");
  }
}
/* The answer of a built-in way from the stack, with no chip tapped: a player who counted no Social Security counts
   all of it. */
function cbWaySet(id, how) {
  const c = C();
  return cbWayDo(id, how, id === "ss" && how !== "no" && c.x && c.x.ss === 0 ? "1" : null);
}
/* What a way gives the stack: the info of its step, or "it applies" for a step that gives none. */
function cbStepInfo(c, id) {
  const st = CB_STEPS.find(s => s.id === id);
  try {
    return st && typeof st.info === "function" ? st.info(c) : { applies: true, why: "", receipt: null, st: null };
  } catch (e) {
    report(e, "couldbe.js: cbStepInfo");
    return { applies: true, why: "", receipt: null, st: null };
  }
}
/* The step after (dir 1) or before (dir -1) a step of the flow. A way that cannot apply to this player is passed
   over (Batch B, phase 2e). */
function cbStepNear(c, id, dir) {
  let i = CB_STEPS.findIndex(s => s.id === id);
  for (i += dir; i > 0 && i < CB_STEPS.length - 1; i += dir)
    if (!CB_STEPS[i].way || cbStepInfo(c, CB_STEPS[i].id).applies) break;
  return CB_STEPS[Math.max(0, Math.min(CB_STEPS.length - 1, i))].id;
}
/* Switch a layer off or on. A layer that is off is not counted in the number. id: work, inv (the four accounts),
   tax, pre, roth, hsa, ss, other. */
function cbToggle(id) {
  const c = C(),
    s = cbStore(c),
    ids = id === "inv" ? ["tax", "pre", "roth", "hsa"] : [id],
    on = ids.some(k => !s.off[k]);
  ids.forEach(k => {
    if (on) s.off[k] = true;
    else delete s.off[k];
  });
  save();
  return !on;
}
/* The taps of the entry so far, with the tap on Start (for the count "5 taps or fewer to the first number"). */
function cbTaps() {
  return CB.taps;
}
/* Part of cbBook(). The rows of the typical values that stand in for an answer (the chip "I'm not sure"). */
function cbTypBookRows(c) {
  const U = cbTypUsed(c),
    S = cbTypical("save", c.age),
    rows = [];
  U.forEach(u => {
    if (u.q === "save" && S && S.v === u.v) {
      rows.push({ id: "cb_typ_month", label: "Typical spending a month for ages " + S.band, v: S.month });
      rows.push({ id: "cb_typ_rate", label: "The share of income after tax that the country saves", v: S.rate });
      rows.push({
        id: "cb_typ_save",
        label: "A typical value for what you save a month: spending x rate / (1 - rate), to the nearest $10",
        v: u.v,
        f: "=ROUND({cb_typ_month}*{cb_typ_rate}/(1-{cb_typ_rate})/10,0)*10",
      });
    } else
      rows.push({
        id: "cb_typ_" + u.q,
        label: "A typical value for " + u.name.replace(/^What you /, "what you ") + u.per + ", ages " + u.band,
        v: u.v,
      });
  });
  return rows;
}
/* The spreadsheet of the plan (book.js): the standard number. */
function cbBook(c) {
  const d = derive(c),
    N = cbLy(cbParams(c, d), {}),
    L = lyLifetime({ age: c.age, spend: d.fiSpend, end: LY_END });
  return {
    title: "What it is: the FI number the standard way",
    rows: [
      { id: "cb_spend", label: "Spending a year", v: d.fiSpend },
      { id: "cb_rate", label: "The withdrawal rate", v: SWR },
      {
        id: "cb_is",
        label: "What it is: spending a year divided by the rate (25 times)",
        v: N.is.target,
        f: "={cb_spend}/{cb_rate}",
      },
      { id: "cb_years", label: "The years from your age today to " + LY_END, v: L.years },
      {
        id: "cb_life",
        label: "The rest of your life costs: spending a year times those years (today's dollars)",
        v: L.total,
        f: "={cb_spend}*{cb_years}",
      },
      {
        id: "cb_slow",
        label: "The typical spending shape: the share of today's spending from age " + LY_SHAPE_REF.slowGoAge,
        v: LY_SHAPE_REF.slowGo,
      },
      {
        id: "cb_nogo",
        label: "The typical spending shape: the share of today's spending from age " + LY_SHAPE_REF.noGoAge,
        v: LY_SHAPE_REF.noGo,
      },
      {
        id: "cb_sspay",
        label: "Social Security: the share the trust fund report says can still be paid",
        v: LY_SS_REF.payable,
      },
    ]
      .concat(typeof cbTaxBookRows === "function" ? cbTaxBookRows(c) : []) /* cbtax.js: the tax plan */
      .concat(typeof cbFlexBookRows === "function" ? cbFlexBookRows(c) : []) /* cbflex.js: flexible withdrawals */
      .concat(
        typeof cbLaterBookRows === "function" ? cbLaterBookRows(c) : []
      ) /* cblater.js: money that shows up later */
      .concat(cbTypBookRows(c)) /* the typical values that stand in for an answer */
      .concat(typeof cbYbBookRows === "function" ? cbYbBookRows(c) : []) /* cbyesbut.js: the Yes, but card */
      .concat(
        typeof cbRevealBookRows === "function" ? cbRevealBookRows(c) : []
      ) /* cbreveal.js: the second number and the difference */,
  };
}

/* ---------- THE VIEWS ---------- */
const cbM = v => money(Math.round(v));
/* The label of a range chip, from the one money formatter. */
function cbLab(q, i) {
  const r = cbRng(q, i),
    f = q === "age" ? String : lkK;
  if (r.zero) return (CB_QS.find(x => x.id === q) || {}).zero || "Nothing";
  if (q === "age") return i === 0 ? "Under " + (r.hi + 1) : r.lo + " to " + r.hi;
  if (r.open) return f(r.lo) + " or more";
  return r.lo === 0 || (i === 0 && q === "spend") ? "Under " + f(r.hi) : f(r.lo) + " to " + f(r.hi);
}
/* The one line of account/trust.js, for each screen of the flow. */
function cbFoot() {
  return `<div class="tiny muted cbfoot" data-fid="cb:trust">${esc(typeof TRUST_LINE === "string" ? TRUST_LINE : "")}</div>`;
}
/* True from the first way screen on (the stack, each way, the Yes, but card, the reveal, the last screen): the two
   numbers are then one slim strip. The first screens (What it is, the chart, a layer) keep the two big numbers. */
function cbSlim(step) {
  return !["entry", "wants", "is", "chart", "layer"].includes(step);
}
/* The two numbers, pinned at the top of each screen of the flow: two big numbers on the first screens, one slim
   strip from the first way screen on. The number that changed counts to its new value (drawSheetCb). Under them:
   what the player wants, as small tags (wants.js). o.big (the reveal, run 14 item 9): the two big numbers, inside the
   first block of the screen and not pinned. */
function cbTop(c, o) {
  const N = cbNumbers(c),
    big = !!(o && o.big),
    slim = !big && !!(W && W.kind === "cb" && cbSlim(W.step)),
    age = x => (x.age == null ? "not at this pace yet" : x.years === 0 ? "now" : "at age " + x.age),
    num = (k, x) =>
      `<b class="dknum" data-cbn="${k}" data-to="${x.shown == null ? "" : x.shown}">${x.shown == null ? "No number yet" : cbM(x.shown)}</b>`,
    cell = (k, label, x) =>
      slim
        ? `<span class="cbnum ${k}"><span class="dklabel">${label}:</span> ${num(k, x)}</span>`
        : `<div class="cbnum ${k}"><span class="dklabel">${label}</span>${num(k, x)}<span class="tiny" data-cba="${k}">${esc(age(x))}</span></div>`;
  return (
    `<div class="cbtop ${slim ? "cbstrip" : ""}${big ? "cbtopin" : ""}" data-fid="cb:top">${cell("is", "What it is", N.is)}${cell("could", "What it could be", N.could)}</div>` +
    (slim
      ? `<div class="tiny muted cbages" data-fid="cb:ages">What it is: <span data-cba="is">${esc(age(N.is))}</span>. What it could be: <span data-cba="could">${esc(age(N.could))}</span>.</div>`
      : "") +
    (typeof wnTags === "function" ? wnTags(c) : "") /* wants.js: what the player wants, as tags */ +
    `<div class="row between cbtopsub"><span class="tiny muted">${N.same ? "The two are equal until you count something." : N.above ? "Above What it is, because you counted " + N.raisedBy.map(k => LY_SPENDING.find(s => s.id === k).name.toLowerCase()).join(" and ") + "." : cbAutoWords(c)}</span><span class="row" style="gap:6px;flex:none">${kitPill(N.st)}${cbI("top")}</span></div>`
  );
}
/* THE ONE SHORT ANIMATION of a number that changed (the two numbers of the flow, and the top numbers of Home: run 16,
   B7). els: the elements with data-cbn (a key) and data-to (the number). was: the values of the last draw, by key.
   fmt: the words of a number while it counts. A number counts from the old value to the new one in 0.6 seconds. A
   value in words (data-txt, with no number) lights up for the same moment. No animation the first time, and none
   when the player asked for less motion. Returns the values of this draw. */
function cbNumsMove(els, was, fmt) {
  const now = {},
    calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  Array.prototype.forEach.call(els, el => {
    const k = el.dataset.cbn,
      words = !el.dataset.to && !!el.dataset.txt,
      to = words ? el.textContent : +el.dataset.to;
    now[k] = to;
    if (calm || (!el.dataset.to && !words) || was[k] == null || was[k] === to) return;
    el.classList.add("cbmove");
    if (words || typeof was[k] !== "number" || typeof requestAnimationFrame !== "function") {
      if (typeof setTimeout === "function") setTimeout(() => el.classList.remove("cbmove"), 900);
      return;
    }
    const t0 = Date.now(),
      from = was[k];
    const step = () => {
      const u = Math.min(1, (Date.now() - t0) / 600);
      el.textContent = fmt(from + (to - from) * u);
      if (u < 1) requestAnimationFrame(step);
      else el.classList.remove("cbmove");
    };
    requestAnimationFrame(step);
  });
  return now;
}
/* Part of drawSheetOnce() in ui.js. After the sheet is drawn: the short animation of a top number that changed.
   No animation when the player asked for less motion. */
function drawSheetCb() {
  try {
    if (!W || W.kind !== "cb" || typeof document === "undefined" || !document.querySelectorAll) return;
    const els = document.querySelectorAll("#ov [data-cbn]");
    if (!els || !els.length) return;
    CB.last = cbNumsMove(els, CB.last || {}, v => cbM(Math.round(v / 1000) * 1000));
  } catch (e) {
    report(e, "couldbe.js: drawSheetCb");
  }
}
/* The chips of one question, with "I know it" and its number box in the same spot. The last chip is "I'm not sure"
   (run 16, C8): the typical value as a Guess where the reference data has one (spend, inv and save, with a row for
   the age; the typical plan for health). Where it has none, nothing is kept and the question stays open. */
function cbChips(w, q, cur, pulse) {
  const open = w.know === q,
    typ = ["spend", "inv", "save"].includes(q) && w.o.a && w.o.a.age ? cbTypical(q, w.o.a.age.v) : null,
    un = q === "health" ? !cur : !!(cur && cur.typ) || w.unsure === q,
    labs = CB_RNG[q].map((r, i) => cbLab(q, i)),
    /* smart.js: the most likely choice first, the other ranges pale (run 14, item 6) */
    od =
      typeof smOrder === "function"
        ? smOrder("cb_" + q, labs, { age: w.o.a && w.o.a.age ? w.o.a.age.v : null })
        : { list: labs, r: { first: [], dim: [] } },
    top = od.r.first[0],
    isOn = i => !!(cur && cur.cf !== 3 && !cur.typ && cur.i === i),
    /* the next tap of the screen (one pulse): the open number box, else the answer so far, else the likely chip */
    nx = !pulse
      ? ""
      : open
        ? "use"
        : cur && cur.cf === 3
          ? "know"
          : cur && cur.typ
            ? "typ"
            : cur && cur.i != null
              ? "i" + cur.i
              : top != null
                ? "i" + labs.indexOf(top)
                : "all",
    nxc = k => (nx === k ? " cbnext" : "");
  return (
    `<div class="chips${nxc("all")}" data-fid="cb:chips">${od.list
      .map(l => {
        const i = labs.indexOf(l);
        return `<button class="chip ${isOn(i) ? "on" : ""}${l === top && !open ? " likely" : ""}${od.r.dim.includes(l) && !isOn(i) ? " dim" : ""}${nxc("i" + i)}" data-a="cbset" data-q="${q}" data-i="${i}">${esc(l)}</button>`;
      })
      .join(
        ""
      )}<button class="chip know ${open || (cur && cur.cf === 3) ? "on" : ""}${nxc("know")}" data-a="cbknow" data-q="${q}">I know it</button><button class="chip cbtyp ${un ? "on" : ""}${nxc("typ")}" data-a="cbtyp" data-q="${q}" aria-pressed="${un ? "true" : "false"}">${NOT_SURE}</button>${cbI(q === "health" ? "health" : "answers")}</div>` +
    `<div class="tiny muted" data-fid="cb:tapone">${TAP_ONE}</div>` +
    (top != null
      ? `<div class="tiny muted" data-fid="cb:likely">The first one is the most usual for your age.</div>`
      : "") +
    (typ
      ? `<div class="tiny muted" data-fid="cb:typhint">Not sure? The game uses the usual amount for ages ${esc(typ.band)}: ${q === "inv" ? lkK(typ.v) : cbM(typ.v) + " a month"}. It counts as a Guess. You can change it later.</div>`
      : w.unsure === q
        ? `<div class="tiny muted" data-fid="cb:unsure" role="status">${q === "age" ? "Your age is the one answer this number needs. Your best guess is fine." : "The game has no typical amount for your age yet. Pick the closest one. Your best guess is fine."}</div>`
        : "") +
    (open
      ? `<div class="amknow row" style="gap:8px;align-items:flex-end"><div class="field" style="flex:1;margin:0"><label class="small" for="cbIn">${q === "age" ? "Your age" : "The amount, in dollars"}</label><input type="text" id="cbIn" inputmode="decimal" data-k="cbIn" value="${esc(w.o.cbIn != null ? w.o.cbIn : cur && cur.cf === 3 ? String(cur.v) : "")}" autocomplete="off"></div><button class="primary${nxc("use")}" data-a="cbuse" data-q="${q}">Use this</button></div>${w.err ? `<div class="tiny cbwarn">That needs a number, 0 or more.</div>` : ""}`
      : "")
  );
}
/* The one line about the choice the player tapped last (cbOptWords), on the screen that follows the tap. */
function cbSaid() {
  return CB.said
    ? `<div class="small cbsaid" data-fid="cb:said" role="status"><b>Your last tap.</b> ${esc(CB.said)}</div>`
    : "";
}
/* The one line of why a question is asked (run 14, item 12): tied to a want of the player when one is about the FI
   date (wants.js), else "Why we ask". w: the open sheet. Q: the question (CB_QS). */
function cbWhyAsk(w, Q) {
  const picks = ((w && w.o && w.o.wants) || []).map(x => ({ n: x.n })),
    m = picks.length && typeof wnMatch === "function" ? wnMatch({ goals: picks }, ["fi"]) : null;
  return Q && Q.y ? (m ? "Asking because you picked " + m.l + ". " : "Why we ask: ") + Q.y : "";
}
/* THE ENTRY: one question at a time, four in all. */
function cbEntryView() {
  const w = W,
    i = Math.max(0, Math.min(CB_QS.length - 1, w.q || 0)),
    Q = CB_QS[i],
    a = (w.o.a = w.o.a || {});
  return (
    head(
      w.one
        ? "One answer"
        : (w.o.st && typeof sitName === "function" && sitName(w.o.st)) /* starter.js: only the open questions come */ ||
            "Question " + (i + 1) + " of " + CB_QS.length,
      "Your FI number"
    ) +
    /* cbguide.js: the countdown (run 14, item 12). It is never "0 taps left" */
    `<div class="small muted" data-fid="cb:left">${w.one ? "Tap your own answer. Then you go back, and your number recalculates." : cbLeftWords()}</div>` +
    `<div class="cbdots" aria-hidden="true">${CB_QS.map((x, k) => `<i class="${k < i ? "done" : k === i ? "on" : ""}"></i>`).join("")}</div>` +
    `<div class="stack cbq" style="gap:8px"><b class="cbql" data-fid="cb:q">${esc(Q.l)}</b>${cbChips(w, Q.id, a[Q.id], true)}<div class="tiny muted">${esc(Q.h)}</div><div class="tiny muted" data-fid="cb:why">${esc(cbWhyAsk(w, Q))}</div></div>` +
    cbSaid() +
    /* Back: the screen it came from (one answer), the question before, What you want (wants.js), or What it is */
    cbNav({
      back: w.one
        ? `data-a="cbgo" data-v="${esc(w.back || "reveal")}"`
        : i > 0
          ? `data-a="cbgo" data-v="qback"`
          : typeof wnBack === "function" && wnBack(w)
            ? wnBack(w)
            : cbHas(C())
              ? `data-a="cbgo" data-v="is"`
              : null,
    }) +
    cbFoot()
  );
}
/* "WHAT IT IS": the standard number and its age. */
function cbIsView() {
  const c = C(),
    d = derive(c),
    N = cbNumbers(c, d),
    L = cbLife(c, d, N),
    made = !!(c.x && c.x.cb && c.x.cb.a && !c.x.cb.setup);
  return (
    head("Your number", "What it is") +
    cbTop(c) +
    (fxPlainNote(c, d)
      ? `<div class="tiny muted" data-fid="fx:note">What it is: ${esc(fxPlainNote(c, d))}</div>`
      : "") +
    (fxNoAge(c, d, N.is.age)
      ? `<div class="tile stack" style="gap:6px" data-fid="fx:noage">${fxNoAge(c, d, N.is.age)
          .split(/(?<=\.) (?=[A-Z])/)
          .map(t => `<div class="small">${esc(t)}</div>`)
          .join("")}</div>`
      : "") +
    cbSaid() +
    /* run 14, item 2: what the number means, the pace and the lifetime total are behind one tap */
    cbFold(
      "about",
      "What this number means",
      `<div class="small">This is your FI number. With this much invested, work is a choice. It is 25 times what you spend in a year. ${kitInfo("cbfi")}</div>` +
        `<div class="tile small"><b>${N.is.age == null ? "At today's pace the date is still open" : N.is.years === 0 ? "You are there now" : "At today's pace: age " + N.is.age}</b> ${cbI("pace")}<div class="tiny muted">${N.is.age == null ? "What you save each month does not get there yet. The next screens show what can move it." : "What you have invested grows, and what you save each month goes in."}</div></div>` +
        `<div class="tile small cblife" data-fid="cb:life"><div class="row between"><b>The rest of your life costs about ${cbM(L.shown)}</b>${kitPill(L.st)}</div><div class="tiny muted">${L.years} years of today's spending, from ${L.from} to ${L.to}, in today's dollars. ${L.aboveFi ? "Your number is smaller. Invested money keeps growing while you spend it. " : ""}${cbI("life")}</div></div>`
    ) +
    mathBox([
      "Spending: " + cbM(L.month) + " a month, " + cbM(L.year) + " a year.",
      "The rest of your life: " +
        cbM(L.year) +
        " a year x " +
        L.years +
        " years (age " +
        L.from +
        " to " +
        L.to +
        ") = " +
        cbM(L.total) +
        ". Today's dollars, the same spending every year, no growth counted.",
      "What it is: " +
        cbM(d.fiSpend) +
        " x 25 = " +
        cbM(N.is.target) +
        " (the 4% rule: a year of spending divided by 0.04).",
      "The age: " +
        cbM(c.inv || 0) +
        " invested today grows " +
        Math.round(R * 100) +
        "% a year and " +
        cbM(d.save) +
        " a year goes in, until it reaches the number.",
      cbCushionWords(cbParams(c, d)),
      N.st === "Guess"
        ? "This is a Guess: it stands on the ranges you tapped. Each real number you add recalculates it."
        : "",
    ]) +
    /* DECISION (Nov 30 2026): from What it is straight to the reveal (What it could be and the top 3 moves). The
       chart and each way are one tap away under "See it step by step", not five screens in the way. To undo:
       data-v="next" on the first button and no second one. */
    `<button class="primary wide go cbnext" data-a="cbgo" data-v="${CB_STEPS.some(s => s.id === "reveal") ? "reveal" : "next"}">See what it could be</button>` +
    (CB_STEPS.some(s => s.id === "reveal")
      ? `<button class="ghost wide" data-a="cbgo" data-v="next" data-fid="cb:steps">See it step by step</button>`
      : "") +
    (made ? `<button class="ghost wide" data-a="cbgo" data-v="entry">Change my four answers</button>` : "") +
    /* Back: the last of the four questions, with the answers as they are (a player of this flow only) */
    cbNav({ back: made ? `data-a="cbgo" data-v="entry" data-q="${CB_QS.length - 1}"` : null }) +
    cbFoot()
  );
}
/* The chart of the layers, from the kit (dkBars with the stacked option). K: cbChart(). o.small: the small chart of
   Home (cbreveal.js): lower, 5 years a bar, and no part of it takes a tap. */
function cbChartHtml(K, o) {
  const small = !!(o && o.small),
    on = K.layers.filter(l => !l.off),
    ids = on.map(l => (l.id === "inv" ? "inv" : l.id)),
    val = (r, id) =>
      id === "inv" ? ["tax", "pre", "roth", "hsa"].filter(k => !K.p.off[k]).reduce((t, k) => t + r[k], 0) : r[id],
    zoom = small ? null : K.zoom,
    src = zoom || K.bars,
    top = Math.max.apply(
      null,
      src.map(r => r.gap)
    ),
    /* 5 years a bar: the bars are narrow, so only the widest gap has its dollars on the chart (the line under the
       chart has them all). Single years: each gap has its dollars. */
    topAt = src.findIndex(r => r.gap > 0 && r.gap === top),
    groups = src.map(r => ({
      l: zoom ? String(r.age) : String(r.from),
      v: ids.map(id => val(r, id)),
      acts: ids,
      gap: r.gap,
      gapL: !small && r.gap > 0 && (zoom || src.indexOf(r) === topAt) ? lkK(r.gap) : "",
      line: r.line,
      mark: r.needs + r.health,
      side: [r.needs, r.wants, r.health, r.wtax],
      act: zoom || small ? null : "cbzoom",
      av: zoom ? null : r.from,
      al: zoom ? null : "Ages " + r.from + " to " + r.to + ": open the single years",
    }));
  return dkBars(
    groups,
    on.map(l => l.name),
    {
      stack: true,
      colors: on.map(l => l.color),
      sideColors: [CB_COL.needs, CB_COL.wants, CB_COL.health, CB_COL.wtax],
      partAct: zoom ? "cblayer" : null,
      h: small ? 120 : 190,
      top: small ? "" : "Up to " + lkK(K.max) + " a year",
      label: "What pays for each year, from age " + K.p.age + " to " + LY_END,
    }
  );
}
/* The one line on growth and the cushion: the pile grows at one rate for the whole chart, the number is sized by
   the lower rate that is taken out, and the difference is the cushion. p: cbParams(). */
function cbCushionWords(p) {
  return (
    "Grows " +
    Math.round(p.grow * 100) +
    "% a year, for the whole chart. You take " +
    Math.round(p.take * 1000) / 10 +
    "%. The rest is cushion for years the market goes down."
  );
}
/* The line of the gaps under a chart, and the line of the needs when steady income meets them. K: cbChart(). */
function cbGapLine(K) {
  if (!K.gaps.length)
    return `<div class="tiny muted" data-fid="cb:gaps">Every year to ${LY_END} is covered with these layers.</div>`;
  /* the costs that are on the chart and not in the number yet: they are the usual cause of a gap */
  const open = ["health", "wtax"].filter(id => !K.cnt[id] && K.sums[id].years > 0),
    name = id => LY_SPENDING.find(x => x.id === id).name.toLowerCase();
  return `<div class="banner small cbgaps" data-fid="cb:gaps"><b>Not covered yet</b> ${K.gaps
    .slice(0, 3)
    .map(
      g => (g.from === g.to ? "age " + g.from : "ages " + g.from + " to " + g.to) + ": about " + cbM(g.avg) + " a year"
    )
    .join("; ")}${K.gaps.length > 3 ? "; and later years" : ""}. ${
    open.length
      ? "The chart has " +
        open.map(name).join(" and ") +
        ". The number does not count " +
        (open.length > 1 ? "them" : "it") +
        ` yet. Count ${open.length > 1 ? "them" : "it"} and the number moves to cover ${open.length > 1 ? "them" : "it"}.<div class="row cbgapbtn">${open
          .map(
            id =>
              `<button class="chip cbcnt" data-a="cbcount" data-v="${id}" aria-pressed="false">Count ${esc(name(id))}</button>`
          )
          .join("")}</div>`
      : "Switch a layer back on, or see what the next steps can cover."
  }</div>`;
}
function cbNeedsLine(K) {
  return K.needsAge != null
    ? `<div class="banner small cbneeds" data-fid="cb:needs">From ${K.needsAge}, your needs are covered without touching investments.</div>`
    : "";
}
/* The switches of the layers: one chip for each layer (off or on), View for what it is, and the split by account.
   On the chart screen and on the reveal (cbreveal.js). K: cbChart(). */
function cbLayerToggles(K) {
  const sq = col => `<i class="cbsq" style="background:${col}"></i>`,
    chips = K.layers
      .map(
        l =>
          `<div class="cblay"><button class="chip cbchip ${l.off ? "" : "on"}" data-a="cbtog" data-v="${l.id}" aria-pressed="${l.off ? "false" : "true"}">${sq(l.color)}<span>${esc(l.name)}</span><span class="tiny cbonoff">${l.off ? "Off" : "On"}</span></button><button class="ghost slim cbview" data-a="cblayer" data-v="${l.id}" aria-label="${esc(l.name)}: what it is">View <i class=chev aria-hidden=true></i></button></div>`
      )
      .join("");
  return `<div class="stack" style="gap:6px" data-fid="cb:toggles"><div class="row between" style="gap:8px"><b class="small">The layers: tap one to switch it off or on</b>${cbI("layers")}</div><div class="cblays">${chips}</div><button class="ghost wide" data-a="cbsplit" aria-pressed="${K.split ? "true" : "false"}">${K.split ? "Show Investments as one layer" : "Split by account"}</button></div>`;
}
/* THE LAYER CHART. */
function cbChartView() {
  const c = C(),
    K = cbChart(c, W.n != null ? +W.n : null),
    zoom = K.zoom,
    cnt = cbCounted(c),
    sq = col => `<i class="cbsq" style="background:${col}"></i>`,
    gapLine = cbGapLine(K),
    needsLine = cbNeedsLine(K),
    costRow = (id, S, extra) =>
      `<div class="cbcost"><button class="rowbtn" data-a="cblayer" data-v="${id}"><span>${sq(CB_COL[id])}<b>${esc(LY_SPENDING.find(x => x.id === id).name)}</b><div class="tiny muted">${extra}</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>${
        LY_SPENDING.find(x => x.id === id).cost
          ? `<button class="${cnt[id] ? "chip on" : "chip"} cbcnt" data-a="cbcount" data-v="${id}" aria-pressed="${cnt[id] ? "true" : "false"}">${cnt[id] ? "Counted in the number" : "Count this in the number"}</button>`
          : ""
      }</div>`,
    span = S => (S.years ? (S.from === S.to ? "age " + S.from : "ages " + S.from + " to " + S.to) : "");
  return (
    head("The chart", "What pays for each year") +
    cbTop(c) +
    dkCard(
      zoom
        ? "Ages " + zoom[0].age + " to " + zoom[zoom.length - 1].age + ", year by year"
        : "From " + K.p.age + " to " + LY_END + ". Each bar is 5 years",
      (zoom
        ? `<div class="row between cbzrow"><button class="ghost" data-a="cbzoom" data-v=""><i class=chevl aria-hidden=true></i> Back to all years</button><span class="row" style="gap:6px"><button class="ghost slim" data-a="cbzoom" data-v="${zoom[0].age - 5}" ${zoom[0].age - 5 < K.p.age ? "disabled" : ""} aria-label="The 5 years before"><i class=chevl aria-hidden=true></i> Earlier</button><button class="ghost slim" data-a="cbzoom" data-v="${zoom[0].age + 5}" ${zoom[0].age + 5 > LY_END ? "disabled" : ""} aria-label="The 5 years after">Later <i class=chev aria-hidden=true></i></button></span></div>`
        : "") +
        cbChartHtml(K) +
        /* the names of the colors: the switches of the layers are in a fold now (run 14), so the key names them here */
        `<div class="cbkey tiny muted" data-fid="cb:laykey">${K.layers
          .filter(l => !l.off)
          .map(l => `<span><i class="cbsq" style="background:${l.color}"></i>${esc(l.name)}</span>`)
          .join("")}</div>` +
        `<div class="cbkey tiny muted"><span><i class="cbln"></i>The line: what the year costs</span><span><i class="cbln dash"></i>Needs</span><span><i class="cbsq hatch"></i>Not covered yet</span></div>` +
        `<div class="cbkey tiny muted">The thin strip beside each bar is what the year costs, from the bottom: ${["needs", "wants", "health", "wtax"].map(id => `<span>${sq(CB_COL[id])}${esc(LY_SPENDING.find(x => x.id === id).name)}</span>`).join("")}</div>` +
        (zoom
          ? `<div class="tiny muted">Tap a color in a bar to see that layer.</div>`
          : `<button class="ghost wide" data-a="cbzoom" data-v="${K.N.could.age != null ? K.bars.find(b => b.to >= K.N.could.age).from : K.p.age}">See single years</button><div class="tiny muted">Or tap a bar to open its 5 years.</div>`),
      { cap: "Each bar is 5 years of your life. The colors show what pays for them.", right: cbI("chart") }
    ) +
    /* run 14, item 2: the chart in words, the switches of the layers and the costs are behind one tap each */
    cbFold(
      "words",
      "What the chart says, in words",
      `<div class="row between" style="gap:8px"><span class="tiny muted">The chart, in words.</span>${cbI("words")}</div>` +
        gapLine +
        needsLine
    ) +
    cbFold(
      "parts",
      "Switch a layer, or count a cost",
      cbLayerToggles(K) +
        dkCard(
          "What a year costs",
          `<div class="stack" style="gap:6px">${costRow("needs", K.sums.needs, cbM(K.rows[0].needs) + " a year: food, a place to live, getting around")}${costRow("wants", K.sums.wants, cbM(K.rows[0].wants) + " a year: everything else")}${costRow(
            "health",
            K.sums.health,
            K.sums.health.years
              ? cbM(K.sums.health.avg) + " a year, " + span(K.sums.health) + (K.health.typ ? ". Typical, a Guess" : "")
              : K.p.stop != null && K.p.stop >= LY_MEDICARE
                ? "None on this chart: work goes on to " + LY_MEDICARE + " or later"
                : "Not on the chart yet"
          )}${costRow("wtax", K.sums.wtax, K.sums.wtax.years ? "About " + cbM(K.sums.wtax.avg) + " a year, " + span(K.sums.wtax) : K.p.tax ? "None on this chart" : "Not worked out here")}<div class="tiny muted">The 25 times rule leaves the last two out. They are on the chart. Count one and the number can go up.</div></div>`,
          { right: cbI("costs") }
        )
    ) +
    mathBox([
      "Each year: steady income (Social Security, other) pays first and is matched to your needs. Then work. Then your investments.",
      "What it could be: what must be invested the day work stops, so that it pays each year's cost less the steady income you counted, to " +
        LY_END +
        " and beyond. With nothing counted it is the 25 times number.",
      cbCushionWords(K.p),
      "All amounts are in today's dollars.",
    ]) +
    `<button class="primary wide go cbnext" data-a="cbgo" data-v="${typeof cbStackView === "function" ? "stack" : "next"}">Next: ways to shrink it</button>` +
    cbNav({ back: `data-a="cbgo" data-v="prev"` }) +
    cbFoot()
  );
}
/* ONE LAYER, or one part of the line: what it is, the years it pays for, which expenses it covers, Show the math. */
function cbLayerView() {
  const c = C(),
    L = cbLayerInfo(c, W.id),
    S = L.sum,
    cnt = cbCounted(c),
    s = (c.x && c.x.cb) || {},
    off = L.id === "inv" ? ["tax", "pre", "roth", "hsa"].every(k => (s.off || {})[k]) : !!(s.off || {})[L.id],
    isLayer = !["needs", "wants", "health", "wtax"].includes(L.id),
    canCount = L.id === "ss" || L.id === "other" || L.cost,
    cur = s.health ? { cf: s.health.cf, i: s.health.i, v: s.health.v } : null;
  return (
    head(isLayer ? "A layer" : "A part of what a year costs", esc(L.name)) +
    cbTop(c) +
    `<div class="tile small"><b>What it is</b><div>${esc(L.what)}</div></div>` +
    `<div class="tile small"><div class="row between" style="gap:8px"><b>${isLayer ? "The years it pays for" : "The years it is there"}</b>${cbI("layer")}</div><div data-fid="cb:years">${
      S && S.years
        ? (S.from === S.to ? "Age " + S.from : "Ages " + S.from + " to " + S.to) +
          ": " +
          S.years +
          (S.years === 1 ? " year" : " years") +
          ", about " +
          cbM(S.avg) +
          " a year"
        : off
          ? "It is switched off."
          : "None on this chart yet."
    }</div></div>` +
    `<div class="tile small"><b>${isLayer ? "Which expenses it covers" : "What it is for"}</b><div>${esc(L.covers)}</div></div>` +
    (L.id === "health"
      ? `<div class="stack" style="gap:6px"><b class="small">What would a plan of your own cost a month?</b>${cbChips(W, "health", cur)}${cbSaid()}<div class="tiny muted">${L.K.health.typ && L.K.health.typical != null ? "Until you tap, the chart uses " + cbM(L.K.health.typical / 12) + " a month: typical, a Guess." : "Your number is on the chart."}</div></div>`
      : "") +
    mathBox(L.math) +
    (canCount
      ? `<button class="${cnt[L.id] ? "ghost" : "primary go cbnext"} wide" data-a="cbcount" data-v="${L.id}">${cnt[L.id] ? "Take it out of What it could be" : "Count this in What it could be"}</button>`
      : "") +
    (isLayer
      ? `<button class="ghost wide" data-a="cbtog" data-v="${L.id}">${off ? "Switch this layer on" : "Switch this layer off"}</button>`
      : "") +
    /* Back: the chart. It is the next tap when there is nothing to count here, or it is counted */
    cbNav({ back: `data-a="cbgo" data-v="chart"`, next: !(canCount && !cnt[L.id]) }) +
    cbFoot()
  );
}
/* The words of a receipt: dollars off your number and months sooner. R: { off, months }. */
function cbReceiptWords(R) {
  if (!R || R.off == null) return "No number yet";
  const off = Math.round(R.off / 1000) * 1000,
    m = R.months;
  if (off === 0 && !m) return "No change to the number";
  return (
    (off === 0 ? "The same number" : off > 0 ? cbM(off) + " off your number" : cbM(-off) + " more on your number") +
    (m == null
      ? ", and the date is still open"
      : m > 0
        ? ", " + (typeof cbSoon === "function" ? cbSoon(m).toLowerCase() : m + " months") + " sooner"
        : m < 0
          ? ", " + (typeof cbSoon === "function" ? cbSoon(-m).toLowerCase() : -m + " months") + " later"
          : ", at the same age")
  );
}
/* The chart of the layers as a small card, for a strategy step and for the last screen. */
function cbChartCard(K, title, cap) {
  return dkCard(
    title,
    cbChartHtml(K) +
      `<div class="cbkey tiny muted"><span><i class="cbln"></i>The line: what the year costs</span><span><i class="cbsq hatch"></i>Not covered yet</span>${K.layers
        .filter(l => !l.off)
        .map(l => `<span><i class="cbsq" style="background:${l.color}"></i>${esc(l.name)}</span>`)
        .join("")}</div>` +
      `<button class="ghost wide" data-a="cbgo" data-v="chart">Open the full chart</button>`,
    { cap, right: cbI("chart") }
  );
}
/* Part of each way screen (cbWayView here, and cbflex.js, cbtax.js, cblater.js, cbmoves.js). The fourth choice of a
   way: "I'm not sure" (run 16, C8). Nothing is kept: the way stays open on the list of the ways, and the flow goes
   on. Under it, the helper line of every question. */
function cbWayUnsure(info) {
  return `<button class="ghost wide cbunsure" data-a="cbgo" data-v="next">${NOT_SURE}</button><div class="row between" style="gap:8px"><span class="tiny muted" data-fid="cb:tapone">${TAP_ONE}</span>${cbI(info || "count3")}</div>`;
}
/* The buttons under a way: Next, Back, and the way back to the list of all the ways. done: the player answered. */
function cbWayNav(done) {
  const to = W && W.kind === "cb" && CB_STEPS.some(s => s.id === W.step) ? cbStepNear(C(), W.step, 1) : "",
    st = CB_STEPS.find(s => s.id === to),
    /* the button says where it goes (run 14, item 11) */
    label =
      st && st.way
        ? "Next way"
        : to === "yesbut"
          ? "Next: the Yes, but card"
          : to === "reveal"
            ? "Next: the reveal"
            : "Next";
  return (
    `<button class="${done ? "primary go cbnext" : "ghost"} wide" data-a="cbgo" data-v="next">${label}</button>` +
    (typeof cbStackView === "function"
      ? `<button class="ghost wide" data-a="cbgo" data-v="stack">See all the ways</button>`
      : "") +
    cbNav({ back: `data-a="cbgo" data-v="prev"` }) /* cbguide.js: Back and Forward */
  );
}
/* The row "What has to go right" of a way (the "i"), and under it the backup of the way (cbstack.js). Both are
   behind one tap, closed (run 14, item 2). */
function cbWhyRow(id, term) {
  return cbFold(
    "backup",
    "What has to go right, and the backup",
    `<button class="rowbtn cbwhy" data-a="info" data-k="term:${term}"><span><b>What has to go right</b><div class="tiny muted">And the backup if it doesn't.</div></span><span class="i" aria-hidden="true">i</span></button>` +
      (typeof cbBackupRow === "function" ? cbBackupRow(C(), id) : "")
  );
}
/* The line of every receipt of a counted way or move: how to undo it (run 14, item 12). */
const CB_UNDO = "To undo, tap Not for me.";
/* ONE STRATEGY STEP: a headline, one line of why, the drop for this player, three buttons, the receipt, the chart. */
function cbWayView(id) {
  const c = C(),
    Wy = CB_WAYS[id],
    V = cbPreview(c, id, W.pick),
    St = cbWayState(c, id),
    K = cbChart(c),
    spend = K.p.spend,
    held = St.counted ? cbPreview(c, id) : null,
    chips = cbWaySets(id, c)
      .map(
        o =>
          `<button class="chip ${o.v === V.set.v ? "on" : ""}" data-a="cbpick" data-v="${o.v}" aria-pressed="${o.v === V.set.v ? "true" : "false"}">${esc(o.l)}</button>`
      )
      .join(""),
    btn = (v, label) =>
      `<button class="${!St.how && v === "count" ? "primary go cbnext" : "ghost"} wide ${St.how === v ? "on" : ""}" data-a="cbdo" data-k="${id}" data-v="${v}" aria-pressed="${St.how === v ? "true" : "false"}">${label}${St.how === v ? " ✓" : ""}</button>`,
    said =
      St.how === "no"
        ? `<div class="banner small" data-fid="cb:receipt"><b>Left out.</b> What it could be does not count this. One tap on Count this puts it in.</div>`
        : held
          ? `<div class="banner small cbrec" data-fid="cb:receipt"><b>${St.how === "did" ? "Already yours, and counted." : "Counted."}</b> ${esc(cbReceiptWords(held.receipt))}. ${CB_UNDO} ${cbI("receipt")}</div>`
          : "",
    sub =
      id === "shape"
        ? V.shown
            .map(b => "from " + b.from + ": " + b.pct + "% of today's spending, " + cbM(b.year) + " a year")
            .join("; ")
        : V.ss && V.has
          ? "The estimate: " +
            cbM(V.ssMonth) +
            " a month from age " +
            V.ss.age +
            ". " +
            (V.set.share > 0
              ? "This choice counts " + V.set.pct + "% of it: " + cbM(V.ssCount) + " a month."
              : "This choice counts none of it.")
          : "No estimate yet: it needs your pay from work.",
    /* run 14, item 13: one chip of Social Security is an answer by itself, and the screen says so before the tap */
    one = id === "ss" ? " A tap on Not counting on it is your answer: it leaves this way out." : "",
    math =
      id === "shape"
        ? [
            "Today you spend " + cbM(spend) + " a year. The 25 times rule counts that for every year.",
            "The typical shape: 100% to age " +
              LY_SHAPE_REF.slowGoAge +
              ", then " +
              Math.round(LY_SHAPE_REF.slowGo * 100) +
              "% from " +
              LY_SHAPE_REF.slowGoAge +
              " and " +
              Math.round(LY_SHAPE_REF.noGo * 100) +
              "% from " +
              LY_SHAPE_REF.noGoAge +
              ". Half as much easing is the middle between that and no change.",
            "What it could be: what must be invested the day work stops, so that it pays each year's cost to " +
              LY_END +
              " and beyond. A lower cost in the late years means less is needed.",
            "Source: " + LY_SHAPE_REF.source + ".",
            "Health costs can rise late in life. This shape is about total spending, and a real life can differ.",
          ]
        : [
            V.ss && V.has
              ? "The estimate: " +
                cbM(V.ssMonth) +
                " a month from age " +
                V.ss.age +
                ", from your pay today and the years you work (the game's own estimate, the bend points of " +
                SS_YEAR +
                ")."
              : "No estimate yet: it needs your pay from work.",
            "It is a Guess: it comes from your pay today. Your own figure is on your statement at ssa.gov.",
            "The share you choose is the share of that estimate the plan counts, here and in the rest of the game.",
            "Count part of it: " +
              Math.round(LY_SS_REF.payable * 100) +
              "%, unless you already chose another part in setup. " +
              LY_SS_REF.source +
              ".",
            "What it could be: each year's cost less the Social Security you count, from the day work stops to " +
              LY_END +
              " and beyond.",
          ];
  return (
    head(cbWayNo(id), Wy.title) +
    cbTop(c) +
    `<div class="small">${esc(Wy.why)}</div>` +
    cbWhyRow(id, Wy.term) +
    `<div class="stack" style="gap:6px"><div class="row between" style="gap:8px"><b class="small">${esc(Wy.ask)}</b>${cbI("choices")}</div><div class="chips">${chips}</div><div class="tiny muted" data-fid="cb:waysub">${esc(sub + one)}</div></div>` +
    `<div class="tile cbdrop" data-fid="cb:drop"><div class="row between"><span class="dklabel">The drop for you ${cbI("drop")}</span>${kitPill(id === "ss" ? "Guess" : cbState(c))}</div><b class="cbdropn">${esc(V.has ? cbReceiptWords(V.receipt) : "No estimate yet")}</b><div class="tiny muted">${St.counted ? "With the choice above, against not counting it." : "If you count it, with the choice above."}</div></div>` +
    `<div class="stack cbways" style="gap:8px">${btn("count", "Count this")}<div class="cbtwo">${btn("did", "Already doing it")}${btn("no", "Not for me")}</div></div>` +
    cbWayUnsure() +
    said +
    cbChartCard(
      K,
      "The chart now",
      id === "shape"
        ? "The line across the top is what a year costs. Counted, it steps down late in life."
        : "Social Security is one of the colors, from the age it starts."
    ) +
    mathBox(math) +
    cbWayNav(!!St.how) +
    cbFoot()
  );
}
/* THE RESULT (run 16, A1; it took the place of the last screen with three buttons): the name of the era, one plain
   sentence on why, the one first move, one big button "Start my first move", and a small Back. Nothing else. The
   button lands on Home, where the first move is the top card (homeFirstCard in cbreveal.js). Keep my plan, Share my
   card and Tell Eli what broke are on the screen before this one, the reveal (cbRevealView in cbreveal.js). */
function cbEndView() {
  const c = C(),
    R = typeof cbResult === "function" ? cbResult(c) : null; /* cbreveal.js: the era, why, the first move */
  if (!R) return head("Your result", "Your era") + cbFoot();
  return (
    head("Your result", "Your era, and your first move") +
    `<div class="tile cbres" data-fid="cb:res"><div class="row between" style="gap:8px"><span class="dklabel">You are in</span>${kitPill(R.st)}</div><b class="cbresn glow" data-fid="cb:resera">${esc(R.era)}</b><div class="small" data-fid="cb:reswhy">${esc(R.why)}</div></div>` +
    /* track.js: on the track, move 1 comes at the finish line, from the whole plan, so the result shows none */
    (R.move && !(typeof trFirstLabel === "function" && trFirstLabel())
      ? `<div class="tile cbfirst" data-fid="cb:first"><span class="dklabel">Your first move</span><b data-fid="cb:firstname">${esc(R.move.name)}</b><div class="small" data-fid="cb:firstwhy">${esc(R.move.why)}</div></div>`
      : "") +
    `<button class="primary wide go cbresgo cbnext" data-a="cbfirst">${esc((typeof trFirstLabel === "function" && trFirstLabel()) || "Start my first move")}</button>` /* track.js: the words on the track */ +
    `<div class="row"><button class="ghost slim" data-a="cbgo" data-v="prev"><i class=chevl aria-hidden=true></i> Back</button></div>` +
    `<div class="tiny muted" data-fid="cb:kept">${esc(R.kept)}</div>` +
    (typeof hlMath === "function" ? hlMath(c) : "") /* hello.js: Show the math of the result, collapsed */ +
    cbFoot()
  );
}
/* THE SHEET of the flow. */
function cbSheet() {
  /* cbguide.js: exactly one control pulses, the next tap (run 14, item 1). hello.js: the marker that hides the
     menus while a new player has no number yet */
  return cbOne(cbScreen()) + (typeof hlOnb === "function" ? hlOnb() : "");
}
/* The HTML of the screen the player is on. */
function cbScreen() {
  const w = W;
  if (w.step === "wants" && typeof wnView === "function") return wnView(); /* wants.js: What you want */
  /* starter.js (run CC-1, item 10): the list of starting points, and the screen that confirms one */
  if (w.step === "starter" && typeof sitView === "function") return sitView();
  if (w.step === "stok" && typeof sitOkView === "function" && w.o && w.o.st) return sitOkView();
  if (w.step === "entry" || w.step === "wants" || w.step === "starter" || w.step === "stok") return cbEntryView();
  if (w.step === "layer") return cbLayerView();
  if (w.step === "stack" && typeof cbStackView === "function") return cbStackView(); /* cbstack.js */
  if (w.step === "move" && typeof cbMoveView === "function") return cbMoveView(); /* cbmoves.js */
  if (w.step === "home" && typeof cbHomeScreen === "function")
    return cbHomeScreen(); /* cbhome.js: a side screen of "later" */
  const st = CB_STEPS.find(s => s.id === w.step) || CB_STEPS[0];
  return st.view();
}
/* A later file adds a step of the flow: cbStepAdd("taxplan", view, { title: "Pay less tax on the way out" }) puts it
   before the last screen. meta can also give info (c => ({ applies, why, receipt, st, backup })) and set (how =>
   the answer count, did or no): the stack (cbstack.js) sorts, hides and counts the ways with them. view() returns the HTML of the sheet; it starts with head(cbWayNo(id), title) and
   cbTop(C()) and ends with cbFoot(). A step with a title is a way to shrink the number: it is numbered with the
   others (cbWayNo) and is a row of "What you counted" on the last screen, which reads cbWayState(c, id): what
   cbCount(id, opts) counted and the answer in c.x.cb.how[id] (count, did, no). A step with no title (a card between
   the ways) is only a screen of the flow. */
function cbStepAdd(id, view, meta) {
  if (CB_STEPS.some(s => s.id === id)) return;
  const m = meta || {};
  /* before the reveal (cbreveal.js) when it is there, so that the reveal and the last screen stay the two last */
  const rev = CB_STEPS.findIndex(s => s.id === "reveal");
  CB_STEPS.splice(rev > 0 ? rev : CB_STEPS.length - 1, 0, Object.assign({}, m, { id, view, way: !!m.title }));
}
/* Keep the screen of the flow the player is on, so that Home can open the flow there again (Batch B, phase 4d).
   A move of the stack counts as the stack, a layer as the chart. The day the reveal was first seen is kept too. */
function cbAt(step) {
  const c = C();
  if (!cbHas(c)) return;
  const s = cbStore(c),
    at = step === "move" ? "stack" : step === "layer" ? "chart" : step === "home" ? "later" : step;
  if (at === "entry" || (s.at === at && (at !== "reveal" || s.rev))) return;
  s.at = at;
  if (at === "reveal" && !s.rev) s.rev = todayISO();
  save();
  /* cbreveal.js: the numbers as they are now, for "since last time" on a later day */
  if ((at === "reveal" || at === "end") && typeof cbSeenKeep === "function") cbSeenKeep();
}
/* Open the flow: for a new player What you want (wants.js) and then the entry, else "What it is". The order of the
   first screens is set here and in cbSheet(): wants, entry, then the steps of CB_STEPS. */
function cbOpen(step) {
  const has = cbHas(C());
  W = {
    kind: "cb",
    step: has
      ? step === "stack" || CB_STEPS.some(x => x.id === step)
        ? step
        : "is"
      : typeof wnView === "function"
        ? "wants"
        : "entry",
    q: 0,
    o: {},
  };
  if (!has) CB.taps = 0;
  CB.last = null;
  CB.fwd = [];
  CB.said = null;
  sheet(cbSheet);
}
/* Part of doorBegin() in door.js, of ACT.start in ui.js and of clFirstGame() in cloud.js. A new player (the
   sample game) starts with this flow in place of the setup rounds. Returns true when it opened. */
function cbStart() {
  try {
    if (!G.demo) return false;
    cbOpen();
    CB.taps = 1; /* the tap on Start */
    if (typeof erIn === "function") erIn(); /* erain.js: the answers of the demo Find your era come in */
    return true;
  } catch (e) {
    report(e, "couldbe.js: cbStart");
    return false;
  }
}
/* The four answers are in: make the profile the way setup makes it (finishSetup), or change the rows of a profile
   that this flow made. wants: the picks of What you want ([{ k, n }]), for a new profile. */
function cbMake(a, wants) {
  const rows = cbRows(a);
  if (cbHas(C())) {
    const c = C(),
      s = cbStore(c);
    s.a = a;
    c.age = Math.round(a.age.v);
    Object.assign(c, rows);
    c.accts = (c.accts || [])
      .filter(k => k !== "Retirement plan at work")
      .concat(rows.invs.length ? ["Retirement plan at work"] : []);
    syncAll(c);
    save();
    render();
    return;
  }
  const base = newChar(
    Object.assign(
      {
        age: Math.round(a.age.v),
        incKinds: ["A main job"],
        accts: ["Checking"].concat(rows.invs.length ? ["Retirement plan at work"] : []),
        invest: a.save.v > 0 ? "Every month" : "No",
      },
      rows
    )
  );
  base.x = { cb: { a, count: {}, off: {} } };
  if (typeof hlName === "function") hlName(base); /* hello.js: the first name of the first screen */
  if (typeof trMark === "function") trMark(base); /* track.js: a new profile starts on the one track to a plan */
  /* starter.js: the starting point of the player stays on the profile, with its quests */
  if (typeof sitBase === "function") sitBase(base, W && W.kind === "cb" && W.o ? W.o.st : null);
  /* wants.js: what the player wants becomes goals, in the shape of the card draft */
  if (wants && wants.length && typeof wnGoals === "function")
    base.goals = wnGoals(Object.assign({}, base, { spend: Math.max(1, Math.round(a.spend.v)) }), wants);
  W = { kind: "setup", mode: "new", step: 0, o: base, cbMade: true };
  finishSetup();
}
/* Part of finishSetupBase() in ui.js, for a new profile. A profile that this flow made goes on in the flow, at
   "What it is", in place of the payoff reveal. After the rest of setup, it notes that setup is done. */
function finishSetupCb(w, o) {
  try {
    if (w && w.cbRest && o && o.x && o.x.cb) {
      o.x.cb.setup = true;
      /* the age was changed in the rounds ("Change" on the first page): the answer of the four questions follows */
      const a = o.x.cb.a;
      if (a && a.age && Math.round(a.age.v) !== o.age) a.age = { v: o.age, cf: 3 };
      save();
    }
    if (!w || !w.cbMade) return false;
    if (typeof doorKept === "function") doorKept(); /* door.js: the visitor now has a game on this device */
    /* erain.js: a player who comes from the demo Find your era saw the result there. Home opens, with the one
       next move of the demo as the first card (run 16, A3). */
    if (w.erHome) {
      o.x.cb.first = "era";
      save();
      closeSheet();
      render();
      return true;
    }
    /* DECISION (Nov 30 2026, the top-tier batch): the two standard ways count from the start, as a Guess, so What
       it could be differs from What it is on the first view: spending that eases with age (the typical shape) and
       part of Social Security. Before, the two numbers were equal "until you count something", and the first payoff
       read as bad news. The player can uncount each one on its step. To undo: remove this line. */
    cbAutoCount();
    W = { kind: "cb", step: "is", o: {} };
    CB.last = null;
    sheet(cbSheet);
    if (typeof fnDone === "function") fnDone(); /* firstnum.js: the seconds and the taps to this first number */
    return true;
  } catch (e) {
    report(e, "couldbe.js: finishSetupCb");
    return false;
  }
}
/* The answer of setup's question about tax-friendly accounts (SM_Q[8] in smart.js) for each value of c.tax. */
const CB_TAXQ = {
  yes: "Yes, the most I'm allowed",
  some: "Yes, some",
  no: "Not this year",
}; /* the kept values of setup's question (smart.js shows them with new words) */
/* Part of openSetup() in ui.js. The rest of setup, opened from this flow, keeps the four answers: the age, the
   rows and the notes of the flow go into the new answers. */
function openSetupCb(base, mode) {
  try {
    if (!CB.rest || mode !== "new" || G.demo) return;
    CB.rest = false;
    const c = C();
    base.age = c.age;
    base.ageDec = Object.keys(DECADES).find(k => c.age >= DECADES[k][0] && c.age <= DECADES[k][1]) || "70s and up";
    base.incs = clone(c.incs || []);
    base.spends = clone(c.spends || []);
    base.invs = clone(c.invs || []);
    base.accts = (c.invs || []).map(r => r.k).filter((k, i, a) => a.indexOf(k) === i);
    base.invest = c.invest;
    /* run 16, A2: the answers of the demo Find your era (the cushion, the kinds of debt, the tax-friendly accounts)
       are answers of the profile too. Each page of the rounds shows them filled, with one tap to change them. */
    const era = (c.x && c.x.cb && c.x.cb.era) || [];
    if (era.includes("cush")) {
      base.can1k = c.can1k;
      base.cover = c.can1k === "Yes" ? c.cover || null : null; /* the demo asks how long only with a cushion */
    }
    if (era.includes("debts")) base.debtKinds = (c.debtKinds || []).slice();
    if (era.includes("tax")) base.taxAcctQ = CB_TAXQ[c.tax] || null;
    base.x = clone(c.x || {});
    if (typeof amCarryInv === "function") amCarryInv(base); /* amounts.js: the amount invested is not asked again */
    /* what the player wants (wants.js) and any goal made since: the rounds must not lose them */
    base.goals = clone(c.goals || []);
  } catch (e) {
    report(e, "couldbe.js: openSetupCb");
  }
}
/* A player who left "Finish setup" in the middle of a round comes back to the same page, with the answers so far
   (Batch B, phase 7). The copy is the one questlog.js keeps when a round is left (c.x.spot), for 7 days. Only a copy
   of the rest of setup is used. Returns true when it put the page back. */
function cbRestSpot() {
  try {
    const c = C(),
      S = c && c.x && c.x.spot;
    if (!S || S.kind !== "setup" || !S.w || !S.w.cbRest || S.w.mode !== "new") return false;
    if (!S.d || daysBetween(S.d, todayISO()) > 7 || !W || W.kind !== "setup") return false;
    const w = typeof questSnap === "function" ? questSnap(S.w) : null;
    if (!w) return false;
    Object.assign(W, w);
    W.ord = w.ord; /* a copy from an older order of the pages has none */
    if (typeof smSpotFix === "function") smSpotFix(W); /* smart.js: a copy from an older order of the pages */
    return true;
  } catch (e) {
    report(e, "couldbe.js: cbRestSpot");
    return false;
  }
}
/* Part of planTab() in planner.js. Next Steps has the way back to the two numbers, and to the rest of setup while
   it is not done. */
function planTabCb(h) {
  try {
    const c = C();
    if (G.demo || !c.x || !c.x.cb || !(c.x.cb.a || c.x.cb.rev)) return h;
    const row =
      (typeof cbTopRows === "function" ? cbTopRows(c) : "") /* cbreveal.js: the top 3 moves, as cards */ +
      `<div class="stack cbplan" style="gap:6px">` +
      (c.x.cb.setup || !c.x.cb.a
        ? ""
        : `<button class="rowbtn" data-a="cbrest"><span><b>Finish setup: five short rounds</b><div class="tiny muted">Debts, what you have, income, taxes, spending. It turns the guesses into your real picture.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`) +
      `<button class="rowbtn" data-a="cb"><span><b>What it is / What it could be</b><div class="tiny muted">Your FI number, and the chart of what pays for each year.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button></div>`;
    return h.indexOf("<!--moveshere-->") >= 0 ? h.replace("<!--moveshere-->", () => row + "<!--moveshere-->") : h;
  } catch (e) {
    report(e, "couldbe.js: planTabCb");
    return h;
  }
}
/* One answer of the entry (or the health price of the layer sheet) is in. */
function cbAnswer(q, ans) {
  const w = W;
  w.know = null;
  w.unsure = null;
  w.err = false;
  delete w.o.cbIn;
  CB.said = cbOptWords(q, ans); /* one line about the choice, on the screen that follows */
  if (q !== "health") cbFwdDrop(); /* cbguide.js: an answer moves on, so Forward has nothing to return to */
  if (q === "health") {
    const c = C();
    cbStore(c).health = ans;
    save();
    drawSheet();
    return;
  }
  w.o.a = w.o.a || {};
  w.o.a[q] = ans;
  CB.taps++;
  /* a new age: a typical value that stands in for an answer follows the age (no row for the age: asked again) */
  if (q === "age")
    ["spend", "inv", "save"].forEach(k => {
      if (!w.o.a[k] || !w.o.a[k].typ) return;
      const T = cbTypical(k, ans.v);
      if (T) w.o.a[k] = { v: T.v, cf: 1, typ: true, band: T.band };
      else delete w.o.a[k];
    });
  /* starter.js: with a starting point, the typical values come in, and only an open question is asked */
  if (w.o.st && typeof sitNext === "function" && sitNext(w)) return;
  /* "Make it mine" of the reveal: one answer, then back to the screen it came from */
  if (w.one && CB_QS.every(x => w.o.a[x.id])) {
    const back = w.back || "reveal";
    cbMake(w.o.a);
    W = { kind: "cb", step: back, o: {} };
    sheet(cbSheet);
    return;
  }
  const i = CB_QS.findIndex(x => x.id === q);
  if (i < CB_QS.length - 1) {
    w.q = i + 1;
    drawSheet();
    return;
  }
  if (CB_QS.some(x => !w.o.a[x.id])) {
    w.q = CB_QS.findIndex(x => !w.o.a[x.id]);
    drawSheet();
    return;
  }
  const a = w.o.a,
    had = cbHas(C());
  cbMake(a, w.o.wants);
  if (had) {
    W = { kind: "cb", step: "is", o: {} };
    sheet(cbSheet);
  }
}
Object.assign(ACT, {
  cb: () => cbOpen(),
  /* Home: open the flow where the player left off */
  cbback: () => cbOpen((C().x && C().x.cb && C().x.cb.at) || "is"),
  cbset: t => {
    const q = t.dataset.q,
      i = +t.dataset.i,
      r = cbRng(q, i);
    if (!W || W.kind !== "cb" || W.step === "wants" || !r) return;
    cbAnswer(q, { v: r.v, i, cf: 1, rg: [r.lo, r.hi] });
  },
  /* I'm not sure: the typical value for the age, as a Guess. With no typical value nothing is kept, and the
     question stays open with one line of help. Health: the player's own answer goes, and the typical plan stays. */
  cbtyp: t => {
    if (!W || W.kind !== "cb") return;
    const q = t.dataset.q;
    if (q === "health") {
      delete cbStore(C()).health;
      save();
      drawSheet();
      return;
    }
    if (W.step !== "entry" || !CB_QS.some(x => x.id === q)) return;
    const T = W.o.a && W.o.a.age ? cbTypical(q, W.o.a.age.v) : null;
    if (!T) {
      W.unsure = q;
      drawSheet();
      return;
    }
    cbAnswer(q, { v: T.v, cf: 1, typ: true, band: T.band });
  },
  /* Make it mine (the reveal): open the one question whose answer is a typical value */
  cbmine: t => {
    const c = C(),
      i = CB_QS.findIndex(x => x.id === t.dataset.q);
    if (!W || W.kind !== "cb" || i < 0 || !cbHas(c) || !(c.x && c.x.cb && c.x.cb.a)) return;
    W = { kind: "cb", step: "entry", q: i, o: { a: clone(c.x.cb.a) }, one: true, back: W.step };
    cbFwdDrop();
    sheet(cbSheet);
    cbStaySoon(); /* cbguide.js: the screen keeps its place */
  },
  cbknow: t => {
    if (!W || W.kind !== "cb") return;
    W.know = W.know === t.dataset.q ? null : t.dataset.q;
    W.err = false;
    delete W.o.cbIn;
    drawSheet();
    if (typeof document !== "undefined" && document.getElementById)
      setTimeout(() => {
        const el = document.getElementById("cbIn");
        if (el && el.focus) el.focus();
      }, 0);
  },
  cbuse: t => {
    if (!W || W.kind !== "cb") return;
    const q = t.dataset.q,
      n = parseFloat(String(W.o.cbIn == null ? "" : W.o.cbIn).replace(/[$,\s]/g, ""));
    if (!isFinite(n) || n < 0 || (q === "age" && (n < 16 || n > 90)) || (q === "spend" && n < 1)) {
      W.err = true;
      drawSheet();
      return;
    }
    cbAnswer(q, { v: Math.round(n), cf: 3 });
  },
  /* Start my first move (the result): Home opens, and the first move is its top card until the player starts it */
  cbfirst: () => {
    const c = C();
    if (cbHas(c)) {
      cbStore(c).first = "cb";
      save();
    }
    if (typeof cbSeenKeep === "function") cbSeenKeep(); /* cbreveal.js: the numbers, for "since last time" */
    CB.fwd = [];
    if (typeof trAfterFirst === "function" && trAfterFirst()) return; /* track.js: straight on to About you */
    closeSheet();
    go("home");
    if (typeof hlAfterFirst === "function") hlAfterFirst(); /* hello.js: the account and About you, once */
  },
  /* move in the flow: next, prev, qback (the question before), or the id of a step */
  cbgo: t => {
    if (!W || W.kind !== "cb") return;
    const v = t.dataset.v,
      at = CB_STEPS.findIndex(s => s.id === W.step),
      back = !!t.dataset.b || v === "prev" || v === "qback";
    /* cbguide.js: Back keeps the screen for Forward. Any other move uses up or empties what Forward had */
    if (back) cbFwdKeep();
    CB.said = null;
    if (v === "qback") W.q = Math.max(0, (W.q || 0) - 1);
    else if (v === "entry") {
      const c = C();
      if (!back) cbFwdDrop();
      W = {
        kind: "cb",
        step: "entry",
        q: Math.max(0, Math.min(CB_QS.length - 1, +t.dataset.q || 0)),
        o: { a: clone((c.x && c.x.cb && c.x.cb.a) || {}) },
      };
    } else {
      /* the stack and a move of it are not steps of the list: Back from them is the chart or the stack */
      const side = at < 0,
        id =
          v === "next"
            ? side
              ? W.step === "move"
                ? "stack"
                : CB_STEPS.some(s => s.id === "reveal")
                  ? "reveal"
                  : "end"
              : cbStepNear(C(), W.step, 1)
            : v === "prev"
              ? side
                ? W.step === "move"
                  ? W.from || "stack"
                  : W.step === "home"
                    ? "later"
                    : "chart"
                : W.step === "reveal" && W.from === "is"
                  ? "is" /* the reveal opened from What it is: Back goes back there (Nov 30 2026) */
                  : cbStepNear(C(), W.step, -1)
              : v,
        /* a move opened from the reveal (its top 3 moves): Back returns to the reveal. The reveal opened straight
           from What it is: Back returns to What it is */
        from = id === "move" && W.step === "reveal" ? "reveal" : id === "reveal" && W.step === "is" ? "is" : undefined;
      if (!back) cbFwdDrop(id, t.dataset.k);
      W = { kind: "cb", step: id, o: {}, id: t.dataset.k || undefined, from };
      cbAt(id);
    }
    sheet(cbSheet);
    cbStaySoon(); /* cbguide.js: the screen keeps its place, and never goes to the top (run 14, item 4) */
  },
  cbtog: t => {
    if (!W || W.kind !== "cb") return;
    cbToggle(t.dataset.v);
    drawSheet();
  },
  cbsplit: () => {
    if (!W || W.kind !== "cb") return;
    const s = cbStore(C());
    s.split = !s.split;
    save();
    drawSheet();
  },
  /* open the single years of a bar (v: its first age), or go back to all years (v empty) */
  cbzoom: t => {
    if (!W || W.kind !== "cb") return;
    const v = t.dataset.v;
    W = { kind: "cb", step: "chart", o: {} };
    if (v !== "" && v != null) {
      const c = C(),
        a = +v;
      W.n = c.age + Math.floor((Math.max(c.age, Math.min(LY_END, a)) - c.age) / 5) * 5;
    }
    sheet(cbSheet);
  },
  cblayer: t => {
    if (!W || W.kind !== "cb") return;
    cbFwdDrop("layer", t.dataset.v);
    W = { kind: "cb", step: "layer", id: t.dataset.v, o: {} };
    sheet(cbSheet);
    cbStaySoon();
  },
  /* count a cost or a steady income in the number, or take it out again */
  cbcount: t => {
    if (!W || W.kind !== "cb") return;
    const id = t.dataset.v;
    cbCount(id, cbCounted(C())[id] ? false : {});
    drawSheet();
  },
  /* the rest of setup: the five rounds, then the payoff reveal */
  cbrest: () => {
    CB.rest = true;
    if (SH) closeSheet();
    openSetup("new");
    if (W && W.kind === "setup") {
      W.cbRest = true;
      /* smart.js: the age of the four questions is not asked again, so the rounds start on the next page */
      if (typeof smSkip === "function" && smSkip(W, W.step)) W.step = smNextPage(W.step, W);
      if (typeof doorGuest === "function" && doorGuest()) W.door = true;
      if (typeof sitSetup === "function") sitSetup(W); /* starter.js: the setup answers of the starting point, filled */
      cbRestSpot(); /* the page the player left, with the answers so far */
      drawSheet();
    }
    CB.rest = false;
  },
  /* a preset chip of a strategy step */
  cbpick: t => {
    if (!W || W.kind !== "cb" || !CB_WAYS[W.step]) return;
    W.pick = t.dataset.v;
    /* "Not counting on it" is an answer by itself */
    if (W.step === "ss" && !(+t.dataset.v > 0)) cbWayDo("ss", "no", W.pick);
    else if (cbWayState(C(), W.step).counted) cbWayDo(W.step, cbWayState(C(), W.step).how || "count", W.pick);
    drawSheet();
  },
  /* Count this, Already doing it, Not for me */
  cbdo: t => {
    if (!W || W.kind !== "cb" || !CB_WAYS[t.dataset.k]) return;
    cbWayDo(t.dataset.k, t.dataset.v, W.pick);
    W.pick = null;
    drawSheet();
  },
});
kitTerms({
  cbfi: [
    "FI number",
    "FI means financial independence: enough invested that work is optional. The standard way to find the number is 25 times what you spend in a year. It comes from the 4% rule: take out 4% of the money in the first year, and it has lasted 30 years in most of market history.",
  ],
});
kitTerms({
  cblife: [
    "The rest of your life costs",
    "What you spend in a year today, counted for every year from your age now to " +
      LY_END +
      ". It is in today's dollars and counts no growth. Your FI number is much smaller, because what you have invested is expected to keep growing while you spend from it. The chart on the next screen shows which layer pays for each of those years.",
  ],
});
kitTerms({
  cbshape: [
    "Spending shape",
    "What has to go right: your spending follows the usual path. It stays as today to " +
      LY_SHAPE_REF.slowGoAge +
      ", then eases as travel and going out slow down, and health costs do not take the place of what eases. Backup if it doesn't: take it out again with one tap and the number goes back. Or choose half as much easing and keep the difference as a cushion for care.",
  ],
  cbss: [
    "Social Security in your number",
    "What has to go right: you work enough years to qualify (about 10), your pay stays near today's, you claim at 67, and the program keeps paying what it has promised. Backup if it doesn't: count part of it. The trust fund report says about " +
      Math.round(LY_SS_REF.payable * 100) +
      "% can still be paid from " +
      LY_SS_REF.year +
      " with no change in the law. Or count none of it: your investments then pay for more of the years, and the chart shows it.",
  ],
});
kitMenu("What it is / What it could be", "cb", "Your FI number, and the chart of what pays for each year", "okay");
kitScreen(
  "cb",
  "What it is / What it could be",
  "Your FI number the standard way, and the same number after what you choose to count.",
  "The chart shows which layer pays for each year to 95. A guess gets no grade."
);
