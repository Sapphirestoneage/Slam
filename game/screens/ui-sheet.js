/* ============================================================================
   SLAM the Game: screens/ui-sheet.js
   PURPOSE     The sheet: how a sheet opens, draws and closes, the heading of a sheet, the
               info sheet, and the sheets of a map node and of a skill.
   OUTPUT      12 functions. Names: sheet, sheetBase, drawSheet, drawSheetOnce, closeSheet,
               closeSheetQuiet, closeSheetBase, head, infoSheet, AUTO, wordsBox, nodeSheet,
               skillSheet, skillSheetBase.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- sheets ---------- */
/* OPEN A SHEET.
   sheet(fn) is the full function. fn returns the HTML of the sheet.
   sheetBase(fn) opens the sheet and records nothing. ux.js uses it to go back to a sheet. */
function sheet(fn) {
  const was = !!SH;
  sheetBase(fn);
  if (typeof sheetUx === "function") sheetUx(fn, was); /* ux.js: the resume note, the browser history, the chips */
  if (typeof tkChipSafe === "function") tkChipSafe(); /* testkit.js: the chip of a test task */
  if (typeof sheetQuest === "function") sheetQuest(fn); /* questlog.js: the trail of the last screens */
  if (typeof sheetRippleStart === "function") sheetRippleStart(was); /* feel.js: the profile before the answers */
  if (typeof tourPause === "function") tourPause(); /* tour.js: the card of the tour waits while a sheet is open */
}
function sheetBase(fn) {
  SH = fn;
  drawSheet();
}
/* DRAW THE OPEN SHEET.
   drawSheet() is the full function. It calls each part by name.
   tidy.js can draw the sheet two times. The second time, the question that the player must answer next is open.
   drawSheetOnce() draws the sheet one time. drawSheetBase() is the part from this file. It is farther down. */
function drawSheet() {
  if (typeof drawSheetTidy === "function") drawSheetTidy(drawSheetOnce); /* tidy.js: one question open at a time */
  else drawSheetOnce();
  if (typeof adLook === "function") adLook(); /* addon.js: set the look again */
}
function drawSheetOnce() {
  drawSheetBase();
  if (typeof drawSheetUx === "function") drawSheetUx(); /* ux.js: the button "Back", the button "Look up a word" */
  if (typeof drawSheetNav === "function") drawSheetNav(); /* nav.js: the trail, and the row Back / Forward / Close */
  if (typeof drawSheetStars === "function") drawSheetStars(); /* stars.js: paint the canvas of the galaxy */
  if (typeof drawSheetQuest === "function") drawSheetQuest(); /* questlog.js: the exact spot of a round */
  if (typeof drawSheetCb === "function") drawSheetCb(); /* couldbe.js: the short animation of the two top numbers */
}
/* CLOSE THE SHEET.
   closeSheet() is the full function. It calls each part by name.
   closeSheetQuiet() closes the sheet and makes no step in the browser history. ux.js uses it when the browser goes back.
   closeSheetBase() is the part from this file. */
function closeSheet() {
  if (typeof closeSheetNav === "function") closeSheetNav(); /* nav.js: forget the trail of sheets */
  const was = !!SH;
  closeSheetQuiet();
  /* ux.js: the resume note, the browser history, the chips */
  if (typeof closeSheetUx === "function") closeSheetUx(was);
  if (typeof closeSheetAddon === "function") closeSheetAddon(); /* addon.js: go back to the look of the player */
  if (typeof tkChipSafe === "function") tkChipSafe(); /* testkit.js: the chip of a test task */
  if (typeof tourKeep === "function") tourKeep(); /* tour.js: the card of the tour is back */
}
function closeSheetQuiet() {
  closeSheetBase();
  if (typeof closeSheetCloud === "function") closeSheetCloud(); /* cloud.js: draw a change that waited */
}
function closeSheetBase() {
  SH = null;
  W = null;
  drawSheet();
}
const head = (small, title) =>
  `<div class="row between"><span class="tiny muted">${small}</span><button class="ghost slim" data-a="close">Close</button></div>${title ? `<h2>${title}</h2>` : ""}`;

function infoSheet(k) {
  const p = k.split(":"),
    kind = p[0],
    key = p.slice(1).join(":");
  let h = "";
  if (kind === "era") {
    const e = ERAS[+key];
    h =
      head("Era " + key, eraN(+key)) +
      `<div class="small">${e.one}</div><div class="tile"><div class="small"><b>Is this you?</b></div>${e.is.map(x => `<div class="small">• ${x}</div>`).join("")}</div><div class="small muted"><b>How you get here:</b> ${e.gate}.</div>`;
  } else if (kind === "chap") {
    const ch = CHAPTERS.find(x => x.n === key);
    h =
      head("Chapter of life", ch.n) +
      `<div class="small">${ch.one}</div><div class="tile"><div class="small"><b>Is this you?</b></div>${ch.is.map(x => `<div class="small">• ${x}</div>`).join("")}</div><div class="small"><b>Not quite?</b> Pick the one that fits better.</div><div class="stack">${CHAPTERS.filter(
        x => x.n !== key
      )
        .map(
          x =>
            `<button class="rowbtn" data-a="chapset" data-v="${x.n}"><span><b>${x.n}</b><div class="tiny muted">${x.one}</div></span></button>`
        )
        .join(
          ""
        )}</div>${C().chapter ? `<button class="ghost slim" data-a="chapset" data-v="">Let the game decide</button>` : ""}`;
  } else if (kind === "region") {
    const r = REGIONS.find(x => x.id === key);
    h =
      head("Skill area", r.n) +
      `<div class="small">${r.one}</div><div class="tile">${regionTrees(key)
        .map(t => `<div class="small"><b>${esc(trackN(t))}:</b> ${TREE_ONE[t] || ""}</div>`)
        .join("")}</div>`;
  } else {
    const g = GLOSS[key];
    h = head("In plain words", g[0]) + `<div class="small">${g[1]}</div>`;
  }
  sheet(() => h + `<button class="primary wide" data-a="close">Got it</button>`);
}

const AUTO = ["sf_little", "sf_bige", "cd_gone", "cd_first", "cd_list"];
function wordsBox(txt) {
  let ts = termsIn(txt);
  if (ts.includes("Roth IRA")) ts = ts.filter(x => x !== "IRA");
  return ts.length
    ? `<div class="tile"><div class="tiny muted">Words on this page</div>${ts.map(k => `<div class="small"><b>${k}:</b> ${GLOSSARY[k]}</div>`).join("")}</div>`
    : "";
}
function nodeSheet(id) {
  const n = NODES.find(x => x.id === id),
    hw = NODE_HOW[id];
  W = { kind: "node", id };
  sheet(() => {
    const c = C(),
      rk = rank(id),
      auto = AUTO.includes(id),
      go = hw && hw.go;
    return (
      head((n.t === "cd" ? "Debt" : "Safety") + " · " + n.tier, stepThemed(id) || n.n) +
      `${stepThemed(id) ? `<div class="tiny muted">${esc(n.n)}</div>` : ""}<div class="small">${n.why}</div>
 <div class="tile"><div class="small"><b>How to do it</b></div>${hw.how.map((x, i) => `<div class="small">${i + 1}. ${x}</div>`).join("")}</div>
 ${go && rk < n.r ? `<button class="primary wide go" data-a="${go[1]}" data-v="${go[2]}">${go[0]}</button>` : ""}
 ${rk < n.r && !auto ? `<div class="row wrap"><button class="ghost slim" data-a="already" data-v="${id}">I already did this</button><button class="ghost slim" data-a="na" data-v="${id}">Doesn't apply to me</button></div>` : ""}
 <div class="grid2"><div class="tile"><div class="tiny muted">Takes</div><b>${n.e}</b></div><div class="tile"><div class="tiny muted">You get</div><b>${n.w}</b></div></div>
 ${n.rl ? `<div class="tile"><div class="tiny muted">Levels</div>${n.rl.map((l, i) => `<div class="small">${i < rk ? "Done" : "Level " + (i + 1)}: ${l}</div>`).join("")}${pips(n.r, rk)}</div>` : ""}
 ${auto && rk < n.r ? `<div class="tiny muted">This one finishes itself as your numbers change. Nothing to tick.</div>` : ""}
 ${wordsBox(n.n + " " + n.why + " " + hw.how.join(" "))}
 <div class="row wrap">${rk >= n.r ? `<span class="pill buff">Done</span>` : auto ? "" : `<button class="${go ? "ghost" : "primary go"}" data-a="rankup" data-v="${id}">I did ${n.rl ? "the next level" : "it"}</button>`}${rk < n.r ? `<button class="ghost" data-a="park" data-v="${id}">Not yet</button>` : ""}${(c.nodes[id] || 0) > 0 ? `<button class="ghost" data-a="undo" data-v="${id}">Undo one</button>` : ""}</div>`
    );
  });
}

/* skillSheet(id) opens the full sheet of one skill. skillSheetBase(id) is the part from this file. */
function skillSheet(id) {
  skillSheetBase(id);
  /* connect.js: the place of the skill in the picture */
  if (typeof skillSheetConnect === "function") skillSheetConnect(id);
}
function skillSheetBase(id) {
  const p = id.split(":"),
    t = p[0],
    i = +p[1],
    s = SKILLS[t].skills[i],
    c = C();
  c.viewed = (c.viewed || 0) + 1;
  W = { kind: "skill", id, nudge: true };
  sheet(() => {
    const c = C(),
      done = skillDone(c, id),
      tdy = todayISO(),
      all = candidates(c, D, tdy),
      bm = all[0],
      me = all.find(x => x.id === id),
      g = treeGate(c, D, t),
      off = !c.garden.includes(t) || g,
      isBest = bm && bm.id === id,
      saved = c.saved.includes(id),
      b = Math.floor(i / (treeSize(t) / 5));
    return (
      /* a short tree has one step for each level: the number is said once */
      head(
        esc(trackN(t)) + " · Level " + (b + 1),
        (typeof treeShort === "function" && treeShort(t) ? "" : i + 1 + ". ") + esc(stepThemed(id) || s[0])
      ) +
      (stepThemed(id) ? `<div class="tiny muted">${esc(s[0])}</div>` : "") +
      `${W && W.nudge && !done && !isBest && off && bm ? `<div class="banner small"><b>Sure about this one?</b> ${g ? esc(g.why) + " " : "This track isn't in your focus. "}Step 1 on your path is <b>${esc(bm.title)}</b>.<div class="row wrap" style="margin-top:8px"><button class="gold slim" data-a="best">Take me there</button><button class="ghost slim" data-a="nudgeoff">Stay here</button></div></div>` : ""}
 <div class="tile"><div class="tiny muted">What to do</div><div class="small">${esc(s[1])}</div></div>${s[3] ? `<div class="tile"><div class="tiny muted">Why it matters</div><div class="small">${esc(s[3])}</div></div>` : ""}
 <div class="tile"><div class="tiny muted">How you know it's done</div><div class="small">${esc(s[2])}</div></div>
 ${me ? `<div class="row between small"><span>${EFFT[me.eff]} · ${esc(me.tag)}</span><span>Efficiency <b>${me.score}</b> ${ib("term:eff")}</span></div>` : ""}
 ${wordsBox(s[0] + " " + s[1] + " " + s[2] + " " + s[3])}
 ${typeof gdMentorPart === "function" ? gdMentorPart(c, id) : "" /* guild.js: a mentor who finished this track */}${typeof bcStepPart === "function" ? bcStepPart(c, id) : "" /* life.js: a book for this step */}
 <div class="row wrap">${done ? `<span class="pill buff">Done</span>${c.skills[id] ? `<button class="ghost" data-a="skillundo" data-v="${id}">Undo</button>` : ""}` : `<button class="primary go" data-a="skilldone" data-v="${id}">I did this</button><button class="ghost" data-a="savelater" data-v="${id}">${saved ? "Remove from my list" : "Save for later"}</button><button class="ghost" data-a="park" data-v="${id}">Not yet</button><button class="ghost" data-a="already" data-v="${id}">Already done</button><button class="ghost" data-a="na" data-v="${id}">Doesn't apply to me</button>`}</div>` +
      (typeof pfStepPart === "function" ? pfStepPart(c, id, done) : "") /* life.js: the proof of a done step */
    );
  });
}
