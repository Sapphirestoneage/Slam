/* ============================================================================
   SLAM the Game: features/agenda.js
   PURPOSE     A coach's session agenda and checklist (run SLAM-GAME-ALL-1, order item 5). For each
               person in the game: an agenda for the next session, in the usual order of a coaching
               session (check in, look back, make one number real, one focus, one next step), filled
               from that person's own game; and a checklist of six lines the coach ticks during the
               session. The session ends with one agreed step and the date of the next one.
   INPUT       A profile c. c.x.ag = { at, ticks: { id: true }, step, next, past: [{ at, done, step }] }.
               Old saves have none of it. G.coachDiary (the player's switch: feelings shown to the
               coach or not). The open sheet (W.kind): agenda, with W.o.i the place of the person in
               G.chars.
   OUTPUT      Functions: agOf, agSheet, coachSheetAgenda (a part of coachSheet() in
               screens/ui-sheets.js), agBook. Actions (ACT): agenda, agtick, agstep, agdate, agclose.
               Menu: "Session agenda" (group Coach).
   DEPENDS ON  core/engine.js (derive, sharpList, isSharp, SHARP_Q, candidates, addDays, todayISO),
               features/canon.js (fwStepOf, FW_STEP_HEAD, fwNextDollarLine), features/weather.js
               (wxOf, wxDay), screens/ui.js, features/kit.js, features/book.js.
   RULES       Each line of the agenda is read from the game: this file works out no money number. How
               money felt is shown only when the player turned on Show diary to coach; otherwise the
               agenda says to ask. The checklist is about what the session covered: it does not grade
               the client or the coach. The ticks are kept in the client's own game, so the client can
               see them too.
   ========================================================================= */
/* THE CHECKLIST of one session: [id, the line]. */
const AG_CHECK = [
  ["feel", "Asked how money has felt"],
  ["back", "Looked at what changed since last time"],
  ["real", "Made one guess a real number, or agreed when"],
  ["focus", "Stayed on one focus"],
  ["step", "Agreed one next step, in the client's own words"],
  ["date", "Set the date of the next session"],
];
/* The next session, by taps: [days from today, the words]. */
const AG_WHEN = [
  [7, "In 1 week"],
  [14, "In 2 weeks"],
  [28, "In 4 weeks"],
];
const AG_PAST = 12; /* the sessions kept */
const agDay = s => (typeof wxDay === "function" ? wxDay(s) : s);
function agX(c) {
  const K = (c.x && c.x.ag) || {};
  return {
    at: K.at || null,
    ticks: Object.assign({}, K.ticks),
    step: K.step || "",
    next: K.next || "",
    past: Array.isArray(K.past) ? K.past.filter(p => p && p.at) : [],
  };
}
/* THE AGENDA AND THE CHECKLIST for one person: { parts: [{ id, title, lines }], check, done, of, steps, step,
   next, last, past }. */
function agOf(c, d, today) {
  d = d || derive(c);
  today = today || todayISO();
  const K = agX(c),
    last = K.past.length ? K.past[K.past.length - 1] : null,
    parts = [],
    add = (id, title, lines) => parts.push({ id, title, lines: lines.filter(Boolean) });
  /* 1. check in */
  let feel = "Feelings are hidden from the coach view. Ask how money has felt since last time.";
  if (G.coachDiary) {
    const Wx = typeof wxOf === "function" ? wxOf(c, d, today) : null,
      r =
        Wx &&
        (Wx.level
          ? { at: today, word: Wx.level.word }
          : Wx.last && Wx.last.level
            ? { at: Wx.last.at, word: Wx.last.level.word }
            : null);
    feel = r
      ? "Money weather on " + agDay(r.at) + ": " + r.word + ". Ask what it is made of."
      : "No money weather answered yet. Ask how money has felt since last time.";
  }
  add("open", "Check in", [feel]);
  /* 2. look back */
  const h = c.hist && c.hist.length ? c.hist[c.hist.length - 1] : null;
  add("back", "Look back", [
    last
      ? "Last session, " + agDay(last.at) + ": " + (last.step ? "the step was " + last.step + "." : "no step was kept.")
      : "This is the first session kept here.",
    h
      ? "Last update of the numbers: " +
        agDay(h.d) +
        (h.verified ? " (real numbers)." : " (not checked against accounts).")
      : "No update of the numbers yet.",
  ]);
  /* 3. make it real */
  const guess = sharpList(c).filter(k => !isSharp(c, k));
  add("real", "Make one number real", [
    guess.length
      ? "Still guesses: " + guess.map(k => SHARP_Q[k].toLowerCase()).join(", ") + ". Pick one for today."
      : "Each main number is the client's own. Nothing to make real today.",
  ]);
  /* 4. one focus */
  let stepHead = "",
    dollar = "";
  try {
    const S = typeof fwStepOf === "function" ? fwStepOf(c) : null;
    stepHead = S && S.step && typeof FW_STEP_HEAD !== "undefined" ? FW_STEP_HEAD[S.step] || "" : "";
    dollar = (typeof fwNextDollarLine === "function" && fwNextDollarLine(c)) || "";
  } catch (e) {
    report(e, "agenda.js: agOf");
  }
  const steps = candidates(c, d, today)
    .slice(0, 3)
    .map(p => p.title);
  add("focus", "One focus", [
    stepHead ? "The step the plan is on: " + stepHead + "." : "The plan has no step yet: the numbers come first.",
    dollar,
  ]);
  /* 5. one next step */
  add("next", "One next step", [
    steps.length ? "From the client's Next Steps: " + steps.join("; ") + "." : "The game has no step to offer yet.",
    "Agree one. Let the client say it in their own words.",
  ]);
  const check = AG_CHECK.map(([id, t]) => ({ id, t, on: !!K.ticks[id] }));
  return {
    today,
    parts,
    check,
    done: check.filter(x => x.on).length,
    of: check.length,
    steps,
    step: K.step,
    next: K.next,
    at: K.at,
    last,
    past: K.past,
    guess,
  };
}
/* The person of the open sheet: W.o.i is the place in G.chars. */
function agWho() {
  const i = W && W.o && W.o.i != null ? +W.o.i : G.active;
  return G.chars[i] || C();
}
function agSheet() {
  const c = agWho(),
    A = agOf(c, derive(c));
  return (
    head("Coach", "Session agenda: " + esc(c.name || "this person")) +
    `<div class="small muted">An agenda for the next session, filled from this game, and a checklist to tick as you go. The order is the usual one of a coaching session: check in, look back, one number, one focus, one next step.</div>` +
    `<div class="stack" style="gap:8px" data-fid="ag:parts">${A.parts
      .map(
        (p, i) =>
          `<div class="card stack" style="gap:4px" data-part="${p.id}"><b class="small">${i + 1}. ${esc(p.title)}</b>${p.lines.map(l => `<div class="small">${esc(l)}</div>`).join("")}</div>`
      )
      .join("")}</div>` +
    `<div class="card stack" style="gap:6px" data-fid="ag:check"><div class="row" style="justify-content:space-between;gap:8px"><b class="small">Checklist for this session</b><span class="small muted">${A.done} of ${A.of}</span></div>${A.check
      .map(
        x =>
          `<button class="rowbtn igck ${x.on ? "on" : ""}" data-a="agtick" data-v="${x.id}" aria-pressed="${x.on}"><span>${esc(x.t)}</span><span class="fkgo">${x.on ? "Done ✓" : "Tick"}</span></button>`
      )
      .join(
        ""
      )}<div class="tiny muted">The checklist says what the session covered. It is kept in this game for the next session. The client's own screens do not show it.</div></div>` +
    `<div class="card stack" style="gap:6px" data-fid="ag:step"><b class="small">The one next step</b>${
      A.steps.length
        ? `<div class="chips" style="flex-wrap:wrap">${A.steps.map((t, i) => `<button class="chip sm ${A.step === t ? "on" : ""}" data-a="agstep" data-v="${i}" aria-pressed="${A.step === t}">${esc(t)}</button>`).join("")}</div>`
        : `<div class="small muted">The game has no step to offer yet. Agree one on the call.</div>`
    }<div class="small">${A.step ? "Agreed: <b>" + esc(A.step) + "</b>" : "Not picked yet."}</div></div>` +
    `<div class="card stack" style="gap:6px" data-fid="ag:date"><b class="small">The next session</b><div class="chips" style="flex-wrap:wrap">${AG_WHEN.map(w => `<button class="chip sm ${A.next === addDays(A.today, w[0]) ? "on" : ""}" data-a="agdate" data-v="${w[0]}" aria-pressed="${A.next === addDays(A.today, w[0])}">${w[1]}</button>`).join("")}</div><div class="small">${A.next ? "Set for <b>" + esc(agDay(A.next)) + "</b>" : "Not set yet."}</div></div>` +
    `<button class="btn wide" data-a="agclose"${A.done || A.step ? "" : " disabled"}>Close this session and keep it</button>` +
    (A.past.length
      ? `<details class="card" data-fid="ag:past"><summary class="small"><b>Sessions before (${A.past.length})</b></summary><div class="stack" style="gap:4px;margin-top:6px">${A.past
          .slice()
          .reverse()
          .map(
            p =>
              `<div class="small">${esc(agDay(p.at))}: ${p.done} of ${AG_CHECK.length} ticked${p.step ? ". Step: " + esc(p.step) : ""}${p.next ? ". Next session set for " + esc(agDay(p.next)) : ""}.</div>`
          )
          .join("")}</div></details>`
      : "") +
    `<div class="row" style="gap:8px;flex-wrap:wrap"><button class="ghost slim" data-a="coach" style="min-height:44px">Coach view</button><button class="ghost slim" data-a="session" style="min-height:44px">Coaching session</button></div>` +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* Part of coachSheet() in screens/ui-sheets.js. Opens the coach view again with one block below the title: for
   each person, the checklist count, the next session, and the way to the agenda. */
function coachSheetAgenda() {
  const f = SH;
  if (typeof f !== "function") return;
  const hd = head("Coach view", "Session prep");
  sheet(() => {
    const h = f(),
      rows = G.chars
        .map((c, i) => {
          const K = agX(c),
            done = AG_CHECK.filter(x => K.ticks[x[0]]).length;
          return `<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center" data-agrow="${i}"><span class="small"><b>${esc(c.name)}</b>: ${done} of ${AG_CHECK.length} ticked${K.next ? ", next session " + esc(agDay(K.next)) : ", next session not set"}</span><button class="ghost slim" data-a="agenda" data-v="${i}" style="min-height:44px">Open agenda</button></div>`;
        })
        .join("");
    return rows && h.indexOf(hd) === 0
      ? hd +
          `<div class="tile stack" style="gap:4px" data-fid="ag:coach"><div class="tiny muted">Session agenda and checklist, for each person</div>${rows}</div>` +
          h.slice(hd.length)
      : h;
  });
}
/* The rows of the spreadsheet of the plan: the open session of this person. */
function agBook(c) {
  const K = agX(c);
  if (!K.at && !K.past.length) return { title: "Session agenda", rows: [] };
  return {
    title: "Session agenda",
    rows: [
      {
        id: "ag_done",
        label: "Checklist lines ticked, this session",
        v: AG_CHECK.filter(x => K.ticks[x[0]]).length,
        note: "of " + AG_CHECK.length,
      },
      { id: "ag_step", label: "The agreed next step", v: K.step || "", note: K.step ? "" : "Not picked yet" },
      { id: "ag_next", label: "The next session", v: K.next ? agDay(K.next) : "", note: K.next ? "" : "Not set yet" },
      { id: "ag_past", label: "Sessions kept before", v: K.past.length },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(agBook) < 0) BOOK_PARTS.push(agBook);

kitScreen(
  "agenda",
  "Session agenda",
  "An agenda for the next coaching session, filled from this game, and a checklist to tick.",
  "It ends with one agreed step and the date of the next session."
);
/* Change the kept session of the person of the open sheet. */
function agPut(fn) {
  const c = agWho();
  c.x = c.x || {};
  const K = agX(c);
  if (!K.at) K.at = todayISO();
  fn(K, c);
  c.x.ag = K;
  save();
  if (SH) drawSheet();
}
Object.assign(ACT, {
  /* data-v: the place of the person in G.chars; none: the person who plays now */
  agenda: t => {
    const v = t && t.dataset ? t.dataset.v : "",
      i = v !== "" && v != null && G.chars[+v] ? +v : G.active;
    W = { kind: "agenda", o: { i } };
    sheet(agSheet);
  },
  agtick: t => {
    const id = t.dataset.v;
    if (!AG_CHECK.some(x => x[0] === id)) return;
    agPut(K => {
      if (K.ticks[id]) delete K.ticks[id];
      else K.ticks[id] = true;
    });
  },
  /* data-v: the place of the step in the three steps offered. A second tap takes it back. */
  agstep: t => {
    const c = agWho(),
      s = agOf(c, derive(c)).steps[+t.dataset.v];
    if (!s) return;
    agPut(K => {
      K.step = K.step === s ? "" : s;
    });
  },
  /* data-v: days from today. A second tap takes it back. */
  agdate: t => {
    const w = AG_WHEN.find(x => String(x[0]) === String(t.dataset.v));
    if (!w) return;
    agPut(K => {
      const day = addDays(todayISO(), w[0]);
      K.next = K.next === day ? "" : day;
    });
  },
  /* keep this session in the list, and start a clean checklist; the next date stays for the coach view */
  agclose: () => {
    const c = agWho(),
      K0 = agX(c);
    if (!AG_CHECK.some(x => K0.ticks[x[0]]) && !K0.step) return;
    agPut(K => {
      K.past = K.past
        .concat([{ at: K.at, done: AG_CHECK.filter(x => K.ticks[x[0]]).length, step: K.step, next: K.next }])
        .slice(-AG_PAST);
      K.ticks = {};
      K.step = "";
      K.at = null;
    });
  },
});
kitMenu("Session agenda", "agenda", "An agenda and a checklist for the next coaching session", "session");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "coach");
  if (grp && grp[3].indexOf("agenda") < 0) grp[3].splice(grp[3].indexOf("session") + 1, 0, "agenda");
}
/* A row of the coach role: a player's menu and its search do not show it (account/roles.js). */
if (typeof RO_ONLY !== "undefined") RO_ONLY.agenda = "coach";
/* The sheet uses neither rate of the engine. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.agenda = true;
if (typeof MENU_WORDS !== "undefined") MENU_WORDS.agenda = "agenda checklist session coach call meeting prep next step";
