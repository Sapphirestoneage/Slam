/* ============================================================================
   SLAM the Game: screens/ui-home.js
   PURPOSE     Three tabs: Home (the next step, the panels), the Map (the steps of the path)
               and Play.
   OUTPUT      18 functions. Names: LASTNS, sharpVal, home, homeTop, homeBase, houseCard,
               flagBtn, skillOf, startNodes, mapItems, orbit, mapList, gardenCard, treeView,
               and 6 more.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
/* ---------- HOME ---------- */
let LASTNS = null,
  NEWAT = 0;
function sharpVal(c, k, ok) {
  const v =
    k === "take"
      ? c.take
      : k === "spend"
        ? c.spend
        : k === "cash"
          ? rsum(c.cashes)
          : k === "debt"
            ? c.debt
            : k === "inv"
              ? c.inv
              : null;
  return v === null ? "" : `<span class="${ok ? "" : "guess"}">${money(v)}</span>`;
}
/* HOME SCREEN.
   home() makes the full screen. It calls each part by name, in the load order of the files.
   A part from a later file can be absent while the page loads. Thus each call has a typeof test.
   homeBase() is the part from this file. */
function home() {
  /* back.js: compare with the last visit. Do this before the screen is made. */
  const back = typeof homeBackSync === "function" ? homeBackSync() : null;
  let h = homeTop();
  if (typeof homeRevealRow === "function") h = homeRevealRow(h); /* reveal.js: the row "Meet your character" */
  if (typeof homeTourRow === "function") h = homeTourRow(h); /* tour.js: the row for the guided tour */
  if (typeof homeCoachFillRow === "function")
    h = homeCoachFillRow(h); /* cofill.js: a coach reads a CSV file for the client */
  if (typeof homePfiRow === "function") h = homePfiRow(h); /* paysitself.js: for a coach, Pays for itself */
  if (typeof homeKnowStrip === "function") h = homeKnowStrip(h); /* know.js: the strip "What you already know" */
  if (typeof homeConnectRow === "function") h = homeConnectRow(h); /* connect.js: the row "Just opened" */
  if (back) h = homeBackRow(h, back.c, back.w); /* back.js: the welcome-back row */
  if (typeof homeAddonAsk === "function") homeAddonAsk(); /* addon.js: ask about an add-on that waits */
  if (typeof homeForkRow === "function") h = homeForkRow(h); /* fork.js: the row for the fork check */
  if (typeof homeAccountLine === "function") h = homeAccountLine(h); /* eras.js: the account recommendation */
  if (typeof homeNextDollar === "function")
    h = homeNextDollar(h); /* canon.js: the one line of the next dollar, at the top */
  if (typeof homeCoachNote === "function") h = homeCoachNote(h); /* supa.js: the note "the coach made a change" */
  if (typeof homeReportFixed === "function") h = homeReportFixed(h); /* fbreport.js: "You reported this. It's fixed." */
  if (typeof homeWhatsNew === "function") h = homeWhatsNew(h); /* founding.js: one note when SLAM changed */
  if (typeof homeSleptRow === "function")
    h = homeSleptRow(h); /* slept.js: the line "Your money earned $X while you slept" */
  if (typeof homeCoastCard === "function") h = homeCoastCard(h); /* coast.js: the card "You can stop sprinting" */
  if (typeof homeJobsRow === "function") h = homeJobsRow(h); /* jobs.js: the card Running it and Living it */
  if (typeof homeFrontRow === "function") h = homeFrontRow(h); /* ask3.js: the four questions (hidden by default) */
  if (typeof homeQuestRow === "function")
    h = homeQuestRow(h); /* questlog.js: Continue and "Where am I", under the top numbers */
  if (typeof homeGoneAsk === "function")
    h = homeGoneAsk(h); /* debts.js: a debt is gone; is its payment still inside the spending? */
  if (typeof homeRcRow === "function") h = homeRcRow(h); /* recalc.js: the row "Recalculating", when a date moved */
  if (typeof trHomeRow === "function") h = trHomeRow(h); /* track.js: "Continue your plan: step X of 6" */
  if (typeof homeDoorRow === "function") h = homeDoorRow(h); /* okay.js: a game with no account, and how to keep it */
  if (typeof homeConfirmRow === "function") h = homeConfirmRow(h); /* supa.js: the email waits for its link */
  if (typeof homeFoundingCard === "function")
    h = homeFoundingCard(h); /* founding.js: the one-time card of a Founding Tester */
  return h;
}
/* The top of Home: the welcome screen, or the quiet screen, or the full screen with its first lines. */
function homeTop() {
  /* ux.js: a new player sees the welcome screen */
  const wel = typeof homeWelcome === "function" ? homeWelcome() : null;
  if (wel !== null) return wel;
  /* year.js: a rest window makes Home quiet */
  const quiet = typeof homeQuiet === "function" ? homeQuiet() : null;
  let h = quiet !== null ? quiet : homeBase();
  if (typeof homePlanLine === "function") h = homePlanLine(h); /* planner.js: the line "Today's plan" */
  if (typeof homeQuadTop === "function") h = homeQuadTop(h); /* ux.js: the tab title and the four tiles */
  return h;
}
function homeBase() {
  const c = C(),
    d = D,
    nb = newbie(c),
    gt = !!c.gentle,
    t = todayISO(),
    ns = nextStep(c, d),
    conds = conditions(c, d, t),
    uf = unfinished(c, d),
    nx = d.era + 1,
    real = c.placed || G.demo;
  const sl = sharpList(c),
    sdn = sl.filter(k => isSharp(c, k)).length,
    showPath = real || !sharpNext(c, t),
    path = showPath ? candidates(c, d, t).slice(0, 5) : [];
  const steps = nx < 10 ? eraSteps(c, d, nx) : [],
    sd = steps.filter(x => x.done).length,
    unsharp = sl.filter(k => !isSharp(c, k)),
    parked = Object.keys(c.park).filter(id => daysBetween(c.park[id], t) < 7);
  const bad = conds.filter(x => x.t === "debuff" || x.t === "warn"),
    good = conds.filter(x => x.t === "buff" || x.t === "info"),
    mm = monthMoves(c, t.slice(0, 7)),
    bt = better(c, d);
  const cond = x =>
    `<div class="cond"><span class="pill ${x.t}">${esc(x.n)}</span><div class="small muted">${esc(x.d)}</div>${x.fix ? `<button class="ghost slim" data-a="${x.fix.a}" data-v="${x.fix.v || ""}">${x.fix.l}</button>` : ""}</div>`;
  const others = G.chars.length > 1 && !G.demo,
    nk = c.name + "|" + ns.t;
  if (!SH) {
    if (LASTNS !== null && LASTNS !== nk && LASTNS.split("|")[0] === c.name) NEWAT = Date.now();
    LASTNS = nk;
  }
  const isNew = Date.now() - NEWAT < 15000;
  return `<div class="stack">
 ${G.demo ? `<div class="card next pulse"><div class="eyebrow">Start here</div><h2 class="glow" style="margin:6px 0 4px">Make your own character</h2><div class="small"><b>SLAM the Game: your money, one small step at a time.</b> Free, and your numbers stay on this phone.</div><div class="small" style="margin-top:6px">A few taps to your FI number, then see how much smaller it could be. No typing. What you see below is a sample person, so you can look around first.</div><div class="tiny muted" style="margin-top:6px">${TRUST_LINE}</div><button class="primary wide" style="margin-top:10px" data-a="start">Now let's do you</button><button class="ghost wide slim" style="margin-top:8px" data-a="nextsample">Show me a different sample</button></div>` : ""}
 <div class="row between"><div><h1>${esc(c.name)}</h1><div class="small muted">${esc(chapterOf(c))}</div></div>${real && !gt ? `<span class="row"><span class="pill ${d.realm === "Underground" ? "under" : "surface"}">${realmN(d.realm)}</span>${ib("term:realm")}</span>` : ""}</div>
 <div class="card ${G.demo ? "" : "next pulse"} ${isNew ? "pop" : ""}"><div class="row between"><div class="eyebrow">${G.demo ? esc(c.name) + "'s next step" : V("next", "Your next step")}</div>${isNew ? `<span class="pill new">New</span>` : ""}</div><h2 class="glow" style="margin:6px 0 4px">${ns.best && ns.id ? stepHTML(ns.id, ns.t) : esc(ns.t)}</h2><div class="small">${esc(ns.s)}</div>${
   !real && ns.a === "sharp"
     ? `<div class="tiny muted" style="margin-top:8px">Faded numbers are guesses for people like you. They don't count until you make them real.</div><div class="stack" style="margin-top:6px">${sl
         .map(k => {
           const ok = isSharp(c, k);
           return `<button class="rowbtn ${ok ? "okrow" : k === ns.v ? "sel" : ""}" data-a="sharp" data-v="${k}"><span>${SHARP_Q[k]}</span><span class="row">${sharpVal(c, k, ok)}<b class="tiny">${ok ? "Real ✓" : k === ns.v ? "Start here <i class=chev aria-hidden=true></i>" : "<i class=chev aria-hidden=true></i>"}</b></span></button>`;
         })
         .join("")}</div>`
     : `<button class="primary wide" style="margin-top:10px" data-a="${ns.a}" data-v="${ns.v || ""}">${ns.l}</button>`
 }${G.demo ? "" : `<div class="tiny muted" style="margin-top:6px">${VO().whisper ? "<i>" + pick(VO().whisper, c.streak + c.hist.length + Object.keys(c.nodes).length) + "</i>" : "The glowing card is always the one thing to do next."}</div>`}</div>
 ${survivalCard(c, d) || leverCard(c, d)}
 ${typeof campCard === "function" ? `<div ${ds("camp")}>${campCard(c, d)}</div>` : ""}
 ${lifeCard(c)}
 ${movesCard(c, d)}
 ${showPath ? pathCard(c, d, t, ns, real, ds("path")) : `<div class="card dim" ${ds("path")}><h3>Your path</h3><div class="small muted">Your step-by-step path shows up once your numbers are close. ${sl.length - sdn} to go.</div></div>`}
 ${
   real
     ? `<div class="card" ${ds("era")}><div class="row between"><div class="tiny muted">${d.era === 0 ? "You are in the starting era" : "You are in era " + d.era + " of 9"}</div>${ib("era:" + d.era)}</div><h2>${eraHead(d)}</h2><div class="small muted">${eraOne(d)}</div>
  ${nx < 10 ? `<div class="small" style="margin-top:8px"><b>Next era: ${eraN(nx)}.</b> ${ERAS[nx].gate}. <b data-fid="v:eraeta">${eraWhen(c, d, goalSim(c), nx)}.</b></div>${steps.length ? `<div class="tiny muted" style="margin-top:4px"><span data-fid="v:steps">${sd} of ${steps.length} steps done</span></div>${bar((sd / steps.length) * 100)}` : ""}` : ""}</div>`
     : `<div class="card dim" ${ds("era")}><div class="row between"><div class="tiny muted">Your era</div>${ib("era:" + d.era)}</div><h2>Not set yet</h2><div class="small muted">A guess for someone like you: <span class="guess">${eraName(d)}</span>. It becomes yours when your numbers are real.</div></div>`
 }
 ${freeCard(c, d, ds("free"))}
 ${goalsCard(c, d, ds("goals"))}
 ${real ? rateTile(c, d, ds("rate", nb)) : ""}
 ${
   real
     ? `<div class="grid2" ${ds("tiles", bt.pct === 0 && !monthFlow(c, t.slice(0, 7)).n)}><div class="tile"><div class="tiny muted">Since you started</div><div class="big" data-fid="v:bt">${bt.pct > 0 ? bt.pct + "% better" : bt.pct < 0 ? Math.abs(bt.pct) + "% to regain" : "Day 1"}</div><div class="tiny muted" style="margin-top:4px">${bt.pct === 0 ? "Your first money move shows up here." : "Own minus owe went from " + money(bt.from) + " to " + money(bt.now)}</div></div>
 <div class="tile"><div class="tiny muted">This month, logged</div>${(() => {
   const mf = monthFlow(c, t.slice(0, 7));
   return mf.n
     ? `<div class="small" style="margin-top:4px">In <b data-fid="v:min">${money(mf.inn)}</b></div><div class="small">Out <b data-fid="v:mout">${money(mf.out)}</b></div><div class="small">Paid on debt <b data-fid="v:mdebt">${money(mf.debt)}</b></div>`
     : `<div class="small muted" style="margin-top:4px">Nothing logged yet. Tap + Log at the bottom.</div>`;
 })()}</div></div>
 ${G.fire ? `<div class="tile" ${ds("tiles")}><div class="row between"><span class="tiny muted">Freedom date</span>${ib("term:eta")}</div><div class="big">${freeAt(c) == null ? "Not yet" : "Age " + (c.age + Math.round(freeAt(c) / 12))}</div><div class="tiny muted">${freeAt(c) == null ? "Needs a gap between money in and money out" : freeAt(c) <= 0 ? "You're there" : fmtDur(freeAt(c)) + " from now"}${d.level > 0 ? " · " + d.level + "% of the way" : ""}. This assumes your life costs what it costs today${c.home === "With family" ? ", plus " + money(c.moveOut) + " a month for when you move out" : ""}. A partner, kids or a move changes it.</div></div>` : ""}
 <div class="card stack" ${ds("bars", nb)}><div><div class="row between small"><span>${T("Runway", "HP")} ${ib("term:runway")}</span><span>${balKnown(c, "cash") ? mo(c.months) + " of " + mo(d.target) + " months" : BAL_OPEN}</span></div>${bar(d.hp * 100, "hp")}</div>
 <div><div class="row between small"><span>${T("Protection", "AC")} ${ib("term:protection")}</span><span>${d.acDone} of ${d.acMax}</span></div>${bar(d.acMax ? (d.acDone / d.acMax) * 100 : 0, "ac")}</div></div>
 ${bad.length ? (gt ? `<details ${ds("watch")}><summary>Things to keep an eye on (${bad.length})</summary><div class="inner stack">${bad.map(cond).join("")}</div></details>` : `<div class="card" ${ds("watch")}><div class="tiny muted" style="margin-bottom:6px">Watch out for (${bad.length})</div><div class="stack">${bad.map(cond).join("")}</div></div>`) : ""}
 ${good.length ? `<details ${ds("going", nb)}><summary>Going for you (${good.length})</summary><div class="inner stack">${good.map(cond).join("")}</div></details>` : ""}
 <details ${ds("levels", nb)}><summary>Your levels by area</summary><div class="inner stack"><div class="tiny muted">Each area has 5 levels. Finish most of a level and you move to the next.</div>${REGIONS.map(
   r => {
     const a = areaLevel(c, d, r.id);
     return `<button class="rowbtn" data-a="mp" data-l="r" data-id="${r.id}"><span>${r.n}</span><span class="tiny muted">${a.complete ? "All 5 done" : a.done + " of " + a.total}</span><b>Level ${a.level}</b></button>`;
   }
 ).join("")}</div></details>`
     : ""
 }
 ${others && !G.coach ? `<details ${ds("house")}><summary>Your household (${G.chars.length})</summary><div class="inner stack">${houseCard()}</div></details>` : ""}
 ${
   real
     ? `<details ${ds("unfinished", nb)} ${openUnf ? "open" : ""}><summary>Unfinished business (${uf.list.length + c.saved.length + unsharp.length + parked.length})</summary><div class="inner stack">${uf.list.length + c.saved.length + unsharp.length + parked.length ? "" : `<div class="small muted">Nothing waiting. Nice.</div>`}${unsharp.map(k => `<button class="rowbtn" data-a="sharp" data-v="${k}"><span>Make real: ${SHARP_Q[k].toLowerCase()}</span><span class="tiny muted">A guess for now</span></button>`).join("")}${uf.list.map(x => `<button class="rowbtn" data-a="${x.id[0] === "m" ? "tab" : "node"}" data-v="${x.id[0] === "m" ? "play" : x.id}"><span>${esc(x.title)}</span><span class="tiny muted">From ${eraN(x.era)}</span></button>`).join("")}${c.saved
         .map(id => {
           const s = skillOf(id);
           return s
             ? `<button class="rowbtn" data-a="skill" data-v="${id}"><span>${esc(s[0])}</span><span class="tiny muted">Saved for later</span></button>`
             : "";
         })
         .join(
           ""
         )}${parked.map(id => `<button class="rowbtn" data-a="unpark" data-v="${id}"><span>${esc(id.includes(":") ? skillOf(id)[0] : nodeTitle(id))}</span><span class="tiny muted">Not yet · tap to bring back</span></button>`).join("")}</div></details>`
     : parked.length
       ? `<details><summary>Not yet (${parked.length})</summary><div class="inner stack">${parked.map(id => `<button class="rowbtn" data-a="unpark" data-v="${id}"><span>${esc(id.includes(":") ? skillOf(id)[0] : nodeTitle(id))}</span><span class="tiny muted">Not yet · tap to bring back</span></button>`).join("")}</div></details>`
       : ""
 }
 ${nb && real ? `<div class="tiny muted" style="order:80;text-align:center">More shows up here as you play: your cushion, your protection and your levels.</div>` : ""}
 <div style="order:90">${unna()}</div>
 <button class="ghost wide" style="order:91" data-a="dash">Arrange Home</button>
 <div style="order:92">${flagBtn()}</div></div>`;
}
function houseCard() {
  let cash = 0,
    spend = 0,
    nw = 0;
  const rows = G.chars
    .map((x, i) => {
      const dd = derive(x);
      cash += dd.cash;
      spend += x.spend;
      nw += dd.nw;
      return `<div class="row between"><span class="small"><b>${esc(x.name)}</b> · ${eraN(dd.era)}</span>${i === G.active ? `<span class="tiny muted">Playing now</span>` : `<button class="ghost slim" data-a="switch" data-v="${i}">Switch</button>`}</div>`;
    })
    .join("");
  return `${rows}<div class="grid2"><div class="tile"><div class="tiny muted">Together: own minus owe</div><b>${money(nw)}</b></div><div class="tile"><div class="tiny muted">Shared runway</div><b>${!G.chars.every(x => balKnown(x, "cash")) ? BAL_OPEN : (spend > 0 ? mo(cash / spend) : "0") + " months"}</b></div></div><div class="tiny muted">Combining money with: ${esc(G.house.share)}. Each person keeps their own character.</div>`;
}
/* The button "Report" at the end of a tab. With fbreport.js the button is in the top bar of each tab, so this
   place stays empty. */
function flagBtn() {
  return typeof topbarReport === "function" ? "" : `<button class="ghost slim flag" data-a="flag">Report</button>`;
}

/* ---------- MAP ---------- */
function skillOf(id) {
  const p = id.split(":");
  const t = SKILLS[p[0]];
  return t ? t.skills[+p[1]] : null;
}
function startNodes(reg, c) {
  return NODES.filter(n => n.t === reg.start && applies(c, n));
}
function mapItems() {
  const c = C(),
    d = D;
  if (!MP.r)
    return {
      center: ["You", d.level > 0 ? d.level + "% to freedom" : eraT(d.era)],
      items: REGIONS.map(r => ({ lab: r.n.split(" "), sub: "Level " + areaLevel(c, d, r.id).level, l: "r", id: r.id })),
    };
  const reg = REGIONS.find(r => r.id === MP.r),
    it = [];
  if (reg.start) {
    const ns = startNodes(reg, c);
    it.push({
      lab: ["Start", "here"],
      sub: ns.filter(n => rank(n.id) >= n.r).length + "/" + ns.length,
      l: "t",
      id: "start",
      cls: "planted",
    });
  }
  regionTrees(reg.id).forEach(t => {
    const g = treeGate(c, d, t);
    it.push({
      lab: TREES[t].s,
      sub: treeDone(c, t) + "/" + treeSize(t),
      l: "t",
      id: t,
      cls: g ? "locked" : c.garden.includes(t) ? "planted" : "",
    });
  });
  return { center: [reg.n, "Level " + areaLevel(c, d, reg.id).level], items: it };
}
function orbit(m) {
  const n = m.items.length,
    cx = 180,
    cy = 180,
    ro = n > 6 ? 134 : 120,
    pr = n > 8 ? 32 : n > 5 ? 36 : 40;
  const pl = m.items
    .map((it, i) => {
      const a = ((-90 + (i * 360) / n) * Math.PI) / 180,
        x = cx + ro * Math.cos(a),
        y = cy + ro * Math.sin(a),
        ln = it.lab.length;
      return `<g class="pl ${it.cls || ""}" data-a="mp" data-l="${it.l}" data-id="${it.id}" role="button" tabindex="0"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${pr}"/>${it.lab.map((s, k) => `<text x="${x.toFixed(1)}" y="${(y - (ln - 1) * 6 - 5 + k * 12).toFixed(1)}">${esc(s)}</text>`).join("")}<text class="sub" x="${x.toFixed(1)}" y="${(y + (ln - 1) * 6 + 9).toFixed(1)}">${esc(it.sub)}</text></g>`;
    })
    .join("");
  return `<svg class="orbit" viewBox="0 0 360 360" role="img" aria-label="Map"><circle class="ring" cx="${cx}" cy="${cy}" r="${ro}"/><g class="sun"><circle cx="${cx}" cy="${cy}" r="48"/>${m.center.map((s, k) => `<text x="${cx}" y="${cy - (m.center.length - 1) * 7 + k * 14}">${esc(s)}</text>`).join("")}</g>${pl}</svg>`;
}
function mapList(m) {
  return `<div class="stack">${m.items.map(it => `<button class="rowbtn ${it.cls || ""}" data-a="mp" data-l="${it.l}" data-id="${it.id}"><span>${esc(it.lab.join(" "))}${it.cls === "locked" ? ` <span class="tiny muted">(not yet)</span>` : ""}</span><b>${esc(it.sub)}</b></button>`).join("")}</div>`;
}
function gardenCard() {
  const c = C();
  return `<div class="card"><div class="row between"><h3>Your focus</h3>${ib("term:garden")}</div><div class="small muted">${c.garden.length} of ${c.slots} focus spots in use${c.compost ? ` · ${c.compost} head start${c.compost === 1 ? "" : "s"} banked` : ""}</div>
 <div class="stack" style="margin-top:8px">${c.garden.length ? c.garden.map(t => `<div class="row between"><button class="linkish" data-a="mp" data-l="jump" data-id="${t}">${esc(trackN(t))} <span class="tiny muted">${treeDone(c, t)}/${treeSize(t)}</span></button><button class="ghost slim" data-a="wither" data-v="${t}">Pause</button></div>`).join("") : `<div class="small muted">Nothing in focus yet. Tap an area, tap a track, then tap "Focus on this track". Tracks in focus move up your path.</div>`}</div></div>`;
}
function treeView() {
  const c = C(),
    d = D,
    reg = REGIONS.find(r => r.id === MP.r);
  if (MP.t === "start") {
    const ns = startNodes(reg, c),
      nx = ns.find(n => rank(n.id) < n.r);
    return `<div class="card"><h3>Start here</h3><div class="small muted">These steps move you from era to era. Do them in order.</div></div><div class="stack">${ns
      .map((n, i) => {
        const rk = rank(n.id),
          isN = nx && nx.id === n.id;
        return `<button class="node ${rk >= n.r ? "done" : isN ? "part pulse" : ""}" data-a="node" data-v="${n.id}"><div class="row between"><span>${i + 1}. ${n.n}</span><span class="tiny ${rk >= n.r ? "" : "muted"}">${rk >= n.r ? "Done" : isN ? "Do this next" : rk + "/" + n.r}</span></div><div class="tiny muted">${n.e} · ${n.w}${n.gate ? " · moves you to a new era" : ""}</div></button>`;
      })
      .join("")}</div>`;
  }
  const t = MP.t,
    g = treeGate(c, d, t),
    planted = c.garden.includes(t),
    dn = treeDone(c, t),
    z = treeSize(t),
    per = z / 5,
    nxt = nextSkill(c, t);
  let h = `<div class="card stack"><div><h3>${esc(trackN(t))}</h3><div class="small muted">${TREE_ONE[t] || ""} ${dn} of ${z} done.</div></div><div class="small"><b>When it fits:</b> ${TREES[t].best}</div>${treeShort(t) ? `<div class="tiny muted">A short track: one step for each level, each with the screen that does it. It does not count in your area level.</div>` : ""}
  ${g ? `<div class="banner small"><b>Not the best time yet.</b> ${g.why}<br><b>How to open it:</b> ${g.route}<div class="tiny muted">You can still look and learn. The game won't stop you.</div></div>` : ""}
  ${dn >= z ? `<span class="pill buff">Finished. It stays finished.</span>` : planted ? `<div class="row between"><span class="pill info">In your focus</span><button class="ghost slim" data-a="wither" data-v="${t}">Pause</button></div>` : `<button class="${g ? "ghost" : "primary"}" data-a="plant" data-v="${t}">Focus on this track</button><div class="tiny muted">${c.garden.length >= c.slots ? "Your focus is full. Adding this is a lot at once." : "Tracks in focus move up your path."}</div>`}</div>`;
  for (let b = 0; b < 5; b++) {
    const base = b * per,
      all = Array.from({ length: per }, (_, k) => base + k).every(i => skillDone(c, t + ":" + i));
    h += `<div class="row between"><div class="tier">Level ${b + 1} · ${BAND_PLAIN[b]}</div>${all ? `<span class="tiny" style="color:var(--good)">Done</span>` : `<button class="ghost slim" data-a="bandall" data-v="${t}:${b}">Already did these</button>`}</div><div class="stack">${Array.from(
      { length: per },
      (_, k) => {
        const i = base + k,
          s = SKILLS[t].skills[i],
          dnn = skillDone(c, t + ":" + i),
          isN = i === nxt || (c.boost[t] && i === nxt + 1);
        return `<button class="node ${dnn ? "done" : isN ? "part" + (i === nxt ? " pulse" : "") : "faded"}" data-a="skill" data-v="${t}:${i}"><div class="row between"><span>${i + 1}. ${esc(stepThemed(t + ":" + i) || s[0])}${stepThemed(t + ":" + i) ? `<div class="tiny muted" style="font-weight:400">${esc(s[0])}</div>` : ""}</span><span class="tiny ${dnn ? "" : "muted"}">${dnn ? "Done" : i === nxt ? "Do this next" : ""}</span></div><div class="tiny muted">${esc(s[1])}</div></button>`;
      }
    ).join("")}</div>`;
  }
  return h;
}
/* mapTab() is the full Skills screen. It calls each part by name. mapTabBase() is the part from this file. */
function mapTab() {
  let h = mapTabBase();
  if (typeof mapTabStars === "function") h = mapTabStars(h); /* stars.js: the button "See it as a galaxy" */
  if (typeof mapTabTree === "function") h = mapTabTree(h); /* lifemap.js: the life map from age 15, at the top */
  return h;
}
function mapTabBase() {
  const c = C(),
    d = D,
    reg = MP.r ? REGIONS.find(r => r.id === MP.r) : null;
  const crumbs = `<div class="row wrap crumbs"><button class="ghost slim" data-a="mp" data-l="root">All areas</button>${reg ? `<span class="muted"><i class=chev aria-hidden=true></i></span><button class="ghost slim" data-a="mp" data-l="r" data-id="${reg.id}">${reg.n}</button>` : ""}${MP.t ? `<span class="muted"><i class=chev aria-hidden=true></i></span><span class="small"><b>${MP.t === "start" ? "Start here" : esc(trackN(MP.t))}</b></span>` : ""}</div>`;
  let body;
  if (MP.t) body = treeView();
  else {
    const m = mapItems();
    body =
      (mapMode === "orbit" ? orbit(m) : mapList(m)) +
      (reg
        ? `<div class="card"><div class="row between"><h3>${reg.n}</h3>${ib("region:" + reg.id)}</div><div class="small muted">${reg.one} Tap a circle to see its steps in order.</div></div>`
        : gardenCard());
  }
  return `<div class="stack"><h1>Skills</h1>
 <div class="row between">${crumbs}${MP.t ? "" : `<div class="seg"><button class="${mapMode === "orbit" ? "on" : ""}" data-a="mode" data-v="orbit">Orbit</button><button class="${mapMode === "list" ? "on" : ""}" data-a="mode" data-v="list">List</button></div>`}</div>
 ${body}${flagBtn()}</div>`;
}

/* ---------- PLAY ---------- */
const MOVE_T = {
  paid: "Paid down a debt",
  extra: "Extra money came in",
  saved: "Saved or invested",
  cost: "A surprise cost",
};
function moveLine(m) {
  return m.t === "in"
    ? money(m.amt) + " came in" + (m.src && m.src !== "Other" ? " from " + m.src : "") + (m.k ? " to " + m.k : "")
    : m.t === "out"
      ? "Spent " + money(m.amt) + (m.cat ? " on " + m.cat : "") + (m.fk ? " from " + m.fk : "")
      : m.t === "pay"
        ? "Paid " + money(m.amt) + " off " + m.k + (m.fk ? " from " + m.fk : "")
        : m.t === "xfer"
          ? "Moved " + money(m.amt) + " from " + m.fk + " to " + m.k
          : m.t === "paid"
            ? "Paid " + money(m.amt) + " off " + m.k
            : m.t === "extra"
              ? money(m.amt) + " extra came in"
              : m.t === "saved"
                ? "Put " + money(m.amt) + " into " + m.k
                : money(m.amt) + " surprise cost";
}
/* CHECK-IN TAB.
   playTab() makes the full tab. playTabBase() is the part from this file. */
function playTab() {
  let h = playTabBase();
  if (typeof playTabHead === "function") h = playTabHead(h); /* ux.js: the tab title; no line for a streak of 0 days */
  if (typeof playTabQuota === "function") h = playTabQuota(h); /* quota.js: the quotas of this month */
  return h;
}
function playTabBase() {
  const c = C(),
    d = D,
    t = todayISO(),
    due = c.payKnown && t >= c.payNext,
    dd = c.payKnown ? daysBetween(t, c.payNext) : 0,
    last = c.hist[c.hist.length - 1],
    doneToday = c.lastDaily === t;
  const avg = c.calib.length
    ? Math.round(c.calib.slice(-5).reduce((a, b) => a + b, 0) / Math.min(5, c.calib.length))
    : null;
  return `<div class="stack"><h1>Check in</h1>
 <div class="card ${doneToday ? "" : "hot"}"><div class="row between"><h3>${VT("daily", "Daily check")}</h3><span class="pill info">1 minute</span></div><div class="small muted">Guess your balance, say how money felt, and log anything that moved.</div>
  <div class="small" style="margin:6px 0">${doneToday ? "Done today." : "Not done yet today."} Streak: <b>${c.streak}</b> day${c.streak === 1 ? "" : "s"}${avg !== null ? ` · Guess accuracy ${avg}%` : ""}</div>
  <button class="${doneToday ? "ghost" : "primary go"} wide" data-a="daily">${doneToday ? "Do it again" : "Do today's check"}</button></div>
 <div class="card"><div class="row between"><h3>${VT("move", "Log money")}</h3><span class="pill info">30 seconds</span></div><div class="small muted">Paid down a debt? Extra money came in? Log it and your numbers update everywhere right away.</div><div class="grid2" style="margin-top:8px">${Object.keys(
   FLOW_T
 )
   .map(k => `<button class="ghost" data-a="flow" data-v="${k}">${FLOW_T[k]}</button>`)
   .join("")}</div></div>
 <div class="card ${due ? "hot" : ""}"><div class="row between"><h3>${VT("payday", "Payday round")}</h3><span class="pill info">3 minutes</span></div><div class="small muted">Three quick games each time you get paid: split the paycheck, one money question, one muscle.</div>
  <div class="small" style="margin:6px 0">${due ? "<b>Payday is here.</b>" : c.payKnown ? "Next payday: <b>" + nice(c.payNext) + "</b> (" + dd + " day" + (dd === 1 ? "" : "s") + ")" : 'Tap "I got paid today" on your next payday and the game keeps track from there.'} · Rounds played: ${c.paydays.length}</div>
  <div class="row wrap"><button class="${due ? "primary go" : "ghost"}" data-a="payday" data-v="${due ? "" : "practice"}">${due ? "Play payday round" : "Practice round"}</button>${due ? "" : `<button class="ghost" data-a="paidtoday">I got paid today</button>`}</div></div>
 <div class="card"><div class="row between"><h3>${VT("month", "Monthly session")}</h3><span class="pill info">5 minutes</span></div><div class="small muted">Check every number against the real thing. This is how eras get confirmed.</div><div class="small" style="margin:6px 0">${last ? "Last update: " + nice(last.d) : "No session yet"}</div><button class="ghost wide" data-a="month">Start monthly session</button></div>
 <details><summary>Can you actually do it? (${d.mus} of ${MUSCLES.length})</summary><div class="inner stack"><div class="tiny muted">Money muscles. Tap each one once you've done it at least once.</div>${MUSCLES.map((m, i) => `<button class="node ${c.muscles[i] ? "done" : ""}" data-a="muscle" data-v="${i}"><div class="row between"><span>${m}</span><span class="tiny ${c.muscles[i] ? "" : "muted"}">${c.muscles[i] ? "Done" : "Not yet"}</span></div></button>`).join("")}</div></details>
 <details><summary>Your diary (${c.diary.length})</summary><div class="inner stack">${
   c.diary.length
     ? c.diary
         .slice(-10)
         .reverse()
         .map(x => {
           const ms = c.moves.filter(m => m.d === x.d);
           return `<div class="tile small"><b>${nice(x.d)}</b> · ${esc(x.feel)}${ms.length ? `<div class="tiny">${ms.map(m => esc(moveLine(m))).join(" · ")}</div>` : ""}${x.note ? `<div class="tiny muted">"${esc(x.note)}"</div>` : ""}</div>`;
         })
         .join("")
     : `<div class="small muted">Your days will show up here.</div>`
 }</div></details>
 <button class="gold wide" data-a="wrapped">See my year so far</button>
 ${flagBtn()}</div>`;
}
