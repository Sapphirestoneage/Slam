/* ============================================================================
   SLAM the Game: features/guesses.js
   PURPOSE     Risk guesses you write down, checked later: luck or skill (run SLAM-GAME-ALL-1, order item
               3). The player writes a guess about something that is not sure, says how sure they are
               (so many times of 10) and picks a day to check. On that day the game asks what happened
               and keeps the record: for each level of "how sure", how many guesses happened.
   INPUT       The profile: c.x.gu = { n: the last id, list: [{ id, t (the player's words), p (times of
               10), made, due (days), out ("yes", "no" or none), on (the day it was checked), why
               ("skill", "luck", "both" or none) }] }. Old saves have none of it. The open sheet
               (W.kind): guesses, with W.o.gu_t (the typed words), W.p, W.days, W.msg.
   OUTPUT      Functions: guList, guDue, guRecord, guSheet, guBook. A part of a function in another file:
               homeGuessNote (homeQuadTop in ux.js). Actions (ACT): guesses, gup, gudays, guadd, guout,
               gulater, guwhy, gudrop. Menu: "Risk guesses".
   DEPENDS ON  core/engine.js (todayISO, addDays, daysBetween), screens/ui.js (head, mathBox),
               screens/planner.js (MENU), features/kit.js, screens/ux.js (homeQuadTop),
               features/book.js (BOOK_PARTS).
   RULES       The record counts and nothing else: so many happened of so many checked, at each level. It
               gives no score and no verdict, and it says that a few guesses tell little. "Luck or skill"
               on one guess is the player's own tap. A guess changes no number of the plan. The player's
               words are kept in the saved game, and the sheet says so.
   ========================================================================= */
/* How sure: so many times of 10. */
const GU_SURE = [5, 6, 7, 8, 9];
/* When to check: [days, words]. */
const GU_WHEN = [
  [30, "In 1 month"],
  [91, "In 3 months"],
  [182, "In 6 months"],
  [365, "In 1 year"],
];
const GU_WHY = [
  ["skill", "Mostly my reasoning"],
  ["luck", "Mostly luck"],
  ["both", "Some of both"],
];
/* Under this many checked guesses at one level, the count says little. */
const GU_FEW = 10;
function guX(c) {
  c.x = c.x || {};
  return (c.x.gu = c.x.gu || { n: 0, list: [] });
}
function guList(c) {
  return ((c.x && c.x.gu && c.x.gu.list) || []).slice();
}
/* The guesses whose day has come and that have no answer yet, the oldest day first. */
function guDue(c, today) {
  today = today || todayISO();
  return guList(c)
    .filter(g => !g.out && g.due <= today)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.id - b.id));
}
/* THE RECORD. For each level of "how sure": the guesses checked and the ones that happened. said: what that
   level says of this many guesses (n x p / 10), to hold next to what happened. */
function guRecord(list) {
  const done = list.filter(g => g.out === "yes" || g.out === "no"),
    levels = GU_SURE.map(p => {
      const L = done.filter(g => g.p === p),
        yes = L.filter(g => g.out === "yes").length;
      return { p, n: L.length, yes, said: (L.length * p) / 10, few: L.length < GU_FEW };
    }).filter(l => l.n > 0),
    why = {};
  GU_WHY.forEach(w => (why[w[0]] = done.filter(g => g.why === w[0]).length));
  return {
    checked: done.length,
    yes: done.filter(g => g.out === "yes").length,
    open: list.length - done.length,
    levels,
    why,
    whyOpen: done.filter(g => !g.why).length,
  };
}
function guDay(d) {
  return typeof ppDay === "function" ? ppDay(d) : d;
}
function guDueCard(g) {
  return (
    `<div class="card stack" style="gap:6px" data-fid="gu:due" data-guess="${g.id}"><div class="tiny muted">Its day has come</div><b>"${esc(g.t)}"</b>` +
    `<div class="small">You wrote this on ${esc(guDay(g.made))} and said it would happen ${g.p} times of 10. What happened?</div>` +
    `<div class="row wrap" style="gap:8px"><button class="primary slim" data-a="guout" data-k="${g.id}" data-v="yes">It happened</button><button class="primary slim" data-a="guout" data-k="${g.id}" data-v="no">It did not happen</button><button class="ghost slim" data-a="gulater" data-v="${g.id}">Not known yet: ask me in a month</button></div></div>`
  );
}
function guDoneRow(g) {
  return (
    `<div class="tile stack" style="gap:4px" data-fid="gu:done" data-guess="${g.id}"><div class="row between" style="gap:8px;align-items:flex-start"><span class="small" style="min-width:0">"${esc(g.t)}"</span><span class="pill" style="flex:none">${g.out === "yes" ? "Happened" : "Did not happen"}</span></div>` +
    `<div class="tiny muted">You said ${g.p} times of 10. Checked ${esc(guDay(g.on || g.due))}.</div>` +
    `<div class="stack" style="gap:4px"><span class="tiny muted">What made it go that way? Only you can say.</span><div class="chips">${GU_WHY.map(w => `<button class="chip sm ${g.why === w[0] ? "on" : ""}" data-a="guwhy" data-k="${g.id}" data-v="${w[0]}" aria-pressed="${g.why === w[0]}">${w[1]}</button>`).join("")}</div></div></div>`
  );
}
function guRecordView(R) {
  if (!R.checked)
    return `<div class="small" data-fid="gu:norecord">No guess is checked yet. The record starts with the first one.</div>`;
  return (
    `<div class="stack" style="gap:6px" data-fid="gu:record">` +
    R.levels
      .map(
        l =>
          `<div class="row between small" style="gap:8px" data-level="${l.p}"><span>You said ${l.p} times of 10</span><b style="text-align:right">${l.yes} of ${l.n} happened</b></div>`
      )
      .join("") +
    `<div class="tiny muted">${R.levels.some(l => !l.few) ? "A level with 10 or more checked guesses starts to say something: when your guesses are sized well, about 8 of every 10 you call 8 of 10 happen." : "Under 10 checked guesses at a level say little yet. One guess says nothing about luck or skill: a sound call can miss and a loose one can land."}</div>` +
    (R.checked - R.whyOpen > 0
      ? `<div class="small" data-fid="gu:why">Your own read of ${R.checked - R.whyOpen}: ${GU_WHY.map(w => R.why[w[0]] + " " + w[1].toLowerCase()).join(", ")}.</div>`
      : "") +
    `</div>`
  );
}
function guSheet() {
  const c = C(),
    w = W,
    today = todayISO(),
    list = guList(c),
    due = guDue(c, today),
    open = list.filter(g => !g.out && g.due > today).sort((a, b) => (a.due < b.due ? -1 : 1)),
    done = list.filter(g => g.out).sort((a, b) => ((a.on || "") > (b.on || "") ? -1 : 1)),
    R = guRecord(list);
  return (
    head("Plans", "Risk guesses") +
    `<div class="small muted">Write down a guess about something that is not sure, say how sure you are, and pick a day to check. On that day the game asks what happened. Over time the record shows how your "8 times of 10" turns out.</div>` +
    due.map(guDueCard).join("") +
    dkCard(
      "A new guess",
      `<div class="field"><label class="small" for="gu_t">What do you think will happen?</label><input type="text" id="gu_t" data-k="gu_t" maxlength="140" placeholder="Example: my side work brings in $500 a month by June" value="${esc((w.o && w.o.gu_t) || "")}"></div>` +
        `<div class="stack" style="gap:4px"><b class="small">How sure are you?</b><div class="chips" data-fid="gu:sure">${GU_SURE.map(p => `<button class="chip sm ${w.p === p ? "on" : ""}" data-a="gup" data-v="${p}" aria-pressed="${w.p === p}">${p} times of 10</button>`).join("")}</div><div class="tiny muted">5 of 10 is a coin toss. Under 5: write the guess the other way round.</div></div>` +
        `<div class="stack" style="gap:4px"><b class="small">When to check</b><div class="chips" data-fid="gu:when">${GU_WHEN.map(x => `<button class="chip sm ${w.days === x[0] ? "on" : ""}" data-a="gudays" data-v="${x[0]}" aria-pressed="${w.days === x[0]}">${x[1]}</button>`).join("")}</div></div>` +
        `<button class="primary wide" data-a="guadd">Write it down</button>` +
        (w.msg ? `<div class="small" role="status" data-fid="gu:msg">${esc(w.msg)}</div>` : "") +
        `<div class="tiny muted">Your words are kept in your saved game, so a coach you share with can see them. A guess changes no number of your plan.</div>`
    ) +
    (open.length
      ? dkCard(
          "Waiting for their day (" + open.length + ")",
          `<div class="stack" style="gap:6px">${open.map(g => `<div class="row between small" style="gap:8px;align-items:flex-start" data-fid="gu:open"><span style="min-width:0">"${esc(g.t)}"<div class="tiny muted">${g.p} times of 10. Check on ${esc(guDay(g.due))}.</div></span><button class="ghost slim" data-a="gudrop" data-v="${g.id}" style="flex:none">Remove</button></div>`).join("")}</div>`
        )
      : "") +
    dkCard("Your record", guRecordView(R)) +
    (done.length
      ? `<details class="math" data-fid="gu:donelist"${done.some(g => !g.why) ? " open" : ""}><summary>The guesses you checked (${done.length})</summary><div class="stack" style="gap:6px;padding:8px 10px">${done.map(guDoneRow).join("")}</div></details>`
      : "") +
    mathBox([
      "For each level of how sure: the guesses that happened, of the guesses checked at that level.",
      "Nothing is scored. A guess you called 7 times of 10 that did not happen is one of the 3.",
      "Luck or skill on one guess is your own tap. The game cannot know it.",
    ]) +
    `<button class="ghost wide" data-a="close">Close</button>`
  );
}
/* Part of homeQuadTop() in ux.js. One row on the first view of Home when the day of a guess has come: right under the
   four top numbers, and only until the player answers (sitting 3, major 6: under "See all of Home" nobody saw it). */
function homeGuessNote() {
  try {
    const c = C();
    if (!c || G.demo) return "";
    const due = guDue(c);
    if (!due.length) return "";
    return `<button class="rowbtn homerow rskeep" data-a="guesses" data-fid="gu:home"><span style="min-width:0"><b>${due.length === 1 ? "A guess you wrote down has reached its day" : due.length + " guesses you wrote down have reached their day"}</b><div class="tiny muted">"${esc(due[0].t)}"</div></span><span class="pill" style="flex:none">What happened?</span></button>`;
  } catch (e) {
    report(e, "guesses.js: homeGuessNote");
    return "";
  }
}
/* The rows of the spreadsheet of the plan: the counts of the record. */
function guBook(c) {
  const list = guList(c),
    R = guRecord(list);
  if (!list.length) return { title: "Risk guesses", rows: [] };
  const rows = [
    { id: "gu_all", label: "Guesses written down", v: list.length, note: "Your own." },
    { id: "gu_checked", label: "Guesses checked", v: R.checked },
    { id: "gu_yes", label: "Of those, happened", v: R.yes },
  ];
  R.levels.forEach(l => {
    rows.push({ id: "gu_n" + l.p, label: "Checked at " + l.p + " times of 10", v: l.n });
    rows.push({ id: "gu_y" + l.p, label: "Happened at " + l.p + " times of 10", v: l.yes });
    rows.push({
      id: "gu_s" + l.p,
      label: "What " + l.p + " times of 10 says of that many",
      v: l.said,
      f: "={gu_n" + l.p + "}*" + l.p + "/10",
    });
  });
  return { title: "Risk guesses", rows };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(guBook) < 0) BOOK_PARTS.push(guBook);

kitScreen(
  "guesses",
  "Risk guesses",
  "A guess you write down, how sure you are, and a day to check it.",
  "On the day the game asks what happened and keeps the record."
);
Object.assign(ACT, {
  guesses: () => {
    W = { kind: "guesses", o: {}, p: null, days: null, msg: "" };
    sheet(guSheet);
  },
  gup: t => {
    const p = +t.dataset.v;
    if (!GU_SURE.includes(p)) return;
    W.p = W.p === p ? null : p;
    drawSheet();
  },
  gudays: t => {
    const n = +t.dataset.v;
    if (!GU_WHEN.some(x => x[0] === n)) return;
    W.days = W.days === n ? null : n;
    drawSheet();
  },
  guadd: () => {
    const c = C(),
      t = String((W.o && W.o.gu_t) || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 140);
    W.msg = !t
      ? "Type the guess first."
      : !W.p
        ? "Tap how sure you are."
        : !W.days
          ? "Tap when to check."
          : G.demo
            ? "This is the sample game. Start your own game to keep a guess."
            : "";
    if (W.msg) return drawSheet();
    const X = guX(c),
      made = todayISO();
    X.n++;
    X.list.push({ id: X.n, t, p: W.p, made, due: addDays(made, W.days) });
    save();
    W = {
      kind: "guesses",
      o: {},
      p: null,
      days: null,
      msg: "Written down. The game asks on " + guDay(addDays(made, W.days)) + ".",
    };
    drawSheet();
  },
  guout: t => {
    const c = C(),
      g = guX(c).list.find(x => x.id === +t.dataset.k),
      v = t.dataset.v;
    if (!g || g.out || (v !== "yes" && v !== "no") || g.due > todayISO()) return;
    g.out = v;
    g.on = todayISO();
    save();
    W.msg = "";
    drawSheet();
  },
  gulater: t => {
    const c = C(),
      g = guX(c).list.find(x => x.id === +t.dataset.v);
    if (!g || g.out) return;
    g.due = addDays(todayISO(), 30);
    save();
    drawSheet();
  },
  guwhy: t => {
    const c = C(),
      g = guX(c).list.find(x => x.id === +t.dataset.k),
      v = t.dataset.v;
    if (!g || !g.out || !GU_WHY.some(w => w[0] === v)) return;
    if (g.why === v) delete g.why;
    else g.why = v;
    save();
    drawSheet();
  },
  gudrop: t => {
    const c = C(),
      X = guX(c),
      g = X.list.find(x => x.id === +t.dataset.v);
    /* only a guess that still waits can go: a checked guess stays in the record */
    if (!g || g.out) return;
    X.list = X.list.filter(x => x !== g);
    save();
    drawSheet();
  },
});
kitMenu("Risk guesses", "guesses", "Write a guess down, check it on its day, keep the record", "tboard");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "plans");
  if (grp && grp[3].indexOf("guesses") < 0)
    grp[3].splice(grp[3].indexOf("tboard") >= 0 ? grp[3].indexOf("tboard") + 1 : grp[3].length, 0, "guesses");
}
/* The sheet uses neither rate of the engine. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.guesses = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.guesses = "guess prediction bet forecast luck skill risk journal decision";
