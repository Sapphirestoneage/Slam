/* ============================================================================
   SLAM the Game: features/track.js
   PURPOSE     One track from Start to a Close plan (Dec 1 2026, the owner: "focus on the one thing that needs to
               be completed"). Before this file, a new player met four false endings: the result, a sheet that
               sent the player to Home, a second opening ("Am I okay?"), the payoff reveal with an account ask,
               and no path to "Make your numbers real". Now a new player walks six steps, one after the other,
               with one slim bar at the top of each sheet:
                 1 Your number          What you want and the four taps, up to "What it is"
                 2 What it could be     the ways, the reveal, the result
                 3 About you            the pages of taps before the five rounds
                 4 Five quick rounds    D, A, I, T, E, and "Here's where you stand"
                 5 Make it real         the questions of "Make your numbers real", one after the other
                 6 Your plan            the finish line: the plan is Close, and move 1
               The account is asked once, at the finish line. If the player stops, Home shows one row:
               "Continue your plan: step X of 6".
   INPUT       The open sheet (W.kind, W.step, W.sp, W.mode). The profile: c.x.tr { on, at, step, done }.
               G.demo (a visitor before the four answers).
   OUTPUT      Data: TR_STEPS. Math: trOn, trStep, trLeft, trMove. Views: trBar, trFinSheet. Parts of functions in other
               files: trMark (cbMake in couldbe.js), trSheetRow (drawSheetBase in ui.js), trAfterFirst
               (ACT.cbfirst in couldbe.js), trFirstLabel (cbEndView in couldbe.js), trDoorSkip (setupSheetDoor
               in okay.js), trRevealEnd (rsRevealBody in results.js), trTdSkip (tdTrack in tidy.js),
               trPlaced (afterSharpBase in ui.js), trNoMore (afterSharpBase in ui.js, ACT.sharpskip in ui.js),
               trHomeRow (home in ui.js), trDoorRowSkip (homeDoorRow in okay.js). Actions (ACT): trsharp,
               trgo, trcredit.
   DEPENDS ON  core/report.js, core/engine.js (sharpList, isSharp, derive, todayISO, bestMove), screens/ui.js (W, G, C,
               head, sheet, closeSheet, save, go, esc, openSharp, eraName, eraOne, creditList,
               creditSheet, ACT), screens/nav.js (closeSheetNav), features/spiral.js (SP_ROUNDS, spPlanOpen),
               features/kit.js (kitPill), account/door.js (doorGuest), features/okay.js (ACT.doorsave),
               features/reveal.js (homeRowAdd). Each from a file that loads later has a typeof test.
   RULES       No new number and no new formula: the bar counts steps, and the finish line shows what
               derive(), bestMove() and sharpList() already return. A player who started before this file (no c.x.tr)
               keeps the old flow. A profile edit (W.mode "edit") never shows the bar. To undo: trOn returns
               false.
   COMPAT      One optional key on a profile: c.x.tr = { on: true, at: "YYYY-MM-DD", step: 1..6, done: date }.
   ========================================================================= */
const TR_STEPS = [
  { n: "Your number", one: "Four taps to your first number" },
  { n: "What it could be", one: "How much smaller your number could be" },
  { n: "About you", one: "Work, home and people. All taps" },
  { n: "Five quick rounds", one: "Debts, what you have, income, taxes, spending" },
  { n: "Make it real", one: "Turn each Guess into your real number" },
  { n: "Your plan", one: "Your plan is Close, and your first move" },
];

/* ---------- THE MATH ---------- */
/* Is this player on the track? A visitor in the four taps is on it. A profile is on it from the four answers
   (trMark) until the finish line. */
function trOn(c) {
  try {
    if (G.demo) return !!(W && W.kind === "cb");
    return !!(c && c.x && c.x.tr && c.x.tr.on && !c.x.tr.done);
  } catch (e) {
    report(e, "track.js: trOn");
    return false;
  }
}
/* The step (1 to 6) of the open sheet, or 0 when the sheet is not a part of the track. */
function trStep(w, c) {
  if (w && w.kind === "trfin") return 6; /* the finish line: the track is done, the bar shows it full */
  if (!w || !trOn(c)) return 0;
  if (w.kind === "cb") return ["wants", "entry", "starter", "stok", "is"].includes(w.step) ? 1 : 2;
  if (w.kind === "setup") {
    if (w.mode === "edit") return 0;
    const about = typeof SP_ROUNDS !== "undefined" ? SP_ROUNDS[0].pages : [0, 1, 2, 3];
    if (w.sp) return w.sp.r > 0 ? 4 : 3;
    return about.includes(w.step) ? 3 : 4;
  }
  if (w.kind === "firstplan") return 4;
  if (w.kind === "sharp" || w.kind === "askdone") return 5;
  return 0;
}
/* How many questions of "Make your numbers real" are real, and how many there are. */
function trLeft(c) {
  try {
    const L = sharpList(c);
    return { real: L.filter(k => isSharp(c, k)).length, all: L.length };
  } catch (e) {
    report(e, "track.js: trLeft");
    return { real: 0, all: 0 };
  }
}
/* Keep the step the player reached, so Home can say where to continue. */
function trKeep(c, n) {
  if (!c || !c.x || !c.x.tr || G.demo) return;
  if (n > (c.x.tr.step || 0)) {
    c.x.tr.step = n;
    save();
  }
}

/* ---------- THE VIEWS ---------- */
/* The slim bar: "Step 3 of 6 · About you", six segments, and what comes next. */
function trBar(n, c) {
  const S = TR_STEPS[n - 1],
    nx = TR_STEPS[n],
    L = n === 5 && c ? trLeft(c) : null,
    segs = TR_STEPS.map((x, i) => `<i class="${i < n - 1 ? "done" : i === n - 1 ? "on" : ""}"></i>`).join("");
  return (
    `<div class="trbar" data-fid="tr:bar" role="progressbar" aria-label="Your plan, step ${n} of 6" aria-valuemin="1" aria-valuemax="6" aria-valuenow="${n}">` +
    `<div class="row between" style="gap:8px"><b class="small">Step ${n} of 6 · ${esc(S.n)}</b>` +
    `<span class="tiny muted">${L ? esc(L.real + " of " + L.all + " real") : nx ? "Next: " + esc(nx.n) : "The finish line"}</span></div>` +
    `<div class="trsegs" aria-hidden="true">${segs}</div></div>`
  );
}
/* Part of drawSheetBase() in ui.js. The bar at the top of each sheet of the track. "" for every other sheet. */
function trSheetRow() {
  try {
    const c = G.demo ? null : C(),
      n = trStep(W, c);
    if (!n) return "";
    trKeep(c, n);
    return trBar(n, c);
  } catch (e) {
    report(e, "track.js: trSheetRow");
    return "";
  }
}
/* THE FINISH LINE: the plan is Close, the era, move 1, and the one account ask. */
function trFinSheet() {
  const c = C(),
    d = derive(c),
    M = trMove(c, d),
    L = trLeft(c),
    guest = typeof doorGuest === "function" && doorGuest(),
    credit = typeof creditList === "function" && creditList(c).length > 0,
    nm = c.name && c.name !== "You" ? ", " + esc(c.name) : "";
  return (
    head("Your plan", "Your plan is ready" + nm) +
    `<div class="tile stack" style="gap:6px" data-fid="tr:fin"><div class="row between" style="gap:8px"><span class="dklabel">Your plan is</span>${kitPill(L.real >= L.all ? "Close" : "Guess")}</div>` +
    `<div class="small">${L.real >= L.all ? "Every number on your plan is your own now, not a typical one." : esc(L.real + " of " + L.all + " parts use your real numbers. The rest stay typical until you change them.")}</div></div>` +
    `<div class="tile cbres"><span class="dklabel">You are in</span><b class="cbresn glow" data-fid="tr:era">${esc(eraName(d))}</b><div class="small">${esc(typeof eraOne === "function" ? eraOne(d) : "")}</div></div>` +
    (M
      ? `<div class="tile cbfirst"><span class="dklabel">Move 1</span><b data-fid="tr:move">${esc(M.t)}</b>${M.s ? `<div class="small">${esc(M.s)}</div>` : ""}</div>`
      : "") +
    `<button class="primary wide go" data-a="trgo">Start move 1</button>` +
    (guest
      ? `<button class="rowbtn" data-a="doorsave" data-fid="tr:keep"><span><b>Keep your plan: free account</b><div class="tiny muted">Right now it is on this device only. An account keeps it on every device.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
      : "") +
    (credit
      ? `<button class="rowbtn" data-a="trcredit" data-fid="tr:credit"><span><b>Already did some steps?</b><div class="tiny muted">Mark them done, so the plan skips them.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
      : "")
  );
}
/* Move 1 of the finish line: the best money move of the plan now (bestMove in engine.js, the order of
   operations), not a daily task. null when there is none. */
function trMove(c, d) {
  try {
    const bm = bestMove(c, d || derive(c), todayISO());
    return bm && bm.title ? { t: bm.title, s: bm.why || "", a: "best", v: "" } : null;
  } catch (e) {
    report(e, "track.js: trMove");
    return null;
  }
}
function trFinOpen(c) {
  try {
    if (typeof closeSheetNav === "function") closeSheetNav(); /* nav.js: the finish line is a new screen, no trail */
    if (c && c.x && c.x.tr) {
      c.x.tr.step = 6;
      c.x.tr.done = todayISO();
      save();
    }
    W = { kind: "trfin" };
    sheet(trFinSheet);
    return true;
  } catch (e) {
    report(e, "track.js: trFinOpen");
    return false;
  }
}

/* ---------- PARTS OF FUNCTIONS IN OTHER FILES ---------- */
/* Part of cbMake() in couldbe.js. A new profile from the four answers starts on the track. */
function trMark(base) {
  try {
    base.x = base.x || {};
    base.x.tr = { on: true, at: todayISO(), step: 1 };
  } catch (e) {
    report(e, "track.js: trMark");
  }
}
/* Part of ACT.cbfirst in couldbe.js. On the track, the result goes straight on to About you: no Home, no sheet
   with asks. Returns true when it took over. */
function trAfterFirst() {
  try {
    const c = C();
    if (!trOn(c) || !ACT.cbrest) return false;
    G.hlAsked = true; /* hello.js: the account is asked at the finish line, not here */
    trKeep(c, 3);
    save();
    closeSheet();
    go("home");
    ACT.cbrest();
    return true;
  } catch (e) {
    report(e, "track.js: trAfterFirst");
    return false;
  }
}
/* Part of cbEndView() in couldbe.js. The words of the one button of the result. */
function trFirstLabel() {
  try {
    return trOn(C()) ? "Next: about you (step 3 of 6)" : null;
  } catch (e) {
    report(e, "track.js: trFirstLabel");
    return null;
  }
}
/* Part of setupSheetDoor() in okay.js. On the track, no second opening: the pages stay "About you". */
function trDoorSkip(w) {
  try {
    return !G.demo && w && w.mode !== "edit" && trOn(C());
  } catch (e) {
    report(e, "track.js: trDoorSkip");
    return false;
  }
}
/* Part of rsRevealBody() in results.js. On the track, the reveal ends on one button: on to step 5. null when the
   player is not on the track. */
function trRevealEnd(c) {
  try {
    if (!trOn(c)) return null;
    const L = trLeft(c),
      left = L.all - L.real;
    return (
      `<div class="tiny muted" data-fid="tr:revnote">${left > 0 ? `${left} short questions left. Each one turns a Guess into your real number.` : "Your numbers are real already."}</div>` +
      `<button class="primary wide go" data-a="trsharp">Next: make it real (step 5 of 6)</button>`
    );
  } catch (e) {
    report(e, "track.js: trRevealEnd");
    return null;
  }
}
/* Part of tdTrack() in tidy.js. On the track, the old meter "Step 3 of 4" does not show: the bar of this file
   counts the steps. */
function trTdSkip() {
  try {
    return !G.demo && trOn(C());
  } catch (e) {
    report(e, "track.js: trTdSkip");
    return false;
  }
}
/* Part of afterSharpBase() in ui.js, when the last number became real. On the track, the finish line in place of
   the celebration. Returns true when it opened. */
function trPlaced(c) {
  return trOn(c) ? trFinOpen(c) : false;
}
/* Part of afterSharpBase() in ui.js and of ACT.sharpskip in ui.js, when no question is left for today (the
   player skipped the rest). On the track, the finish line still comes, with the plan as far as it got. */
function trNoMore(c) {
  return trOn(c) ? trFinOpen(c) : false;
}
/* Part of home() in ui.js. While a player is on the track, one row at the top: where to continue. */
function trHomeRow(h) {
  try {
    const c = C();
    if (G.demo || !trOn(c) || SH) return h;
    const n = Math.max(3, Math.min(6, (c.x.tr.step || 3) | 0)),
      S = TR_STEPS[n - 1];
    return homeRowAdd(
      h,
      `<div class="homerow"><button class="rowbtn pulse" data-a="trgo" data-v="resume" data-fid="tr:home"><span><b>Continue your plan: step ${n} of 6</b><div class="tiny muted">${esc(S.n)}. ${esc(S.one)}.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button></div>`
    );
  } catch (e) {
    report(e, "track.js: trHomeRow");
    return h;
  }
}
/* Part of homeDoorRow() in okay.js. On the track, the account is asked at the finish line only. */
function trDoorRowSkip() {
  try {
    return !G.demo && trOn(C());
  } catch (e) {
    report(e, "track.js: trDoorRowSkip");
    return false;
  }
}
/* Open step 5: the first question of "Make your numbers real" that is not real yet (a skip of today counts as
   not asked, so the track can go back to it). The finish line when none is left. */
function trSharpOpen(c) {
  const k = sharpList(c).find(x => !isSharp(c, x));
  if (k) {
    if (c.skip) delete c.skip[k];
    trKeep(c, 5);
    openSharp(k);
  } else trFinOpen(c);
}

Object.assign(ACT, {
  /* the reveal of step 4: on to step 5 */
  trsharp: () => {
    const c = C();
    closeSheet();
    trSharpOpen(c);
  },
  /* Home: continue at the step the player reached. The finish line: start move 1. */
  trgo: t => {
    const c = C();
    if (t && t.dataset && t.dataset.v === "resume" && trOn(c)) {
      const n = c.x.tr.step || 3;
      if (n <= 4) {
        if (c.x.cb && c.x.cb.setup && typeof spPlanOpen === "function") spPlanOpen(c);
        else ACT.cbrest();
      } else trSharpOpen(c);
      return;
    }
    /* the finish line: Home, then the action of move 1 */
    const M = trMove(c);
    closeSheet();
    go("home");
    if (M && M.a && ACT[M.a]) ACT[M.a]({ dataset: { v: M.v == null ? "" : String(M.v) } });
  },
  /* the finish line: mark the steps already done (Take credit) */
  trcredit: () => {
    if (typeof creditSheet === "function") creditSheet();
  },
});
