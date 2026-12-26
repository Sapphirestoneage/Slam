/* ============================================================================
   SLAM the Game: features/career.js
   PURPOSE     Career and education. Five tabs on one screen: (1) Pays back: what a course or a degree
               costs with the time it takes, the raise after tax, the payback years, the lifetime value
               and the change of the freedom date, with the presets (a 4-year degree, trade school, a
               certificate, one skill). (2) Side by side: three paths that the player picks (a preset,
               their own, or staying as they are). (3) Stack: several credentials with their dates, and
               the ones that overlap. (4) Vesting: the dollars of the match that stays with the job when
               a job ends early. (5) Launch window: a job hop, Roth or traditional now and a house hack,
               each as days on the freedom date.
   INPUT       The profile: c.age, c.ret, c.take, the tax view (knNet), the account advice (acRec), and the
               answers c.x.career (kit answers, { v, cf }) and c.x.crstack (the stack). The open sheet
               (W.kind): career, with W.tab.
   OUTPUT      Math: crgPath, crgFi, crgSide, crgStack, crgVest, crgLaunch. Functions: careerBook,
               careerSheet. Actions (ACT): career, crtab, crset, crsetsure, crsidepick, crsidego,
               crstackadd, crstackdel, crstackset. Menu: "Career and education".
   DEPENDS ON  core/career.js (the one engine, a copy of js/math/career.js of the web app), core/engine.js
               (goalSim through freeAt, derive), core/metrics.js (knNet), features/eras.js (acRec),
               features/kit.js, screens/dash.js, screens/ui.js.
   RULES       The math is in core/career.js. The freedom date is the game's own (freeAt), run with the
               move that the engine returns. The cost and the pay are the player's own taps: a preset is
               a sample of the time a path takes and says so. Vesting comes from the player's own match
               and schedule. Each number has Guess, Close or Exact, and a guess gets no verdict.
   ========================================================================= */
const CRG_TABS = [
  ["roi", "Pays back"],
  ["side", "Side by side"],
  ["stack", "Stack"],
  ["vest", "Vesting"],
  ["launch", "Launch window"],
];
const CRG_KINDS = ["A course", "A certificate", "A license", "A bootcamp", "A degree"];
const CRG_STARTS = [0, 3, 6, 12, 24];
const CRG_LENGTHS = [3, 6, 12, 24];
/* One answer of the screen: the value and its Guess / Close / Exact. */
function crgVal(c, key, fallback) {
  return kitValue(c, "career", key, fallback);
}
/* The rate a raise is taxed at: the player's answer, else the game's own rate today (acRec), as a Guess. */
function crgTax(c) {
  let now = 22;
  try {
    now = Math.round(acRec(c).rNow * 100);
  } catch (e) {
    report(e, "career.js: crgTax");
  }
  return crgVal(c, "taxPct", now);
}
/* (1) ONE PATH: the answers of a preset (or "own") into the engine. */
function crgPath(c, pid) {
  const P = CR_PRESETS.find(p => p.id === pid) || null,
    k = key => crgVal(c, pid + "_" + key, null),
    gross = Math.round((knNet(c).gross * 12) / 1000) * 1000,
    I = {
      cost: k("cost"),
      months: crgVal(c, pid + "_months", P ? P.months : null),
      keepPct: crgVal(c, pid + "_keepPct", P ? P.keepPct : null),
      payBefore: crgVal(c, pid + "_payBefore", gross || null),
      payAfter: k("payAfter"),
      taxPct: crgTax(c),
    },
    x = {
      cost: I.cost.v,
      months: I.months.v,
      keepPct: I.keepPct.v,
      payBefore: I.payBefore.v,
      payAfter: I.payAfter.v,
      taxPct: I.taxPct.v,
      age: c.age,
      endAge: c.ret,
    },
    R = crRoi(x),
    st = R.needs && R.needs.length ? "Guess" : kitState([I.cost, I.payBefore, I.payAfter, I.taxPct]);
  return { P, I, x, R, st, words: crRoiWords(R, x), math: crRoiMath(R, x) };
}
/* The freedom date with a move in, next to the plan's own: the change in days (negative is sooner). */
function crgFi(c, mv) {
  if (!mv || (mv.needs && mv.needs.length)) return null;
  const a = freeAt(c),
    b = freeAt(c, { flows: mv.changes || [], once: mv.once || 0 });
  return { a, b, days: crDays(a, b) };
}
/* (2) THREE PATHS SIDE BY SIDE (run SLAM-GAME-ALL-1). The player picks three: the four presets, their own path, or
   "Stay as I am" (no cost, the same pay: the path that the other two are weighed against). Each path keeps its own
   answers from Pays back. Returns { ids, cols: [{ id, name, X (crgPath), fi (crgFi) }], pairs: [{ a, b, K
   (crCompare of the engine) }] }. */
const CRG_STAY = { id: "stay", name: "Stay as I am", sub: "No course, the same pay" };
const CRG_OWN = { id: "own", name: "My own path", sub: "A path with your own time and cost" };
const CRG_SIDE_DEFAULT = ["stay", "trade", "four"];
function crgSideList() {
  return [CRG_STAY].concat(CR_PRESETS, [CRG_OWN]);
}
function crgSidePath(c, pid) {
  if (pid !== "stay") return crgPath(c, pid);
  const gross = Math.round((knNet(c).gross * 12) / 1000) * 1000,
    pay = crgVal(c, "stay_payBefore", gross || null),
    tax = crgTax(c),
    x = {
      cost: 0,
      months: 0,
      keepPct: 100,
      payBefore: pay.v,
      payAfter: pay.v,
      taxPct: tax.v,
      age: c.age,
      endAge: c.ret,
    },
    R2 = crRoi(x);
  return {
    P: null,
    I: { payBefore: pay, taxPct: tax },
    x,
    R: R2,
    st: R2.needs && R2.needs.length ? "Guess" : kitState([pay, tax]),
    words: "",
    math: [],
  };
}
function crgSide(c) {
  const L = crgSideList(),
    ids = [0, 1, 2].map(i => {
      const v = crgVal(c, "side" + (i + 1), CRG_SIDE_DEFAULT[i]).v;
      return L.some(p => p.id === v) ? v : CRG_SIDE_DEFAULT[i];
    }),
    cols = ids.map(id => {
      const X2 = crgSidePath(c, id);
      return { id, name: L.find(p => p.id === id).name, X: X2, fi: crgFi(c, X2.R) };
    }),
    pairs = [];
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 3; j++)
      if (cols[i].id !== cols[j].id) {
        const K = crCompare(cols[i].X.R, cols[j].X.R);
        if (K && K.top && K.top.diff > 0) pairs.push({ a: cols[i].name, b: cols[j].name, K });
      }
  return { ids, cols, pairs };
}
/* (3) THE STACK: each credential with its months as dates from this month. */
function crgStack(c) {
  const list = (c.x && c.x.crstack) || [],
    now = todayISO().slice(0, 7),
    at = n => {
      const y = +now.slice(0, 4),
        m = +now.slice(5, 7) - 1 + n;
      return y + Math.floor(m / 12) + "-" + String((m % 12) + 1).padStart(2, "0");
    },
    items = list.map((s, i) => ({
      name: s.name + (list.filter(o => o.name === s.name).length > 1 ? " " + (i + 1) : ""),
      from: at(s.start),
      to: at(s.start + s.len - 1),
      cost: s.cost,
      raise: s.raise,
    })),
    S = crStack(items),
    tax = crgTax(c),
    P = S.raise > 0 ? crRoi({ cost: S.cost, months: 0, payBefore: 0, payAfter: S.raise, taxPct: tax.v }) : null;
  return { list, S, P, words: crStackWords(S), st: kitState([tax, { cf: list.length ? 2 : 1 }]) };
}
/* (4) VESTING: the dollars of the match that stay with the job. */
function crgVest(c) {
  const I = {
      match: crgVal(c, "vMatch", null),
      years: crgVal(c, "vYears", null),
      schedule: crgVal(c, "vSchedule", null),
      ownPct: crgVal(c, "vOwnPct", null),
    },
    x = { match: I.match.v, years: I.years.v, schedule: I.schedule.v, ownPct: I.ownPct.v },
    V = crVestLeft(x);
  return {
    I,
    x,
    V,
    st: crVestLevel(V, { matchTyped: I.match.cf >= 3, schedule: x.schedule }),
    words: crVestWords(V),
    math: crVestMath(V, x),
  };
}
/* (5) THE LAUNCH WINDOW: three moves, each as days on the freedom date. */
function crgLaunch(c) {
  const tax = crgTax(c),
    V = crgVest(c).V,
    left = V.needs && V.needs.length ? 0 : V.left;
  let later = 12;
  try {
    later = Math.round(acRec(c).rLater * 100);
  } catch (e) {
    report(e, "career.js: crgLaunch");
  }
  const I = {
      raise: crgVal(c, "hRaise", null),
      yearly: crgVal(c, "rYearly", null),
      later: crgVal(c, "rLater", later),
      rent: crgVal(c, "kRent", null),
      costs: crgVal(c, "kCosts", null),
      years: crgVal(c, "kYears", null),
    },
    hx = { raise: I.raise.v, taxPct: tax.v, left },
    rx = { yearly: I.yearly.v, nowPct: tax.v, laterPct: I.later.v },
    kx = { rent: I.rent.v, costs: I.costs.v, years: I.years.v },
    hop = crHop(hx),
    roth = crRothTrad(rx),
    hack = crHack(kx);
  return {
    I,
    tax,
    left,
    rows: [
      {
        k: "hop",
        n: "A job hop",
        M: hop,
        fi: crgFi(c, hop),
        math: crLaunchMath("hop", hop, hx),
        st: kitState([I.raise, tax]),
      },
      {
        k: "roth",
        n: "Traditional now, next to Roth",
        M: roth,
        fi: crgFi(c, roth),
        math: crLaunchMath("roth", roth, rx),
        st: kitState([I.yearly, tax, I.later]),
      },
      {
        k: "hack",
        n: "A house hack",
        M: hack,
        fi: crgFi(c, hack),
        math: crLaunchMath("hack", hack, kx),
        st: kitState([I.rent, I.costs, I.years]),
      },
    ],
  };
}
function careerBook(c) {
  const A = crgPath(c, (c.x && c.x.career && c.x.career.path && c.x.career.path.v) || "four"),
    R = A.R,
    rows = [];
  if (R.needs && R.needs.length) return { title: "Career and education", rows };
  rows.push(
    { id: "cr_yours", label: "Course or degree: what you pay", v: R.yours, note: "Your answer, less what a job pays" },
    {
      id: "cr_lost",
      label: "Pay given up while you learn, after tax",
      v: R.lostNet,
      note: "Worked out by the game (core/career.js)",
    },
    { id: "cr_total", label: "The whole price", v: R.total, f: "={cr_yours}+{cr_lost}" },
    { id: "cr_before", label: "Pay now, a year", v: A.x.payBefore, note: "Your answer" },
    { id: "cr_after", label: "Pay after it, a year", v: A.x.payAfter, note: "Your answer" },
    { id: "cr_tax", label: "Tax rate on the raise, %", v: A.x.taxPct, note: "Your answer" },
    {
      id: "cr_gain",
      label: "The raise after tax, a year",
      v: R.gainNet,
      f: "=({cr_after}-{cr_before})*(1-{cr_tax}/100)",
    }
  );
  if (R.paybackYears != null)
    rows.push({
      id: "cr_payback",
      label: "Pays back, years after you finish",
      v: R.paybackYears,
      f: "={cr_total}/{cr_gain}",
    });
  return { title: "Career and education", rows };
}
/* ---------- the screen ---------- */
function crgAsk(c, key, label, opts, fallback, o) {
  /* no fallback: an empty one, so the sure tap waits for an answer */
  return kitAsk(
    c,
    "career",
    key,
    label,
    opts,
    fallback == null ? "" : fallback,
    Object.assign({ act: "crset" }, o || {})
  );
}
function crgDays(f) {
  return f ? kitDayWords(f.days) : "Tap yours";
}
/* Why a path shows "no date yet" for the freedom date: which of the two runs of the plan has no date. "" when there
   is a date, or nothing was run. */
function crgFiWhy(f) {
  if (!f || f.days != null) return "";
  return f.a == null
    ? "No date yet: your plan as it is today has no freedom date, so there is none for this path to move. A gap between pay and spending gives it one."
    : "No date yet: with this path's price and its months of lower pay, the plan does not reach a freedom date in the years the game looks at.";
}
/* The tab Side by side: three columns, what differs the most for each pair, and the pick of each path. */
function crgSideView(c) {
  const S = crgSide(c),
    L = crgSideList(),
    col = (k, i) => {
      const X2 = k.X,
        wait = X2.R.needs && X2.R.needs.length;
      return {
        title: "Path " + (i + 1) + ": " + k.name,
        big: wait
          ? "Tap yours"
          : k.id === "stay"
            ? "No change"
            : X2.R.paybackYears != null
              ? Math.round(X2.R.paybackYears * 10) / 10 + " years"
              : "No payback",
        guess: X2.st === "Guess",
        rows: wait
          ? [["Still needed", esc(X2.R.needs.length + (X2.R.needs.length === 1 ? " answer" : " answers"))]]
          : [
              ["Your pay now", money(Math.round(X2.x.payBefore)) + " a year"],
              ["Your pay after", money(Math.round(X2.x.payAfter)) + " a year"],
              ["The whole price", money(Math.round(X2.R.total))],
              ["The raise after tax", money(Math.round(X2.R.gainNet)) + " a year"],
              ["Lifetime value", X2.R.lifetime == null ? "Tap yours" : money(Math.round(X2.R.lifetime))],
              ["Freedom date", crgDays(k.fi)],
            ],
        html:
          k.id === "stay"
            ? ""
            : `<button class="ghost slim" data-a="crsidego" data-v="${k.id}" style="min-height:44px">${wait ? "Answer its questions" : "Change its answers"}</button>`,
        foot:
          (k.id === "stay"
            ? "Your pay as it is today, to age " + c.ret + "."
            : "Pays back after you finish. Pay is before taxes.") +
          (wait || !crgFiWhy(k.fi) ? "" : " " + crgFiWhy(k.fi)),
      };
    };
  return (
    `<div class="small muted" data-fid="cr:sidehow">Three paths, each with its own answers. Pick the three below.</div>` +
    `<div class="crside3">${kitColumns(S.cols.map(col))}</div>` +
    /* each line is its own small block: a long box of small words is folded to three lines by tidy.js */
    `<div class="tile stack" style="gap:6px" data-fid="cr:sidediff"><b class="small">What differs the most</b>${
      S.pairs.length
        ? S.pairs
            .map(
              p =>
                `<div class="small">${esc(p.a)} and ${esc(p.b)}: the biggest difference is ${esc(p.K.top.n)}, ${money(Math.round(p.K.top.diff))}. ${esc(p.K.a[p.K.top.k] > p.K.b[p.K.top.k] ? p.a : p.b)} has the higher one.</div>`
            )
            .join("")
        : `<div class="small">When two paths have their answers, the biggest difference between them shows here.</div>`
    }<div class="tiny muted">The raise is an amount for one year. The whole price and the lifetime value are amounts for all the years.</div></div>` +
    `<details class="math"${W && W.sidepick ? " open" : ""}><summary>Pick the three paths</summary><div class="inner stack" style="gap:8px">${[
      0, 1, 2,
    ]
      .map(
        i =>
          `<div class="stack" style="gap:4px"><b class="tiny">Path ${i + 1}</b><div class="chips">${L.map(p => `<button class="chip ${S.ids[i] === p.id ? "on" : ""}" data-a="crsidepick" data-k="career|side${i + 1}" data-v="${p.id}" data-t="s" aria-pressed="${S.ids[i] === p.id}">${esc(p.name)}</button>`).join("")}</div></div>`
      )
      .join("")}</div></details>` +
    `<div class="tiny muted">${esc(CR_SAMPLE)}</div>`
  );
}
function careerSheet() {
  const c = C(),
    tab = (W && W.tab) || "roi",
    pathV = crgVal(c, "path", null).v,
    pid = pathV || "own",
    A = crgPath(c, pid),
    top = dkStatRow([
      dkTile("Pays back", A.R.paybackYears != null ? Math.round(A.R.paybackYears * 10) / 10 + " yrs" : "Tap yours", {
        guess: A.st === "Guess",
        sub: "after you finish",
      }),
      dkTile("Whole price", A.R.total != null ? money(Math.round(A.R.total)) : "Tap yours", {
        guess: A.st === "Guess",
      }),
      dkTile("Lifetime value", A.R.lifetime != null ? money(Math.round(A.R.lifetime)) : "Tap yours", {
        guess: A.st === "Guess",
        sub: "to age " + c.ret,
      }),
      dkTile("Freedom date", A.R.needs && A.R.needs.length ? "Tap yours" : crgDays(crgFi(c, A.R)), { guess: true }),
    ]);
  let h =
    head("Plan", "Career and education") +
    dkCaption("What a course or a degree pays back") +
    /* Side by side has each number in its own column: the four tiles of one path stay off it */
    (tab === "side" ? "" : top) +
    kitTabs("crtab", tab, CRG_TABS);
  if (tab === "roi") {
    if (W && W.fromSide)
      h += `<button class="ghost slim" data-a="crtab" data-v="side" data-fid="cr:backside" style="align-self:flex-start;min-height:44px">Back to Side by side</button>`;
    h += dkCard(
      "What are you weighing?",
      `<div class="chips">${CR_PRESETS.map(p => `<button class="chip ${pathV === p.id ? "on" : ""}" data-a="crset" data-k="career|path" data-v="${p.id}" data-t="s">${esc(p.name)}</button>`).join("")}</div><div class="tiny muted">${esc(A.P ? A.P.sub + ". " + CR_SAMPLE : "Tap one to start from its usual length, or tap your own below.")}</div>`
    );
    h += dkCard(
      "Your answer",
      `<div class="row between"><span class="small">${esc(A.words || "Tap what it costs and the pay after it.")}</span>${kitPill(A.st)}</div>` +
        (A.math.length ? mathBox(A.math) : ""),
      {}
    );
    h += crgAsk(
      c,
      pid + "_cost",
      "What it costs, in all",
      CR_OPTS.cost.map(v => [v, money(v)]),
      null,
      { typed: true, help: "Tuition, fees, books and tools." }
    );
    h += crgAsk(
      c,
      pid + "_months",
      "How long it takes",
      CR_OPTS.months.map(v => [v, v ? v + " months" : "None"]),
      A.P ? A.P.months : null
    );
    if (A.x.months > 0)
      h += crgAsk(
        c,
        pid + "_keepPct",
        "Pay you keep while you learn",
        CR_OPTS.keepPct.map(v => [v, v === 0 ? "None, full time" : v === 100 ? "All of it" : "About half"]),
        A.P ? A.P.keepPct : null
      );
    h += crgAsk(
      c,
      pid + "_payBefore",
      "Your pay now, before taxes, a year",
      CR_OPTS.pay.map(v => [v, money(v)]),
      A.I.payBefore.v,
      {
        typed: true,
        /* the number the math uses is on the screen, also when no chip is lit for it */
        help:
          A.I.payBefore.v == null
            ? "Tap or type it. The raise is measured from this number."
            : A.I.payBefore.given
              ? "The math uses " + money(A.I.payBefore.v) + " a year. The raise is measured from this number."
              : "The math uses " +
                money(A.I.payBefore.v) +
                " a year, worked back from your take-home pay. Tap or type yours if it differs. The raise is measured from this number.",
      }
    );
    h += crgAsk(
      c,
      pid + "_payAfter",
      "Your pay after it, before taxes, a year",
      CR_OPTS.pay.map(v => [v, money(v)]),
      null,
      { typed: true, help: "Your own number: a job posting or an offer shows it." }
    );
    h += crgAsk(
      c,
      "taxPct",
      "The tax rate on a raise",
      CR_OPTS.taxPct.map(v => [v, v + "%"]),
      A.I.taxPct.v,
      { term: "crtax" }
    );
  } else if (tab === "side") {
    h += crgSideView(c);
  } else if (tab === "stack") {
    const S = crgStack(c);
    h += dkCard(
      "Your credential stack",
      (S.list.length
        ? S.list
            .map(
              (s, i) =>
                `<div class="tile stack" style="gap:6px"><div class="row between"><b class="small">${esc(s.name)}</b><button class="ghost slim" data-a="crstackdel" data-v="${i}">Remove</button></div>${[
                  ["name", "What it is", CRG_KINDS.map(v => [v, v])],
                  ["start", "Starts", CRG_STARTS.map(v => [v, v ? "In " + v + " months" : "Now"])],
                  ["len", "Takes", CRG_LENGTHS.map(v => [v, v + " months"])],
                  ["cost", "Costs", CR_OPTS.cost.slice(0, 5).map(v => [v, money(v)])],
                  ["raise", "Raise a year", CR_OPTS.raise.map(v => [v, money(v)])],
                ]
                  .map(
                    q =>
                      `<div class="tiny muted">${q[1]}</div><div class="chips">${q[2].map(o => `<button class="chip sm ${s[q[0]] === o[0] ? "on" : ""}" data-a="crstackset" data-k="${i}|${q[0]}" data-v="${esc(String(o[0]))}">${esc(o[1])}</button>`).join("")}</div>`
                  )
                  .join("")}</div>`
            )
            .join("")
        : `<div class="small muted">Add each credential you plan, with its months. Two that run at the same time are flagged.</div>`) +
        `<button class="${S.list.length ? "ghost" : "primary"} wide slim" data-a="crstackadd">Add a credential</button>` +
        (S.words ? `<div class="tile small">${esc(S.words)}</div>` : "") +
        (S.list.length
          ? igRows([
              ["Months from first start to last end", String(S.S.span)],
              ["Months with learning going on", String(S.S.busy)],
              ["What they cost", money(S.S.cost)],
              ["The raises, a year", money(S.S.raise)],
              [
                "Pays back in",
                S.P && S.P.paybackYears != null ? Math.round(S.P.paybackYears * 10) / 10 + " years" : "Tap a raise",
              ],
            ])
          : ""),
      { right: kitPill(S.st) }
    );
  } else if (tab === "vest") {
    const Q = crgVest(c);
    h += dkCard(
      "Leaving before the match is yours",
      `<div class="small">${esc(Q.words || "Tap the match in your account, your years at the job and your plan's schedule.")}</div>` +
        (Q.math.length ? mathBox(Q.math) : ""),
      { right: kitPill(Q.st) }
    );
    h += crgAsk(
      c,
      "vMatch",
      "The job's match in your account now",
      CR_OPTS.match.map(v => [v, money(v)]),
      null,
      { typed: true, help: "Your statement shows it as employer or match money." }
    );
    h += crgAsk(
      c,
      "vYears",
      "Years at this job when you leave",
      CR_OPTS.years.map(v => [v, v === 0.5 ? "6 months" : v + (v === 1 ? " year" : " years")]),
      null
    );
    h += crgAsk(
      c,
      "vSchedule",
      "Your plan's vesting schedule",
      CR_VEST.map(v => [v.id, v.name]),
      null,
      { term: "crvest" }
    );
    if (Q.x.schedule === "own")
      h += crgAsk(
        c,
        "vOwnPct",
        "What your statement says is vested",
        CR_OPTS.ownPct.map(v => [v, v + "%"]),
        null
      );
  } else {
    const L = crgLaunch(c);
    h += dkCard(
      "The launch window",
      igRows(
        L.rows.map(r => [
          `${esc(r.n)} ${kitPill(r.M.needs && r.M.needs.length ? "Guess" : r.st)}`,
          r.M.needs && r.M.needs.length ? "Tap yours" : crgDays(r.fi),
        ])
      ) +
        mathBox(
          [].concat
            .apply(
              [],
              L.rows.map(r => r.math)
            )
            .concat(["Each line runs your freedom date again with that move in, next to the date you have now."])
        ),
      { cap: "Three moves early in a career, as days on the freedom date." }
    );
    h += crgAsk(
      c,
      "hRaise",
      "A job hop: the raise, before taxes, a year",
      CR_OPTS.raise.map(v => [v, money(v)]),
      null,
      { help: L.left ? "Less " + money(Math.round(L.left)) + " of the match that stays with the job (Vesting)." : "" }
    );
    h += crgAsk(
      c,
      "rYearly",
      "Roth or traditional: put in a year",
      CR_OPTS.yearly.map(v => [v, money(v)]),
      null
    );
    h += crgAsk(
      c,
      "rLater",
      "Your tax rate when you take it out",
      [0].concat(CR_OPTS.taxPct).map(v => [v, v + "%"]),
      L.I.later.v,
      { help: "Your rate now is the tax rate on Pays back." }
    );
    h += crgAsk(
      c,
      "kRent",
      "A house hack: rent coming in, a month",
      CR_OPTS.rent.map(v => [v, money(v)]),
      null
    );
    h += crgAsk(
      c,
      "kCosts",
      "What it adds to your costs, a month",
      CR_OPTS.costs.map(v => [v, money(v)]),
      null
    );
    h += crgAsk(
      c,
      "kYears",
      "For how long",
      CR_OPTS.hackYears.map(v => [v, v + (v === 1 ? " year" : " years")]),
      null
    );
  }
  return h;
}
kitTerms({
  crtax: [
    "The tax rate on a raise",
    "The share of each extra dollar of pay that goes to tax. The game starts from its own estimate of your top rate today.",
  ],
  crvest: [
    "Vesting schedule",
    "When the job's match becomes yours. A 3-year cliff gives all of it after 3 years. A 6-year graded schedule gives 20% after 2 years, then 20% more each year. Some plans give it right away.",
  ],
});
kitScreen(
  "career",
  "Career and education",
  "What a course or degree pays back, a credential stack, the match you keep, and three early moves.",
  "Each number shows its math. The cost and the pay are yours to tap."
);
Object.assign(ACT, {
  career: t => {
    /* the Menu hands over its own word, not a tab: any word that is not a tab opens Pays back */
    const v = t && t.dataset ? t.dataset.v : "";
    W = { kind: "career", tab: CRG_TABS.some(x => x[0] === v) ? v : "roi", o: {} };
    sheet(careerSheet);
  },
  crtab: t => {
    if (!W || W.kind !== "career") return;
    W.tab = CRG_TABS.some(x => x[0] === t.dataset.v) ? t.dataset.v : "roi";
    W.pad = null;
    if (W.tab !== "roi") W.fromSide = false;
    drawSheet();
  },
  crset: t => {
    kitApply(t);
    kitRedraw();
  },
  crsidepick: t => {
    kitApply(t);
    if (W) W.sidepick = true;
    kitRedraw();
  },
  crsidego: t => {
    if (!W || W.kind !== "career") return;
    const c = C();
    kitStore(c, "career").path = { v: t.dataset.v === "own" ? null : t.dataset.v, cf: 2 };
    saveQuiet();
    W.tab = "roi";
    W.fromSide = true;
    drawSheet();
  },
  crsetsure: t => {
    kitApplySure(t);
    kitRedraw();
  },
  crstackadd: () => {
    const c = C();
    c.x = c.x || {};
    c.x.crstack = (c.x.crstack || []).concat([{ name: "A course", start: 0, len: 3, cost: null, raise: null }]);
    kitRedraw();
  },
  crstackdel: t => {
    const c = C();
    c.x.crstack = (c.x.crstack || []).filter((s, i) => i !== +t.dataset.v);
    kitRedraw();
  },
  crstackset: t => {
    const c = C(),
      p = String(t.dataset.k).split("|"),
      s = ((c.x && c.x.crstack) || [])[+p[0]];
    if (!s) return;
    s[p[1]] = p[1] === "name" ? t.dataset.v : +t.dataset.v;
    kitRedraw();
  },
});
kitMenu(
  "Career and education",
  "career",
  "A course or degree, a credential stack, the match that stays with the job, three early moves",
  "offers"
);
/* The same sheet, opened on its tab Side by side. */
Object.assign(ACT, {
  careerside: () => ACT.career({ dataset: { v: "side" } }),
});
kitMenu(
  "Three paths side by side",
  "careerside",
  "A certificate, trade school, a degree or your own path: the price, the raise, the lifetime value",
  "career"
);
if (typeof MENU_GROUPS !== "undefined") {
  const g = MENU_GROUPS.find(x => x[3].indexOf("career") >= 0);
  if (g && g[3].indexOf("careerside") < 0) g[3].splice(g[3].indexOf("career") + 1, 0, "careerside");
}
if (typeof MENU_WORDS !== "undefined") {
  MENU_WORDS.career = "college school university training compare";
  MENU_WORDS.careerside = "college school university compare career education";
}
