/* ============================================================================
   SLAM the Game: features/twophones.js
   PURPOSE     The screen of "One plan, two phones": each person signs in to their own account, and both
               change the same plan. Share a person of this game, invite one more person by a link, join by a
               link, see who changed what, put the earlier value back, leave.
   INPUT       The game: C() (the person on screen), G.chars. The open sheet (W.kind): duo. The rules and the
               sync of account/duo.js. The taps of the player (the actions in OUTPUT).
   OUTPUT      Functions: duoSheet, duoState, duoNoteLine, duoOpenCode, duoPaint, duoBoot. Parts of functions in
               other files: homeTogetherNote (homeQuadTop in ux.js), profSheetTogether (profSheet in profiles.js),
               mePeopleTogether (meTabPeople in profiles.js). Actions (ACT): duo, duoshare, duoinvite, duocopy,
               duosend, duounlink, duojoin, duojoinno, duouse, duocheck, duoleave, duoleaveyes, duoleaveno. Menu: "One plan,
               two phones".
   DEPENDS ON  core/report.js, account/duo.js, account/supa.js, screens/ui.js, screens/planner.js.
   RULES       This file does no math and keeps no data of its own. A game with no account sees one calm
               card and a way to make an account; nothing else changes for it.
   ========================================================================= */
/* Where the player stands: demo, guest, coach (inside a client's game), waits (the database part is not
   switched on), invited (a link waits), solo (signed in, this person is not shared), shared. */
function duoState() {
  if (typeof G === "undefined" || !G) return "guest";
  if (G.demo && !duoJoinCode()) return "demo";
  if (typeof SUPA !== "undefined" && SUPA && SUPA.as) return "coach";
  if (!duoMe()) return "guest";
  if (duoJoinCode()) return "invited";
  const c = C();
  if (c && c.shared && c.shared.id) return "shared";
  return DUO.off ? "waits" : "solo";
}
const DUO_ERR = {
  waits: "This part is not switched on yet. Your game works as before, on this phone and in your account.",
  offline:
    "This phone could not reach your account just now. Your changes are kept here, and they go out when it is back online.",
  gone: "You are not on this plan now. Your copy of it is still here.",
  code: "This invite link was used already, or it is more than 7 days old. Ask for a new link.",
  full: "This plan has all the people it can hold (6).",
  large: "This plan is too large to share whole. Nothing changed on this phone.",
  unlink: "Cancelling a link is not switched on yet. The link stops working by itself 7 days after it was made.",
};
function duoErrLine() {
  return DUO.err && DUO_ERR[DUO.err]
    ? `<div class="tile small" role="status" data-fid="duo:err">${DUO_ERR[DUO.err]}</div>`
    : "";
}
function duoNameBox(v) {
  return `<div class="field"><label class="small" for="duoname">The name the other person sees for you</label><input id="duoname" type="text" maxlength="40" autocomplete="given-name" value="${esc(v || "")}" placeholder="For example: Sam" style="border:1px solid var(--line);border-radius:10px;padding:10px;min-height:44px;background:var(--panel2);color:inherit;width:100%"></div>`;
}
function duoNameRead() {
  const el = typeof document !== "undefined" && document.getElementById ? document.getElementById("duoname") : null;
  return String((el && el.value) || (W && W.name) || duoMyName() || "")
    .trim()
    .slice(0, 40);
}
/* One note as one line of words, with the one button it offers. live: the note is still about the value the plan
   has now (duoNoteLive in duo.js); an older note keeps its words and loses its button. */
function duoNoteLine(n, id, now, live) {
  const ago = duoAgo(n.at, now);
  if (n.kind === "joined" || n.kind === "left")
    return `<div class="tile small" data-fid="duo:note" data-kind="${n.kind}"><b>${esc(n.name || duoWho(id, n.by))}</b> ${n.kind === "joined" ? "joined this plan. You both see and change it now." : "left this plan and kept a copy. A change here no longer reaches their phone."} <span class="tiny muted">${esc(ago)}</span></div>`;
  const who = n.name || duoWho(id, n.by),
    what = duoLabel(n.key),
    theirs = duoValText(n.key, duoUnwrap(n.theirs)),
    mine = duoValText(n.key, duoUnwrap(n.mine));
  let line, btn;
  if (n.kind === "both") {
    line = `You and ${esc(who)} both changed <b>${esc(what)}</b>. Yours is kept${mine ? ": " + esc(mine) : ""}. ${esc(who)}'s was ${theirs ? esc(theirs) : "different"}.`;
    btn = `Use ${esc(who)}'s${theirs ? ": " + esc(theirs) : ""}`;
  } else {
    line = `${esc(who)} changed <b>${esc(what)}</b>${theirs ? " to " + esc(theirs) : ""}.${mine && mine !== theirs ? " Before: " + esc(mine) + "." : ""}`;
    btn = `Put ${mine && mine !== theirs ? esc(mine) : "the earlier one"} back`;
  }
  return `<div class="tile stack" style="gap:6px" data-fid="duo:note"><div class="small">${line} <span class="tiny muted">${esc(ago)}</span></div>${
    n.done
      ? `<div class="tiny muted">Done ✓ ${n.kind === "both" ? "Theirs is in the plan now." : "The earlier one is back in the plan."}</div>`
      : live === false
        ? `<div class="tiny muted" data-fid="duo:old">${esc(what)} changed again after this.</div>`
        : `<button class="ghost slim" data-a="duouse" data-v="${esc(n.id)}" style="align-self:flex-start;min-height:44px">${btn}</button>`
  }</div>`;
}
function duoSheet() {
  const w = W || {},
    st = duoState(),
    c = C(),
    /* the mark tells feel.js to keep its strip "What this answer moved" off this sheet: a number here moved
       because the plan came in, or the other person changed it, and the notes below say so */
    top = head("People", "One plan, two phones") + `<span data-gfrip="off" hidden></span>`,
    close = `<button class="ghost wide slim" data-a="close">Close</button>`,
    how = `<div class="tile stack small" style="gap:6px" data-fid="duo:how"><div><b>1.</b> Each of you signs in to your own account, on your own phone.</div><div><b>2.</b> You both see and change the same plan.</div><div><b>3.</b> When one of you changes a number, the other phone says who changed it, and can put the earlier number back.</div></div>`;
  /* a person who came by a link that no longer works reads why, and is not offered a different thing */
  if (DUO.err === "code" && st !== "shared" && st !== "invited")
    return top + `<div class="tile small" role="status" data-fid="duo:err">${DUO_ERR.code}</div>` + close;
  if (st === "demo")
    return (
      top +
      `<div class="tile small">This is the sample game. Start your own game first. Then you can share it with one more person.</div>` +
      close
    );
  if (st === "coach")
    return (
      top +
      `<div class="tile small">You are inside another person's game. Only that person can share it from their own phone.</div>` +
      close
    );
  if (st === "guest")
    return (
      top +
      (duoJoinCode()
        ? `<div class="tile small" data-fid="duo:inv"><b>You were invited to a shared plan.</b> Make your own account, or sign in, and the plan opens.</div>`
        : how) +
      `<div class="small muted">Your game is on this device only, and it stays as it is. To share one plan, each person needs their own free account.</div>` +
      (typeof ACT.doorsave === "function"
        ? `<button class="primary wide" data-a="doorsave">Make my free account</button>`
        : "") +
      close
    );
  if (st === "waits") return top + how + duoErrLine() + close;
  if (st === "invited")
    return (
      top +
      `<div class="tile small" data-fid="duo:inv"><b>You were invited to a shared plan.</b> It comes into your game as one more person. You both see and change it. Your other people in this game stay yours.</div>` +
      duoNameBox(w.name || duoMyName()) +
      duoErrLine() +
      `<button class="primary wide" data-a="duojoin"${w.busy ? " disabled" : ""}>${w.busy ? "One moment" : "Join the plan"}</button><button class="ghost wide slim" data-a="duojoinno">Not now</button>`
    );
  if (st === "solo")
    return (
      top +
      how +
      `<div class="small muted" data-fid="duo:all">The other person sees everything in <b>${esc(c.name)}</b>: each number, list and note. Other people in your game stay yours. A plan holds up to 6 people, and each person on it can invite one more.</div>` +
      duoNameBox(w.name || duoMyName()) +
      duoErrLine() +
      `<button class="primary wide" data-a="duoshare"${w.busy || w.probe ? " disabled" : ""}>${w.busy || w.probe ? "One moment" : "Share " + esc(c.name) + " with one more person"}</button>` +
      close
    );
  /* shared */
  const id = c.shared.id,
    m = duoMem(id, true),
    me = duoMe(),
    names = Object.keys(m.names || {}),
    wait = duoWaiting(c),
    now = Date.now(),
    notes = (m.notes || []).slice(0, 8),
    /* the open invite link of this person: read from the database when it can be, so a used link is gone */
    code = (m.invRead ? (m.inv || [])[0] : w.code) || "";
  if (w.leave)
    return (
      top +
      `<div class="tile small" data-fid="duo:leave"><b>Leave this plan?</b> You keep a copy of ${esc(c.name)} in your game. ${names.length > 1 ? "The other person keeps the plan. From then on, a change on one phone does not reach the other." : "You are the only person on it, so the shared plan ends."}</div><button class="primary wide" data-a="duoleaveyes">Leave, and keep my copy</button><button class="ghost wide slim" data-a="duoleaveno">Stay on the plan</button>`
    );
  const off = DUO.err === "offline",
    status =
      DUO.err === "gone"
        ? DUO_ERR.gone
        : wait
          ? `${wait} ${wait === 1 ? "change waits" : "changes wait"} to go to the other phone. ${off ? (wait === 1 ? "It goes" : "They go") + " when this phone is back online." : (wait === 1 ? "It goes" : "They go") + " in a moment."}`
          : !m.at
            ? "Checking the plan."
            : names.length > 1
              ? (names.length === 2 ? "Both phones have" : "Each phone has") +
                " the same plan. Checked " +
                duoAgo(m.at, now) +
                "."
              : "You are the only person on this plan now. Checked " + duoAgo(m.at, now) + ".";
  return (
    top +
    `<div class="tile stack" style="gap:4px" data-fid="duo:st"><b class="small">${esc(c.name)} is a shared plan</b><div class="tiny muted" role="status">${esc(status)}</div></div>` +
    (DUO.err === "gone" ? `<button class="primary wide" data-a="duoleaveyes">Keep my copy as my own</button>` : "") +
    `<b class="small" style="margin-top:6px">People on this plan</b><div class="stack" style="gap:6px">${
      names.length
        ? names
            .map(
              u =>
                `<div class="tile small" data-fid="duo:m">${esc(m.names[u])}${u === me ? ` <span class="tiny muted">(you)</span>` : ""}</div>`
            )
            .join("")
        : `<div class="tile tiny muted">The names show after the first check.</div>`
    }</div>` +
    (code
      ? `<div class="tile stack" style="gap:6px" data-fid="duo:link"><b class="small">The invite link</b><div class="tiny muted">It works one time, for 7 days. Send it to the one person you want on this plan. They make their own account, and the plan opens on their phone.</div><input id="duolink" type="text" readonly aria-label="The invite link" value="${esc(duoLink(code))}" style="border:1px solid var(--line);border-radius:10px;padding:10px;min-height:44px;background:var(--panel2);color:inherit;width:100%"><div class="row" style="gap:8px;flex-wrap:wrap"><button class="primary slim" data-a="duocopy" style="min-height:44px">${w.copied ? "Copied ✓" : "Copy the link"}</button>${typeof navigator !== "undefined" && navigator.share ? `<button class="ghost slim" data-a="duosend" style="min-height:44px">Send it</button>` : ""}<button class="ghost slim" data-a="duounlink" style="min-height:44px"${w.busy ? " disabled" : ""}>Cancel this link</button></div></div>`
      : (w.unlinked
          ? `<div class="tile tiny muted" role="status" data-fid="duo:unlinked">That link no longer works.</div>`
          : "") +
        (names.length > 1
          ? `<div class="tiny muted" data-fid="duo:room">This plan holds up to 6 people. Each person on it can invite one more.</div><button class="ghost slim" data-a="duoinvite" style="align-self:flex-start;min-height:44px"${w.busy ? " disabled" : ""}>${w.busy ? "One moment" : "Invite another person"}</button>`
          : `<button class="primary wide slim" data-a="duoinvite"${w.busy ? " disabled" : ""}>${w.busy ? "One moment" : "Get the invite link"}</button>`)) +
    (DUO.err && DUO.err !== "gone" && !(off && wait) ? duoErrLine() : "") +
    (m.big && m.big.length
      ? `<div class="tile tiny muted" data-fid="duo:big">Too large to share, so it stays on this phone: ${m.big.map(k => esc(duoLabel(k))).join(", ")}.</div>`
      : "") +
    `<b class="small" style="margin-top:6px">What changed</b>` +
    (notes.length
      ? `<div class="stack" style="gap:6px">${notes.map(n => duoNoteLine(n, id, now, duoNoteLive(c, m, n))).join("")}</div>`
      : `<div class="tile tiny muted" data-fid="duo:none">Nothing from the other phone yet. A change shows here with the name of who made it.</div>`) +
    `<div class="row" style="gap:8px;flex-wrap:wrap"><button class="ghost slim" data-a="duocheck" style="min-height:44px">Check now</button><button class="ghost slim" data-a="duoleave" style="min-height:44px">Leave this plan</button></div>` +
    close
  );
}
/* The open invite link of the person on screen, as the sheet shows it. */
function duoOpenCode() {
  const c = C(),
    m = duoMem(c && c.shared && c.shared.id);
  return (m && m.invRead ? (m.inv || [])[0] : W && W.code) || "";
}
/* Draw again after a round of the sync: the open sheet, or Home. */
function duoPaint() {
  try {
    if (typeof SH !== "undefined" && SH === duoSheet) drawSheet();
    else if (typeof SH !== "undefined" && !SH && typeof render === "function") render();
  } catch (e) {
    report(e, "twophones.js: duoPaint");
  }
}
/* The notes of the person on screen that were not looked at yet. */
function duoFresh(c) {
  const m = duoMem(c && c.shared && c.shared.id);
  return m ? (m.notes || []).filter(n => !n.seen) : [];
}
/* Part of homeQuadTop() in ux.js. One slim row directly under the four top numbers of Home: an invite that waits, or the
   latest word from the other phone (a change, a person who joined or left). "" when there is none. */
function homeTogetherNote() {
  try {
    if (!duoMe()) return "";
    if (duoJoinCode())
      return `<div class="homerow rskeep" data-fid="duo:homeinv" style="justify-content:space-between;align-items:center;gap:8px"><span class="small"><b>You were invited to a shared plan</b></span><button class="ghost" data-a="duo" style="min-height:44px;white-space:nowrap">Open</button></div>`;
    const c = C(),
      F = duoFresh(c);
    if (!F.length) return "";
    const n = F[0],
      id = c.shared.id,
      who = n.name || duoWho(id, n.by);
    return `<div class="homerow rskeep" data-fid="duo:home" style="justify-content:space-between;align-items:center;gap:8px"><span class="small"><b>${esc(who)} ${n.kind === "joined" ? "joined your plan" : n.kind === "left" ? "left your plan" : "changed " + esc(duoLabel(n.key))}</b><div class="tiny muted">${esc(duoAgo(n.at))}${F.length > 1 ? " · and " + (F.length - 1) + " more" : ""}</div></span><button class="ghost" data-a="duo" style="min-height:44px;white-space:nowrap">See</button></div>`;
  } catch (e) {
    report(e, "twophones.js: homeTogetherNote");
    return "";
  }
}
/* Part of profSheet() in profiles.js: the way in from the list of people. */
function profSheetTogether(h) {
  if (G.demo) return h;
  const n = duoShared().length;
  return (
    h +
    `<button class="rowbtn" data-a="duo" data-fid="duo:prof"><span><b>One plan, two phones</b><div class="tiny muted">${n ? n + (n === 1 ? " person here is" : " people here are") + " a shared plan. " : ""}Give a person their own sign-in. You both change the same plan.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
  );
}
/* Part of meTabPeople() in profiles.js: the same way in from the card "Your people". */
function mePeopleTogether(h) {
  if (G.demo) return h;
  return (
    h +
    `<button class="rowbtn" data-a="duo"><span><b>One plan, two phones</b><div class="tiny muted">Each of you signs in on your own phone, and you both change the same plan</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
  );
}
Object.assign(ACT, {
  duo: async () => {
    W = { kind: "duo" };
    if (DUO.err === "code") DUO.err = ""; /* the word about an old link was read on the sheet before this one */
    const c = C();
    duoFresh(c).forEach(n => (n.seen = true));
    duoKeep();
    const st = duoState();
    /* before sharing: ask one time if the database part is there, so "not switched on yet" shows before a tap */
    if ((st === "solo" || st === "waits") && duoIo().probe) W.probe = true;
    sheet(duoSheet);
    if (st === "shared") duoSyncAll();
    if (W.probe) {
      const w = W;
      await duoProbe();
      w.probe = false;
      if (W === w) drawSheet();
    }
  },
  duounlink: async () => {
    if (!W || W.kind !== "duo" || W.busy) return;
    const c = C(),
      m = duoMem(c && c.shared && c.shared.id),
      code = (m && m.invRead ? (m.inv || [])[0] : W.code) || "";
    if (!code) return;
    W.busy = true;
    drawSheet();
    const ok = await duoUninvite(c, code);
    if (!W || W.kind !== "duo") return;
    W.busy = false;
    if (ok) {
      W.code = "";
      W.copied = false;
      W.unlinked = true;
    }
    drawSheet();
  },
  duoshare: async () => {
    if (!W || W.kind !== "duo" || W.busy) return;
    W.name = duoNameRead();
    W.busy = true;
    drawSheet();
    const c = C(),
      id = await duoShare(c, W.name),
      code = id ? await duoInvite(c) : "";
    if (!W || W.kind !== "duo") return;
    W.busy = false;
    W.code = code;
    drawSheet();
  },
  duoinvite: async () => {
    if (!W || W.kind !== "duo" || W.busy) return;
    W.busy = true;
    drawSheet();
    const code = await duoInvite(C());
    if (!W || W.kind !== "duo") return;
    W.busy = false;
    W.code = code;
    W.copied = false;
    W.unlinked = false;
    drawSheet();
  },
  duocopy: () => {
    try {
      const p = navigator.clipboard.writeText(duoLink(duoOpenCode()));
      if (p && p.catch) p.catch(e => report(e, "twophones.js: duocopy (2)"));
    } catch (e) {
      report(e, "twophones.js: duocopy");
    }
    W.copied = true;
    drawSheet();
  },
  duosend: () => {
    try {
      navigator
        .share({ title: "SLAM the Game", text: "Join our plan in SLAM the Game.", url: duoLink(duoOpenCode()) })
        .then(
          () => {},
          () => {}
        );
    } catch (e) {
      report(e, "twophones.js: duosend");
    }
  },
  duojoin: async () => {
    if (!W || W.kind !== "duo" || W.busy) return;
    W.name = duoNameRead();
    W.busy = true;
    drawSheet();
    const c = await duoJoin(duoJoinCode(), W.name);
    if (c) {
      W = { kind: "duo" };
      render();
      sheet(duoSheet);
      return;
    }
    if (!W || W.kind !== "duo") return;
    W.busy = false;
    if (DUO.err === "code" && G.demo && typeof clFirstGame === "function")
      clFirstGame(); /* no plan to open: the own game starts */
    drawSheet();
  },
  duojoinno: () => {
    duoJoinDone();
    closeSheet();
    if (G.demo && typeof clFirstGame === "function") clFirstGame();
    else render();
  },
  duouse: t => {
    const c = C(),
      id = c && c.shared && c.shared.id,
      m = duoMem(id),
      n = m && (m.notes || []).find(x => x.id === t.dataset.v);
    if (!n || n.done || !duoNoteLive(c, m, n)) return drawSheet();
    duoPut(c, n.key, duoUnwrap(n.kind === "both" ? n.theirs : n.mine));
    n.done = true;
    duoKeep();
    save();
    drawSheet();
  },
  duocheck: async () => {
    await duoSyncAll();
    if (W && W.kind === "duo") drawSheet();
  },
  duoleave: () => {
    W.leave = true;
    drawSheet();
  },
  duoleaveno: () => {
    W.leave = false;
    drawSheet();
  },
  duoleaveyes: async () => {
    const ok = await duoLeave(C());
    if (!W || W.kind !== "duo") return;
    W = { kind: "duo" };
    if (ok) DUO.err = "";
    drawSheet();
    render();
  },
});
if (typeof MENU !== "undefined" && Array.isArray(MENU) && !MENU.some(m => m[1] === "duo"))
  MENU.push([
    "One plan, two phones",
    "duo",
    "act",
    "Each of you signs in on your own phone, and you both change the same plan",
  ]);
if (typeof MENU_WORDS !== "undefined") MENU_WORDS.duo = "partner spouse couple husband wife invite share together";
if (typeof MENU_GROUPS !== "undefined") {
  const g = MENU_GROUPS.find(x => x[0] === "people");
  if (g && g[3].indexOf("duo") < 0) g[3].push("duo");
}
/* When the page opens: an invite link opens its sheet as soon as the account is ready, and the plan is checked
   every 20 seconds while the page is in front, and when the phone is back online. */
function duoBoot() {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    !document.getElementById ||
    !document.getElementById("app")
  )
    return;
  try {
    if (duoJoinCode()) {
      let n = 0;
      const t = setInterval(() => {
        n++;
        const ready = duoMe() && (typeof CLOUD === "undefined" || CLOUD.st !== "connecting");
        if (ready && duoJoinCode() && !(W && W.kind === "duo")) ACT.duo();
        if (ready || n > 2400 || !duoJoinCode()) clearInterval(t);
      }, 500);
    }
    DUO.poll = setInterval(() => {
      if (!document.hidden && duoMe() && duoShared().length) duoSyncAll();
    }, 20000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) duoSyncAll();
    });
    window.addEventListener("online", () => duoSyncAll());
    setTimeout(() => duoSyncAll(), 4000);
  } catch (e) {
    report(e, "twophones.js: duoBoot");
  }
}
duoBoot();
