/* ============================================================================
   SLAM the Game: screens/ui-render.js
   PURPOSE     render(): the function that draws the page. go(tab), the best next sheet, and
               what happens after a number gets exact.
   OUTPUT      8 functions. Names: SEEN, render, renderAll, renderBase, go, goBase,
               openBest, afterSharp, afterSharpBase.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- render ---------- */
let SEEN = {},
  SEENKEY = "";
/* DRAW THE SCREEN.
   render() is the full function. It calls each part by name.
   renderBase() is the part from this file: the top bar, the open tab, and the tab bar. */
/* render() draws the main screen. renderAll() is the full draw. If a part of it throws, soon.js puts the card
   "Coming soon" in the place of the screen, and the error is recorded. */
function render() {
  soonRun(renderAll, "ui.js: render", "#app");
}
function renderAll() {
  const wel = typeof renderUxStart === "function" ? renderUxStart() : false; /* ux.js: a new player stays on Home */
  /* planner.js: tidy the plan. On the tab "plan", it also draws the screen and returns true. */
  const drawn = typeof renderPlan === "function" ? renderPlan() : false;
  if (!drawn) renderBase();
  if (typeof renderPlanBars === "function") renderPlanBars(); /* planner.js: the top bar and the tab bar */
  if (typeof renderUxEnd === "function") renderUxEnd(wel); /* ux.js: the page marks, the tab bar, the mark "Saved" */
  if (typeof renderDep === "function") renderDep(); /* dep.js: the line "this changed that" */
  if (typeof tkChipSafe === "function") tkChipSafe(); /* testkit.js: the chip of a test task */
  if (typeof renderReportAt === "function") renderReportAt(); /* fbreport.js: the screen named in a report */
}
function renderBase() {
  applyLook();
  const c = C();
  D = derive(c);
  refreshDup(c, D);
  const acc =
      typeof getComputedStyle === "function" && document.body
        ? (getComputedStyle(document.body).getPropertyValue("--a1") || "").trim() || "#2046d4"
        : "#2046d4",
    el = $("#app"),
    qa = el && el.querySelectorAll ? q => Array.prototype.slice.call(el.querySelectorAll(q)) : null,
    sy = typeof scrollY === "number" ? scrollY : 0;
  el.innerHTML =
    `<div class="topbar"><span class="grp"><button class="ghost slim" data-a="glossary">Glossary</button><button class="ghost slim" data-a="themes">Theme</button></span><button class="ghost slim safebtn" data-a="safe">Safe to spend?</button></div>` +
    (typeof profStrip === "function" ? profStrip() : "") +
    (tab === "home"
      ? home()
      : tab === "map"
        ? typeof UX_ON !== "undefined" && UX_ON
          ? nextTab()
          : mapTab()
        : tab === "play"
          ? playTab()
          : tab === "money"
            ? moneyTab()
            : tab === "goals" && typeof UX_ON !== "undefined" && UX_ON
              ? goalsTab()
              : meTab()) +
    (typeof tuFoot === "function" ? tuFoot() : ""); /* trust.js: the line and the link to the privacy page */
  if (qa && !SH) {
    const key = tab + "|" + G.active + "|" + c.name,
      same = key === SEENKEY,
      now = {};
    qa("[data-fid]").forEach(n => {
      const y = n.getBoundingClientRect().top + sy,
        o = SEEN[n.dataset.fid];
      now[n.dataset.fid] = { y, t: n.textContent };
      if (!same || !o) return;
      if (n.dataset.fmove) {
        const dy = o.y - y;
        if (Math.abs(dy) > 6 && n.animate)
          n.animate(
            [
              { transform: "translateY(" + dy + "px)", background: acc },
              { transform: "none", background: "transparent" },
            ],
            { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" }
          );
      } else if (o.t !== n.textContent) n.classList.add("flash");
    });
    SEEN = now;
    SEENKEY = key;
  }
  const t = todayISO(),
    dot = c.lastDaily !== t || (c.payKnown && t >= c.payNext);
  $("#tabs").innerHTML = [
    ["home", "Home"],
    ["map", "Skills"],
    ["log", "+ Log"],
    ["play", "Check in"],
    ["money", "Money"],
    ["me", "Me"],
  ]
    .map(x =>
      x[0] === "log"
        ? `<button class="logtab" data-a="flow" data-v="">${x[1]}</button>`
        : `<button class="${tab === x[0] ? "on" : ""}" data-a="tab" data-v="${x[0]}">${x[1]}${x[0] === "play" && dot ? `<span class="dot"></span>` : ""}</button>`
    )
    .join("");
  if (typeof UX_ON !== "undefined" && UX_ON) $("#tabs").innerHTML = uxTabs(dot);
}
/* GO TO A TAB.
   go(t) is the full function. It calls each part by name. goBase(t) is the part from this file. */
function go(t) {
  const prev = tab;
  if (typeof goUxStart === "function") goUxStart(t, prev); /* ux.js: keep the scroll position and the open sheet */
  if (typeof goNav === "function") goNav(t); /* planner.js: record the tab for the button Back */
  goBase(t);
  if (typeof goUxEnd === "function") goUxEnd(t, prev); /* ux.js: the browser history, the scroll position */
}
function goBase(t) {
  tab = t;
  closeSheet();
  render();
  if (typeof scrollTo === "function") scrollTo(0, 0);
}
function openBest() {
  const bm = bestMove(C(), D, todayISO());
  if (bm.kind === "node") {
    closeSheet();
    nodeSheet(bm.id);
  } else if (bm.kind === "skill") {
    closeSheet();
    skillSheet(bm.id);
  } else {
    MP = { r: null, t: null };
    go("map");
  }
}
/* afterSharp(c) runs after the player makes one number real. afterSharpBase(c) is the part from this file. */
function afterSharp(c) {
  /* ask2.js: the sheet "Done" after one small question */
  if (typeof afterSharpAsk === "function" && afterSharpAsk(c)) return;
  return afterSharpBase(c);
}
function afterSharpBase(c) {
  const n = sharpNext(c, todayISO());
  if (!c.placed && sharpPct(c) >= 100) {
    c.placed = true;
    c.base = { d: todayISO(), nw: Math.round(derive(c).nw) };
    settle(c, null);
    save();
    render();
    if (typeof trPlaced === "function" && trPlaced(c)) return; /* track.js: the finish line of the track */
    if (creditList(c).length) creditSheet();
    else
      celebrate(
        "Your numbers are real",
        ["Era confirmed: " + eraName(D)],
        "From here, eras move up on real numbers in your monthly session."
      );
  } else if (n) openSharp(n);
  else if (typeof trNoMore === "function" && trNoMore(c)) return; /* track.js: the finish line, as far as it got */
  else {
    closeSheet();
    render();
  }
}
