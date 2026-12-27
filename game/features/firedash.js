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
   OUTPUT      Functions: fxInput, fxRead, fxLeftOut and fxPlainNote (what the plain number leaves
               out), fxWhy (why the two FI ages differ), fxOpenMark (the numbers when the
               game was opened today, on this device), fxRecap, fxSheet, fxBook (the rows of the spreadsheet of
               the plan). Actions (ACT): firedash, fxtab, fxcopy. Menu: "FIRE dashboard and reports".
   DEPENDS ON  core/report.js, core/engine.js, core/firesheet.js (fireSheetRows, sessionRecap, recapText: the
               math of the web app; do not write it here), screens/ui.js, screens/dash.js, features/kit.js,
               core/engine-life.js (passives, payEnds), features/plan.js (summaryGaps, summaryGuesses), features/cbreveal.js (cbTopMoves),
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
    iStop = rows.findIndex(r => r.age >= x.stopAge),
    O = workOptional(c); /* the one date of every screen (engine-life.js) */
  return {
    x,
    rows,
    fi,
    today: fi > 0 ? x.invested / fi : null,
    cross: rows.find(r => r.pctToFi != null && r.pctToFi >= 1) || null,
    /* the one age of the plain number: the age of What it is (couldbe.js), which keeps work going until it is there.
       A row of the table is the END of its year, and the rows stop work at x.stopAge, so a row cannot name it */
    plainAge: typeof cbNumbers === "function" ? cbNumbers(c, d).is.age : null,
    stop: iStop > 0 ? rows[iStop - 1] : null,
    dry: rows.find(r => r.age >= x.stopAge && r.balance <= 0.5) || null,
    own: { fi: d.fi, age: O.age, at: O.at, fiAt: O.need },
  };
}
/* What the plain number (spending times 25) leaves out for this player, and the one line that says so. Each screen that
   shows the plain number shows this line right next to it: the retirement number of the plan is one number. */
function fxLeftOut(c) {
  const p = passives(c);
  return []
    .concat(p.now > 0 ? ["the retirement income you already get"] : [])
    .concat(p.ss > 0 ? ["Social Security"] : [])
    .concat(p.pen ? ["your pension"] : [])
    .concat(payEnds(c).some(e => e.yrs < Infinity) ? ["payments that end"] : []);
}
function fxPlainNote(c, d) {
  const L = fxLeftOut(c),
    fi = Math.round((d || derive(c)).fi);
  if (!L.length || !(c.spend > 0)) return "";
  const list = L.length === 1 ? L[0] : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
  return `This is spending times ${Math.round(1 / SWR)}. It leaves out ${list}. With ${L.length === 1 ? "that" : "those"} counted, your retirement number is ${money(fi)}.`;
}
/* The plain way has an age and the game's own plan has none: the real reason, in words. The plan pays the costly debt
   and fills the emergency fund before it invests; the plain way invests every dollar from today. When the costly debt
   does not end in the plan run, that is the reason. "" when both have an age, or neither has.
   plainAge: the age of the plain number (cbNumbers in couldbe.js). */
function fxNoAge(c, d, plainAge) {
  if (plainAge == null || workOptional(c).mo != null) return "";
  d = d || derive(c);
  const owe = hiDebt(c),
    stuck = owe > 0 && goalSim(c).debtAt == null,
    first = []
      .concat(owe > 0 ? ["pays your costly debt (" + money(Math.round(owe)) + ")"] : [])
      .concat(
        (d.cash || 0) < d.target * c.spend
          ? ["fills your emergency fund (" + knN1(d.target) + " months of spending)"]
          : []
      );
  return (
    `The age ${plainAge} is for the plain number, with every dollar you save invested from today. Your own plan has no age yet. ` +
    (stuck
      ? `It pays your costly debt (${money(Math.round(owe))}) first, and today's payment with all the money left does not end it, so nothing is invested.`
      : first.length
        ? `It ${first.join(" and ")} before it invests, and what is left after that does not reach your number in the years the plan runs.`
        : "What you save each month does not reach your number in the years the plan runs.")
  );
}
/* Why the game's own FI age and the plain rows differ, as facts read from the engine (nothing is worked out here).
   { age (the game's own FI age, rounded), need (the FI number the game uses at that age), row (the plain row of that
   age), counts: the things the game's plan counts and the plain rows leave out, in words }. null when the game has
   no FI age. */
function fxWhy(c, F) {
  if (F.own.age == null || !(F.fi > 0)) return null;
  const age = F.own.at,
    p = passives(c),
    ends = payEnds(c).filter(e => e.yrs > 0 && e.yrs < Infinity),
    counts = [];
  if (p.ss > 0) counts.push("Social Security from 67 (about " + money(Math.round(p.ss)) + " a month)");
  if (p.pen) counts.push("a pension from " + p.pen.age + " (" + money(Math.round(p.pen.amt)) + " a month)");
  if (p.now > 0) counts.push("retirement income that already comes in (" + money(Math.round(p.now)) + " a month)");
  ends.forEach(e =>
    counts.push("a cost that ends (" + money(Math.round(e.amt)) + " a month, " + knN1(e.yrs) + " more years)")
  );
  return { age, need: F.own.fiAt, row: F.rows.find(r => r.age === age) || null, counts };
}
/* The numbers of a person when the game was opened today, kept on this device (not in the plan). The session
   summary measures from them. One mark for each person and day. */
const FX_OPEN_KEY = "slam_fx_open";
let FX_OPEN = null;
function fxNow(c, d) {
  d = d || derive(c);
  return {
    netWorth: Math.round(d.nw || 0),
    debtTotal: Math.round(c.debt || 0),
    surplus: (c.take || 0) - (c.spend || 0),
    savingsRate: d.rate,
    monthsToFi: !(d.fi > 0) ? null : (m => (m == null ? null : Math.round(m)))(freeAt(c)),
  };
}
function fxOpenMark(c, today) {
  today = today || todayISO();
  try {
    if (!FX_OPEN) {
      const t = typeof localStorage !== "undefined" && localStorage.getItem ? localStorage.getItem(FX_OPEN_KEY) : null,
        o = t ? JSON.parse(t) : null;
      FX_OPEN = o && o.d === today && o.m ? o : { d: today, m: {} };
    }
    if (FX_OPEN.d !== today) FX_OPEN = { d: today, m: {} };
    const k = String(c.name || "");
    if (!FX_OPEN.m[k]) {
      FX_OPEN.m[k] = fxNow(c);
      if (typeof localStorage !== "undefined" && localStorage.setItem)
        localStorage.setItem(FX_OPEN_KEY, JSON.stringify(FX_OPEN));
    }
    return FX_OPEN.m[k];
  } catch (e) {
    report(e, "firedash.js: fxOpenMark");
    return null;
  }
}
/* The game's own words for the web app's lines: the game measures from when it was opened today. */
const fxWords = t => String(t).replace("since the last session", "since you opened the game today");
/* The session summary: what the numbers were at the start of this visit, what they are now, and the next steps.
   { recap (sessionRecap of core/firesheet.js), text (recapText), first (no earlier numbers), moved (how many
   lines say that a number moved) } */
function fxRecap(c, today) {
  today = today || todayISO();
  const d = derive(c),
    wb = c.x && c.x.wb,
    b = wb && wb.b && wb.b.nw != null ? wb.b : null,
    mark = fxOpenMark(c, today),
    now = fxNow(c, d),
    /* the start of this visit (back.js) has net worth and debt; the mark of this file has the rest */
    before = mark || b ? Object.assign({}, mark || {}, b ? { netWorth: b.nw, debtTotal: b.debt } : {}) : null,
    opt = { at: today.slice(0, 7), beforeAt: today.slice(0, 7), fiOk: true };
  let moves = [];
  try {
    if (typeof cbTopMoves === "function") moves = cbTopMoves(c).map(m => m.name);
  } catch (e) {
    report(e, "firedash.js: fxRecap");
  }
  const todo = ((c.x && c.x.plan) || []).filter(t => t && t.t && t.st !== "done" && t.st !== "na").map(t => t.t),
    /* the lines of a number that moved; with none, each number is said as it is today */
    moved = before ? recapNumbers(before, now, opt).length : 0,
    recap = sessionRecap({ before: moved ? before : null, now, changes: [], moves, todo }, opt);
  recap.takeaways.forEach(t => (t.text = fxWords(t.text)));
  return {
    recap,
    first: !moved,
    moved,
    needs: !(c.spend > 0) || !(c.take > 0),
    text: recapText(recap, { title: c.name + ": summary of " + nice(today) }).replace(
      "Coach, not a licensed financial advisor.",
      typeof TRUST_LINE !== "undefined" ? TRUST_LINE : "Coaching and education, not investment advice."
    ),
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
/* The first thing on the sheet and on the report: the game's own FI age and FI number. */
function fxOwnTiles(F) {
  return dkStatRow([
    dkTile("FI age", F.own.at == null ? "Not yet" : "About " + F.own.at, {
      sub: "the game's own plan, at this pace",
    }),
    dkTile("FI number", money(Math.round(F.own.fi)), { sub: "the game's own, to stop work today" }),
  ]);
}
/* The plain rows: the heading the owner gave them, and their four numbers. */
const FX_PLAIN = "The plain spreadsheet way (no raises, no life changes)";
function fxTiles(F) {
  return dkStatRow([
    dkTile("FI number, the plain way", F.fi > 0 ? money(Math.round(F.fi)) : "Not yet", {
      sub: "a year of spending after work, times " + Math.round(1 / SWR),
    }),
    dkTile("Invested today", fxPct(F.today), { sub: "of that number" }),
    dkTile("Reaches it", F.today >= 1 ? "Now" : F.plainAge != null ? "Age " + F.plainAge : "Not yet", {
      sub: F.today >= 1 ? "already there" : F.plainAge != null ? "if you work and save until then" : "at today's pace",
    }),
    dkTile("When work stops", F.stop ? money(Math.round(F.stop.balance)) : money(Math.round(F.x.invested)), {
      sub: "invested at the start of age " + F.x.stopAge,
    }),
  ]);
}
/* The age of the plain number next to the age the rows stop work. */
function fxPlainAgeWords(F) {
  return F.today >= 1
    ? "It is there today."
    : F.plainAge == null
      ? "At today's pace it is not reached."
      : `Working and saving at today's pace, it is reached at age ${F.plainAge}${F.plainAge > F.x.stopAge ? `. These rows stop work at ${F.x.stopAge}, before that` : ""}.`;
}
/* The rows as a table. every: 1 for each year, 5 for each fifth year (the stop year and the last year always show). */
function fxTable(F, every) {
  const R2 = F.rows.filter(
    (r, i) =>
      every === 1 || i === 0 || i === F.rows.length - 1 || r.age === F.x.stopAge || (r.age - F.x.age) % every === 0
  );
  return `<div style="overflow-x:auto"><table class="fxtable small" style="width:100%;border-collapse:collapse"><thead><tr><th scope="col" style="text-align:left;padding:4px 6px">Age</th><th scope="col" style="text-align:left;padding:4px 6px">Stage</th><th scope="col" style="text-align:right;padding:4px 6px">In or out</th><th scope="col" style="text-align:right;padding:4px 6px">Invested, end of year</th><th scope="col" style="text-align:right;padding:4px 6px">Of ${money(Math.round(F.fi))}</th></tr></thead><tbody>${R2.map(
    r =>
      `<tr style="border-top:1px solid var(--line)"><td style="padding:4px 6px">${r.age}</td><td style="padding:4px 6px">${esc(r.stage)}</td><td style="text-align:right;padding:4px 6px">${r.withdrawal > 0 ? "-" + money(Math.round(r.withdrawal)) : "+" + money(Math.round(r.savings))}</td><td style="text-align:right;padding:4px 6px">${money(Math.round(r.balance))}</td><td style="text-align:right;padding:4px 6px">${r.pctToFi == null ? "" : Math.round(r.pctToFi * 100) + "%"}</td></tr>`
  ).join("")}</tbody></table></div>`;
}
/* Why the game's own FI age and these rows differ, in one tile. Each number is read from the engine (fxWhy). */
function fxOwn(c, F) {
  /* each sentence group is its own small block: tidy.js folds a long box of small words to three lines, and this
     one has to be read whole, on the screen and on paper */
  const Y = fxWhy(c, F),
    plain = money(Math.round(F.fi)),
    box = lines =>
      `<div class="tile stack" style="gap:6px" data-fid="fx:own"><b class="small">Why the two differ</b>${lines.map(t => `<div class="small">${t}</div>`).join("")}</div>`,
    hand =
      "The rows leave out raises and life changes, so you can check each one by hand: the row before x " +
      (1 + R).toFixed(2) +
      ", plus what you save that year (a twelfth each month, so each month's part grows a little too).";
  if (!Y)
    return box(
      [
        `These rows use one FI number for every age: <b>${plain}</b>. ${esc(fxNoAge(c, null, F.plainAge)) || "The game's own plan has no FI age yet."}`,
        esc(fxPlainNote(c)),
        fxPlainAgeWords(F),
        hand,
      ].filter(Boolean)
    );
  return box([
    `These rows use one FI number for every age: <b>${plain}</b>. ${fxPlainAgeWords(F)}`,
    Y.need != null && Math.abs(Y.need - F.fi) >= 1
      ? `The game's own plan asks what you need at the age you get there: <b>${money(Math.round(Y.need))} at ${Y.age}</b>${Y.counts.length ? ", because it counts " + esc(Y.counts.join(", and ")) + ". The closer that money is, the fewer years your invested money pays for alone" : ""}.${Y.row ? ` At ${Y.age} these rows hold ${money(Math.round(Y.row.balance))}.` : ""}`
      : `The game's own plan uses the same number.${Y.row ? ` At ${Y.age} these rows hold ${money(Math.round(Y.row.balance))}.` : ""}`,
    hand,
  ]);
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
function fxNeeds(what) {
  return `<div class="tile stack small" style="gap:8px" data-fid="fx:needs"><div>${what} needs your take-home pay and your spending. Add them in My Money, and it fills in.</div><button class="ghost slim" data-a="tab" data-v="money" style="align-self:flex-start;min-height:44px">Open My Money</button></div>`;
}
function fxFire(c) {
  const F = fxRead(c);
  if (!(F.fi > 0)) return fxNeeds("The dashboard");
  return (
    /* summarypage: on paper only this page prints, in black on white, and not the screen behind it (index.html) */
    `<div class="summarypage stack" style="gap:10px" data-fid="fx:fire">` +
    fxOwnTiles(F) +
    `<h3 style="margin:6px 0 0" data-fid="fx:plain">${FX_PLAIN}</h3>` +
    fxTiles(F) +
    fxOwn(c, F) +
    `<div class="card stack" style="gap:6px"><h3>Invested, year by year</h3>${dkArea(
      F.rows.map(r => r.balance),
      { label: "Invested money by age", faint: F.rows.map(() => F.fi), dots: true }
    )}<div class="row between tiny muted"><span>Age ${F.x.age}</span><span>The dotted line is ${money(Math.round(F.fi))}</span><span>Age ${F.x.lastAge}</span></div><div class="small" data-fid="fx:line">${
      F.dry
        ? "On these rows the invested money lasts to age " +
          F.dry.age +
          ". A later stop age, more saved or lower spending moves that age."
        : "On these rows the invested money lasts past age " + F.x.lastAge + "."
    }</div></div>` +
    `<details class="math"><summary>Each year, as a table (${F.rows.length} rows)</summary><div class="inner">${fxTable(F, 1)}</div></details>` +
    fxMath(F) +
    `<div class="tiny muted">These rows use your pay, spending and investments as the game has them now. A number that is still a Guess makes each row a Guess.</div></div>`
  );
}
function fxRecapView(c, w) {
  const S = fxRecap(c),
    T = S.recap.takeaways,
    N = S.recap.steps;
  if (S.needs) return fxNeeds("The summary");
  return (
    `<div class="small muted" data-fid="fx:rhow">${S.moved ? "What moved since you opened the game today, and your next steps. A draft: copy it, then change any word." : "Your numbers as they are today, and your next steps. No number moved since you opened the game today. When one moves, this page says by how much."}</div>` +
    `<div class="card stack" style="gap:6px"><h3>${S.moved ? "What moved" : T.length === 1 ? "Top takeaway" : "Top takeaways"}</h3>${T.length ? `<ol class="small" style="margin:0;padding-left:20px">${T.map(t => `<li>${esc(t.text)}</li>`).join("")}</ol>` : `<div class="small">No number moved since you opened the game today.</div>`}</div>` +
    `<div class="card stack" style="gap:6px"><h3>${N.length === 1 ? "Your next step" : "Your next steps"}</h3>${N.length ? `<ol class="small" style="margin:0;padding-left:20px">${N.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : `<div class="small">${esc(fxNextWords(c))}</div><button class="ghost slim" data-a="go" data-v="plan" style="align-self:flex-start;min-height:44px">Open Next Steps</button>`}</div>` +
    `<button class="primary wide slim" data-a="fxcopy">${w.copied ? "Copied ✓" : "Copy the summary"}</button>`
  );
}
/* With no step on Next Steps: the next win that Home shows, by name. */
function fxNextWords(c, d) {
  let w = null;
  try {
    w = typeof rsNextWin === "function" ? rsNextWin(c, d) : null;
  } catch (e) {
    report(e, "firedash.js: fxNextWords");
  }
  return w && w.t
    ? "No step is waiting on your Next Steps yet. Home names this as your next win: " + w.t + "."
    : "No step is waiting on your Next Steps yet.";
}
function fxReport(c) {
  const F = fxRead(c),
    d = derive(c),
    S = fxRecap(c);
  if (!(F.fi > 0) || S.needs) return fxNeeds("The report");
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
      dkTile("Net worth", lkNwText(c, d).gap ? lkNwText(c, d).txt : money(Math.round(d.nw)), {
        sub: lkNwText(c, d).gap || "own minus owe",
      }),
      dkTile("Savings rate", Math.round(d.rate * 100) + "%", { sub: "of take-home pay" }),
      dkTile("FI age", F.own.at == null ? "Not yet" : "About " + F.own.at, { sub: "the game's own plan" }),
      dkTile("FI number", money(Math.round(d.fi)), { sub: "the game's own, to stop work today" }),
    ])}</div>` +
    `<div class="card stack" style="gap:6px"><h3>${S.moved ? "What moved since you opened the game today" : "Your numbers today"}</h3>${S.recap.takeaways.length ? `<ol class="small" style="margin:0;padding-left:20px">${S.recap.takeaways.map(t => `<li>${esc(t.text)}</li>`).join("")}</ol>` : `<div class="small">No number moved since you opened the game today.</div>`}</div>` +
    `<div class="card stack" style="gap:6px"><h3>Next steps</h3>${S.recap.steps.length ? `<ol class="small" style="margin:0;padding-left:20px">${S.recap.steps.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : `<div class="small" data-fid="fx:rnext">${esc(fxNextWords(c, d))}</div>`}</div>` +
    (gaps.length
      ? `<div class="card stack" style="gap:6px"><h3>Top gaps</h3>${gaps.map((g, i) => `<div class="small">${i + 1}. <b>${esc(g.n)}</b> <span class="muted">(${esc(g.area)}${g.impact ? ", " + esc(g.impact) : ""})</span></div>`).join("")}</div>`
      : "") +
    `<div class="card stack fxyears" style="gap:6px"><h3>The years ahead: ${FX_PLAIN.charAt(0).toLowerCase() + FX_PLAIN.slice(1)}</h3><div class="small" data-fid="fx:rplain">These rows use one FI number for every age: <b>${money(Math.round(F.fi))}</b> (a year of spending after work, times ${Math.round(1 / SWR)}). ${esc(fxPlainAgeWords(F))} The last column is the share of that number.</div>${fxTable(F, 5)}<div class="tiny muted">Each fifth year, the year work stops and the last year. No income tax, one balance, ${fxRate(R)} a year after inflation.</div>${fxOwn(c, F)}</div>` +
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
/* When the page opens: the numbers of each person as they are now, for "since you opened the game today". */
try {
  if (typeof G !== "undefined" && G && Array.isArray(G.chars) && !G.demo) G.chars.forEach(c => fxOpenMark(c));
} catch (e) {
  report(e, "firedash.js: fxOpenMark (2)");
}
kitMenu(
  "FIRE dashboard and reports",
  "firedash",
  "Each year to the end of the plan, a summary to copy, a report to print",
  "summary"
);
if (typeof MENU_WORDS !== "undefined") MENU_WORDS.firedash = "pdf paper retire early table pension social security";
if (typeof MENU_GROUPS !== "undefined") {
  const g = MENU_GROUPS.find(x => x[0] === "plans");
  if (g && g[3].indexOf("firedash") < 0) g[3].push("firedash");
}
