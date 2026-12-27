/* ============================================================================
   SLAM the Game: features/wipboard.js
   PURPOSE     The card board (run SLAM-GAME-ALL-1, order item 5): the player's Next Steps as cards in four
               columns (To do, In play, Waiting on someone, Done), with a limit on how many cards are in
               play at one time. The limit is the point of the board: few things at once, so each one gets
               finished. When the limit is reached, a card moves in only after one moves out.
   INPUT       The profile: c.x.plan (the steps of Next Steps: the same list, not a copy; st is todo, doing,
               wait, done or na) and c.x.wip = the limit, 1 to 4. Old saves have no limit: 3. The open
               sheet (W.kind): wipboard, with W.msg.
   OUTPUT      Functions: wipLimit, wipOf, wipMove, wipSheet, wipBook. A part of a function in another file: planTabWip
               (planTab in planner.js). Actions (ACT): wipboard, wiplimit, wipadd,
               wipgo, wipback, wipdone. Menu: "The card board".
   DEPENDS ON  screens/planner.js (plX, plOpen, plTidy, plReadyBase, plStore, plMark: Next Steps),
               core/engine.js (derive, todayISO), screens/ui.js, features/kit.js, features/book.js.
   RULES       A card is a step of Next Steps: a move here shows there, and the other way round. The board
               never moves a card by itself. More cards in play than the limit (started on another screen)
               is said as a count, with no verdict. A card that waits on someone else is not in play. No
               math and no money number. The two or three things at once is the usual limit of a personal
               task board (Personal Kanban, Jim Benson and Tonianne DeMaria Barry); the player sets it.
   ========================================================================= */
const WIP_LIMITS = [1, 2, 3, 4],
  WIP_READY = 3 /* the steps offered from the path */,
  WIP_DONE = 5; /* the finished cards shown */
function wipLimit(c) {
  const n = c.x && c.x.wip;
  return WIP_LIMITS.includes(n) ? n : 3;
}
/* THE BOARD: { limit, todo, play, wait, done, ready, room (cards that can still move in), over }. */
function wipOf(c) {
  const P = plX(c).plan,
    by = st => P.filter(p => p.st === st),
    play = by("doing"),
    limit = wipLimit(c);
  return {
    limit,
    todo: P.filter(p => plOpen(p) && p.st !== "doing" && p.st !== "wait"),
    play,
    wait: by("wait"),
    done: by("done")
      .sort((a, b) => ((a.doneOn || "") < (b.doneOn || "") ? 1 : -1))
      .slice(0, WIP_DONE),
    ready: G.demo ? [] : plReadyBase(c).slice(0, WIP_READY),
    room: Math.max(0, limit - play.length),
    over: Math.max(0, play.length - limit),
  };
}
/* Move one card. to: "doing", "todo" or "done". Gives "" when it moved, else the words that say why not. */
function wipMove(c, id, to) {
  const p = plX(c).plan.find(x => x.id === id);
  if (!p || !plOpen(p) || p.st === to) return "";
  if (to === "doing" && wipOf(c).room < 1) return wipFull(c);
  if (to === "done") {
    plMark(c, p, "done");
    return "";
  }
  p.st = to;
  save();
  return "";
}
function wipFull(c) {
  const B = wipOf(c),
    n = B.play.length;
  return (
    (n === 1 ? "1 card is in play" : n + " cards are in play") +
    ", and your limit is " +
    B.limit +
    ". Finish one, or put one back, and this one can move in."
  );
}
function wipCard(p, btns) {
  return `<div class="tile stack wipcard" style="gap:6px" data-fid="wip:${esc(p.id)}"><b class="small">${esc(p.t)}</b>${p.st === "wait" && p.who ? `<div class="tiny muted">Waiting on ${esc(p.who.toLowerCase())}</div>` : p.mins && p.st !== "done" ? `<div class="tiny muted">About ${p.mins} min</div>` : ""}${btns ? `<div class="row wrap" style="gap:6px">${btns}</div>` : ""}</div>`;
}
const wipBtn = (a, id, t, main) =>
  `<button class="${main ? "primary" : "ghost"} slim" data-a="${a}" data-v="${esc(id)}" style="min-height:44px">${t}</button>`;
function wipCol(id, title, note, cards, empty) {
  return `<div class="card stack wipcol" style="gap:8px" data-col="${id}"><div class="row between" style="gap:8px"><h3 style="margin:0">${title}</h3><span class="tiny muted">${note}</span></div>${cards.length ? cards.join("") : `<div class="small muted">${empty}</div>`}</div>`;
}
function wipSheet() {
  const c = C(),
    B = wipOf(c),
    n = B.play.length,
    full = B.room < 1;
  return (
    head("Next Steps", "The card board") +
    `<div class="small muted">Your Next Steps as cards. Only a few are in play at one time, so each one gets finished before a new one starts. You move the cards.</div>` +
    `<div class="field"><div class="small">How many cards can be in play at one time?</div><div class="chips" data-fid="wip:limit">${WIP_LIMITS.map(k => `<button class="chip ${B.limit === k ? "on" : ""}" data-a="wiplimit" data-v="${k}" aria-pressed="${B.limit === k}">${k}</button>`).join("")}</div></div>` +
    (W.msg ? `<div class="banner small" data-fid="wip:msg" role="status">${esc(W.msg)}</div>` : "") +
    `<div class="wipgrid">` +
    wipCol(
      "play",
      "In play",
      `<span data-fid="wip:count">${n} of ${B.limit}</span>`,
      (B.over
        ? [
            `<div class="tiny" data-fid="wip:over">${B.over} more than your limit. Put ${B.over === 1 ? "one" : "some"} back, or raise the limit.</div>`,
          ]
        : []
      ).concat(
        B.play.map(p =>
          wipCard(
            p,
            wipBtn("wipdone", p.id, "Done", true) +
              (p.a && p.a !== "none" ? wipBtn("plgo", p.id, "Open it") : "") +
              wipBtn("wipback", p.id, "Put back")
          )
        )
      ),
      "Nothing is in play. Move one card in."
    ) +
    wipCol(
      "todo",
      "To do",
      String(B.todo.length),
      B.todo.map(p => wipCard(p, wipBtn("wipgo", p.id, "Move into play", !full && !n))),
      "No card waits here. Add one from your path below."
    ) +
    (B.wait.length
      ? wipCol(
          "wait",
          "Waiting on someone",
          "not in play",
          B.wait.map(p => wipCard(p, wipBtn("wipgo", p.id, "Back in play"))),
          ""
        )
      : "") +
    wipCol(
      "done",
      "Done",
      "the last " + WIP_DONE,
      B.done.map(p => wipCard(p)),
      "The cards you finish land here."
    ) +
    `</div>` +
    (B.ready.length
      ? `<div class="card stack" style="gap:8px" data-fid="wip:ready"><h3 style="margin:0">From your path</h3><div class="tiny muted">The next steps the game has for you. Add one to To do.</div>${B.ready.map(p => `<div class="row between" style="gap:8px"><span class="small" style="min-width:0">${esc(p.t)}</span>${wipBtn("wipadd", p.id, "Add")}</div>`).join("")}</div>`
      : "") +
    `<div class="tiny muted">These are the cards of Next Steps. A day, a time or "waiting on someone" is set there.</div><button class="ghost slim" data-a="go" data-v="plan" style="min-height:44px">Open Next Steps</button>` +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* Part of planTab() in planner.js. One row on Next Steps that opens the board. */
function planTabWip(h) {
  const c = C(),
    line = '<div class="tiny muted" style="text-align:center">Not done? It rolls';
  if (!c || G.demo || h.indexOf(line) < 0) return h;
  const B = wipOf(c);
  return h.replace(
    line,
    m =>
      `<button class="rowbtn" data-a="wipboard" data-fid="wip:row"><span style="min-width:0"><b>The card board</b><div class="tiny muted">${B.play.length} of ${B.limit} in play</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>` +
      m
  );
}
/* The rows of the spreadsheet of the plan: the limit and the counts. */
function wipBook(c) {
  if (!(c.x && Array.isArray(c.x.plan) && c.x.plan.length)) return { title: "The card board", rows: [] };
  const B = wipOf(c);
  return {
    title: "The card board",
    rows: [
      { id: "wip_limit", label: "Cards in play at one time, your limit", v: B.limit, note: "Your pick." },
      { id: "wip_play", label: "Cards in play", v: B.play.length },
      { id: "wip_todo", label: "Cards to do", v: B.todo.length },
      { id: "wip_wait", label: "Cards that wait on someone", v: B.wait.length },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(wipBook) < 0) BOOK_PARTS.push(wipBook);

kitScreen(
  "wipboard",
  "The card board",
  "Your Next Steps as cards: to do, in play, waiting, done.",
  "You set how many can be in play at one time. A new card moves in when one moves out."
);
/* Do one move, then draw the board again with its words. */
function wipDo(id, to) {
  W.msg = wipMove(C(), id, to);
  drawSheet();
}
Object.assign(ACT, {
  wipboard: () => {
    if (plTidy(C())) save();
    W = { kind: "wipboard", msg: "" };
    sheet(wipSheet);
  },
  wiplimit: t => {
    const n = +t.dataset.v,
      c = C();
    if (!WIP_LIMITS.includes(n)) return;
    plX(c).wip = n;
    W.msg = "";
    save();
    drawSheet();
  },
  /* data-v: the id of a step of the path ("c:..."): it goes to To do */
  wipadd: t => {
    const c = C(),
      p = plReadyBase(c).find(x => x.id === t.dataset.v);
    if (!p) return;
    plStore(c, p);
    W.msg = "";
    save();
    drawSheet();
  },
  wipgo: t => wipDo(t.dataset.v, "doing"),
  wipback: t => wipDo(t.dataset.v, "todo"),
  wipdone: t => wipDo(t.dataset.v, "done"),
});
kitMenu("The card board", "wipboard", "Your Next Steps as cards, with a limit on how many are in play", "play");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("wipboard") < 0) grp[3].splice(grp[3].indexOf("play") + 1, 0, "wipboard");
}
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.wipboard = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.wipboard = "kanban board cards tasks steps limit in play in progress focus to do";
