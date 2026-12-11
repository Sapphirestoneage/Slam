/* ============================================================================
   SLAM the Game: screens/ui-life.js
   PURPOSE     Version 14: survival, the questions that make the dates exact, moves, shapes,
               mentors, the money machine, and drawdown.
   OUTPUT      15 functions. Names: ageWord, ssNote, survivalCard, lifeCard, lifeSheet,
               durS, moveShort, moveLines, movesCard, SHAPE_N, movesSheet, movesSheetBase,
               machineCard, growSheet, and 4 more.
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
/* the Rich Dad picture: what pays you against what charges you */
function machineCard(c, d) {
  if (typeof tlMachineCard === "function") return tlMachineCard(c, d); /* tally.js: net first */
  const tl = timeLedger(c, d),
    pays = (c.inv * SWR) / 12,
    costs = tl.dy / 12,
    h = netWorthHome(c, d),
    mx = Math.max(pays, costs, 1),
    gap = pays - costs;
  return `<div class="card stack"><div class="row between"><h3>Your money machine</h3>${ib("term:machine")}</div><div class="small muted">What you own that pays you, against what you owe that charges you.</div>
 <div class="grid2"><div class="tile"><div class="tiny muted">What you own can pay you</div><div class="big good ${tl.rm ? "" : "guess"}" data-fid="v:pays">+${money(pays)}</div><div class="tiny muted">a month, for good</div>${bar((pays / mx) * 100)}</div><div class="tile"><div class="tiny muted">What you owe charges you</div><div class="big bad ${tl.rd ? "" : "guess"}" data-fid="v:costs">-${money(costs)}</div><div class="tiny muted">a month in interest</div>${bar((costs / mx) * 100)}</div></div>
 <div class="small">${gap >= 0 ? (pays > 0 ? `Your money can pay you ${money(gap)} a month more than your debts take. That's a second paycheck, and it grows.` : "Nothing is pulling against you. The first dollar invested starts the machine.") : `Right now your debts take ${money(-gap)} a month more than your money makes. Every dollar of debt paid tips it back.`} Every <b>$30,000</b> invested can pay about <b>$100 a month</b> for good.</div>
 ${h ? `<div class="tile small"><b>Your home:</b> worth about ${money(h.eq + ((c.x.home || {}).bal || 0))}, with ${money((c.x.home || {}).bal || 0)} left to pay. That's ${money(h.eq)} that's yours. It counts in what you have (${money(h.nw)} in all), but it doesn't pay you while you live in it.</div>` : ""}
 ${mathBox(["Pays you: " + money(c.inv) + " invested × 4% a year ÷ 12 = " + money(pays) + " a month. 4% is what history says you can take and not run out.", "Charges you: each debt × its yearly rate, added up, ÷ 12 = " + money(costs) + " a month.", "$30,000 × 4% = $1,200 a year = $100 a month."])}
 <button class="ghost wide slim" data-a="grow">Watch a monthly amount grow</button></div>`;
}
function growSheet() {
  const o = W.o,
    n = o.yrs,
    pts = [],
    put = [];
  let v = 0;
  for (let y = 0; y <= n; y++) {
    pts.push(v);
    put.push(o.amt * 12 * y);
    for (let m = 0; m < 12; m++) v = v * (1 + RM) + o.amt;
  }
  const mx = Math.max(1, pts[n]),
    X = i => 10 + (300 * i) / n,
    Y = x => 150 - (135 * x) / mx,
    path = a => a.map((x, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(x).toFixed(1)).join(" ");
  return (
    head("Watch it grow", "Two taps, one picture") +
    q(
      "How much goes in each month?",
      `<div class="chips">${[50, 100, 200, 500, 1000].map(a => `<button class="chip ${o.amt === a ? "on" : ""}" data-a="growset" data-k="amt" data-v="${a}">${money(a)}</button>`).join("")}</div>`
    ) +
    q(
      "For how many years?",
      `<div class="chips">${[10, 20, 30, 40].map(a => `<button class="chip ${o.yrs === a ? "on" : ""}" data-a="growset" data-k="yrs" data-v="${a}">${a} years</button>`).join("")}</div>`
    ) +
    `
 <svg viewBox="0 0 320 160" style="width:100%;height:auto;border:1px solid var(--line);border-radius:12px;background:var(--panel2)"><path d="${path(pts)} L310 150 L10 150 Z" fill="rgba(var(--glow),.35)"/><path d="${path(pts)}" fill="none" stroke="var(--a3)" stroke-width="3"/><path d="${path(put)}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"/></svg>
 <div class="grid2"><div class="tile"><div class="tiny muted">You put in (dashed line)</div><div class="big" data-fid="gr:put">${money(put[n])}</div></div><div class="tile"><div class="tiny muted">It grows to</div><div class="big good" data-fid="gr:tot">${money(pts[n])}</div></div></div>
 <div class="small">The growth did ${money(pts[n] - put[n])} of the work. That much invested can pay about <b>${money((pts[n] * SWR) / 12)} a month</b> for good.</div>${mathBox(["Grows 7% a year after inflation, added monthly. That's a long-run average for a broad stock fund, not a promise. Some years are down a lot.", "Everything is in today's dollars."])}<button class="primary wide" data-a="close">Done</button>`
  );
}
function drawdownCard(c, d, sec) {
  const dd = drawdown(c, d);
  return `<div class="tile" ${sec || ""}><div class="row between"><span class="tiny muted">Your paycheck from savings</span>${ib("term:draw")}</div><div class="row"><span class="lamp ${dd.light}"></span><div class="big" data-fid="v:draw">${dd.gap > 0 ? Math.round(dd.rate * 1000) / 10 + "% a year" : "Savings untouched"}</div></div><div class="tiny muted">${dd.gap > 0 ? `${money(c.take)} comes in and ${money(c.spend)} goes out, so ${money(dd.gap)} a month comes from savings. ${dd.toAge ? "At that pace they last to about age " + dd.toAge + "." : "At that pace they should outlast you."} Around 4% a year, ${money(dd.safe)} a month for you, has held up through most of history.` : "Your income covers your spending, so your savings aren't being drawn down."}</div>${mathBox([money(dd.gap) + " a month × 12 ÷ " + money(c.inv) + " in savings = " + Math.round(dd.rate * 1000) / 10 + "% a year.", "How long it lasts assumes the rest grows 4% a year after inflation. That's cautious on purpose."])}</div>`;
}
function taxCard(c, d) {
  if (!c.invs.length) return "";
  const s = txSplit(c),
    br = bridge(c, d),
    tot = Math.max(1, c.inv);
  return `<details><summary>Tax buckets${br ? " and the early bridge" : ""}</summary><div class="inner stack"><div class="small muted">Which kind of account each one is. It decides when you can reach the money and whether it's taxed.</div>${c.invs.map((r, i) => `<div class="row between small"><span>${esc(r.k)}<div class="tiny muted">${TX_N[txOf(r)]}</div></span><span class="row"><b>${money(r.amt)}</b><button class="ghost slim" data-a="txset" data-v="${i}">Switch type</button></span></div>`).join("")}
 ${["pre", "roth", "tax", "hsa"]
   .filter(k => s[k] > 0)
   .map(
     k =>
       `<div><div class="row between tiny"><span>${TX_N[k]}</span><span>${Math.round((s[k] / tot) * 100)}%</span></div>${bar((s[k] / tot) * 100)}</div>`
   )
   .join("")}
 ${br ? `<div class="tile small"><b>The bridge.</b> You plan to stop at ${br.stop}. Retirement accounts open up at 59 and a half, so about ${money(br.need)} has to cover the ${Math.round(br.yrs * 10) / 10} years in between. About ${money(br.reach)} sits where you can reach it. ${br.short > 0 ? "Short by about " + money(br.short) + "." : "That's covered."}<div class="tiny muted" style="margin-top:4px">People bridge this with a regular account, Roth money, or special withdrawal rules. This one is a conversation with a tax pro.</div></div>` : ""}</div></details>`;
}
function dlNote(c, g, sim) {
  const n = goalNeed(c, g, sim);
  return !n ? "" : n.ok ? " · on time" : " · needs " + money(n.need) + " a month to make the date";
}
function deadlineBlock(c, g, sim) {
  const n = goalNeed(c, g, sim),
    w = W,
    M = Math.max(0, sim.M),
    pc = n && n.shareNeed != null ? Math.ceil(n.shareNeed * 20) * 5 : null;
  return `<div class="tile stack" style="gap:6px"><div class="row between small"><span><b>Needed by</b></span><span>${g.byDate ? parseISO(g.byDate).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "No date set"}</span></div>${n ? (n.ok ? `<div class="small good">On time${n.late != null && n.late < -0.5 ? ", with about " + fmtDur(-n.late) + " to spare" : ""}.</div>` : `<div class="small">To make the date it needs <b>${money(n.need)} a month</b>. It's getting ${money(n.have)}${n.late != null ? ", so it lands about " + fmtDur(n.late) + " late" : ""}.</div>${pc != null && pc <= 100 ? `<button class="primary wide slim" data-a="gshare2" data-v="${pc}">Send ${pc}% of what's left over to goals</button>` : `<div class="small muted">That's more than the ${money(M)} left over each month. Move the date, shrink the price, or try a move.</div><button class="ghost wide slim" data-a="moves">Try a move</button>`}`) : ""}
 <div class="chips">${[
   ["No date", 0],
   ["6 months", 6],
   ["1 year", 12],
   ["18 months", 18],
   ["2 years", 24],
   ["3 years", 36],
   ["5 years", 60],
 ]
   .map(x => `<button class="chip" data-a="gbyset" data-v="${x[1]}">${x[0]}</button>`)
   .join("")}</div></div>`;
}
(() => {
  const pmoved = ACT.pmoved,
    gplace = ACT.gplace;
  Object.assign(ACT, {
    life: () => {
      W = { kind: "life", edit: null, moved: null };
      sheet(lifeSheet);
    },
    lifeans: t => {
      const c = C(),
        pr = D.realm,
        f0 = freeAt(c);
      lifeSet(c, t.dataset.k, +t.dataset.v);
      afterMoney(c, pr, false);
      render();
      const f1 = freeAt(C());
      W.edit = null;
      W.moved =
        f0 == null && f1 != null
          ? "Work-optional is on the calendar now: about " + fmtDur(f1) + " away."
          : f0 != null && f1 != null && Math.abs(f0 - f1) > 0.5
            ? "That moved work-optional " +
              fmtDur(Math.abs(f0 - f1)) +
              (f1 < f0 ? " closer." : " further out. Better to know.")
            : "Saved. Your dates are a little truer now.";
      drawSheet();
    },
    lifeskip: t => {
      const c = C();
      c.x.skip = c.x.skip || {};
      c.x.skip[t.dataset.k] = true;
      W.edit = null;
      W.moved = null;
      save();
      render();
      drawSheet();
    },
    lifeedit: t => {
      W.edit = t.dataset.k;
      W.moved = null;
      drawSheet();
    },
    moves: () => {
      W = { kind: "moves", tab: "moves", open: null };
      sheet(movesSheet);
    },
    mvtab: t => {
      W.tab = t.dataset.v;
      W.open = null;
      drawSheet();
    },
    mvopen: t => {
      W.open = W.open === t.dataset.v ? null : t.dataset.v;
      drawSheet();
    },
    mvpin: t => {
      const c = C(),
        id = t.dataset.v;
      c.x.pins = (c.x.pins || []).includes(id) ? [] : [id];
      save();
      render();
      drawSheet();
    },
    shape: t => {
      const c = C();
      c.x.shape = c.x.shape === t.dataset.v ? null : t.dataset.v;
      save();
      render();
      drawSheet();
    },
    grow: () => {
      W = { kind: "grow", o: { amt: 200, yrs: 30 } };
      sheet(growSheet);
    },
    growset: t => {
      W.o[t.dataset.k] = +t.dataset.v;
      drawSheet();
    },
    txset: t => {
      const c = C(),
        r = c.invs[+t.dataset.v],
        ord = ["pre", "roth", "tax", "hsa"];
      if (r) {
        r.tx = ord[(ord.indexOf(txOf(r)) + 1) % 4];
        save();
        render();
      }
    },
    gby: t => {
      W.o.by = +t.dataset.v;
      drawSheet();
    },
    gbyset: t => {
      const g = curGoal(),
        v = +t.dataset.v;
      g.byDate = v ? addDays(todayISO(), Math.round(v * 30.44)) : null;
      save();
      render();
      drawSheet();
    },
    gshare2: t => {
      C().goalShare = +t.dataset.v / 100;
      save();
      render();
      drawSheet();
    },
    gplace: t => {
      const by = W.o.by;
      gplace(t);
      if (by && W && W.kind === "goal") {
        const g = curGoal();
        if (g) {
          g.byDate = addDays(todayISO(), Math.round(by * 30.44));
          save();
          render();
          drawSheet();
        }
      }
    },
    pmoved: t => {
      pmoved(t);
      const o = W.o,
        c = C(),
        m = payMath(o);
      if (o.moved && !o.taxed && m.tax > 0 && c.led) {
        o.taxed = true;
        let r = c.cashes.find(x => x.hold);
        if (!r) {
          r = { k: "Tax money set aside", amt: 0, s: true, hold: true };
          c.cashes.push(r);
        }
        r.amt += m.tax;
        o.done.push("Set aside " + money(m.tax) + " for taxes. " + money(r.amt) + " held. It isn't counted as yours.");
        save();
        render();
        drawSheet();
      }
    },
  });
})();
