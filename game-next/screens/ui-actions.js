/* ============================================================================
   SLAM the Game: screens/ui-actions.js
   PURPOSE     ACT: the table of actions. The click handler calls ACT[name] for the element
               that the player taps (data-a). This file has the actions that move around:
               the tabs, the sheets, the map and the skills, the settings, the number pad.
               screens/ui-actions-forms.js adds the actions of the sheets that take answers.
   OUTPUT      0 functions. Names: ACT.
   DEPENDS ON  screens/ui.js and the files before it. This file was a part of screens/ui.js
               until 2026-12-11: the browser loads it right after, in the old order, so each
               name is found as before.
   RULES       The same rules as screens/ui.js.
   ========================================================================= */
const ACT = {
  tab: t => go(t.dataset.v),
  close: () => {
    closeSheet();
    render();
    if (MQ.length) openMove(MQ.shift());
    else if (MSUM.length) moveSummary();
  },
  info: t => infoSheet(t.dataset.k),
  /* couldbe.js: a new player starts with What it is / What it could be; the setup rounds come after it */
  start: () => {
    if (G.demo && typeof cbStart === "function" && cbStart()) return;
    openSetup(G.demo ? "new" : "edit");
  },
  edit: () => openSetup("edit"),
  addperson: () => openSetup("add"),
  nextsample: () => {
    G.active = (G.active + 1) % G.chars.length;
    save();
    render();
  },
  switch: t => {
    G.active = +t.dataset.v;
    save();
    closeSheet();
    go("home");
  },
  find: () => findSheet(),
  coach: () => coachSheet(),
  people: () => peopleSheet(),
  share: () => shareSheet(),
  backup: () => backupSheet(),
  wrapped: () => wrappedSheet(),
  flag: () => flagSheet(),
  best: () => openBest(),
  daily: () => openDaily(),
  month: () => openMonth(),
  payday: t => openPayday(t.dataset.v === "practice"),
  paidtoday: () => {
    const c = C();
    c.payNext = todayISO();
    c.payKnown = true;
    save();
    render();
    openPayday(false);
  },
  cross: t => crossSheet(+t.dataset.v),
  unf: () => {
    openUnf = true;
    go("home");
  },
  node: t => nodeSheet(t.dataset.v),
  skill: t => skillSheet(t.dataset.v),
  park: t => {
    C().park[t.dataset.v] = todayISO();
    save();
    closeSheet();
    render();
  },
  unpark: t => {
    delete C().park[t.dataset.v];
    save();
    render();
  },
  mode: t => {
    mapMode = t.dataset.v;
    render();
  },
  gamer: t => {
    G.gamer = t.dataset.v === "1";
    save();
    render();
  },
  cdiary: t => {
    G.coachDiary = t.dataset.v === "1";
    save();
    drawSheet();
  },
  gh: t => {
    G.house[t.dataset.k] = t.dataset.v;
    save();
    drawSheet();
    render();
  },
  mp: t => {
    const l = t.dataset.l,
      id = t.dataset.id;
    if (l === "root") MP = { r: null, t: null };
    else if (l === "r") MP = { r: id, t: null };
    else if (l === "t") MP = { r: MP.r, t: id };
    else if (l === "jump") MP = { r: TREES[id].r, t: id };
    if (tab !== "map") {
      tab = "map";
      closeSheet();
    }
    render();
    if (typeof scrollTo === "function") scrollTo(0, 0);
  },
  plant: t => {
    const c = C(),
      id = t.dataset.v;
    if (!c.garden.includes(id)) {
      c.garden.push(id);
      if (c.compost > 0) {
        c.compost--;
        c.boost[id] = true;
      }
    }
    save();
    render();
  },
  wither: t => {
    const c = C(),
      id = t.dataset.v;
    c.garden = c.garden.filter(x => x !== id);
    c.compost++;
    delete c.boost[id];
    save();
    render();
  },
  bandall: t => {
    const c = C(),
      p = t.dataset.v.split(":"),
      b = +p[1],
      per = treeSize(p[0]) / 5;
    for (let k = 0; k < per; k++) {
      const id = p[0] + ":" + (b * per + k);
      if (!skillDone(c, id)) c.skills[id] = todayISO();
    }
    const got = settle(c, null);
    save();
    render();
    if (got.length) celebrate("Credit where it's due", got, null);
  },
  skilldone: t => {
    const c = C(),
      id = t.dataset.v,
      tr = id.split(":")[0];
    c.skills[id] = todayISO();
    c.saved = c.saved.filter(x => x !== id);
    const fin = treeDone(c, tr) >= treeSize(tr);
    if (fin) c.garden = c.garden.filter(x => x !== tr);
    const got = settle(c, null);
    save();
    render();
    celebrate(skillOf(id)[0], [fin ? "Tree finished" : null].concat(got), "Skill learned.");
  },
  skillundo: t => {
    delete C().skills[t.dataset.v];
    save();
    render();
    drawSheet();
  },
  savelater: t => {
    const c = C(),
      id = t.dataset.v;
    c.saved = c.saved.includes(id) ? c.saved.filter(x => x !== id) : c.saved.concat(id);
    save();
    render();
    drawSheet();
  },
  nudgeoff: () => {
    if (W) W.nudge = false;
    drawSheet();
  },
  rankup: t => {
    const c = C(),
      id = t.dataset.v,
      n = NODES.find(x => x.id === id),
      pr = D.realm;
    c.nodes[id] = Math.min(n.r, rank(id) + 1);
    D = derive(c);
    const done = rank(id) >= n.r;
    if (done) c.plate = c.plate.filter(x => x !== id);
    const got = settle(c, pr);
    save();
    render();
    if (done) celebrate(n.n, [n.w].concat(got), "Step done.");
    else drawSheet();
  },
  undo: t => {
    const c = C(),
      id = t.dataset.v;
    c.nodes[id] = Math.max(0, (c.nodes[id] || 0) - 1);
    save();
    render();
    drawSheet();
  },
  muscle: t => {
    const c = C(),
      i = t.dataset.v;
    if (c.muscles[i]) delete c.muscles[i];
    else c.muscles[i] = todayISO();
    const got = settle(c, null);
    save();
    render();
    if (got.length) celebrate("Muscle trained", got, null);
  },
  cset: t => {
    C()[t.dataset.k] = t.dataset.v;
    save();
    render();
  },
  csetn: t => {
    C()[t.dataset.k] = +t.dataset.v;
    save();
    render();
  },
  chapset: t => {
    C().chapter = t.dataset.v || null;
    save();
    closeSheet();
    render();
  },
  set: t => {
    if (!W) return;
    W.o[t.dataset.k] = t.dataset.v;
    W.err = false;
    drawSheet();
  },
  setn: t => {
    if (!W) return;
    W.o[t.dataset.k] = +t.dataset.v;
    drawSheet();
  },
  tog: t => {
    if (!W) return;
    const a = W.o[t.dataset.k],
      v = t.dataset.v;
    W.o[t.dataset.k] = a.includes(v) ? a.filter(x => x !== v) : a.concat(v);
    drawSheet();
  },
  togb: t => {
    W.o[t.dataset.k] = !W.o[t.dataset.k];
    drawSheet();
  },
  agedec: t => {
    W.o.ageDec = t.dataset.v;
    W.o.age = null;
    drawSheet();
  },
  padopen: t => {
    W.pad = t.dataset.k;
    W.fresh = true;
    drawSheet();
  },
  padclose: () => {
    W.pad = null;
    drawSheet();
  },
  rng: t => {
    const k = t.dataset.k;
    padSet(k, +t.dataset.v);
    padSure(k, 2); /* a range chip: Close */
    W.t = W.t || {};
    W.t[k] = true;
    /* ask.js: in the one-question-at-a-time flow, one tap on an amount answers the question and moves on */
    if (W.kind === "sharp" && W.ask && typeof ASK !== "undefined" && ASK[W.q]) {
      ACT.askyes();
      return;
    }
    if (W.kind === "sharp" && W.q === "spend") {
      ACT.sharpdone();
      return;
    }
    drawSheet();
  },
  key: t => {
    const k = t.dataset.k,
      x = t.dataset.v;
    let v = W.fresh ? 0 : padGet(k) || 0;
    W.fresh = false;
    if (x === "del") v = Math.floor(v / 10);
    else if (x === "clr") v = 0;
    else {
      const n = Number(String(v) + x);
      if (n <= 99999999) v = n;
    }
    padSet(k, v);
    padSure(k, 3); /* typed: Exact */
    W.t = W.t || {};
    W.t[k] = true;
    W.err = false;
    drawSheet();
  },
  dhigh: t => {
    W.o.debts[+t.dataset.k].high = t.dataset.v === "1";
    drawSheet();
  },
};
