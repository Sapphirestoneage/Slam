/* ============================================================================
   SLAM the Game: screens/ui-life.js
   PURPOSE     Version 14: survival, the questions that make the dates exact, the moves and
               their shapes.
   OUTPUT      9 functions. Names: ageWord, ssNote, survivalCard, lifeCard, lifeSheet, durS,
               moveShort, moveLines, movesCard, SHAPE_N, movesSheet, movesSheetBase.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ===== v14: survival, the questions that make your dates exact, moves, shapes, mentors, the money machine, drawdown, tax buckets ===== */
Object.assign(GLOSS, {
  moves: [
    "Try a move",
    "A big choice, run on your own numbers before you make it. Nothing changes in the game until you do it for real.",
  ],
  shape: [
    "Your shape",
    "The same life can be shaped different ways: steady all the way, a hard sprint then easing off, seasons of work and time off, or flexible work you'd never need to quit. Each one trades something.",
  ],
  machine: [
    "Your money machine",
    "Things you own that pay you, against debts that charge you. The goal is for the first to outgrow the second, then outgrow your bills. Every $30,000 invested can pay about $100 a month for good.",
  ],
  ss: [
    "Social Security in your plan",
    "A guess from what you earn now, assuming you keep working to your planned age. The game counts three quarters of it unless you change that. Your real number is on your statement at ssa.gov.",
  ],
  draw: [
    "Your paycheck from savings",
    "What you take from savings each year, as a share of what's there. Around 4% a year has held up through most of history.",
  ],
  bridge: [
    "The bridge",
    "The years between when you stop working and 59 and a half, when retirement accounts open up without a penalty.",
  ],
  survive: ["Closing the gap", "When more goes out than comes in, that's the only job. Either number can move."],
});
const ageWord = m => (m == null ? "Not on the calendar yet" : m <= 0 ? "Now" : "Age " + Math.round(C().age + m / 12));
function ssNote(c) {
  const p = passives(c);
  return p.full > 0
    ? p.sh > 0
      ? "Counts Social Security at " +
        Math.round(p.sh * 100) +
        "% of a rough " +
        money(p.full) +
        " a month from 67" +
        (p.pen ? ", and a pension of " + money(p.pen.amt) + " from " + p.pen.age : "") +
        ". Change it under Make it exact."
      : "Social Security is left out, as you asked."
    : p.pen
      ? "Counts a pension of " + money(p.pen.amt) + " a month from " + p.pen.age + "."
      : null;
}
function survivalCard(c, d) {
  const s = survival(c, d);
  if (!s || !(c.placed || G.demo)) return "";
  return `<div class="card"><div class="row between"><div class="eyebrow">First things first</div>${ib("term:survive")}</div><h3 style="margin:4px 0">Close a ${money(s.short)} gap</h3><div class="small muted">About ${money(s.short)} more goes out than comes in each month. ${d.cash > 0 ? "Your cash covers that for about " + fmtDur(s.runway) + "." : "No cash is covering it, so it's landing on debt."} Nothing else can move until this does, and it can be fixed.</div>
 <div class="tile small" style="margin-top:8px"><b>Either one closes it</b><div>${money(s.short)} less going out${s.big ? ". Your biggest line is " + s.big.k.toLowerCase() + ", at " + money(s.big.amt) : ""}.</div><div>Or ${money(s.short)} more coming in${s.hoursWk ? ", about " + Math.max(1, Math.ceil(s.hoursWk)) + " more hours a week at your pay" : ""}.</div>${s.fixed ? `<div class="tiny muted">The ${money(s.fixed)} you send or give stays off the table.</div>` : ""}</div>
 <div class="row wrap" style="margin-top:8px"><button class="primary slim" data-a="moves">Try a move</button><button class="ghost slim" data-a="tab" data-v="money">See what goes out</button></div></div>`;
}
function lifeCard(c) {
  if (!(c.placed || G.demo) || G.demo) return "";
  const n = lifeQs(c).length;
  return n
    ? `<button class="rowbtn" data-a="life"><span><b>Make your dates exact</b><div class="tiny muted">${n} quick tap${n === 1 ? "" : "s"}. Each one only shows up because of an earlier answer.</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
    : "";
}
function lifeSheet() {
  const c = C(),
    w = W,
    qs = lifeQs(c),
    q = w.edit ? LIFE.find(x => x.id === w.edit) : qs[0],
    ans = lifeAnswered(c);
  let b = head("Make it exact", q ? esc(q.q) : "All caught up");
  if (w.moved) b += `<div class="banner small pop">${esc(w.moved)}</div>`;
  if (q)
    b += `${q.h ? `<div class="small muted">${esc(q.h)}</div>` : ""}<div class="stack">${q.o.map((o, i) => `<button class="rowbtn" data-a="lifeans" data-k="${q.id}" data-v="${i}"><b>${esc(o[0])}</b><span class="caret"><i class=chev aria-hidden=true></i></span></button>`).join("")}</div><button class="ghost wide" data-a="lifeskip" data-k="${q.id}">Skip this one</button><div class="tiny muted">${w.edit ? "" : qs.length + " left. "}A guess is fine. You can change any answer later.</div>`;
  else
    b += `<div class="small muted">Nothing else to ask right now. New questions only show up when your answers call for them.</div>`;
  if (ans.length)
    b += `<details><summary>What you've told the game (${ans.length})</summary><div class="inner stack">${ans.map(a => `<div class="row between small"><span>${esc(a.q)}<div class="tiny muted">${esc(String(c.x.done[a.id]))}</div></span><button class="ghost slim" data-a="lifeedit" data-k="${a.id}">Change</button></div>`).join("")}</div></details>`;
  /* receipt.js: with nothing left to ask, the next action, so the screen is not a dead end */
  if (!q && typeof rcpNextRow === "function") b += rcpNextRow();
  return b + `<button class="ghost wide" data-a="close">Done</button>`;
}
/* moves, shapes, mentors */
const durS = m => (m >= 24 ? Math.round(m / 1.2) / 10 + " years" : fmtDur(m));
function moveShort(r) {
  return r.on != null
    ? "On the calendar"
    : r.free != null && Math.abs(r.free) > 0.5
      ? durS(Math.abs(r.free)) + (r.free > 0 ? " sooner" : " later")
      : r.nx && r.nx.by != null && Math.abs(r.nx.by) > 0.05
        ? durS(Math.abs(r.nx.by)) + (r.nx.by > 0 ? " sooner" : " later")
        : r.dm > 0
          ? "+" + money(r.dm) + " a month"
          : "No change yet";
}
function moveLines(r) {
  const o = [];
  if (r.on != null)
    o.push("Work becomes optional. It wasn't on the calendar before. Now: about " + fmtDur(r.on) + " away.");
  else if (r.free != null && Math.abs(r.free) > 0.5)
    o.push("Work becomes optional " + fmtDur(Math.abs(r.free)) + (r.free > 0 ? " sooner." : " later."));
  if (r.nx && r.nx.by != null && Math.abs(r.nx.by) > 0.05)
    o.push(eraN(r.nx.e) + " arrives " + fmtDur(Math.abs(r.nx.by)) + (r.nx.by > 0 ? " sooner." : " later."));
  else if (r.nx && r.nx.on != null) o.push(eraN(r.nx.e) + " goes on the calendar, about " + fmtDur(r.nx.on) + " away.");
  if (r.gl && r.gl.by != null)
    o.push(r.gl.n + " moves " + (r.gl.by > 0 ? "closer by " : "back ") + fmtDur(Math.abs(r.gl.by)) + ".");
  else if (r.gl && r.gl.on != null) o.push(r.gl.n + " goes on the calendar.");
  if (Math.abs(r.dm) >= 1)
    o.push((r.dm > 0 ? money(r.dm) + " more" : money(-r.dm) + " less") + " left over each month.");
  if (!o.length) o.push("This one doesn't move your dates yet.");
  return o;
}
function movesCard(c, d) {
  if (!(c.placed || G.demo)) return "";
  const ms = movesFor(c),
    t = ms[0],
    sh = (c.x || {}).shape,
    pin = ((c.x || {}).pins || [])[0],
    pm = pin && ms.find(r => r.id === pin);
  if (!t) return "";
  const r = pm || t;
  return `<button class="rowbtn" data-a="moves"><span><b>${pm ? "Your move: " + esc(r.mv.n) : "Try a move"}</b><div class="tiny muted">${pm ? "" : esc(r.mv.n) + ": "}${moveShort(r).toLowerCase()}${sh ? " · your shape: " + esc((SHAPE_N[sh] || sh).toLowerCase()) : ""}</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`;
}
const SHAPE_N = { steady: "Steady", sprint: "Sprint, then ease off", seasons: "Seasons", flex: "Flexible work" };
/* THE SHEET "MOVES".
   movesSheet() makes the full sheet. It calls each part by name. movesSheetBase() is the part from this file. */
function movesSheet() {
  let h = movesSheetBase();
  if (typeof movesSheetCompare === "function") h = movesSheetCompare(h); /* compare.js: the button "side by side" */
  /* drills.js: the note "one-way door" in the open move */
  if (typeof movesSheetDoor === "function") h = movesSheetDoor(h);
  /* range.js: the open move on three lines (lower growth, your plan, higher growth) */
  if (typeof movesSheetRange === "function") h = movesSheetRange(h);
  /* tradeoff.js: the button from the open move to its trade-off board */
  if (typeof movesSheetTrade === "function") h = movesSheetTrade(h);
  return h;
}
function movesSheetBase() {
  const c = C(),
    d = D,
    w = W,
    ms = movesFor(c),
    pins = c.x.pins || [],
    tabs = [["moves", "Moves"]].concat(c.work !== "Retired" && c.work !== "Student" ? [["shapes", "Shapes"]] : [], [
      ["mentors", "People"],
    ]);
  let b =
    head("What if", w.tab === "shapes" ? "Pick your shape" : w.tab === "mentors" ? "People who did it" : "Try a move") +
    `<div class="seg">${tabs.map(t => `<button class="${w.tab === t[0] ? "on" : ""}" data-a="mvtab" data-v="${t[0]}">${t[1]}</button>`).join("")}</div>`;
  const detail = r =>
    `<div class="tile stack" style="gap:6px"><div class="small">${esc(r.mv.d)}</div>${moveLines(r)
      .map(l => `<div class="small"><b>${esc(l)}</b></div>`)
      .join("")}${(() => {
      const who = MENTORS.filter(m => m.moves.includes(r.id)).map(m => m.n);
      return who.length
        ? `<div class="tiny muted">People known for a move like this: ${esc(who.join(", "))}.</div>`
        : "";
    })()}${mathBox(["The game copies your numbers, makes this one change, and runs the same month-by-month plan again.", "Left over each month goes from " + money(c.take - c.spend) + " to " + money(c.take - c.spend + r.dm) + ".", ssNote(c), "Investments are assumed to grow 7% a year after inflation. A long-run average, not a promise."])}<button class="${pins.includes(r.id) ? "ghost" : "primary"} wide slim" data-a="mvpin" data-v="${r.id}">${pins.includes(r.id) ? "Unpin this move" : "Pin this as my move"}</button></div>`;
  if (w.tab === "moves")
    b +=
      `<div class="small muted">Each one is run on your numbers, biggest first. Nothing changes until you do it for real.</div>` +
      (ms.length
        ? ms
            .map(
              r =>
                `<button class="rowbtn ${w.open === r.id ? "sel" : ""}" data-a="mvopen" data-v="${r.id}"><span><b>${esc(r.mv.n)}</b>${pins.includes(r.id) ? ` <span class="pill info">Pinned</span>` : ""}</span><b class="rside ${r.mv.cost || (r.free != null && r.free < 0) ? "bad" : "good"}" data-fid="mv:${r.id}">${moveShort(r)}</b></button>${w.open === r.id ? detail(r) : ""}`
            )
            .join("")
        : `<div class="small muted">No moves fit your situation yet.</div>`);
  if (w.tab === "shapes") {
    const sh = shapes(c);
    b +=
      `<div class="small muted">The same life, shaped four ways. None is the right one. Which trade would you make?</div>` +
      sh
        .map(
          s =>
            `<button class="rowbtn ${c.x.shape === s.id ? "sel" : ""}" data-a="shape" data-v="${s.id}"><span><b>${s.n}</b>${c.x.shape === s.id ? ` <span class="pill info">Yours</span>` : ""}<div class="tiny muted">${esc(s.d)}</div><div class="tiny">The trade: ${esc(s.cost)}</div></span><span class="rside"><b data-fid="sh:${s.id}">${s.id === "sprint" ? (s.yrs == null ? "Not yet" : s.yrs <= 0 ? "Now" : durS(s.yrs * 12)) : s.age == null ? "Not yet" : "Age " + s.age}</b><div class="tiny muted">${s.id === "sprint" ? (s.yrs == null ? "not at today's income" : s.yrs <= 0 ? "you could ease off already" : "of sprint, then ease off") : s.age == null ? "not on the calendar" : "work is optional"}</div></span></button>`
        )
        .join("") +
      mathBox([
        "Steady: today's left-over money, every month, until your investments can pay your bills.",
        "Sprint: live on half until your investments, left alone to grow, reach that number by " +
          c.ret +
          ". After that, work only has to cover the bills.",
        "Seasons: three years on, six months off. That's like earning one sixth less.",
        "Flexible work: $1,500 a month from work you'd choose anyway, so your investments only have to cover the rest.",
        ssNote(c),
      ]);
  }
  if (w.tab === "mentors")
    b +=
      (typeof gfStoriesPart === "function" ? gfStoriesPart(c) : "") /* feel.js: the made-up composite stories */ +
      `<div class="small muted">Real people who have told their stories in public. They aren't part of this game. The dates below come from your numbers, not theirs.</div>` +
      MENTORS.map(m => {
        const open = w.open === m.id,
          rows = m.moves.map(id => ms.find(r => r.id === id)).filter(Boolean);
        return `<button class="rowbtn ${open ? "sel" : ""}" data-a="mvopen" data-v="${m.id}"><span><b>${esc(m.n)}</b><div class="tiny muted">${esc(m.line)}</div></span><span class="caret">${open ? "⌃" : "<i class=chev aria-hidden=true></i>"}</span></button>${open ? `<div class="tile stack" style="gap:6px"><div class="small"><b>What to borrow:</b> ${esc(m.lesson)}</div>${rows.length ? `<div class="tiny muted">A move like theirs, on your numbers</div>` + rows.map(r => `<div class="row between small"><span>${esc(r.mv.n)}</span><b class="${r.mv.cost ? "bad" : "good"}">${moveShort(r)}</b></div>`).join("") : `<div class="tiny muted">Their kind of move doesn't fit your situation right now.</div>`}</div>` : ""}`;
      }).join("");
  return b + `<button class="ghost wide" data-a="close">Close</button>`;
}
