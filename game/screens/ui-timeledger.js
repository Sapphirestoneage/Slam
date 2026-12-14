/* ============================================================================
   SLAM the Game: screens/ui-timeledger.js
   PURPOSE     Version 13: the time ledger, and the sheet Is it safe to spend this?
   OUTPUT      12 functions. Names: TP_M, buyRows, tpBlock, tpResults, ledgerCard, hrsSheet,
               hrsSheetBase, openTp, tpSheet, LAMP, openSafe, safeSheet, safeSheetBase,
               freeCard.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---- time ledger ---- */
const TP_M = {
  family: "in your pocket instead",
  rest: "in your pocket instead",
  chores: "in your pocket, and you do them yourself",
  commute: "in your pocket, same trip as now",
  work: "for working one extra 4-hour shift",
};
function buyRows(c, tl) {
  const tp = c.tp;
  return BUYBACK.map(b => {
    const p = tp[b.k],
      worth = p >= b.cost,
      sl = worth ? shiftLine(timeShift(c, { monthly: b.cost * b.hrs })) : null;
    return `<div class="tile small"><b>${b.n}: about ${money(b.cost)} an hour.</b> Your ${TP_N[b.k].toLowerCase()} hours are worth about ${money(p)} to you. ${worth ? (c.high === "yes" ? "With debt charging 8% or more, most people wait on this. Your call." : "Worth buying back? Your call.") : "By your own numbers you'd rather keep the money."}<div class="tiny muted">About ${money(b.cost * b.hrs)} a month for ${b.hrs} hours back.${sl ? " It also means " + sl + "." : ""}</div></div>`;
  }).join("");
}
function tpBlock(c, tl) {
  if (!c.tp)
    return `<div class="tile" style="margin-top:8px"><b>What your hours are worth to you</b> ${ib("term:tprice")}<div class="small muted">10 quick either-or choices. No typing. You get your own price for an hour of family time, rest, chores, travel and work.</div><button class="primary wide" style="margin-top:8px" data-a="tp">Find my time prices</button></div>`;
  return `<details style="margin-top:8px"><summary>What your hours are worth to you</summary><div class="inner stack">${tpResults(c, tl)}<button class="ghost wide slim" data-a="tp">Answer the 10 choices again</button></div></details>`;
}
function tpResults(c, tl) {
  const tp = c.tp;
  return (
    TP_Q.map(
      q => `<div class="row between small"><span>${TP_N[q.k]}</span><b>${money(tp[q.k])} an hour</b></div>`
    ).join("") +
    mathBox([
      "Each price comes from two either-or choices about the same block of time.",
      "Say yes to the time over the bigger amount, and your price is above it. Say yes to the money at the smaller amount, and it's below.",
      "The price is the middle of the range you landed in, divided by the hours in the block.",
    ]) +
    (tl.wage > 0
      ? `<div class="banner small">${tp.work > tl.wage ? "You'd only pick up an extra shift above about " + money(tp.work) + " an hour, and your work pays about " + cents(tl.wage) + ". More hours at this rate isn't your move. A higher rate is." : "Your work pays about " + cents(tl.wage) + " an hour, more than your price for an extra hour (" + money(tp.work) + "). Picking up hours is a fair trade for you right now."}</div>`
      : "") +
    `<div class="small" style="margin-top:4px"><b>Time you could buy back</b></div>${buyRows(c, tl)}<div class="tile small"><b>Living 20 minutes closer to work</b> gives back about 14 hours a month. By your numbers that's worth up to about ${money(tp.commute * 14)} a month more in rent.</div><div class="tiny muted">Suggestions only. Service prices are guesses for the US and yours may differ.</div>`
  );
}
function ledgerCard(c, d) {
  const tl = timeLedger(c, d),
    mins = tl.minsDay,
    job =
      tl.wage > 0 && c.inv > 0
        ? mins >= 60
          ? "about " + Math.round(mins / 6) / 10 + " hours"
          : mins >= 1
            ? "about " + Math.round(mins) + " minute" + (Math.round(mins) === 1 ? "" : "s")
            : "a few seconds"
        : null;
  return `<div class="card"><div class="row between"><h3>What your money earns you</h3>${ib("term:wage")}</div>
 <div class="grid2" style="margin-top:6px"><div class="tile"><div class="tiny muted">Your money's hourly wage</div><div class="big ${tl.rm ? "" : "guess"}" data-fid="v:mw">${cents(tl.mw)}</div><div class="tiny muted">What your ${money(c.inv)} invested earns in an average hour, at 7% a year: about ${money(tl.mw * 730)} a month.</div></div>
 <div class="tile"><div class="tiny muted">Your real hourly wage</div>${tl.wage > 0 ? `<div class="big ${tl.rw ? "" : "guess"}" data-fid="v:wage">${cents(tl.wage)}</div><div class="tiny muted">What you keep from work for each hour of work and travel: ${money(tl.pay)} a month ÷ ${tl.wk} hours a week${tl.rw ? "" : " · Guess"}</div>` : `<div class="big">None</div><div class="tiny muted">You're not working for pay right now.</div>`}</div></div>
 ${tl.wage > 0 ? `<button class="${tl.h.s ? "ghost" : "primary"} wide slim" style="margin-top:8px" data-a="hrs">${tl.h.s ? "Change my hours" : "Make my wage real · 2 taps"}</button>` : ""}
 ${tl.cross ? `<div class="banner small" style="margin-top:8px"><b>Crossover.</b> Your money now earns more in an hour than you do.</div>` : job ? `<div class="small" style="margin-top:8px">Right now your money does <b data-fid="v:mins">${job}</b> of your job for you, every day.${tl.covers >= 0.01 ? " That's " + Math.round(tl.covers * 100) + "% of a paycheck earned without you." : ""}</div>${bar(Math.min(100, (tl.mw / tl.wage) * 100))}<div class="tiny muted">The bar fills when your money out-earns you, hour for hour. That's the crossover.</div>` : tl.wage > 0 ? `<div class="small muted" style="margin-top:8px">Nothing invested yet, so this meter hasn't started. The first dollar starts it.</div>` : ""}
 ${tl.dc > 0 ? (c.gentle ? `<details style="margin-top:8px"><summary>What your debt costs, when you're ready</summary><div class="inner">` : "") + `<div class="tile" style="margin-top:8px"><div class="tiny muted">What your debt costs</div><div class="big ${tl.rd ? "" : "guess"}" data-fid="v:dc">${cents(tl.dc)} an hour</div><div class="tiny muted">Even while you sleep${tl.rd ? "" : " · a guess until your rates are exact"}. It's a meter, not a verdict. Every extra payment slows it down.</div></div>` + (c.gentle ? `</div></details>` : "") : ""}
 ${mathBox(["Your money: " + money(c.inv) + " invested × 7% a year ÷ 8,760 hours in a year = " + cents(tl.mw) + " an hour.", tl.wage > 0 ? "You: " + money(tl.pay) + " a month take-home from work × 12 ÷ 52 weeks ÷ " + tl.wk + " hours (" + tl.h.w + " working + " + tl.h.cm + " getting there) = " + cents(tl.wage) + " an hour." : null, tl.crossInv ? "The crossover needs about " + money(tl.crossInv) + " invested: your hourly wage × 8,760 ÷ 7%." : null, tl.dc > 0 ? "Debt: each balance × its yearly rate, added up (" + money(tl.dy) + " a year) ÷ 8,760 hours = " + cents(tl.dc) + " an hour." : null, "7% a year is a long-run average after inflation, not a promise."])}
 ${typeof ledgerCardJobs === "function" ? ledgerCardJobs(c) : ""}
 ${tpBlock(c, tl)}</div>`;
}
/* hrsSheet() makes the full sheet of the real hourly wage. hrsSheetBase() is the part from this file. */
function hrsSheet() {
  let h = hrsSheetBase();
  if (typeof hrsSheetStrat === "function") h = hrsSheetStrat(h); /* strat.js: the hours of the moves in the plan */
  return h;
}
function hrsSheetBase() {
  const c = C(),
    h = c.hrs || {},
    tl = timeLedger(c, D),
    ch = (k, vals) =>
      `<div class="chips">${vals.map(v => `<button class="chip ${h[k] === v ? "on" : ""}" data-a="hset" data-k="${k}" data-v="${v}">${v}</button>`).join("")}</div>`;
  return (
    head("Your real hourly wage", "Two taps") +
    q("Hours you work in a normal week", ch("w", [10, 20, 30, 40, 50, 60])) +
    q(
      "Hours a week getting to work and back",
      ch("cm", [0, 2, 4, 6, 8, 10, 15]),
      "Both directions, the whole week. Working from home is 0."
    ) +
    `<div class="tile"><div class="tiny muted">Your real hourly wage</div><div class="big ${tl.rw ? "" : "guess"}" data-fid="hs:w">${cents(tl.wage)} an hour</div><div class="tiny muted">${tl.h.s ? "" : "A guess until you tap both. "}Take-home pay divided by every hour the job takes.</div></div>${mathBox([money(c.take) + " a month × 12 ÷ 52 weeks = " + money((c.take * 12) / 52) + " a week.", "÷ " + tl.wk + " hours (" + tl.h.w + " working + " + tl.h.cm + " getting there) = " + cents(tl.wage) + " an hour."])}<button class="primary wide" data-a="close">Done</button>`
  );
}
function openTp() {
  W = { kind: "tp", i: 0, o: { ans: [] } };
  sheet(tpSheet);
}
function tpSheet() {
  const w = W,
    i = w.i,
    c = C();
  if (i >= 10)
    return (
      head("What your hours are worth", "Your time prices") +
      `<div class="small muted">Your own price for an hour, by what the hour is for.</div><div class="stack">${tpResults(c, timeLedger(c, D))}</div><button class="primary wide go" data-a="close">Done</button>`
    );
  const a = tpAsk(i, w.o.ans);
  return (
    head("What your hours are worth · " + (i + 1) + " of 10", "Which would you take?") +
    bar(i * 10) +
    `<div class="choice2"><button class="pickbig" data-a="tpa" data-v="money"><div class="big">${money(a.amt)}</div><div class="tiny muted">${TP_M[a.q.k]}</div></button><button class="pickbig" data-a="tpa" data-v="time"><b>${a.q.t}</b><div class="tiny muted">${a.q.h} hours</div></button></div><div class="tiny muted" style="text-align:center">Tap one, or swipe toward it. No right answer. Go with your gut.</div>${i > 0 ? `<button class="ghost wide" data-a="tpback">Back one</button>` : ""}`
  );
}

/* ---- "Is it safe to spend this?" ---- */
const LAMP = { green: "Go", yellow: "Go, with a trade", red: "It costs something real" };
function openSafe(pre) {
  W = { kind: "safe", pad: null, o: { amt: pre || 0, mode: "once" } };
  sheet(safeSheet);
}
/* THE SHEET "IS IT SAFE TO SPEND THIS?".
   safeSheet() makes the full sheet. safeSheetBase() is the part from this file. */
function safeSheet() {
  let h = safeSheetBase();
  if (typeof safeSheetFree === "function") h = safeSheetFree(h); /* ux.js: the tile "Free to spend" */
  return h;
}
function safeSheetBase() {
  const w = W,
    o = w.o,
    c = C(),
    d = D,
    wait = typeof tlSafeWait === "function" ? tlSafeWait(c) : "" /* tally.js: waits for goals and bills */,
    r = !wait && o.amt > 0 ? safeSpend(c, d, o.amt, o.mode === "month", todayISO()) : null;
  return (
    head("Before you spend", "Is it safe to spend this?") +
    `<div class="chips">${[20, 50, 100, 200, 500, 1000].map(v => `<button class="chip ${o.amt === v && w.pad !== "amt" ? "on" : ""}" data-a="safeamt" data-v="${v}">${money(v)}</button>`).join("")}<button class="chip ${w.pad === "amt" ? "on" : ""}" data-a="padopen" data-k="amt">Type an amount</button></div>${w.pad === "amt" ? `<div class="val">${money(o.amt)}</div>` + keypad("amt") + `<button class="ghost slim" data-a="padclose">Done typing</button>` : ""}
 <div class="seg" style="align-self:flex-start"><button class="${o.mode === "once" ? "on" : ""}" data-a="safemode" data-v="once">One time</button><button class="${o.mode === "month" ? "on" : ""}" data-a="safemode" data-v="month">Every month</button></div>
 ${wait}${r ? `<div class="verdict ${r.light} pop"><div class="row"><span class="lamp ${r.light}"></span><b class="tiny">${LAMP[r.light]}</b></div><h2 style="margin:6px 0">${esc(r.head)}</h2>${r.lines.map(l => `<div class="small" style="margin-top:4px">${esc(l)}</div>`).join("")}${r.alt ? `<div class="banner small" style="margin-top:8px">${esc(r.alt)}</div>` : ""}${r.real ? "" : `<div class="tiny muted" style="margin-top:8px">This leans on guesses. <button class="linkish" data-a="sharp" data-v="${isSharp(c, "take") ? "spend" : "take"}">Make your numbers real</button> and it gets exact.</div>`}</div>${mathBox(r.math)}${o.mode === "once" ? `<button class="primary wide" data-a="safelog">I'm spending it · log it</button>` : ""}` : `<div class="small muted">Tap an amount. The answer is never just no. It tells you what the spend would move.</div>`}
 <button class="ghost wide" data-a="close">Close</button>`
  );
}
function freeCard(c, d, sec) {
  const fs = freeToSpend(c, d);
  return `<div class="card" ${sec || ""}><div class="row between"><span class="tiny muted">Free to spend</span>${ib("term:free")}</div><div class="row between"><div><div class="big ${fs.real ? "" : "guess"}" data-fid="v:free">${money(fs.free)} this month</div><div class="tiny muted">about ${money(fs.week)} a week, for food, fun and everything else${fs.real ? "" : " · guess"}</div></div>${fs.real ? "" : `<button class="ghost slim" data-a="sharp" data-v="${isSharp(c, "take") ? "spend" : "take"}">Make it real</button>`}</div>
 <div class="tiny muted" style="margin-top:6px">${money(fs.in)} in, minus ${money(fs.bills)} for bills, minus ${money(fs.goal)} for your goals, leaves ${money(fs.free)}.${fs.short ? " Right now about " + money(fs.short) + " more goes out than comes in." : ""}</div><button class="ghost wide slim" style="margin-top:8px" data-a="safe">Is it safe to spend this?</button></div>`;
}
