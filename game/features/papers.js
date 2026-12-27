/* ============================================================================
   SLAM the Game: features/papers.js
   PURPOSE     Read my papers: a pay stub, a W-2, a tax return (run SLAM-GAME-ALL-1, order item 2). The
               player picks a PDF file, or types the lines. The game says what the paper shows in plain
               numbers, and where the paper and the plan do not match. A photo is not read here.
   INPUT       The profile: c.x.papers = { stub, w2, ret }, each { lines, per (a stub: pays a year),
               year, at } and only after the tap "Keep these numbers". Old saves have none of it. The
               open sheet (W.kind): papers, with W.pk (the paper), W.o (the typed lines, as pp_<id>),
               W.per (pays a year), W.res (what was read: { kind, lines, from, year }), W.msg.
   OUTPUT      Functions: ppKinds, ppLines, ppTyped, ppPicture, ppPlan, ppGaps, ppUse, ppFile,
               ppSheet. ppKeptGross (read by taxvInputs in taxview.js). Actions (ACT): papers, pppick, ppper, ppread, ppclear, ppkeep,
               ppopen, ppdrop, ppusetake,
               ppusetax. Menu: "Read my papers".
   DEPENDS ON  core/papers.js (PAPERS, PAPERS_REF: the reader and the math of the web app, made by
               tools/game_papers_build.mjs; do not write them here), core/engine.js, core/metrics.js
               (knNet, knIn), features/import.js (imPut), screens/ui.js,
               screens/dash.js, features/kit.js, features/taxview.js (the filing answer).
   RULES       The file is read on this device and is never sent anywhere. Only numbers are kept, and
               only after a tap. No number of the plan changes without its own tap, and each tap says
               what it changes. A gap between a paper and the plan gets no verdict: both numbers, and
               what can explain it. This file does no math of its own: each number on the screen is a
               field of PAPERS.stubPicture, w2Picture, returnPicture or paperGaps.
   ========================================================================= */
const PP_PER = [
  [52, "Every week"],
  [26, "Every 2 weeks"],
  [24, "Twice a month"],
  [12, "Once a month"],
];
/* The lines of a W-2 that sit in box 12. The reader finds them by their code. */
const PP_BOX12 = [
  { id: "k401", label: "Box 12, code D or E: into the plan at work" },
  { id: "roth401", label: "Box 12, code AA or BB: into a Roth plan at work" },
  { id: "hsa", label: "Box 12, code W: into an HSA" },
];
/* The three papers. first: the lines asked first. The other lines are under "More lines". */
function ppKinds() {
  const pick = (list, ids) => ids.map(id => list.find(l => l.id === id)).filter(Boolean);
  return [
    {
      k: "stub",
      n: "A pay stub",
      first: pick(PAPERS.STUB_LINES, ["gross", "net"]),
      more: pick(PAPERS.STUB_LINES, ["fedTax", "ssTax", "medTax", "stateTax", "k401", "health", "hsa"]),
      help: "One pay stub. Use the column for this pay, not the year so far.",
    },
    {
      k: "w2",
      n: "A W-2",
      first: pick(PAPERS.W2_BOXES, ["wages", "fedTax"]),
      more: pick(PAPERS.W2_BOXES, ["medWages", "stateTax", "localTax"]).concat(PP_BOX12),
      help: "The form your job sends in January. Each box has a number.",
    },
    {
      k: "return",
      n: "A tax return",
      first: pick(PAPERS.LINES, ["agi", "taxable", "totalTax"]),
      more: pick(PAPERS.LINES, ["wages", "refund", "owe", "ira", "pensions"]),
      help: "Form 1040, the first two pages.",
    },
  ];
}
function ppLines(k) {
  const K = ppKinds().find(x => x.k === k);
  return K ? K.first.concat(K.more) : [];
}
/* A typed amount: "1,250.50" is 1250.5. Empty, or not a number, is null. */
function ppNum(v) {
  const s = String(v == null ? "" : v).replace(/[$,\s]/g, "");
  return s !== "" && isFinite(+s) && +s >= 0 ? +s : null;
}
/* The typed lines of one paper, as the reader gives them: { id: number }. */
function ppTyped(k, o) {
  const lines = {};
  ppLines(k).forEach(l => {
    const v = ppNum((o || {})["pp_" + l.id]);
    if (v != null) lines[l.id] = v;
  });
  return lines;
}
/* The filing status in the web app's words, from the tax view's answer. */
function ppFiling(c) {
  const f = typeof taxvInputs === "function" ? taxvInputs(c).filing.v : "single";
  return f === "joint" ? "Married jointly" : f === "head" ? "Head of household" : "Single";
}
/* One paper in plain numbers: the picture of the web app's math. */
function ppPicture(c, res, per) {
  if (!res) return null;
  if (res.kind === "stub") return PAPERS.stubPicture(res.lines, per);
  if (res.kind === "w2") return PAPERS.w2Picture(res.lines);
  if (res.kind === "return") return PAPERS.returnPicture(res.lines, ppFiling(c), PAPERS_REF);
  return null;
}
/* The two numbers of the plan that a paper is held against: the player's own take-home pay a month, and the
   pay before taxes a year that the game works from (knNet). */
function ppPlan(c) {
  const take = typeof ownTake === "function" ? ownTake(c) : c.take || 0,
    N = knNet(c);
  return { takeHome: take, planGross: N.f > 0 ? (take / N.f) * 12 : null, grossKnown: !!N.known };
}
/* The kept papers, with the one on the screen in place of the kept one of its kind. */
function ppSet(c, res, per) {
  const P = (c.x && c.x.papers) || {},
    S = {
      ret: P.ret ? P.ret.lines : null,
      w2: P.w2 ? P.w2.lines : null,
      stub: P.stub ? P.stub.lines : null,
      perYear: P.stub ? P.stub.per : null,
    };
  if (res && res.kind === "stub") {
    S.stub = res.lines;
    S.perYear = per;
  } else if (res && res.kind === "w2") S.w2 = res.lines;
  else if (res && res.kind === "return") S.ret = res.lines;
  return S;
}
/* Where the papers and the plan do not match: paperGaps of the web app. */
function ppGaps(c, res, per) {
  return PAPERS.paperGaps(ppSet(c, res, per), ppPlan(c));
}
/* What one tap can put in the plan from a pay stub: the take-home pay a month (only when the game has one line
   of money coming in), and the share that comes off the pay before it lands. null when the stub cannot say. */
function ppUse(c, res, per) {
  if (!res || res.kind !== "stub") return null;
  const S = PAPERS.stubPicture(res.lines, per);
  return {
    take: S.netMonth != null && c.led && (c.incs || []).length === 1 ? Math.round(S.netMonth) : null,
    takeWhy:
      S.netMonth == null || (c.led && (c.incs || []).length === 1)
        ? ""
        : c.led && (c.incs || []).length > 1
          ? "many"
          : "none",
    tax: S.keptShare != null && S.keptShare < 1 ? Math.round((1 - S.keptShare) * 100) : null,
  };
}

/* ---------- words ---------- */
const ppM = v => money(Math.round(v));
const ppPct = v => Math.round(v * 100) + "%";
/* The two lines of one gap: both numbers, then what can explain it. No verdict. */
function ppGapWords(g) {
  const a = ppM(Math.abs(g.by));
  if (g.id === "takeHome")
    return [
      "Your pay stub comes to about " + ppM(g.paper) + " a month. Your plan uses " + ppM(g.plan) + ".",
      "That is " +
        a +
        " a month " +
        (g.by < 0 ? "less" : "more") +
        " than the plan uses. The rest of the plan stands on this number.",
    ];
  if (g.id === "wagesPlan")
    return [
      "Your tax papers show " +
        ppM(g.paper) +
        " in wages for the year. Your plan works from about " +
        ppM(g.plan) +
        " a year before taxes.",
      "They are " + a + " apart. A pay stub is the quick way to see which one is today's.",
    ];
  if (g.id === "stubYear")
    return [
      "This pay stub, over a full year, comes to " + ppM(g.paper) + ". Last year's wages were " + ppM(g.plan) + ".",
      "A raise, a new job or different hours can explain it.",
    ];
  return [
    "The W-2 shows " + ppM(g.paper) + " in wages and the return shows " + ppM(g.plan) + ".",
    "A second job, or a W-2 that is not here yet, can explain it.",
  ];
}

/* ---------- views ---------- */
function ppField(l) {
  const id = "pp_" + l.id;
  return `<div class="field"><label class="small" for="${id}">${esc(l.label)}</label><input type="text" inputmode="decimal" id="${id}" data-k="${id}" maxlength="12" placeholder="$" value="${esc((W.o && W.o[id]) || "")}"></div>`;
}
function ppRows(rows) {
  return `<div class="stack" style="gap:2px">${rows
    .filter(r => r[1] != null)
    .map(r => `<div class="row between small" style="gap:8px"><span>${esc(r[0])}</span><b>${r[1]}</b></div>`)
    .join("")}</div>`;
}
/* What the paper shows, as tiles and rows. */
function ppPictureView(c, res, per) {
  const P = ppPicture(c, res, per);
  if (!P) return "";
  if (res.kind === "stub")
    return (
      dkStatRow([
        dkTile("Before taxes, a month", P.grossMonth == null ? "Not yet" : ppM(P.grossMonth), {
          sub: "from this stub",
        }),
        dkTile("Lands, a month", P.netMonth == null ? "Not yet" : ppM(P.netMonth), {
          sub: P.keptShare == null ? "" : ppPct(P.keptShare) + " of the pay",
        }),
      ]) +
      ppRows([
        ["A full year at this pay", P.grossYear == null ? null : ppM(P.grossYear)],
        ["Share that goes to taxes", P.taxShare == null ? null : ppPct(P.taxShare)],
        ["Share into the plan at work", P.savedShare == null ? null : ppPct(P.savedShare)],
        ["Other things taken out, this pay", P.other == null || P.other < 0.5 ? null : ppM(P.other)],
      ])
    );
  if (res.kind === "w2")
    return (
      dkStatRow([
        dkTile("Wages for the year", P.wages == null ? "Not yet" : ppM(P.wages), { sub: "box 1" }),
        dkTile("Held for federal tax", P.withheldShare == null ? "Not yet" : ppPct(P.withheldShare), {
          sub: "of the wages",
        }),
      ]) +
      ppRows([
        ["Into the plan at work", P.saved == null ? null : ppM(P.saved)],
        ["That as a share of your pay", P.savedShare == null ? null : ppPct(P.savedShare)],
        ["Into an HSA", P.hsa == null ? null : ppM(P.hsa)],
        ["State and local tax held", P.stateTax == null ? null : ppM(P.stateTax)],
      ])
    );
  const B = P.bracket;
  return (
    dkStatRow([
      dkTile("Tax as a share of income", P.effective == null ? "Not yet" : (P.effective * 100).toFixed(1) + "%", {
        sub: "total tax / adjusted gross income",
      }),
      dkTile("Kept after federal tax", P.kept == null ? "Not yet" : ppM(P.kept), { sub: "for the year" }),
    ]) +
    ppRows([
      ["Your top bracket, on " + PAPERS_REF.year + " rules", B ? ppPct(B.rate) : null],
      ["Room before the next bracket", B && B.room != null ? ppM(B.room) + " (then " + ppPct(B.nextRate) + ")" : null],
      [
        "Refund, as money a month",
        P.refund ? ppM(P.refund.perMonth) + " a month (" + ppM(P.refund.amount) + ")" : null,
      ],
      ["Owed, as money a month", P.owe ? ppM(P.owe.perMonth) + " a month (" + ppM(P.owe.amount) + ")" : null],
      ["Taken out of IRAs and pensions", P.laterMoney == null ? null : ppM(P.laterMoney)],
    ]) +
    (B
      ? `<div class="tiny muted">The bracket uses the ${PAPERS_REF.year} federal table for ${esc(ppFiling(c).toLowerCase())}, so for an older return it is a guide. How you file comes from the tax view.</div>`
      : "")
  );
}
function ppGapsView(c, res, per) {
  const G2 = ppGaps(c, res, per),
    plan = ppPlan(c);
  if (!G2.length)
    return `<div class="tile small" data-fid="pp:nogap">Nothing here is far from your plan. Your plan uses ${ppM(plan.takeHome)} a month of take-home pay.</div>`;
  return `<div class="tile stack" style="gap:8px" role="status" data-fid="pp:gaps"><b class="small">${G2.length === 1 ? "A paper and your plan do not match in one place" : "A paper and your plan do not match in " + G2.length + " places"}</b>${G2.map(
    g => {
      const w = ppGapWords(g);
      return `<div class="stack" style="gap:2px" data-gap="${g.id}"><div class="small"><b>${esc(w[0])}</b></div><div class="tiny muted">${esc(w[1])}${g.id === "wagesPlan" && !plan.grossKnown ? " The plan's number before taxes is a Guess until you answer the tax question." : ""}</div></div>`;
    }
  ).join("")}</div>`;
}
function ppUseView(c, res, per) {
  const U = ppUse(c, res, per);
  if (!U) return "";
  return (
    (U.take != null && U.take !== c.incs[0].amt
      ? `<button class="ghost wide slim" data-a="ppusetake" data-fid="pp:usetake">Use ${ppM(U.take)} a month as my take-home pay (now ${ppM(c.incs[0].amt)})</button>`
      : U.takeWhy
        ? `<div class="tiny muted">Your game has ${U.takeWhy === "many" ? "more than one line" : "no line"} of money coming in, so this stub does not change your take-home pay. My Money has the lines.</div>`
        : "") +
    (U.tax != null && !(c.x && c.x.taxPct === U.tax)
      ? `<button class="ghost wide slim" data-a="ppusetax" data-fid="pp:usetax">Use ${U.tax}% as what comes off my pay before it lands${c.x && c.x.taxPct ? " (now " + c.x.taxPct + "%)" : ""}</button>`
      : "")
  );
}
/* A kept day in the words of the reports: "2026-12-27" is "Dec 27 2026". */
function ppDay(isoDay) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(isoDay || ""));
  return m && typeof DK_MON !== "undefined" ? DK_MON[+m[2] - 1] + " " + +m[3] + " " + m[1] : String(isoDay || "");
}
/* A year of pay before taxes from the pay stub that was kept: the top line times the pays in a year, by the web
   app's own picture. null with no kept stub. taxvInputs() of taxview.js reads it. */
function ppKeptGross(c) {
  const P = c.x && c.x.papers && c.x.papers.stub;
  if (!P || !P.per) return null;
  const S = PAPERS.stubPicture(P.lines, P.per);
  return S.grossYear > 0 ? { v: Math.round(S.grossYear), per: P.per, gross: P.lines.gross } : null;
}
/* What the tap Keep does, said before the tap. */
function ppKeepWhat(res, per) {
  if (res.kind !== "stub")
    return "Keep puts these numbers in your saved game, so this sheet can show them again and hold your next paper against them. It changes no number of your plan.";
  const S = PAPERS.stubPicture(res.lines, per);
  return (
    "Keep puts these numbers in your saved game, so this sheet can show them again." +
    (S.grossYear > 0
      ? " Your tax view then starts from this stub's pay before taxes, " +
        ppM(S.grossYear) +
        " a year, in place of asking for it. You can tap another number there."
      : "")
  );
}
/* After Keep: where the numbers went. */
function ppKeptWhere(c, res) {
  const g = res.kind === "stub" ? ppKeptGross(c) : null;
  return (
    "Kept. The numbers are in your saved game. They are listed under Kept in your game on this sheet, with Open to read them again." +
    (g
      ? " Your tax view now starts from " +
        ppM(g.v) +
        " a year before taxes (" +
        ppM(g.gross) +
        " x " +
        g.per +
        " pays)."
      : "")
  );
}
function ppKept(c) {
  const P = (c.x && c.x.papers) || {},
    names = { stub: "A pay stub", w2: "A W-2", ret: "A tax return" },
    rows = Object.keys(names).filter(k => P[k]);
  if (!rows.length) return "";
  return dkCard(
    "Kept in your game",
    `<div class="stack" style="gap:6px">${rows.map(k => `<div class="row between small" style="gap:8px;flex-wrap:wrap"><span>${names[k]}${P[k].year ? ", " + P[k].year : ""} · ${ppLines(k === "ret" ? "return" : k).filter(l => P[k].lines[l.id] != null).length} numbers, kept ${esc(ppDay(P[k].at))}</span><span class="row" style="gap:6px"><button class="ghost slim" data-a="ppopen" data-v="${k}">Open</button><button class="ghost slim" data-a="ppdrop" data-v="${k}">Remove</button></span></div>`).join("")}</div><div class="tiny muted">Numbers only. They are in your saved game, so a coach you share with can see them.</div>`
  );
}
function ppSheet() {
  const c = C(),
    w = W,
    kinds = ppKinds(),
    K = kinds.find(x => x.k === w.pk) || null,
    res = w.res,
    /* a pay stub has no result until the player says how often it is paid: no rhythm is assumed */
    per = w.per || null,
    wait = !!(res && res.kind === "stub" && !per);
  let b =
    head("Menu", "Read my papers") +
    `<div class="small muted">A pay stub, a W-2 or a tax return, in plain numbers, next to your plan. The file is read on this phone and never sent anywhere. Nothing is kept until you tap Keep.</div>`;
  if (res) {
    const RK = kinds.find(x => x.k === res.kind),
      /* the count is of the lines the list under it shows */
      n = ppLines(res.kind).filter(l => res.lines[l.id] != null).length;
    b +=
      `<div class="tile small" data-fid="pp:read"><b>${esc(RK.n)}${res.year ? ", " + res.year : ""}</b>: ${n} ${n === 1 ? "number" : "numbers"} ${res.from === "file" ? "read from the file" : res.from === "kept" ? "kept in your game" : "typed"}.${res.from === "file" ? " Check them against the paper: a reader can miss a line." : ""}</div>` +
      (res.kind === "stub"
        ? `<div class="stack" style="gap:4px" data-fid="pp:per"><b class="small">${wait ? "First: how often are you paid?" : "How often you are paid"}</b><div class="chips">${PP_PER.map(p => `<button class="chip sm ${per === p[0] ? "on" : ""}" data-a="ppper" data-v="${p[0]}" aria-pressed="${per === p[0]}">${p[1]}</button>`).join("")}</div>${wait ? `<div class="tiny muted">The stub does not say it in a way the game can read, and the same stub is a different month at each one. The pay dates on the stub show it: two a month, or one every 14 days.</div>` : ""}</div>`
        : "") +
      (wait
        ? ""
        : dkCard("What it shows", ppPictureView(c, res, per)) +
          dkCard("Next to your plan", ppGapsView(c, res, per) + ppUseView(c, res, per))) +
      `<details class="math"><summary>The lines that were read</summary><div class="stack" style="gap:2px;padding:8px 10px">${ppLines(
        res.kind
      )
        .filter(l => res.lines[l.id] != null)
        .map(
          l =>
            `<div class="row between small" style="gap:8px"><span>${esc(l.label)}</span><b>${money(res.lines[l.id])}</b></div>`
        )
        .join("")}</div></details>` +
      (wait || w.kept ? "" : `<div class="tiny muted" data-fid="pp:keepwhat">${esc(ppKeepWhat(res, per))}</div>`) +
      `<div class="row wrap" style="gap:8px">${wait ? "" : `<button class="primary slim" data-a="ppkeep">${w.kept ? "Kept ✓" : "Keep these numbers"}</button>`}<button class="ghost slim" data-a="ppclear">Read another paper</button></div>` +
      (w.kept
        ? `<div class="tile stack small" style="gap:6px" role="status" data-fid="pp:keptnote"><div>${esc(ppKeptWhere(c, res))}</div>${res.kind === "stub" ? `<div class="row"><button class="ghost slim" data-a="taxv">Open Your tax view</button></div>` : ""}</div>`
        : "") +
      (w.msg ? `<div class="small" role="status" data-fid="pp:msg">${esc(w.msg)}</div>` : "") +
      mathBox([
        "A month = one pay x the pays in a year / 12",
        "Share to taxes = (federal + Social Security + Medicare + state) / pay before taxes",
        "Tax as a share of income = total tax / adjusted gross income",
        "A gap shows when a paper and the plan are more than 5% apart for take-home pay, 10% for a year of wages, 1% for two papers.",
      ]);
  } else {
    b += `<div class="stack" style="gap:4px"><b class="small">Which paper</b><div class="chips">${kinds.map(x => `<button class="chip ${w.pk === x.k ? "on" : ""}" data-a="pppick" data-v="${x.k}" aria-pressed="${w.pk === x.k}">${x.n}</button>`).join("")}</div></div>`;
    if (K)
      b +=
        `<div class="tiny muted">${esc(K.help)}</div>` +
        dkCard(
          "From a PDF file",
          `<label class="filebtn">Choose a PDF file<input type="file" accept="application/pdf,.pdf" data-paper="1"></label><div class="tiny muted">A PDF from your payroll site or your tax software. A photo or a scan has no text to read: type the lines below.</div>${w.busy ? `<div class="small" role="status">Reading the file.</div>` : ""}`
        ) +
        dkCard(
          "Or type the lines",
          K.first.map(ppField).join("") +
            `<details class="math"${K.more.some(l => W.o && W.o["pp_" + l.id]) ? " open" : ""}><summary>More lines, when you have them</summary><div class="stack" style="gap:6px;padding:8px 10px">${K.more.map(ppField).join("")}</div></details>` +
            `<button class="primary wide" data-a="ppread">Show what it says</button>`
        );
    if (w.msg) b += `<div class="small" role="status" data-fid="pp:msg">${esc(w.msg)}</div>`;
    b += ppKept(c);
  }
  return b;
}
/* A PDF file from the file button: the text is read on the device (PAPERS.pdfPages), then the reader finds which
   paper it is. buffer: the bytes of the file. Returns a promise, for the test of the page. */
function ppFile(buffer) {
  if (!W || W.kind !== "papers") return Promise.resolve(null);
  W.busy = true;
  W.msg = "";
  drawSheet();
  return PAPERS.pdfPages(buffer)
    .then(pages => {
      const r = PAPERS.readPaper(pages);
      if (!W || W.kind !== "papers") return null;
      W.busy = false;
      if (r.kind === "state")
        W.msg = "This reads as a state return. The game reads a federal return (Form 1040), a W-2 and a pay stub.";
      else if (!r.kind || !r.found)
        W.msg =
          "No lines were found in this file. A photo or a scan has no text to read. You can type the lines below.";
      else {
        W.res = { kind: r.kind, lines: r.lines, from: "file", year: r.year || null };
        W.pk = r.kind;
        W.kept = false;
      }
      drawSheet();
      return r;
    })
    .catch(e => {
      report(e, "papers.js: ppFile");
      if (W && W.kind === "papers") {
        W.busy = false;
        W.msg = "This file could not be opened here. You can type the lines below.";
        drawSheet();
      }
      return null;
    });
}
kitTerms({
  ppagi: [
    "Adjusted gross income",
    "Your income for the year after a few subtractions, before the standard deduction. On Form 1040 it is the line that says adjusted gross income.",
  ],
});
Object.assign(ACT, {
  papers: () => {
    W = { kind: "papers", o: {}, pk: null, per: null, res: null, msg: "" };
    sheet(ppSheet);
  },
  pppick: t => {
    W.pk = t.dataset.v;
    W.msg = "";
    drawSheet();
  },
  ppper: t => {
    W.per = +t.dataset.v;
    W.kept = false;
    drawSheet();
  },
  ppread: () => {
    const lines = ppTyped(W.pk, W.o),
      /* a box with something typed that is not an amount: said by name, and nothing of it is kept */
      notNum = ppLines(W.pk || "").filter(
        l => String((W.o || {})["pp_" + l.id] || "").trim() !== "" && lines[l.id] == null
      ),
      need = W.pk === "stub" ? ["gross", "net"] : W.pk === "w2" ? ["wages"] : ["agi", "totalTax"],
      miss = need.filter(k => lines[k] == null);
    W.msg = !W.pk
      ? "Tap which paper it is first."
      : notNum.length
        ? "What is typed for " +
          notNum[0].label.toLowerCase() +
          " is not an amount of money. Type digits only, like 52000. It is not kept."
        : miss.length
          ? "Type " +
            miss
              .map(k =>
                ppLines(W.pk)
                  .find(l => l.id === k)
                  .label.toLowerCase()
              )
              .join(" and ") +
            " first."
          : W.pk === "stub" && lines.net > lines.gross
            ? "Net pay is more than gross pay. Check the two numbers."
            : "";
    if (W.msg) return drawSheet();
    W.res = { kind: W.pk, lines, from: "typed", year: null };
    W.kept = false;
    drawSheet();
  },
  ppclear: () => {
    W = { kind: "papers", o: {}, pk: null, per: null, res: null, msg: "" };
    drawSheet();
  },
  /* a kept paper, opened again: its numbers, with the rhythm it was kept with */
  ppopen: t => {
    const c = C(),
      k = t.dataset.v,
      P = c.x && c.x.papers && c.x.papers[k];
    if (!P) return;
    W = {
      kind: "papers",
      o: {},
      pk: null,
      per: P.per || null,
      res: { kind: k === "ret" ? "return" : k, lines: P.lines, from: "kept", year: P.year },
      kept: true,
      msg: "",
    };
    drawSheet();
  },
  ppkeep: () => {
    const c = C(),
      r = W.res;
    if (!r || (r.kind === "stub" && !W.per)) return;
    c.x = c.x || {};
    c.x.papers = c.x.papers || {};
    c.x.papers[r.kind === "return" ? "ret" : r.kind] = {
      lines: r.lines,
      per: r.kind === "stub" ? W.per : null,
      year: r.year,
      at: todayISO(),
    };
    W.kept = true;
    save();
    drawSheet();
  },
  ppdrop: t => {
    const c = C();
    if (c.x && c.x.papers) delete c.x.papers[t.dataset.v];
    save();
    drawSheet();
  },
  ppusetake: () => {
    const c = C(),
      U = ppUse(c, W.res, W.per);
    if (!U || U.take == null) return;
    const pr = D.realm,
      was = c.incs[0].amt;
    if (!imPut(c, "_inc", U.take)) return;
    c.incs[0].cf = 3;
    afterMoney(c, pr, false);
    save();
    render();
    W.msg =
      "Recalculating. Your take-home pay went from " +
      ppM(was) +
      " to " +
      ppM(U.take) +
      " a month. My Money has the line, to change it back.";
    drawSheet();
  },
  ppusetax: () => {
    const c = C(),
      U = ppUse(c, W.res, W.per);
    if (!U || U.tax == null) return;
    c.x = c.x || {};
    c.x.taxPct = U.tax; /* the same change as the tax question of Key numbers (ACT.knans) */
    knIn(c).taxcf = 3;
    save();
    render();
    W.msg =
      "Recalculating. Your game now uses " +
      U.tax +
      "% as what comes off your pay before it lands. Key numbers has the question, to change it.";
    drawSheet();
  },
});
if (typeof document !== "undefined" && document.addEventListener)
  document.addEventListener("change", e => {
    const el = e.target;
    if (!el || !el.dataset || !el.dataset.paper || !el.files || !el.files[0]) return;
    const fr = new FileReader();
    fr.onload = () => ppFile(fr.result);
    fr.readAsArrayBuffer(el.files[0]);
  });
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.papers = "w2 w-2 paystub pay stub paycheck upload pdf 1040 tax return";
kitMenu("Read my papers", "papers", "A pay stub, a W-2 or a tax return, next to your plan", "import2");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("papers") < 0) grp[3].push("papers");
}
