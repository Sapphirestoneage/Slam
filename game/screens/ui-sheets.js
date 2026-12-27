/* ============================================================================
   SLAM the Game: screens/ui-sheets.js
   PURPOSE     More sheets: crossroads, find a character, the year wrapped, the coach,
               people, share, backup, the flag, and the editor of one row of the ledger.
   OUTPUT      13 functions. Names: crossSheet, FIND, findChar, findSheet, wrappedSheet,
               wrappedSheetBase, coachSheet, coachSheetBase, peopleSheet, shareSheet,
               backupSheet, flagSheet, SEC, rowEdit, and 1 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* crossroads */
function crossSheet(n) {
  const c = C();
  W = { kind: "cross", n, o: { pick: null, happy: c.happy } };
  const opts =
    n === 6
      ? [
          "Keep going to Coast",
          "Ease off and enjoy more now",
          "Take a break",
          "Start something of my own",
          "Not sure yet",
        ]
      : [
          "Push on to full freedom",
          "Switch to work I love, even for less",
          "Cut my hours",
          "Start branching out",
          "Not sure yet",
        ];
  sheet(
    () =>
      head("Crossroads", n === 6 ? "You're on track. What now?" : "You have enough saved. What now?") +
      `<div class="small">${n === 6 ? "From here, even the bare minimum gets you to freedom on time. Keep pushing toward Coast and you keep your early-start edge. Or change course. Both are real choices." : "You could stop saving for retirement today and still retire on time. Push on to full freedom, or start spending your time differently."}</div>${q("Are you happy with life right now?", chipsRow("happy", ["Yes", "Mostly", "Not really"], W.o.happy || ""))}${q("Your path from here", `<div class="stack">${opts.map(x => `<button class="rowbtn ${W.o.pick === x ? "sel" : ""}" data-a="set" data-k="pick" data-v="${x}"><span>${x}</span></button>`).join("")}</div>`)}${W.err ? `<div class="err">Pick a path. "Not sure yet" counts.</div>` : ""}<button class="primary wide go" data-a="crosssave">Save my choice</button><div class="tiny muted">You can choose again any time on the Me screen.</div>`
  );
}

/* find your era */
const FIND = [
  ["How old are you?", "age", [22, 27, 32, 40, 50, 60]],
  ["Do you owe more than you own?", "owe", ["Yes", "No"]],
  [
    "How much cash could you grab in an emergency?",
    "cush",
    ["Almost none", "About $1,000", "A few months of bills", "Six months or more"],
  ],
  ["Any debt charging 8% or more? (cards usually do)", "high", ["Yes", "No"]],
  [
    "How much do you have invested?",
    "inv",
    ["Nothing yet", "A little", "About a year of spending", "Many years of spending", "Enough to live on"],
  ],
];
function findChar(o) {
  const spend = 3500,
    inv = {
      "Nothing yet": 0,
      "A little": 5000,
      "About a year of spending": 42000,
      "Many years of spending": 450000,
      "Enough to live on": 1100000,
    }[o.inv],
    months = {
      "Almost none": 0,
      "About $1,000": 0.3,
      "A few months of bills": 3,
      "Six months or more": Math.max(8, Math.ceil(o.age / 5)),
    }[o.cush];
  const debt = o.owe === "Yes" ? inv + months * spend + 10000 : o.high === "Yes" ? 4000 : 0;
  return newChar({
    age: o.age,
    take: 4500,
    spend,
    months,
    inv,
    debt,
    high: o.high === "Yes" ? "yes" : "no",
    match: "yes",
    tax: inv >= 42000 ? "yes" : "no",
    ret: Math.max(60, o.age + 5),
  });
}
function findSheet() {
  W = { kind: "find", step: 0, o: {} };
  sheet(() => {
    const w = W;
    if (w.step < FIND.length) {
      const f = FIND[w.step];
      return (
        head("Find your era · " + (w.step + 1) + " of " + FIND.length, f[0]) +
        bar((w.step / FIND.length) * 100) +
        `<div class="stack">${f[2].map(x => `<button class="rowbtn" data-a="fset" data-k="${esc(f[1])}" data-v="${esc(x)}"><span>${esc(x)}</span></button>`).join("")}</div>`
      );
    }
    const ch = findChar(w.o),
      d = derive(ch),
      e = ERAS[d.rawEra],
      nx = d.rawEra < 9 ? ERAS[d.rawEra + 1] : null;
    return (
      head("Your era", "") +
      `<div class="levelup"><div class="tiny gold">You are in</div><h1 style="margin:6px 0">${d.rawEra === 0 && d.realm === "Surface" ? "Ground Floor" : e.n}</h1><div class="small">${e.one}</div><div class="small muted" style="margin-top:6px">Era ${d.rawEra} of 9 · ${d.realm}</div></div>${nx ? `<div class="tile"><div class="tiny muted">Your next era</div><b>${nx.n}</b><div class="small">${nx.gate}.</div></div>` : ""}<div class="tiny muted">A quick guess from five taps. The full setup takes about two minutes.</div>${G.demo ? `<button class="primary wide go" data-a="start">Set up my real character</button>` : ""}<button class="ghost wide" data-a="find">Try again</button>`
    );
  });
}

/* wrappedSheet() opens the full sheet "Your year". wrappedSheetBase() is the part from this file. */
function wrappedSheet() {
  const r = wrappedSheetBase();
  if (typeof adPlainSheet === "function") adPlainSheet(); /* addon.js: a sheet for sharing has the standard look */
  return r;
}
function wrappedSheetBase() {
  const c = C(),
    w = wrapped(c, todayISO()),
    yr = todayISO().slice(0, 4),
    ms = c.moves.filter(m => m.d.slice(0, 4) === yr),
    paid = ms.filter(m => m.t === "paid").reduce((a, m) => a + m.amt, 0),
    extra = ms.filter(m => m.t === "extra").reduce((a, m) => a + m.amt, 0),
    two = w.sessions >= 2; /* a change needs two saved check-ins: with fewer, the tile says so and shows no $0 */
  sheet(
    () =>
      head("Your year so far", w.year) +
      `<div class="grid2">
 <div class="tile"><div class="tiny muted">Own minus owe</div><div class="big">${two ? signed(w.nwChange) : "Not yet"}</div>${two ? "" : `<div class="tiny muted">Needs two saved check-ins this year.</div>`}</div><div class="tile"><div class="tiny muted">Debt paid off</div><div class="big">${two || paid > 0 ? money(Math.max(w.debtPaid, paid)) : "Not yet"}</div>${two || paid > 0 ? "" : `<div class="tiny muted">Needs two saved check-ins this year.</div>`}</div>
 <div class="tile"><div class="tiny muted">Extra money brought in</div><div class="big">${money(extra)}</div></div><div class="tile"><div class="tiny muted">Eras climbed</div><div class="big">${w.eras}</div></div>
 <div class="tile"><div class="tiny muted">Days you showed up</div><div class="big">${w.days}</div></div><div class="tile"><div class="tiny muted">Payday rounds</div><div class="big">${w.paydays}</div></div>
 <div class="tile"><div class="tiny muted">Skills learned</div><div class="big">${w.skills}</div></div><div class="tile"><div class="tiny muted">Badges earned</div><div class="big">${w.badges}</div></div></div>
 ${typeof wrappedMore === "function" ? wrappedMore(c, w) : "" /* cjcheck.js: the money wins, confidence and joy, the time ledger */}
 <button class="ghost wide" data-a="sharewrap">Make a share card · no dollar amounts</button>
 ${w.feeling ? `<div class="banner small">Most days, money felt: <b>${esc(w.feeling)}</b>.</div>` : ""}<div class="tiny muted">${c.demo ? "Sample history, so you can see how this fills in." : "This fills in as you play."}</div><button class="primary wide" data-a="close">Close</button>`
  );
}

/* THE COACH VIEW.
   coachSheet() opens the full sheet. It calls each part by name. Each part opens the sheet again with one more block at the top.
   coachSheetBase() is the part from this file. */
function coachSheet() {
  coachSheetBase();
  if (typeof coachSheetForks === "function") coachSheetForks(); /* fork.js: the fork load of each person */
  if (typeof coachSheetAudit === "function") coachSheetAudit(); /* csp.js: the money audit score of each person */
  if (typeof coachSheetAgenda === "function")
    coachSheetAgenda(); /* agenda.js: the session agenda and checklist of each person */
}
function coachSheetBase() {
  const t = todayISO();
  sheet(
    () =>
      head("Coach view", "Session prep") +
      G.chars
        .map(c => {
          const d = derive(c);
          refreshDup(c, d);
          const cs = conditions(c, d, t).filter(x => x.t === "debuff" || x.t === "warn"),
            uf = unfinished(c, d),
            path = candidates(c, d, t).slice(0, 3),
            last = c.hist[c.hist.length - 1],
            rec = c.diary.filter(x => daysBetween(x.d, t) <= 14),
            hard = rec.filter(x => x.feel === "Stressed" || x.feel === "Tight").length,
            mm = monthMoves(c, t.slice(0, 7)),
            sp = sharpPct(c);
          const ag = [];
          if (sp < 100)
            ag.push(
              "Numbers are " +
                sp +
                "% real. Still guesses: " +
                sharpList(c)
                  .filter(k => !isSharp(c, k))
                  .map(k => SHARP_Q[k].toLowerCase())
                  .join(", ")
            );
          if (d.pending) ag.push("Confirm " + eraN(d.rawEra) + " with real balances");
          cs.slice(0, 3).forEach(x => ag.push(x.n + ": " + x.d));
          if (uf.list.length)
            ag.push(uf.list.length + " unfinished step" + (uf.list.length === 1 ? "" : "s") + " from earlier eras");
          if (G.coachDiary && hard >= 3)
            ag.push("Money felt tight or stressed on " + hard + " of the last " + rec.length + " logged days");
          path.forEach((p, i) => ag.push("Path step " + (i + 1) + ": " + p.title));
          return `<div class="card stack"><div class="row between"><h3>${esc(c.name)}</h3><span class="pill ${d.realm === "Underground" ? "under" : "surface"}">${d.realm}</span></div>
 <div class="small">${eraN(d.era)} (era ${d.era}) · ${esc(chapterOf(c))} · ${esc(c.work)}${d.varies ? " · income varies" : ""}${c.home === "With family" ? " · lives with family" : ""}</div>
 <div class="grid2"><div class="tile"><div class="tiny muted">Own minus owe</div><b>${money(d.nw)}</b></div><div class="tile"><div class="tiny muted">Freedom date</div><b>${(o => (o.at === null ? "Not yet" : "Age " + o.at))(workOptional(c))}</b></div><div class="tile"><div class="tiny muted">Runway</div><b>${mo(c.months)} of ${mo(d.target)} mo</b></div><div class="tile"><div class="tiny muted">This month's moves</div><b>${signed(mm.delta)} (${mm.n})</b></div></div>
 <div class="tile"><div class="small"><b>Agenda</b></div>${ag.map((a, k) => `<div class="small">${k + 1}. ${esc(a)}</div>`).join("")}</div>
 <div class="tiny muted">Last update: ${last ? nice(last.d) + (last.verified ? " (real numbers)" : " (not verified)") : "none"} · Streak ${c.streak} · Payday rounds ${c.paydays.length} · Skills ${d.skillsDone} · Muscles ${d.mus}/${MUSCLES.length}</div>
 ${
   G.coachDiary
     ? `<div class="tiny muted">Recent feelings: ${
         rec
           .slice(-7)
           .map(x => esc(x.feel))
           .join(", ") || "none logged"
       }</div>`
     : `<div class="tiny muted">Diary hidden from coach view.</div>`
 }</div>`;
        })
        .join("") +
      `<div class="card"><div class="row between"><div><b>Show diary to coach</b><div class="tiny muted">The player decides.</div></div><div class="seg"><button class="${G.coachDiary ? "" : "on"}" data-a="cdiary" data-v="0">No</button><button class="${G.coachDiary ? "on" : ""}" data-a="cdiary" data-v="1">Yes</button></div></div></div><div class="tiny muted">For now this works on the same phone. To see someone's game on your phone, have them copy it from "Save or move my game" and send you the text.</div>`
  );
}

/* peopleSheet() opens the sheet "People".
   profiles.js has the present sheet (profOpen). The lines below it run only while the page loads, before profiles.js is there. */
function peopleSheet() {
  if (typeof profOpen === "function") return profOpen();
  sheet(
    () =>
      head("People in this game", G.demo ? "Sample characters" : "Your household") +
      `<div class="stack">${G.chars
        .map((c, i) => {
          const d = derive(c);
          return `<div class="row between tile"><span class="small"><b>${esc(c.name)}</b><div class="tiny muted">${eraN(d.era)} · ${d.realm}</div></span>${i === G.active ? `<span class="tiny muted">Playing now</span>` : `<button class="ghost slim" data-a="switch" data-v="${i}">Play as</button>`}</div>`;
        })
        .join("")}</div>` +
      (G.demo
        ? `<button class="primary wide" data-a="start">Now let's do you</button>`
        : q(
            "Who you combine money with",
            chipsRow("share", ["No one", "A partner", "More than one partner", "Family"], G.house.share, "gh")
          ) +
          `<button class="primary wide" data-a="addperson">Add a person</button><div class="tiny muted">Each person gets their own character. The household shows up on Home once there are two or more.</div>`)
  );
}
function shareSheet() {
  sheet(
    () =>
      head("Share", "Scan to open the game") +
      `<div class="qr">${window.QR_SVG || ""}</div><div class="small muted">${esc(window.QR_URL || "")}</div><div class="tiny muted">Point a phone camera at the code, or send the address. It opens the first screen of SLAM, with Start. No account is needed to try it.</div><button class="primary wide" data-a="close">Close</button>`
  );
}
function backupSheet() {
  W = { kind: "backup", o: { imp: "" }, msg: "" };
  sheet(
    () =>
      head("Save or move my game", "Copy and paste") +
      `<div class="field"><label class="small" for="exp">Your game as text</label><textarea id="exp" readonly rows="4">${esc(JSON.stringify(G))}</textarea></div><button class="primary wide" data-a="copy">Copy my game</button>${W.msg ? `<div class="small" style="color:var(--good)">${W.msg}</div>` : ""}<details class="math"${W.o.imp || W.err ? " open" : ""}><summary>Load a game someone copied for you</summary><div class="stack" style="gap:8px;padding:8px 10px"><div class="field"><label class="small" for="imp">Paste the copied text here</label><textarea id="imp" data-k="imp" rows="4" placeholder="Paste the copied text">${esc(W.o.imp)}</textarea></div>${W.err ? `<div class="err">${W.err}</div>` : ""}<button class="ghost wide" data-a="import">Load this game</button><div class="tiny muted">Loading replaces the game on this phone.</div></div></details>`
  );
}
function flagSheet() {
  if (typeof fbOpen === "function") return fbOpen(); /* fbreport.js: the one sheet "Report a bug or idea" */
  const where = tab + (tab === "map" && MP.r ? ", " + MP.r + (MP.t ? ", " + MP.t : "") : "");
  sheet(
    () =>
      head("Flag this screen", where) +
      `<div class="small muted">One tap. Then tell Claude about it in chat.</div><div class="stack">${["Confusing", "Looks wrong", "Something is missing", "Love this"].map(k => `<button class="rowbtn" data-a="flagsave" data-k="${esc(where)}" data-v="${k}"><span>${k}</span></button>`).join("")}</div>`
  );
}

/* ledger line editor */
const SEC = {
  incs: ["take", "Money coming in", "n", INC_KINDS, "incKinds"],
  cashes: ["cash", "Cash", "c", ["Checking", "Savings", "Cash at home", "Other cash"], null],
  invs: ["inv", "Investments", "v", INV_K, null],
  debts: ["debt", "What you owe", "d", DEBT_KINDS.map(x => x[0]), "debtKinds"],
};
SEC.spends = ["cat", "Money going out", "s", SPEND_K, null];
function rowEdit(sec, i) {
  if (typeof rowEditCard === "function" && rowEditCard(sec, i))
    return; /* mycards.js: a card line opens Your credit cards */
  const c = C();
  W = { kind: "row", sec, i, pad: null, o: moneyO(c) };
  sheet(() => {
    const w = W,
      o = w.o;
    if (sec === "low" || sec === "moveOut")
      return (
        head("Money", sec === "low" ? "Money in, in a low month" : "Extra it would cost to move out") +
        numq(sec, sec === "low" ? "What lands in a low month" : "Rent, food and bills you'd take on", "spend", {
          help: sec === "moveOut" ? "This keeps your freedom number honest while family covers some costs." : "",
        }) +
        `<button class="primary wide go" data-a="rowsave">Save this number</button>`
      );
    const S = SEC[sec],
      x = o[sec][i];
    return (
      head("Money · " + S[1], esc(x.k)) +
      numq(
        S[2] + ":" + i,
        sec === "incs"
          ? "What lands from this in a typical month"
          : sec === "debts"
            ? "What you owe on it today"
            : sec === "spends"
              ? "What you spend on this in a month"
              : "What's in it today",
        S[0],
        { help: sec === "spends" ? SPEND_ONE[x.k] : "" }
      ) +
      (sec === "incs" && typeof incFreqEd === "function" ? incFreqEd(x.k) : "") +
      (sec === "debts"
        ? q(
            "What rate does it charge a year?",
            `<div class="chips">${APR_BANDS.concat(["No interest"])
              .map(
                b =>
                  `<button class="chip ${x.apr === b ? "on" : ""}" data-a="dapr" data-k="${i}" data-v="${b}">${b}</button>`
              )
              .join("")}</div>`,
            "It's called the APR. It's on your statement. 8% or more counts as expensive debt." +
              (x.apr && x.apr !== "?"
                ? ""
                : x.amt > 0
                  ? " For now the game assumes " + (x.high ? "8% or more" : "under 8%") + ". Tap a rate to change it."
                  : "") +
              (x.rate != null && bandOf(x.rate) === x.apr ? " You entered " + x.rate + "%." : "")
          ) + ratePad()
        : "") +
      (sec === "cashes" && /Savings/.test(x.k)
        ? q(
            "Does it pay about 4% interest a year, or more?",
            `<div class="chips">${["Yes", "No", "I'll find out"].map(b => `<button class="chip ${x.hy === b ? "on" : ""}" data-a="dhy" data-k="${i}" data-v="${b}">${b}</button>`).join("")}</div>`,
            "That's called a high-yield savings account." + (x.apy != null ? " You entered " + x.apy + "%." : "")
          ) + ratePad()
        : "") +
      (typeof rowNameEd === "function" ? rowNameEd(sec, x) : "") /* mycards.js: a name for this line */ +
      `<button class="primary wide go" data-a="rowsave">${x.s ? "Save" : "Save as a real number"}</button>${sec === "spends" ? "" : `<button class="ghost wide" data-a="rowdel">Remove this from my list</button>`}<div class="tiny muted"><b>Where to find this:</b> ${SHARP_FIND[S[0] === "cat" ? "spend" : S[0]]}</div>`
    );
  });
}
function rowAdd(sec) {
  const c = C(),
    S = SEC[sec],
    have = c[sec].map(x => x.k),
    opts = S[3].filter(k => !have.includes(k));
  W = { kind: "rowadd", sec };
  sheet(
    () =>
      head("Money · " + S[1], "Add one") +
      `<div class="stack">${opts.map(k => `<button class="rowbtn" data-a="rowaddk" data-k="${sec}" data-v="${k}"><span>${k}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`).join("") || `<div class="small muted">You've added every kind.</div>`}</div>`
  );
}
