/* ============================================================================
   SLAM the Game: features/cliffmap.js
   PURPOSE     The benefits cliff map (batch SLAM-GAME-ALL-1, group 2). The fifth tab of Benefits and
               health, "A raise": where the household stands on food help (SNAP), the earned income
               credit (EITC), child care help and the children's coverage (both New York's), and what a
               raise keeps after tax and after the benefits it changes.
   INPUT       The profile: c.age, c.rel, c.spends, the tax view (taxvInputs), and the answers of
               Benefits and health (c.x.ben: state, size, adults, magi, raise, and the keys of this
               tab: clKids, clU13, clRent, clUtil, clNyc, clCare). c.x.cliffget: what the player gets
               now. B, what bhRead() of benefits.js returns.
   OUTPUT      Math glue: clHouse (the household the engine reads), clTaxOf (the game's tax on a raise,
               the seam named in core/cliffcore.js), clRead. View: clTab, a part of benefitsSheet() in
               benefits.js. Actions (ACT): cltog. Menu: "A raise and your benefits".
   DEPENDS ON  core/cliffcore.js (the web app's own math, cut by tools/game_cliff_build.mjs), with
               CL_REF; core/benefitsplan.js; features/benefits.js (bhVal, bhAsk, bhRead); features/
               retire.js (retireTax); features/taxview.js (taxvInputs); features/kit.js; screens/dash.js.
   RULES       No math here: every amount comes from programsAt, raiseOf and breakEven. The tax on a
               raise is the game's own tax engine (federal, Social Security and Medicare, and the state
               where the game has its table); the Child Tax Credit is not counted, and the tab says so.
               A benefit counts in the raise only when the player tapped that they get it now. Each
               line names its source and its dates. A state with no dated rule on file gets the federal
               rule and one line that says so. No verdict words.
   STORED      c.x.ben (the keys above, { v, cf }). c.x.cliffget = { snap, health, kids, ccap, eitc }.
   ========================================================================= */
const CL_OPTS = {
  kids: [0, 1, 2, 3, 4],
  rent: [0, 600, 900, 1200, 1600, 2200],
  util: [0, 100, 200, 300],
  care: [0, 500, 1000, 1500, 2200],
};
const CL_YESNO = [
  [1, "Yes"],
  [0, "No"],
];
/* What the player may tap as "I get this now", in the order of the screen. */
const CL_GET = [
  ["snap", "Food help (SNAP)"],
  ["health", "The health coverage above"],
  ["kids", "Children's coverage"],
  ["ccap", "Child care help"],
  ["eitc", "The EITC"],
];
function clGet(c) {
  return (c.x && c.x.cliffget) || {};
}
/* The household as the engine reads it (the fields of H in core/cliffcore.js), from the answers. */
function clHouse(c, B) {
  const v = (k, f) => bhVal(c, k, f),
    size0 = B.cv.size.v || 1,
    adults = B.cv.adults.v || 1,
    home = knRows(c).home.reduce((s, r) => s + (+r.v || 0), 0),
    A = {
      kids: v("clKids", Math.max(0, size0 - adults)),
      u13: v("clU13", null),
      rent: v("clRent", Math.round(home / 50) * 50),
      util: v("clUtil", 0),
      /* one fact: with no answer here, the city of the tax view */
      nyc: v("clNyc", typeof ctInputs === "function" && ctInputs(c).city.v === "NYC" ? 1 : 0),
      care: v("clCare", 0),
    },
    state = B.cv.state.v === "other" ? null : B.cv.state.v || null,
    kids = A.kids.v || 0,
    careKids = Math.min(kids, A.u13.v == null ? kids : A.u13.v),
    pay = B.cv.magi.v || 0;
  let filing = c.rel === "Married" ? "joint" : "single";
  try {
    filing = taxvInputs(c).filing.v || filing;
  } catch (e) {
    report(e, "cliffmap.js: clHouse");
  }
  return {
    A,
    H: {
      state,
      nyc: A.nyc.v === 1,
      adults,
      kids,
      others: Math.max(0, size0 - adults - kids),
      ages: [],
      size: Math.max(size0, adults + kids),
      age: c.age == null ? null : c.age,
      elderly: c.age != null && c.age >= 60,
      care: A.care.v > 0,
      joint: filing === "joint",
      filing,
      earned: pay,
      unearned: 0,
      gross: pay,
      magi: pay,
      rentMonthly: A.rent.v || 0,
      utilitiesMonthly: A.util.v || 0,
      snapTyped: null,
      careKids,
      careAges: Array.from({ length: careKids }, () => null),
      careFull: A.care.v > 0 ? A.care.v : null,
    },
  };
}
/* The seam of core/cliffcore.js: the tax on this household's pay with a raise on top, from the game's own tax
   engine. The state's tax counts where the game has that state's table. The Child Tax Credit is not counted. */
function clTaxOf(H, add) {
  const gross = H.gross + (add || 0),
    X = retireTax(gross, 0, H.filing, H.state || "", H.age || 40),
    city = clCityTax(H, gross);
  return { all: X.federal + X.fica + X.state + city, city, ctc: 0, kids: 0, phaseStart: null };
}
/* New York City's income tax on a year of pay, for a household that lives in the city: the one function of the
   tax view (ctStateTax of core/citytax.js, the web app's own, on the city's brackets of the reference data).
   0 for everyone else: the game has no other city's rate on file. */
function clCityTax(H, gross) {
  if (!(H.nyc && H.state === "NY") || typeof ctStateTax !== "function") return 0;
  return ctStateTax(
    {
      gross,
      pretax: 0,
      filingStatus: H.filing === "head" ? "Head of household" : H.filing,
      place: { state: "NY", nyc: true },
    },
    CT_REF
  ).local;
}
/* How the tax on the raise counts the household, in words, and where that came from. */
const CL_FILING = { single: "a single filer", joint: "married, filing together", head: "head of household" };
function clTaxedAs(c, H) {
  let given = false;
  try {
    given = !!taxvInputs(c).filing.given;
  } catch (e) {
    report(e, "cliffmap.js: clTaxedAs");
  }
  return {
    words: CL_FILING[H.filing] || CL_FILING.single,
    given,
    /* one adult with children, counted as single: head of household may fit, and the game does not know */
    maybeHead: H.filing === "single" && H.adults === 1 && H.kids > 0,
  };
}
/* Everything the tab shows. */
function clRead(c, B) {
  const hh = clHouse(c, B),
    H = hh.H,
    ready = !!(B.cover.ready && H.gross > 0);
  if (!ready) return { ready: false, A: hh.A, H, needs: B.cover.ready ? ["what you make a year"] : B.cover.needs };
  const base = programsAt(H, CL_REF, 0),
    got = clGet(c),
    /* what can be tapped: a program the household is on the right side of today */
    can = {
      snap: base.snap.eligible,
      health: ["medicaid", "essential", "aca"].includes(base.health.on),
      kids: !!base.kids && base.kids.on !== "full",
      ccap: !!(base.ccap && base.ccap.eligible),
      eitc: base.eitc.total > 0,
    },
    counted = new Set();
  CL_GET.forEach(g => {
    if (can[g[0]] && got[g[0]]) counted.add(g[0] === "health" ? base.health.on : g[0]);
  });
  const raise = B.cv.raise.v > 0 ? B.cv.raise.v : null,
    tax0 = clTaxOf(H, 0),
    opts = { counted, base, tax0 },
    R = raise ? raiseOf(H, CL_REF, raise, opts) : null,
    even = R && R.net < -0.5 ? breakEven(H, CL_REF, raise, opts) : null;
  return { ready: true, A: hh.A, H, base, can, got, counted, raise, R, even, fpl: fplOf(CL_REF, H.size) };
}
/* One line of a raise: the engine's own words, but for child care with no price typed (the web app's words name a
   screen the game does not have). */
function clLostLine(l, G) {
  if (l.id === "ccap" && l.unpriced)
    return "Child care help ends: care goes to full price. Tap what care costs a month at full price, and it is counted.";
  return lostText(l, G.H, CL_REF, G.R.at);
}
/* The rows "where you stand today". */
function clStand(G) {
  const b = G.base,
    H = G.H,
    S = b.snap,
    E = b.eitc,
    rows = [];
  rows.push([
    "Food help (SNAP)",
    S.eligible ? "about " + money(S.monthly) + " a month" : "over its line",
    esc(S.line.why) +
      ": " +
      money(Math.round(S.line.monthly)) +
      " a month before tax. You are at " +
      money(Math.round(S.gross)) +
      ".",
  ]);
  rows.push([
    "The earned income credit (EITC)",
    E.total > 0 ? "about " + money(Math.round(E.total)) + " a year" : "none at this pay",
    E.ageOut
      ? "With no children it is for ages 25 to 64."
      : "With " +
        (E.kids >= 3 ? "3 or more children" : E.kids === 1 ? "1 child" : E.kids === 0 ? "no children" : "2 children") +
        " it runs out at " +
        money(E.end) +
        " a year" +
        (E.state > 0 ? ". New York adds 30% of the federal amount" : "") +
        ".",
  ]);
  if (H.kids > 0)
    rows.push([
      "Child care help",
      H.state !== "NY"
        ? "not on file for your state"
        : !b.ccap
          ? "for children under 13"
          : b.ccap.eligible
            ? "your share: about $" + b.ccap.weekly.toFixed(2) + " a week"
            : "over its line",
      H.state !== "NY"
        ? "Each state has its own line. New York's is the one on file."
        : b.ccap
          ? "New York: the help ends over " + money(b.ccap.line) + " a year for a family of " + H.size + "."
          : "New York's help is for children under 13.",
    ]);
  if (H.kids > 0)
    rows.push([
      "Children's coverage",
      !b.kids
        ? "not on file for your state"
        : b.kids.on === "medicaid"
          ? "Medicaid, free"
          : b.kids.on === "full"
            ? "full price"
            : b.kids.cost > 0
              ? "Child Health Plus, " + money(b.kids.cost) + " a year"
              : "Child Health Plus, free",
      b.kids
        ? "New York. A child under 1 has a higher Medicaid line, which is not counted here."
        : "Each state has its own lines. New York's are the ones on file.",
    ]);
  return rows
    .map(
      r =>
        `<div class="stack" style="gap:1px"><div class="row between small" style="gap:8px"><b style="min-width:0">${esc(r[0])}</b><span style="text-align:right">${esc(r[1])}</span></div><div class="tiny muted">${r[2]}</div></div>`
    )
    .join("");
}
/* Where the state, the people and the pay of this tab come from, with the tap to change them there, and how the
   tax on a raise counts the household. */
function clFromCard(c, G, B) {
  const H = G.H,
    T = clTaxedAs(c, H),
    st = (BH_STATES.find(x => x[0] === B.cv.state.v) || [])[1] || H.state || "Not picked yet",
    place = st + (H.nyc && H.state === "NY" ? ", New York City" : "");
  return dkCard(
    "This tab counts",
    `<div class="stack" style="gap:4px" data-fid="cl:from">${igRows([
      ["State", esc(place)],
      [
        "People in the home",
        H.size +
          " (" +
          H.adults +
          (H.adults === 1 ? " adult" : " adults") +
          (H.kids ? ", " + H.kids + (H.kids === 1 ? " child" : " children") : "") +
          ")",
      ],
      ["Pay before taxes, a year", money(H.gross) + (B.cv.magi.given ? "" : " (a Guess, from your take-home pay)")],
      ["Taxed as", esc(T.words)],
    ])}<div class="tiny muted">${
      T.given
        ? "How you file comes from Your tax view."
        : T.maybeHead
          ? "The game does not know how you file, so the tax here is that of a single filer. One adult with children can often file as head of household, which is taxed less. Set it in Your tax view and this tab follows."
          : "The game does not know how you file yet. Set it in Your tax view and this tab follows."
    }</div><div class="row wrap" style="gap:8px"><button class="ghost slim" data-a="bhtab" data-v="cover">Change state, people or pay</button><button class="ghost slim" data-a="taxv">Change how you file</button></div></div>`
  );
}
/* Part of benefitsSheet() in benefits.js: the tab "A raise". */
function clTab(c, B) {
  const G = clRead(c, B),
    A = G.A;
  let h = "";
  if (!G.ready)
    h += dkCard(
      "A raise and your benefits",
      `<div class="small">This tab needs three answers from the Coverage tab: ${esc(G.needs.join(", "))}.</div><button class="primary slim" data-a="bhtab" data-v="cover">Go to Coverage</button>`
    );
  else {
    const R = G.R,
      taps = CL_GET.filter(g => G.can[g[0]]);
    h += dkCard(
      "Where you stand at " + money(G.H.gross) + " a year",
      `<div class="stack" style="gap:8px" data-fid="cl:stand">${clStand(G)}</div>` +
        `<div class="tiny muted" style="margin-top:6px">Health coverage for the adults is on the Coverage tab: ${esc(B.cover.on)}. These are the income lines only. Each program decides on your application.</div>`,
      { right: kitPill(B.st.cover) }
    );
    h += clFromCard(c, G, B);
    h += dkCard(
      "What you get now",
      (taps.length
        ? `<div class="tiny muted">Tap each one you get today. A raise counts only what you tapped.</div><div class="chips" data-fid="cl:get">${taps.map(g => `<button class="chip ${G.got[g[0]] ? "on" : ""}" data-a="cltog" data-v="${g[0]}" aria-pressed="${G.got[g[0]] ? "true" : "false"}">${esc(g[1])}</button>`).join("")}</div>`
        : `<div class="small" data-fid="cl:get">At this pay you are over each line on this tab, so a raise changes no benefit here.</div>`) +
        ""
    );
    h += dkCard(
      R ? "A " + money(G.raise) + " raise" : "A raise",
      (R
        ? dkStatRow([
            dkTile("After tax", money(Math.round(R.afterTax)), {
              /* the raise less the rounded amount above, so the two amounts on the tile add to the raise */
              sub: money(G.raise - Math.round(R.afterTax)) + " goes to tax",
            }),
            dkTile("Benefits change", R.lostTotal > 0.5 ? "-" + money(Math.round(R.lostTotal)) : money(0), {
              sub: R.lost.length
                ? R.lost.length + (R.lost.length === 1 ? " line moves" : " lines move")
                : "none of yours",
            }),
            dkTile("You keep", (R.net < -0.5 ? "-" : "") + money(Math.abs(Math.round(R.net))), {
              sub: R.net < -0.5 ? "less a year than now" : "more a year than now",
            }),
          ]) +
          `<div class="tile stack" style="gap:4px;margin-bottom:10px" data-fid="cl:raise">` +
          R.lost.map(l => `<div class="small">${esc(clLostLine(l, G))}.</div>`).join("") +
          (R.net < -0.5
            ? `<div class="small"><b>This raise leaves you with ${money(Math.round(-R.net))} less a year${G.even ? ", until the raise is " + money(G.even) : ""}.</b></div>`
            : `<div class="small">This raise leaves you ${money(Math.round(R.net))} a year ahead${R.lost.length ? ", after tax and the benefits it changes" : G.counted.size ? ", after tax. It changes none of the benefits you tapped" : ", after tax"}.</div>`) +
          (!G.counted.size && taps.length
            ? `<div class="tiny muted">Nothing is tapped under What you get now, so no benefit is counted yet.</div>`
            : "") +
          `</div>`
        : `<div class="tiny muted" data-fid="cl:raise">Tap a raise to test.</div>`) +
        bhAsk(
          c,
          "raise",
          "A raise to test, a year",
          BH_OPTS.raise.map(v => [v, money(v)]),
          null,
          { typed: true }
        ) +
        mathBox([
          "You keep = the raise, less the tax on it, less what each tapped benefit loses in a year.",
          "The tax is the game's own: federal income tax, Social Security and Medicare, and your state where the game has its table, counted as " +
            clTaxedAs(c, G.H).words +
            ". The Child Tax Credit is not counted: it fades slowly and never ends at once.",
          G.H.nyc && G.H.state === "NY"
            ? "New York City's income tax is counted, on the city's brackets of the reference data, the same way as in Your tax view" +
              (R
                ? ": " +
                  money(Math.round(clCityTax(G.H, G.H.gross + G.raise) - clCityTax(G.H, G.H.gross))) +
                  " of the tax on this raise"
                : "") +
              "."
            : "No city income tax is counted. Only New York City's is on file; another city's rate is in Your tax view and not on this tab.",
          "Food help: the federal lines and amounts for Oct 1 2026 to Sep 30 2027 (USDA, read Nov 6 2026). New York's own line is its 2026 rule, not yet confirmed for 2027. New Jersey's is its Oct 2026 to Sep 2027 rule.",
          "The EITC: the federal table for tax year 2026, and New York's 30% of it.",
          "Child care help: New York's lines for June 1 2026 to May 31 2027. Health coverage: the same chain as the Coverage tab.",
          "The poverty line for " + G.H.size + ": " + money(G.fpl) + " a year (HHS 2026).",
        ])
    );
  }
  h += `<div class="stack" style="gap:0" data-fid="cl:asks">`;
  h += bhAsk(
    c,
    "clKids",
    "Children at home",
    CL_OPTS.kids.map(v => [v, String(v)]),
    A.kids.v
  );
  if (A.kids.v > 0) {
    h += bhAsk(
      c,
      "clU13",
      "Of them, under 13",
      CL_OPTS.kids.filter(v => v <= A.kids.v).map(v => [v, String(v)]),
      Math.min(A.kids.v, A.u13.v == null ? A.kids.v : A.u13.v)
    );
    h += bhAsk(
      c,
      "clCare",
      "Child care at full price, a month",
      CL_OPTS.care.map(v => [v, v ? money(v) : "None"]),
      A.care.v,
      { typed: true, help: "What the care costs with no help. With none, tap None." }
    );
  }
  h += bhAsk(
    c,
    "clRent",
    "Rent or mortgage, a month",
    CL_OPTS.rent.map(v => [v, money(v)]),
    A.rent.v,
    { typed: true, help: "Food help counts part of your housing cost." }
  );
  h += bhAsk(
    c,
    "clUtil",
    "Heat and utilities you pay, a month",
    CL_OPTS.util.map(v => [v, money(v)]),
    A.util.v
  );
  if (G.H.state === "NY") h += bhAsk(c, "clNyc", "Do you live in New York City?", CL_YESNO, A.nyc.v);
  h += `</div>`;
  return h;
}
Object.assign(ACT, {
  /* "I get this now": one tap on, one tap off */
  cltog: t => {
    const k = t && t.dataset && t.dataset.v;
    if (!CL_GET.some(g => g[0] === k)) return;
    const c = C();
    c.x = c.x || {};
    const g = Object.assign({}, c.x.cliffget || {});
    if (g[k]) delete g[k];
    else g[k] = true;
    c.x.cliffget = g;
    save();
    kitRedraw();
  },
  /* from the Menu: Benefits and health, on this tab */
  cliffmap: () => ACT.benefits({ dataset: { v: "raise" } }),
});
kitMenu(
  "A raise and your benefits",
  "cliffmap",
  "What a raise keeps after tax, food help, the EITC, child care help and health coverage",
  "benefits"
);
MENU_WORDS.cliffmap = "cliff snap food stamps eitc medicaid child care ccap welfare";
