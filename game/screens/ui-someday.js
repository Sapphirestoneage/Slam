/* ============================================================================
   SLAM the Game: screens/ui-someday.js
   PURPOSE     Version 13: the Someday list. Goals with countdowns.
   OUTPUT      9 functions. Names: gid, curGoal, whenMonth, eraWhen, goalInfo, goalsCard,
               eraPick, openGoalAdd, goalAddSheet, goalSheet, goalView, goalViewBase.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---- Someday list: goals with countdowns ---- */
const gid = () => "g" + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
const curGoal = () => C().goals.find(x => x.id === W.id);
const whenMonth = at => {
  const dt = new Date();
  dt.setDate(1);
  dt.setMonth(dt.getMonth() + Math.round(at));
  return dt.toLocaleDateString(undefined, { month: "long", year: "numeric" });
};
function eraWhen(c, d, sim, e) {
  if (e <= d.era) return "You're here";
  const T = eraDates(c, d, sim),
    at = T.at[e],
    when = at == null ? "" : at <= 0 ? "Ready when its steps are done" : "About " + fmtDur(at) + " away";
  /* the debt-free date is the one of the debt plan; the eras after it count on the sooner one */
  return e === 3 && T.soon != null
    ? (when ? when + " at today's payments" : "No date at today's payments") +
        ". With all the money left going there: " +
        (T.soon <= 0 ? "now" : fmtDur(T.soon))
    : when || "Not on the calendar yet";
}
function goalInfo(c, d, g, sim, simAll) {
  const placed = g.era != null,
    s = placed ? sim : simAll,
    at = s.goalAt[g.id],
    fit = at != null && c.age + at / 12 <= c.death,
    real = !!g.s && (c.placed || G.demo);
  if (!fit) return { fit: false, blk: goalBlock(c, g, s), real, placed, s };
  return { fit: true, at, real, placed, s, txt: at <= 0 ? "Ready now" : fmtDur(at) + " away" };
}
function goalsCard(c, d, sec) {
  const gs =
      typeof grOrder === "function" ? grOrder(c) : (c.goals || []).filter(g => !g.done) /* goalrank.js: rank order */,
    sim = goalSim(c),
    simAll = goalSim(c, { all: true }),
    real = c.placed || G.demo,
    sh = Math.round((c.goalShare == null ? 0.5 : c.goalShare) * 100);
  const row = g => {
    if (sec === "open" && typeof goalCardLook === "function")
      return goalCardLook(c, d, g, sim, simAll); /* look.js: a goal card */
    const gi = goalInfo(c, d, g, sim, simAll);
    return `<button class="rowbtn" data-a="goal" data-v="${g.id}"><span><b>${esc(g.n)}</b><div class="tiny muted"><span class="${g.s ? "" : "guess"}">${money(g.cost)}</span>${g.s ? "" : " guess"} · ${gi.placed ? eraT(g.era) + dlNote(c, g, sim) : "Someday, not placed"}</div></span><b class="${gi.real ? "" : "guess"}" style="text-align:right" data-fid="g:${g.id}">${gi.fit ? (gi.placed ? gi.txt : gi.at <= 0 ? "Ready now" : "About " + fmtDur(gi.at) + " if you start now") : "Roadblock: " + BLOCKS[gi.blk][0]}</b></button>`;
  };
  const eras = [];
  for (let e = d.era + 1; e <= 8; e++)
    eras.push(
      `<div class="row between small"><span>${eraN(e)}</span><b class="${real ? "" : "guess"}" style="text-align:right" data-fid="e:${e}">${eraWhen(c, d, sim, e)}</b></div>`
    );
  return `<div class="card" ${sec || ""}><div class="row between"><h3>Someday list</h3>${ib("term:goals")}</div>${gs.length ? `<div class="tiny muted">Every money choice moves these dates.</div><div class="${sec === "open" && typeof goalCardLook === "function" ? "dkgoals" : "stack"}" style="margin-top:6px">${typeof grRows === "function" ? grRows(c, gs, row) : gs.map(row).join("")}</div>` : `<div class="small muted">A trip, a home, a wedding, quitting your job. Add one and the game shows how far away it is.</div>`}<button class="${gs.length ? "ghost" : "primary"} wide" style="margin-top:8px" data-a="gadd">+ Add a goal</button>
 ${eras.length ? `<details style="margin-top:8px"><summary>When each era arrives</summary><div class="inner stack">${eras.join("")}<div class="tiny muted">At today's pace${real ? "" : ", from guesses"}. It moves every time your numbers do.</div>${gs.some(g => g.era != null) ? `<div class="small" style="margin-top:4px">Share of your leftover money that goes to goals</div><div class="chips">${[25, 50, 75, 100].map(p => `<button class="chip ${sh === p ? "on" : ""}" data-a="gshare" data-v="${p}">${p}%</button>`).join("")}</div>` : ""}${mathBox(["Money left over each month: " + money(sim.M) + " (what comes in minus what goes out).", "It goes to your first $1,000, then debt charging 8% or more, then your full emergency fund, then investing.", runDebtWords(c), "Goals you've placed take " + sh + "% of it once their era arrives. The rest keeps following the eras.", "Debt is counted at its own rate (20% a year when the rate is not in yet) and investments at 7% a year after inflation. Those are long-run averages, not promises."])}</div></details>` : ""}</div>`;
}
function eraPick(c, d, g, act) {
  const hint = Math.max(d.era, Math.min(8, goalEraHint(g.k))),
    near = [],
    far = [],
    cut = Math.max(hint, d.era + 1, g.era || 0);
  for (let e = d.era; e <= 8; e++) {
    const tmp = Object.assign({}, c, {
        goals: (c.goals || []).filter(x => x.id !== g.id).concat([Object.assign({}, g, { era: e, done: false })]),
      }),
      s = goalSim(tmp),
      at = s.goalAt[g.id],
      ok = at != null && c.age + at / 12 <= c.death;
    (e <= cut ? near : far).push(
      `<button class="rowbtn ${g.era === e ? "sel" : ""}" data-a="${act}" data-v="${e}"><span><b>${e === d.era ? "Now" : "After " + eraT(e)}</b>${e === hint ? ` <span class="pill info">Suggested</span>` : ""}<div class="tiny muted">${e === d.era ? "Start saving for it right away" : "Saving starts once you reach " + EP(e) + ". " + eraWhen(c, d, s, e) + "."}</div></span><b style="text-align:right">${ok ? (at <= 0 ? "Ready now" : fmtDur(at)) : "Doesn't fit yet"}</b></button>`
    );
  }
  return (
    `<div class="row between tiny muted"><span>Start saving for it</span><span>Goal arrives in</span></div>` +
    near.join("") +
    (far.length
      ? `<details><summary>Later eras (${far.length})</summary><div class="inner stack">${far.join("")}</div></details>`
      : "") +
    `<div class="tiny muted">Suggested puts it after the steps that protect you. It's your call.</div>`
  );
}
function openGoalAdd() {
  W = { kind: "gadd", step: 0, pad: null, o: { k: null, n: "", cost: 0, s: false } };
  sheet(goalAddSheet);
}
function goalAddSheet() {
  const w = W,
    o = w.o,
    c = C(),
    d = D;
  if (w.t && w.t.cost) o.s = true;
  if (w.step === 0)
    return (
      head("Someday list · 1 of 3", "What's the goal?") +
      `<div class="stack">${GOAL_K.map(k => `<button class="rowbtn" data-a="gkind" data-v="${k[0]}"><span><b>${k[0]}</b><div class="tiny muted">${GOAL_ONE[k[0]]}</div></span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`).join("")}</div>`
    );
  if (w.step === 1)
    return (
      head("Someday list · 2 of 3", "About how much?") +
      `<div class="small muted">${esc(o.k)}. Tap the closest price. A guess is fine.</div><div class="val ${o.s ? "" : "guess"}" data-fid="ga:cost">${money(o.cost)}${o.s ? "" : ` <span class="tiny muted">guess</span>`}</div><div class="chips">${goalAmts(
        c,
        o.k
      )
        .map(
          v =>
            `<button class="chip ${o.s && o.cost === v ? "on" : ""}" data-a="gamt" data-v="${v}">${money(v)}</button>`
        )
        .join(
          ""
        )}</div>${w.pad === "cost" ? keypad("cost") + `<button class="ghost slim" data-a="padclose">Done typing</button>` : `<button class="ghost slim" data-a="padopen" data-k="cost">Type the exact amount instead</button>`}
  <details class="math"${o.n || o.by ? " open" : ""}><summary>Add a name or a date. You can skip this</summary><div class="stack" style="gap:8px;padding:8px 10px"><div class="field"><label class="small" for="gn">Give it a name</label><input type="text" id="gn" data-k="n" maxlength="18" value="${esc(o.n)}" placeholder="${esc(o.k)}"></div>
  <div class="small">Need it by a certain time?</div><div class="chips">${[
    ["No date", 0],
    ["6 months", 6],
    ["1 year", 12],
    ["18 months", 18],
    ["2 years", 24],
    ["3 years", 36],
  ]
    .map(x => `<button class="chip ${(o.by || 0) === x[1] ? "on" : ""}" data-a="gby" data-v="${x[1]}">${x[0]}</button>`)
    .join("")}</div></div></details>
  <div class="row between"><button class="ghost" data-a="gstep" data-v="-1">Back one</button><button class="primary go" data-a="gstep" data-v="1">Next step</button></div>`
    );
  const g = { id: "new", k: o.k, cost: Math.max(1, o.cost), fund: 0, era: undefined };
  return (
    head("Someday list · 3 of 3", "When in your journey?") +
    `<div class="small muted">One tap puts it in an era. You can move it any time.</div><div class="stack">${eraPick(c, d, g, "gplace")}</div><button class="ghost wide" data-a="gplace" data-v="">Leave it in Someday for now</button><button class="ghost wide" data-a="gstep" data-v="-1">Back one</button>`
  );
}
function goalSheet(id) {
  W = { kind: "goal", id, pad: null, ed: null, o: { cost: 0 } };
  sheet(goalView);
}
/* goalView() makes the full sheet of one goal. goalViewBase() is the part from this file. */
function goalView() {
  let h = goalViewBase();
  if (typeof goalViewLook === "function") h = goalViewLook(h); /* look.js: the Time-Money dial of this goal */
  if (typeof goalViewSim === "function") h = goalViewSim(h); /* sim.js: the simulators that fit this goal */
  if (typeof goalViewCountdown === "function") h = goalViewCountdown(h); /* countdown.js: the countdown of this goal */
  if (typeof goalViewWire === "function") h = goalViewWire(h); /* goalwire.js: the account and the automatic deposit */
  return h;
}
function goalViewBase() {
  const w = W,
    c = C(),
    d = D,
    g = c.goals.find(x => x.id === w.id);
  if (!g) return head("Someday list", "Removed") + `<button class="primary wide" data-a="close">Close</button>`;
  const sim = goalSim(c),
    simAll = goalSim(c, { all: true }),
    gi = goalInfo(c, d, g, sim, simAll),
    sh = Math.round(gi.s.share * 100),
    pf = Math.min(100, Math.round(((g.fund || 0) / Math.max(1, g.cost)) * 100));
  let b = head("Someday list", esc(g.n));
  if (gi.fit)
    b += `<div class="levelup" style="padding:14px"><div class="tiny muted">${gi.placed ? "Countdown" : "If you started saving for it today"}</div><div class="big ${gi.real ? "" : "guess"}" style="font-size:28px" data-fid="gv:eta">${gi.txt}</div><div class="tiny muted">${gi.at > 0 ? "Around " + whenMonth(gi.at) + ". " : ""}${gi.real ? "" : "Faded because it leans on guesses. "}${gi.placed ? "" : "It isn't placed in an era yet, so it isn't on the calendar."}</div></div>`;
  else {
    const bk = gi.blk;
    b += `<div class="tile"><div class="tiny muted">The roadblock</div><h3 data-fid="gv:blk">${BLOCKS[bk][0]}</h3><div class="small">${BLOCKS[bk][1]}${bk === "time" && gi.placed && g.era > d.era ? " It's waiting behind " + EP(g.era) + ". " + eraWhen(c, d, sim, g.era) + "." : bk === "money" && sim.M <= 0 ? " Right now " + (sim.M < 0 ? money(-sim.M) + " more goes out than comes in each month." : "nothing is left over each month.") : ""}</div><div class="small muted" style="margin-top:6px"><b>First move:</b> ${BLOCK_STEP[bk]}</div>
  ${
    w.ed === "blk"
      ? `<div class="small" style="margin-top:8px">What's really in the way?</div><div class="stack" style="margin-top:6px">${Object.keys(
          BLOCKS
        )
          .map(
            k =>
              `<button class="rowbtn ${bk === k ? "sel" : ""}" data-a="gblk" data-v="${k}"><span><b>${BLOCKS[k][0]}</b><div class="tiny muted">${BLOCKS[k][1]}</div></span></button>`
          )
          .join(
            ""
          )}</div>${g.blk ? `<button class="ghost wide slim" style="margin-top:8px" data-a="gblk" data-v="">Let the game decide</button>` : ""}`
      : `<button class="ghost wide" style="margin-top:8px" data-a="ged" data-v="blk">Is this really it?</button>`
  }</div>`;
  }
  b += deadlineBlock(c, g, gi.s);
  if (typeof seasonBlock === "function") b += seasonBlock(c, g, gi.s);
  b += `<div class="row between numrow"><span class="small">Price${g.s ? "" : `<div class="tiny muted">Guess</div>`}</span><span class="row"><b class="${g.s ? "" : "guess"}" data-fid="gv:cost">${money(g.cost)}</b><button class="ghost slim" data-a="ged" data-v="cost">${g.s ? "Change" : "Make it real"}</button></span></div>`;
  if (w.ed === "cost")
    b += `<div class="chips">${goalAmts(c, g.k)
      .map(
        v => `<button class="chip ${g.s && g.cost === v ? "on" : ""}" data-a="gcost" data-v="${v}">${money(v)}</button>`
      )
      .join(
        ""
      )}</div>${w.pad === "cost" ? `<div class="val">${money(w.o.cost)}</div>` + keypad("cost") + `<button class="primary wide" data-a="gcost" data-v="">Use ${money(w.o.cost)}</button>` : `<button class="ghost slim" data-a="padopen" data-k="cost">Type the exact amount instead</button>`}`;
  b += `<div><div class="row between small"><span>Saved for it so far</span><span>${money(g.fund || 0)} of ${money(g.cost)}</span></div>${bar(pf)}<div class="tiny muted" style="margin-top:4px">Send it money in the payday round. Its date moves as you do.</div></div>
 <details ${gi.placed ? "" : "open"}><summary>${gi.placed ? "In " + eraT(g.era) + " · move it" : "Place it in an era"}</summary><div class="inner stack">${eraPick(c, d, g, "gmove")}${gi.placed ? `<button class="ghost wide" data-a="gmove" data-v="">Back to Someday</button>` : ""}</div></details>
 ${mathBox(["Money left over each month: " + money(gi.s.M) + ".", "Placed goals take " + sh + "% of it once their era arrives, in the order they're placed.", "This one needs " + money(Math.max(0, g.cost - (g.fund || 0))) + " more (" + money(g.cost) + " minus " + money(g.fund || 0) + " saved).", gi.fit && gi.at > 0 ? "That works out to " + fmtDur(gi.at) + " from today." : null])}
 <button class="primary wide" data-a="close">Done</button><div class="row wrap"><button class="ghost slim" data-a="gdone">I did this goal</button><button class="ghost slim" data-a="gdel">Remove it</button></div>`;
  return b;
}
