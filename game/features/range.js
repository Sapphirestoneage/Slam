/* ============================================================================
   SLAM the Game: features/range.js
   PURPOSE     Best case, likely, worst case on any plan (run SLAM-GAME-ALL-1, order item 3). The plan and
               each What if are run three times on the game's own month-by-month plan (goalSim): one time
               with the growth the game uses everywhere, one time with growth some points lower, one time
               with growth the same points higher. Each line says its one assumption in plain words.
   INPUT       The profile: c.x.rg = { sp: the points between the lines (1, 2, 3 or 4) }. Old saves have
               none of it: 2 points. The open sheet (W.kind): range, with W.mv (the open What if).
   OUTPUT      Functions: rgSpread, rgRates, rgLine, rgPlan, rgMove, rgMoves, rgAssume, rgWhen, rgSheet,
               rgBook. Parts of functions in other files: movesSheetRange (movesSheet in ui-life.js),
               summaryRange (summarySheet in plan.js). Actions (ACT): range, rgspread, rgmove. Menu:
               "Best case, likely, worst case".
   DEPENDS ON  core/engine.js (R, goalSim with opt.r, derive, MOVES, fmtDur), screens/ui.js (head, mathBox,
               durS), screens/planner.js (MENU), features/kit.js, features/book.js (BOOK_PARTS).
   RULES       This file has no formula of its own for the plan: each line is goalSim with one other
               growth. The spread is named for what it is: growth some points lower and higher. The lines
               are not a forecast, and the words say so. A number that comes from a guess stays a Guess.
   ========================================================================= */
const RG_SPREADS = [1, 2, 3, 4],
  RG_NAMES = {
    low: "Lower growth: the worst case",
    mid: "Your plan: the likely case",
    high: "Higher growth: the best case",
  };
/* The points between the lines that the player picked. Old saves: 2. */
function rgSpread(c) {
  const s = c.x && c.x.rg && c.x.rg.sp;
  return RG_SPREADS.includes(s) ? s : 2;
}
/* The three yearly growth numbers, the lowest first. */
function rgRates(c) {
  const sp = rgSpread(c) / 100;
  return [
    { k: "low", r: Math.round((R - sp) * 1000) / 1000 },
    { k: "mid", r: R },
    { k: "high", r: Math.round((R + sp) * 1000) / 1000 },
  ];
}
/* One line: the profile x (the plan, or the plan after one What if) on the month-by-month plan with growth r.
   mo: the months until work is optional (0: it is now; null: not in the 50 years the plan runs). */
function rgLine(c, x, opt, r) {
  const sim = goalSim(x, r === R ? opt : Object.assign({}, opt || {}, { r })),
    O = workOptional(x, r === R ? opt : Object.assign({}, opt || {}, { r }));
  return { r, mo: O.mo, age: O.age, at: O.at, need: O.need, goalAt: sim.goalAt };
}
/* The one assumption of a line, in plain words. */
function rgAssume(L, sp) {
  const p = kitPct(L.r, 0);
  return L.k === "mid"
    ? "Investments grow " + p + " a year after inflation. This is the growth the game uses on every screen."
    : "Investments grow " +
        p +
        " a year after inflation: " +
        sp +
        (sp === 1 ? " point " : " points ") +
        (L.k === "low" ? "lower" : "higher") +
        " than your plan, every year.";
}
/* When work is optional on a line, in words. */
function rgWhen(L) {
  return L.mo == null ? "Not in 50 years" : L.mo <= 0 ? "Now" : "About age " + L.at;
}
function rgSet(c, x, opt) {
  const sp = rgSpread(c),
    lines = rgRates(c).map(q => Object.assign({ k: q.k, name: RG_NAMES[q.k] }, rgLine(c, x, opt, q.r)));
  lines.forEach(L => {
    L.assume = rgAssume(L, sp);
    L.when = rgWhen(L);
  });
  return { sp, lines, guess: !c.led };
}
/* The plan as three lines, with the date of each goal on each line. */
function rgPlan(c) {
  const S = rgSet(c, c);
  S.goals = (c.goals || [])
    .filter(g => !g.done && g.era != null)
    .map(g => {
      const at = S.lines.map(L => (L.goalAt[g.id] == null ? null : L.goalAt[g.id]));
      return {
        n: g.n,
        at,
        same: at.every(v => (v == null) === (at[0] == null) && Math.abs((v || 0) - (at[0] || 0)) < 0.5),
      };
    });
  return S;
}
/* One What if as three lines. null when the move does not fit the profile. */
function rgMove(c, id) {
  const mv = MOVES.find(m => m.id === id);
  if (!mv || !mv.fit(c)) return null;
  return Object.assign(rgSet(c, mv.ap(c), mv.opt), { id, n: mv.n });
}
/* Each What if that fits, in the order of the sheet What if. */
function rgMoves(c) {
  return movesFor(c)
    .map(r => rgMove(c, r.id))
    .filter(Boolean);
}

/* ---------- views ---------- */
function rgCols(S) {
  return kitColumns(
    S.lines.map(L => ({
      title: L.name,
      big: L.when,
      guess: S.guess,
      hot: L.k === "mid",
      rows: [["Work is optional", L.mo == null ? "not on the calendar" : L.mo <= 0 ? "today" : "in " + durS(L.mo)]],
      foot: esc(L.assume),
    }))
  );
}
/* Three short lines, for a place inside another sheet. */
function rgShort(S) {
  return `<div class="tile stack" style="gap:4px" data-fid="rg:short"><b class="small">Work is optional, on three lines</b>${igRows(
    S.lines.map(L => [esc(L.name) + ", " + kitPct(L.r, 0) + " a year", esc(L.when), L.k === "mid"])
  )}<div class="tiny muted">The only thing that changes is how fast investments grow: ${S.sp} ${S.sp === 1 ? "point" : "points"} lower and higher than your plan. Not a forecast.</div><button class="ghost slim" data-a="range">See the three lines</button></div>`;
}
function rgSheet() {
  const c = C(),
    S = rgPlan(c),
    ms = rgMoves(c),
    open = W.mv ? ms.find(m => m.id === W.mv) : null,
    differ = S.goals.filter(g => !g.same);
  return (
    head("What if", "Best case, likely, worst case") +
    `<div class="small muted">Your plan, run three times. One thing changes between the lines: how fast investments grow. Nobody knows which line the coming years will follow, so this is a spread you pick. It is not a forecast.</div>` +
    `<div class="field"><div class="small">How far apart are the lines?</div><div class="chips">${RG_SPREADS.map(s => `<button class="chip ${S.sp === s ? "on" : ""}" data-a="rgspread" data-v="${s}">${s} ${s === 1 ? "point" : "points"}</button>`).join("")}</div><div class="tiny muted">Points of yearly growth, lower and higher than your plan. The game starts at 2.</div></div>` +
    `<div class="crside3" data-fid="rg:plan">${rgCols(S)}</div>` +
    (S.guess
      ? `<div class="tiny muted">${kitPill("Guess")} These ages come from rough numbers. They sharpen when you make your numbers real.</div>`
      : "") +
    (S.goals.length
      ? `<div class="card stack" style="gap:6px" data-fid="rg:goals"><h3>Your goals on the three lines</h3>${
          differ.length
            ? igRows(differ.map(g => [esc(g.n), g.at.map(v => (v == null ? "not yet" : durS(v))).join(" · ")])) +
              `<div class="tiny muted">In the order worst, likely, best.</div>`
            : ""
        }${
          differ.length < S.goals.length
            ? `<div class="small">${differ.length ? "The other goals keep" : S.goals.length === 1 ? "Your goal keeps" : "Your goals keep"} the same date on all three lines. They are paid from the money left each month, and that does not depend on growth.</div>`
            : ""
        }</div>`
      : "") +
    `<div class="card stack" style="gap:6px" data-fid="rg:moves"><h3>Each What if, on the three lines</h3><div class="tiny muted">When work is optional if you make the move. Tap one for its three assumptions.</div>${
      ms.length
        ? ms
            .map(
              m =>
                `<button class="rowbtn ${W.mv === m.id ? "sel" : ""}" data-a="rgmove" data-v="${m.id}" aria-expanded="${W.mv === m.id}"><span style="min-width:0"><b>${esc(m.n)}</b><div class="tiny muted">${m.lines.map(L => esc(L.when)).join(" · ")}</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>${open && open.id === m.id ? `<div class="crside3">${rgCols(open)}</div>` : ""}`
            )
            .join("") + `<div class="tiny muted">In the order worst, likely, best.</div>`
        : `<div class="small muted">No What if fits your situation yet.</div>`
    }<button class="ghost slim" data-a="moves">Open What if</button></div>` +
    mathBox([
      "Each line is the same month-by-month plan the game runs everywhere: your pay, your spending, your goals, your debts.",
      "Your plan: investments grow " + kitPct(R, 0) + " a year after inflation. A long-run average, not a promise.",
      "Lower and higher: the same plan with growth " +
        S.sp +
        (S.sp === 1 ? " point" : " points") +
        " lower (" +
        kitPct(S.lines[0].r, 0) +
        ") and " +
        S.sp +
        " higher (" +
        kitPct(S.lines[2].r, 0) +
        "), every year.",
      "Only the speed of growth is different. The amount you need goes with the age you get there: the closer Social Security or a pension is, the fewer years your invested money pays for alone.",
      S.lines
        .filter(L => L.need != null)
        .map(L => L.name + ": " + money(Math.round(L.need)) + " at " + L.at)
        .join(". ") + ".",
      "Real years do not grow at one steady speed. For good and hard years in a random order, see Retirement odds.",
    ]) +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}

/* Part of movesSheet() in ui-life.js. The three lines of the open What if go above its pin button. */
function movesSheetRange(h) {
  const id = W && W.tab === "moves" && W.open;
  if (!id) return h;
  try {
    const S = rgMove(C(), id);
    if (!S) return h;
    const re = new RegExp('(<button class="(?:ghost|primary) wide slim" data-a="mvpin" data-v="' + id + '">)');
    return h.replace(re, m => rgShort(S) + m);
  } catch (e) {
    report(e, "range.js: movesSheetRange");
    return h;
  }
}
/* Part of summarySheet() in plan.js: the plan on three lines, as one small card. */
function summaryRange(c) {
  try {
    return `<div class="card stack" style="gap:6px" data-fid="rg:summary"><h3>Best case, likely, worst case</h3>${rgShort(rgPlan(c))}</div>`;
  } catch (e) {
    report(e, "range.js: summaryRange");
    return "";
  }
}
/* The rows of the spreadsheet of the plan. */
function rgBook(c) {
  const S = rgPlan(c);
  return {
    title: "Best case, likely, worst case",
    rows: [
      {
        id: "rg_sp",
        label: "Points between the lines",
        v: S.sp,
        note: "Your pick. Yearly growth, lower and higher than the plan.",
      },
    ].concat(
      S.lines.map(L => ({
        id: "rg_r_" + L.k,
        label: L.name + ": yearly growth after inflation",
        v: L.r,
        f: L.k === "mid" ? null : "={rg_r_mid}" + (L.k === "low" ? "-" : "+") + "{rg_sp}/100",
        note: L.assume,
      })),
      S.lines.map(L => ({
        id: "rg_mo_" + L.k,
        label: L.name + ": months until work is optional",
        v: L.mo == null ? "Not in 50 years" : Math.round(L.mo),
        note: "From the month-by-month plan with this growth.",
      }))
    ),
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(rgBook) < 0) BOOK_PARTS.push(rgBook);

kitScreen(
  "range",
  "Best case, likely, worst case",
  "Your plan and each What if, run three times: with the plan's growth, with lower growth and with higher growth.",
  "You pick how far apart the lines are. It is a spread, not a forecast."
);
Object.assign(ACT, {
  range: () => {
    W = { kind: "range", mv: null, o: {} };
    sheet(rgSheet);
  },
  rgspread: t => {
    const c = C(),
      s = +t.dataset.v;
    if (!RG_SPREADS.includes(s)) return;
    c.x = c.x || {};
    c.x.rg = Object.assign(c.x.rg || {}, { sp: s });
    save();
    drawSheet();
  },
  rgmove: t => {
    W.mv = W.mv === t.dataset.v ? null : t.dataset.v;
    drawSheet();
  },
});
kitMenu("Best case, likely, worst case", "range", "Your plan on three lines: lower, your plan, higher growth", "moves");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "plans");
  if (grp && grp[3].indexOf("range") < 0) grp[3].splice(grp[3].indexOf("moves") + 1, 0, "range");
}
