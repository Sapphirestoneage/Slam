/* ============================================================================
   SLAM the Game: features/firedash.js
   PURPOSE     Three screens that came from the web app (run SLAM-GAME-ALL-1, order item 2): the FIRE
               dashboard (one row for each year to the last year of the plan), the session summary (the top
               takeaways of this sitting and the next steps, as a draft to copy), and the plan report (one
               page to print: where you stand, what moved, the next steps, the top gaps, the years ahead,
               what it rests on).
   INPUT       The game: C() (the person on screen) and derive(). The open sheet (W.kind): firedash, with
               W.tab (fire, recap, report). The numbers of the start of this visit (c.x.wb.b, back.js). The
               taps of the player (the actions in OUTPUT).
   OUTPUT      Functions: fxInput, fxRead, fxRecap, fxSheet, fxBook (the rows of the spreadsheet of the
               plan). Actions (ACT): firedash, fxtab, fxcopy. Menu: "FIRE dashboard and reports".
   DEPENDS ON  core/report.js, core/engine.js, core/firesheet.js (fireSheetRows, sessionRecap, recapText: the
               math of the web app; do not write it here), screens/ui.js, screens/dash.js, features/kit.js,
               features/plan.js (summaryGaps, summaryGuesses), features/cbreveal.js (cbTopMoves),
               features/book.js (BOOK_PARTS).
   RULES       This file does no math of its own: it hands numbers to core/firesheet.js and shows what comes
               back. The rows are the plain spreadsheet way (no income tax, one balance, one return a year).
               The game's own FI number and age (derive) are shown beside them, with the reason they differ.
               No verdict on a number: the screens say what the rows show.
   ========================================================================= */
/* The numbers of one person, in the shape that fireSheetRows takes. All a year, in today's dollars. */
function fxInput(c, d) {
  d = d || derive(c);
  return {
    year: +todayISO().slice(0, 4),
    age: c.age,
    stopAge: Math.max(c.age, c.ret || c.age),
    lastAge: Math.max(c.age + 1, c.death || 90),
    income: Math.max(0, (c.take || 0) * 12),
    spending: Math.max(0, (c.spend || 0) * 12),
    spendingAfter: d.fiSpend,
    invested: Math.max(0, c.inv || 0),
    contributions: [d.save],
    realReturn: R,
    safeRate: SWR,
    other: 0,
    kind: "steady",
  };
}
/* What the dashboard shows. Each value is read from the rows; nothing is worked out here.
   { x, rows, fi, today (the share of the FI number that is invested today), cross (the first row at or over
   the FI number, or null), stop (the row before work stops: the balance on the day work stops), dry (the first
   row after work with no money left, or null), own: the game's own FI number and age }. */
function fxRead(c) {
  const d = derive(c),
    x = fxInput(c, d),
    rows = fireSheetRows(x),
    fi = rows.length ? rows[0].fiNumber : null,
    iStop = rows.findIndex(r => r.age >= x.stopAge);
  return {
    x,
    rows,
    fi,
    today: fi > 0 ? x.invested / fi : null,
    cross: rows.find(r => r.pctToFi != null && r.pctToFi >= 1) || null,
    stop: iStop > 0 ? rows[iStop - 1] : null,
    dry: rows.find(r => r.age >= x.stopAge && r.balance <= 0.5) || null,
    own: { fi: d.fi, age: d.etaAge },
  };
}
/* The session summary: what the numbers were at the start of this visit, what they are now, and the next steps.
   { recap (sessionRecap of core/firesheet.js), text (recapText), first (no earlier numbers), moved (how many
   lines say that a number moved) } */
function fxRecap(c, today) {
  today = today || todayISO();
  const d = derive(c),
    wb = c.x && c.x.wb,
    b = wb && wb.b && wb.b.nw != null ? wb.b : null,
    before = b ? { netWorth: b.nw, debtTotal: b.debt } : null,
    now = {
      netWorth: Math.round(d.nw || 0),
      debtTotal: Math.round(c.debt || 0),
      surplus: (c.take || 0) - (c.spend || 0),
      savingsRate: d.rate,
      monthsToFi: d.yrs == null ? null : Math.round(d.yrs * 12),
    };
  let moves = [];
  try {
    if (typeof cbTopMoves === "function") moves = cbTopMoves(c).map(m => m.name);
  } catch (e) {
    report(e, "firedash.js: fxRecap");
  }
  const todo = ((c.x && c.x.plan) || []).filter(t => t && t.t && t.st !== "done" && t.st !== "na").map(t => t.t),
    recap = sessionRecap(
      { before, now, changes: [], moves, todo },
      { at: today.slice(0, 7), beforeAt: b && b.d ? String(b.d).slice(0, 7) : null, fiOk: true }
    );
  /* a line that a first visit would not say is a line about a number that moved */
  const plain = recapNumbers(null, now, { at: today.slice(0, 7), fiOk: true }).map(t => t.text);
  return {
    recap,
    first: !b,
    moved: recap.takeaways.filter(t => plain.indexOf(t.text) < 0).length,
    text: recapText(recap, { title: c.name + ": summary of " + nice(today) }),
  };
}
/* The spreadsheet of the plan: the first year of the FIRE sheet, each number with its formula. */
function fxBook(c) {
  const F = fxRead(c),
    r = F.rows[0];
  if (!r || !(F.fi > 0)) return null;
  return {
    title: "FIRE dashboard",
    rows: [
      { id: "fx_need", label: "Spending a year after work", v: F.x.spendingAfter },
      { id: "fx_rate", label: "Share taken a year", v: F.x.safeRate },
      { id: "fx_fi", label: "FI number, the plain way", v: F.fi, f: "={fx_need}/{fx_rate}" },
      { id: "fx_inv", label: "Invested today", v: F.x.invested },
      { id: "fx_today", label: "Share of the FI number today", v: F.today, f: "={fx_inv}/{fx_fi}" },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && Array.isArray(BOOK_PARTS) && BOOK_PARTS.indexOf(fxBook) < 0)
  BOOK_PARTS.push(fxBook);

/* ---------- views ---------- */
const FX_TABS = [
  ["fire", "FIRE dashboard"],
  ["recap", "Session summary"],
  ["report", "Plan report"],
];
/* A rate as words: 0.07 is "7%". */
const fxRate = v => Math.round(v * 1000) / 10 + "%";
const fxPct = v => (v == null ? "Not yet" : Math.round(v * 100) + "%");
function fxTiles(F) {
  return dkStatRow([
    dkTile("FI number", F.fi > 0 ? money(Math.round(F.fi)) : "Not yet", {
      sub: "a year of spending after work, times " + Math.round(1 / SWR),
    }),
    dkTile("Invested today", fxPct(F.today), { sub: "of that number" }),
    dkTile("Reaches it", F.today >= 1 ? "Now" : F.cross ? "Age " + F.cross.age : "Not yet", {
      sub: F.today >= 1 ? "already there" : F.cross ? "in " + F.cross.year : "not on these rows",
    }),
    dkTile("When work stops", F.stop ? money(Math.round(F.stop.balance)) : money(Math.round(F.x.invested)), {
      sub: "invested at " + F.x.stopAge,
    }),
  ]);
}
/* The rows as a table. every: 1 for each year, 5 for each fifth year (the stop year and the last year always show). */
function fxTable(F, every) {
  const R2 = F.rows.filter(
    (r, i) =>
      every === 1 || i === 0 || i === F.rows.length - 1 || r.age === F.x.stopAge || (r.age - F.x.age) % every === 0
  );
  return `<div style="overflow-x:auto"><table class="fxtable small" style="width:100%;border-collapse:collapse"><thead><tr><th scope="col" style="text-align:left;padding:4px 6px">Age</th><th scope="col" style="text-align:left;padding:4px 6px">Stage</th><th scope="col" style="text-align:right;padding:4px 6px">In or out</th><th scope="col" style="text-align:right;padding:4px 6px">Invested</th><th scope="col" style="text-align:right;padding:4px 6px">Of FI</th></tr></thead><tbody>${R2.map(
    r =>
      `<tr style="border-top:1px solid var(--line)"><td style="padding:4px 6px">${r.age}</td><td style="padding:4px 6px">${esc(r.stage)}</td><td style="text-align:right;padding:4px 6px">${r.withdrawal > 0 ? "-" + money(Math.round(r.withdrawal)) : "+" + money(Math.round(r.savings))}</td><td style="text-align:right;padding:4px 6px">${money(Math.round(r.balance))}</td><td style="text-align:right;padding:4px 6px">${r.pctToFi == null ? "" : Math.round(r.pctToFi * 100) + "%"}</td></tr>`
  ).join("")}</tbody></table></div>`;
}
/* Why the game's own FI number and this table can differ, in one tile. */
function fxOwn(F) {
  const same = F.fi > 0 && Math.abs(F.own.fi - F.fi) < 1;
  return `<div class="tile small" data-fid="fx:own"><b>The game's own plan:</b> FI number ${money(Math.round(F.own.fi))}${F.own.age != null ? ", reached at about age " + Math.round(F.own.age) : ""}. ${same ? "The same number as this table." : "It counts what this table leaves out: Social Security when you count it, a cost that ends, a home with family."} The table is the plain spreadsheet way, so you can check each row by hand.</div>`;
}
function fxMath(F) {
  return mathBox([
    "FI number = spending a year after work / the share taken a year = " +
      money(Math.round(F.x.spendingAfter)) +
      " / " +
      fxRate(SWR),
    "A working year: invested x (1 + " + fxRate(R) + ") + what you save that year (added a twelfth each month)",
    "A year after work: what you need comes out at the start of the year, then the rest grows " + fxRate(R),
    "All in today's dollars: " + fxRate(R) + " is the return after inflation that the whole game uses",
    "No income tax, one balance, no Social Security in these rows",
  ]);
}
function fxFire(c) {
  const F = fxRead(c);
  if (!(F.fi > 0))
    return `<div class="tile small">The dashboard needs your spending. Add it in My Money, and each year shows here.</div>`;
  return (
    fxTiles(F) +
    `<div class="card stack" style="gap:6px"><h3>Invested, year by year</h3>${dkArea(
      F.rows.map(r => r.balance),
      { label: "Invested money by age", faint: F.rows.map(() => F.fi), dots: true }
    )}<div class="row between tiny muted"><span>Age ${F.x.age}</span><span>The dotted line is the FI number</span><span>Age ${F.x.lastAge}</span></div><div class="small" data-fid="fx:line">${
      F.dry
        ? "On these rows the invested money lasts to age " +
          F.dry.age +
          ". A later stop age, more saved or lower spending moves that age."
        : "On these rows the invested money lasts past age " + F.x.lastAge + "."
    }</div></div>` +
    fxOwn(F) +
    `<details class="math"><summary>Each year, as a table (${F.rows.length} rows)</summary><div class="inner">${fxTable(F, 1)}</div></details>` +
    fxMath(F) +
    `<div class="tiny muted">These rows use your pay, spending and investments as the game has them now. A number that is still a Guess makes each row a Guess.</div>`
  );
}
function fxRecapView(c, w) {
  const S = fxRecap(c),
    T = S.recap.takeaways,
    N = S.recap.steps;
  return (
    `<div class="small muted" data-fid="fx:rhow">${S.moved ? "What moved since the start of this visit, and your next steps. A draft: copy it, then change any word." : "Your numbers as they are today, and your next steps. When a number moves, this page says by how much."}</div>` +
    `<div class="card stack" style="gap:6px"><h3>${T.length === 1 ? "Top takeaway" : "Top takeaways"}</h3>${T.length ? `<ol class="small" style="margin:0;padding-left:20px">${T.map(t => `<li>${esc(t.text)}</li>`).join("")}</ol>` : `<div class="small">No number moved since the start of this visit.</div>`}</div>` +
    `<div class="card stack" style="gap:6px"><h3>${N.length === 1 ? "Your next step" : "Your next steps"}</h3>${N.length ? `<ol class="small" style="margin:0;padding-left:20px">${N.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : `<div class="small">No step is waiting. Next Steps has the moves you can add.</div><button class="ghost slim" data-a="go" data-v="plan" style="align-self:flex-start;min-height:44px">Open Next Steps</button>`}</div>` +
    `<button class="primary wide slim" data-a="fxcopy">${w.copied ? "Copied ✓" : "Copy the summary"}</button>`
  );
}
function fxReport(c) {
  const F = fxRead(c),
    d = derive(c),
    S = fxRecap(c);
  let gaps = [],
    guesses = 0;
  try {
    if (typeof summaryGaps === "function") gaps = summaryGaps(c).slice(0, 5);
    if (typeof summaryGuesses === "function") guesses = summaryGuesses(c).length;
  } catch (e) {
    report(e, "firedash.js: fxReport");
  }
  return (
    `<div class="summarypage stack" style="gap:10px" data-fid="fx:report"><div class="card stack" style="gap:4px"><h2 style="margin:0">Plan report: ${esc(c.name)}</h2><div class="tiny muted">${esc(nice(todayISO()))} ${todayISO().slice(0, 4)}. ${typeof TRUST_LINE !== "undefined" ? esc(TRUST_LINE) : ""}</div></div>` +
    `<div class="card stack" style="gap:6px"><h3>Where you stand</h3>${dkStatRow([
      dkTile("Net worth", money(Math.round(d.nw)), { sub: "own minus owe" }),
      dkTile("Savings rate", Math.round(d.rate * 100) + "%", { sub: "of take-home pay" }),
      dkTile("FI number", money(Math.round(d.fi)), { sub: "the game's own" }),
      dkTile("FI age", d.etaAge == null ? "Not yet" : "About " + Math.round(d.etaAge), { sub: "at this pace" }),
    ])}</div>` +
    `<div class="card stack" style="gap:6px"><h3>${S.moved ? "What moved" : "Your numbers today"}</h3>${S.recap.takeaways.length ? `<ol class="small" style="margin:0;padding-left:20px">${S.recap.takeaways.map(t => `<li>${esc(t.text)}</li>`).join("")}</ol>` : `<div class="small">No number moved since the start of this visit.</div>`}</div>` +
    `<div class="card stack" style="gap:6px"><h3>Next steps</h3>${S.recap.steps.length ? `<ol class="small" style="margin:0;padding-left:20px">${S.recap.steps.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : `<div class="small">No step is waiting.</div>`}</div>` +
    (gaps.length
      ? `<div class="card stack" style="gap:6px"><h3>Top gaps</h3>${gaps.map((g, i) => `<div class="small">${i + 1}. <b>${esc(g.n)}</b> <span class="muted">(${esc(g.area)}${g.impact ? ", " + esc(g.impact) : ""})</span></div>`).join("")}</div>`
      : "") +
    (F.fi > 0
      ? `<div class="card stack" style="gap:6px"><h3>The years ahead</h3>${fxTable(F, 5)}<div class="tiny muted">Each fifth year, the year work stops and the last year. The plain spreadsheet way: no income tax, one balance, ${fxRate(R)} a year after inflation.</div></div>`
      : "") +
    `<div class="card stack" style="gap:4px"><h3>What this rests on</h3><div class="small">Stop work at ${F.x.stopAge}. The plan runs to ${F.x.lastAge}. ${fxRate(R)} a year after inflation. ${fxRate(SWR)} taken a year after work.</div><div class="small">${guesses ? guesses + (guesses === 1 ? " number is" : " numbers are") + " still a Guess. The report gets closer as you make them real." : "Each number the report uses is Close or Exact."}</div></div></div>` +
    `<button class="primary wide slim" data-a="summaryprint">Print or save as a PDF</button>`
  );
}
function fxSheet() {
  const w = W || {},
    c = C(),
    tab = w.tab || "fire";
  return (
    head("Plan", "FIRE dashboard and reports") +
    `<div class="seg" role="tablist">${FX_TABS.map(t => `<button class="${tab === t[0] ? "on" : ""}" data-a="fxtab" data-v="${t[0]}" role="tab" aria-selected="${tab === t[0]}">${t[1]}</button>`).join("")}</div>` +
    (tab === "recap" ? fxRecapView(c, w) : tab === "report" ? fxReport(c) : fxFire(c))
  );
}
kitScreen(
  "firedash",
  "FIRE dashboard and reports",
  "Each year from today to the last year of your plan, a summary of this sitting to copy, and one page to print.",
  "The rows are the plain spreadsheet way. The game's own FI number is shown beside them."
);
Object.assign(ACT, {
  firedash: t => {
    const v = t && t.dataset ? t.dataset.v : "";
    W = { kind: "firedash", tab: FX_TABS.some(x => x[0] === v) ? v : "fire" };
    sheet(fxSheet);
  },
  fxtab: t => {
    W.tab = t.dataset.v;
    W.copied = false;
    drawSheet();
  },
  fxcopy: () => {
    try {
      const p = navigator.clipboard.writeText(fxRecap(C()).text);
      if (p && p.catch) p.catch(e => report(e, "firedash.js: fxcopy (2)"));
    } catch (e) {
      report(e, "firedash.js: fxcopy");
    }
    W.copied = true;
    drawSheet();
  },
});
kitMenu(
  "FIRE dashboard and reports",
  "firedash",
  "Each year to the end of the plan, a summary to copy, a report to print",
  "summary"
);
if (typeof MENU_GROUPS !== "undefined") {
  const g = MENU_GROUPS.find(x => x[0] === "plans");
  if (g && g[3].indexOf("firedash") < 0) g[3].push("firedash");
}
