/* ============================================================================
   SLAM the Game: screens/ui-time.js
   PURPOSE     Version 13, the start: time is the currency. The parts that show each money
               choice as a date.
   OUTPUT      9 functions. Names: EDU, cents, mathBox, onoff, GENTLE_ERA, eraOne, eraName,
               eraHead, SSEEN, drawSheetBase, CEL_NOTE, celebrate, celebrateBase, shareCard,
               and 2 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ===== v13: time is the currency. Goals with countdowns, the time ledger, "is it safe to spend this?", and the panel fixes ===== */
const EDU =
  TRUST_LINE /* account/trust.js: the one line, the same on the sign-up screen and the privacy page */ +
  " Rules and limits change. Numbers last checked " +
  LASTCHECK +
  ".";
const cents = n => (n > 0 && n < 0.005 ? "under 1¢" : (n < 0 ? "-" : "") + "$" + Math.abs(n).toFixed(2));
/* The last line of the box is a part of assume.js: the two rates of the engine, and the button Assumptions. */
const mathBox = lines =>
  `<details class="math"><summary>Show the math</summary><div class="inner tiny stack" style="gap:4px">${lines
    .filter(Boolean)
    .map(l => `<div>${esc(l)}</div>`)
    .join("")}${typeof asMathRow === "function" ? asMathRow() : ""}</div></details>`;
const onoff = (a, on) =>
  `<div class="seg"><button class="${on ? "" : "on"}" data-a="${a}" data-v="0">Off</button><button class="${on ? "on" : ""}" data-a="${a}" data-v="1">On</button></div>`;
Object.assign(GLOSS, {
  goals: [
    "Someday list",
    "The things you want your money to do one day. Place one in an era and the game shows how far away it is. Every money choice moves that date closer or further.",
  ],
  wage: [
    "Your money's hourly wage",
    "What your investments earn in an average hour, while you do anything else. It's what you have invested, times 7% a year, divided by the 8,760 hours in a year.",
  ],
  keep: [
    "What you keep",
    "The share of the money coming in that you don't spend. Some call it your savings rate. It's the number that sets how long you have to work.",
  ],
  big3: [
    "The big three",
    "Home, getting around and food. For most people they're more than half of all spending, so one good decision here beats a hundred small ones.",
  ],
  safe: [
    "Is it safe to spend this?",
    "A quick check against your free-to-spend, your cushion, your bills and your goals. It never just says no. It tells you what the spend would move.",
  ],
  tprice: [
    "What your hours are worth to you",
    "Your own price for an hour, worked out from which trades you'd take. It's different for family time, rest, chores, travel and work.",
  ],
  lever: ["Your biggest lever", "The one thing that would move your money the most right now. The game puts it first."],
});
DASH.splice(3, 0, ["goals", "Someday list"], ["rate", "What you keep"]);

/* gentle mode softens the first era. GENTLE_ERA has its words: spiral.js reads them too, for the rest of setup. */
const GENTLE_ERA = { n: "Getting Started", one: "This is the start. One small step at a time, at your pace." };
function eraOne(d) {
  return C().gentle && d.era === 0
    ? GENTLE_ERA.one
    : d.era === 0 && d.realm === "Surface"
      ? "You own more than you owe, but there's no cushion yet."
      : ERAS[d.era].one;
}
function eraName(d) {
  return C().gentle && d.era === 0 ? GENTLE_ERA.n : d.era === 0 && d.realm === "Surface" ? "Ground Floor" : eraN(d.era);
}
function eraHead(d) {
  return C().gentle && d.era === 0
    ? GENTLE_ERA.n
    : d.era === 0 && d.realm === "Surface"
      ? "Ground Floor"
      : VO().eras
        ? `${eraT(d.era)}<div class="tiny muted" style="font-family:var(--body);text-transform:none;letter-spacing:0">${EP(d.era)}</div>`
        : EP(d.era);
}

/* sheets redraw with motion: any number that changed lights up */
let SSEEN = {},
  SFN = null;
function drawSheetBase() {
  const el = $("#ov");
  if (!SH) {
    el.innerHTML = "";
    SFN = null;
    SSEEN = {};
    return;
  }
  const old = el.querySelector ? el.querySelector(".sheet") : null,
    sc = old ? old.scrollTop : 0;
  const foot =
    (W && (W.kind === "skill" || W.kind === "node")) || SH === glossarySheet
      ? `<div class="tiny muted">${EDU}</div>`
      : "";
  /* fbreport.js: the button "Report" at the end of each sheet */
  const rep = typeof sheetReportRow === "function" ? sheetReportRow() : "";
  const body = soonDraw(SH, "ui.js: drawSheetBase"),
    /* feel.js: what an answer in this sheet moved and unlocked, a slim strip at the top */
    rip = typeof sheetRippleRow === "function" ? sheetRippleRow(body) : "",
    /* track.js: the bar "Step X of 6" on each sheet of the one track to a plan */
    trk = typeof trSheetRow === "function" ? trSheetRow() : "";
  el.innerHTML = `<div class="overlay"><div class="sheet stack">${trk}${rip}${body}${foot}${rep}</div></div>`;
  const nw = el.querySelector ? el.querySelector(".sheet") : null;
  if (nw) nw.scrollTop = sc;
  if (nw && nw.querySelectorAll) {
    const now = {},
      same = SFN === SH;
    Array.prototype.slice.call(nw.querySelectorAll("[data-fid]")).forEach(n => {
      const k = n.dataset.fid;
      now[k] = n.textContent;
      if (same && SSEEN[k] != null && SSEEN[k] !== n.textContent && n.classList) n.classList.add("flash");
    });
    SSEEN = now;
    SFN = SH;
  }
  if (D) refreshDup(C(), D);
}

/* celebrate, now with a tough-love note when asked for, and a share card */
let CEL_NOTE = null,
  LASTWIN = null;
/* celebrate() opens the full sheet "Done". celebrateBase() is the part from this file. */
function celebrate(title, lines, sub, medal) {
  if (typeof celebrateBuzz === "function") celebrateBuzz(); /* ux.js: a short vibration on a phone */
  return celebrateBase(title, lines, sub, medal);
}
function celebrateBase(title, lines, sub, medal) {
  W = null;
  const note = CEL_NOTE;
  CEL_NOTE = null;
  LASTWIN = { title, lines: lines.filter(Boolean) };
  sheet(() => {
    const ns = nextStep(C(), D),
      bm = C().placed || G.demo ? bestMove(C(), D, todayISO()) : null,
      /* receipt.js: what moved, the next unlock and the next action, in the place of the line "Up next" */
      rc = typeof celebrateReceipt === "function" ? celebrateReceipt() : null;
    return `<div class="levelup pop"><div class="eyebrow">${V("done", "Done")}</div><div class="medal">${medal || "✓"}</div><h2>${esc(title)}</h2>${VO().praise ? `<div class="small" style="margin:6px 0"><i>${pick(VO().praise, title.length + lines.length)}</i></div>` : ""}${sub ? `<div class="small muted" style="margin:6px 0">${esc(sub)}</div>` : ""}<div class="stack" style="margin:10px 0;align-items:center">${(() => {
      const ls = lines.filter(Boolean),
        sh = ls.slice(0, 4);
      return (
        sh.map(l => `<span class="pill buff" style="white-space:normal">${esc(l)}</span>`).join("") +
        (ls.length > 4
          ? `<span class="tiny muted">and ${ls.length - 4} more badge${ls.length - 4 === 1 ? "" : "s"}, saved under Me</span>`
          : "")
      );
    })()}</div>${note ? `<div class="banner small" style="text-align:left;margin-bottom:10px">${esc(note)}</div>` : ""}${rc || `<div class="tile" style="text-align:left;margin-bottom:10px"><div class="tiny muted">${V("upnext", "Up next")}</div><b>${esc(ns.t)}</b>${bm && !ns.best && bm.title ? `<div class="tiny muted" style="margin-top:6px">Now number 1 on your path</div><b>${esc(bm.title)}</b>` : ""}</div>`}<button class="${rc ? "ghost" : "primary go"} wide" data-a="close">${V("go", "Keep going")}</button><button class="ghost wide slim" style="margin-top:8px" data-a="sharewin">Make a share card</button></div>`;
  });
}
/* shareCard() opens the full share card. shareCardBase() is the part from this file. */
function shareCard(title, lines) {
  const r = shareCardBase(title, lines);
  if (typeof adPlainSheet === "function") adPlainSheet(); /* addon.js: a sheet for sharing has the standard look */
  return r;
}
function shareCardBase(title, lines) {
  const safe = (lines || []).filter(l => l && !/\$/.test(l)).slice(0, 4),
    txt =
      [title]
        .concat(safe)
        .map(l => String(l).replace(/[.!?]+$/, ""))
        .join(". ") + ". SLAM the Game: your money, one small step at a time.";
  W = { kind: "share", o: { txt }, copied: false };
  sheet(
    () =>
      head("Share card", "Screenshot this") +
      `<div class="levelup sharecard"><div class="eyebrow">SLAM the Game</div><div class="medal">✓</div><h2>${esc(title)}</h2>${safe.map(l => `<div class="small">${esc(l)}</div>`).join("")}<div class="tiny" style="margin-top:12px;opacity:.85">Your money, one small step at a time. Free.</div></div><div class="tiny muted">Take a screenshot to post it. Dollar amounts never go on a share card.</div><div class="tile small">${esc(txt)}</div><button class="primary wide" data-a="copyshare">${W && W.copied ? "Copied ✓" : "Copy the words"}</button><button class="ghost wide" data-a="close">Done</button>`
  );
}
function timeBadges(c, d, got) {
  const tl = timeLedger(c, d);
  if (!c.placed || !tl.rm || !(c.inv > 0)) return;
  [
    [tl.wage > 0 && tl.rw && tl.minsDay >= 1, "tw1", "Your money does a minute of your job every day"],
    [tl.wage > 0 && tl.rw && tl.minsDay >= 60, "tw60", "Your money does an hour of your job every day"],
    [tl.covers >= 1, "twpay", "Your money earns a whole paycheck"],
    [tl.cross && tl.rw, "twx", "Crossover: your money out-earns you by the hour"],
  ].forEach(x => {
    if (x[0]) {
      const b = addBadge(c, x[1], x[2]);
      if (b) got.push(b);
    }
  });
}
