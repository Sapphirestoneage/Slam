/* ============================================================================
   SLAM the Game: features/worry.js
   PURPOSE     Start from one worry (run SLAM-GAME-ALL-1, order item 2). The player taps the one thing
               that is on their mind. The game opens the one screen that answers it, and shows the first
               steps to tick off. The worries, their words and their steps are the web app's
               (data/worries.js, a copy of js/worries.js).
   INPUT       The profile: c.x.worry = { id, by: { "<worry id>": { "<step number>": true } } }: the ticks
               are kept for each worry. Old saves have none of it, or one worry with "done". The open sheet (W.kind): worry, with W.g (the open group).
   OUTPUT      Functions: wrGo, wrOf, wrSheet. Actions (ACT): worry, wrgroup, wrpick, wrstep, wropen,
               wrother. Menu: "Start from one worry".
   DEPENDS ON  data/worries.js (WEB_WORRIES, WEB_WORRY_GROUPS: made by tools/game_worries_build.mjs),
               core/engine.js, screens/ui.js, screens/planner.js (MENU), features/kit.js.
   RULES       One worry leads to ONE screen of the game (WR_GO). Each worry of the web app's list has
               one; the test fails when one is missing or when its screen does not exist. The steps are
               education, in the web app's words. A tick on a step changes no number of the plan.
   ========================================================================= */
/* The one screen of the game for each worry: [action, the name on the button, the part of that screen to open on
   (a tab or a simulator; left out: the screen's own start)]. */
const WR_GO = {
  lostJob: ["ladder", "If the pay stopped: what to use first"],
  mightLose: ["ladder", "If the pay stopped: what to use first"],
  quit: ["career", "Career and education"],
  raise: ["offers", "Two job offers"],
  uneven: ["months", "Money calendar"],
  movingIn: ["fair", "Sharing costs fairly"],
  marrying: ["estate", "Estate and marriage: married or partners?", "married"],
  fights: ["hhx", "Households together"],
  split: ["hard", "Hard moments: untangle shared money", "untangle"],
  baby: ["simopen", "Simulator: a child", "kid"],
  parent: ["family", "Family money"],
  theirDebt: ["hard", "Hard moments: saying no, or what you could give", "sayno"],
  loss: ["hard", "Hard moments: a death", "grief"],
  advisor: ["mix", "Investment mix and fees"],
  wholeLife: ["cover", "Insurance needs"],
  home: ["sims", "Simulators: rent or buy"],
  debt: ["debtplan", "Your debt plan"],
  paycheck: ["csp", "Conscious Spending Plan"],
  windfall: ["windfall", "Got extra money?"],
  onTrack: ["okay", "Am I okay?"],
  early: ["ages", "Your two ages"],
  behind: ["odds", "Retirement odds"],
  bigBill: ["safe", "Safe to spend?"],
  moving: ["family", "Family money: living at home and moving out"],
  school: ["study", "Student loan plans"],
  invest: ["nxa", "Which account next"],
};
/* Where one worry leads: { a (the action), n (the name) }, or null when the game has no such screen. */
function wrGo(id) {
  const g = WR_GO[id];
  return g && typeof ACT[g[0]] === "function" ? { a: g[0], n: g[1], v: g[2] || "" } : null;
}
/* The worry the player picked, with its steps and how many are ticked. null when none is picked. */
/* The ticks of the worry that is picked, kept for each worry: s.by = { "<worry id>": { "<step>": true } }. A save
   from before Dec 27 2026 has s.done for its one worry: it moves into s.by. */
function wrTicks(s) {
  s.by = s.by || {};
  if (s.done) {
    if (s.id && !s.by[s.id]) s.by[s.id] = s.done;
    delete s.done;
  }
  s.by[s.id] = s.by[s.id] || {};
  return s.by[s.id];
}
function wrOf(c) {
  const s = (c.x && c.x.worry) || null,
    w = s ? WEB_WORRIES.find(x => x.id === s.id) : null;
  if (!w) return null;
  const T = wrTicks(s),
    done = w.steps.map((_, i) => !!T[i]);
  return { w, go: wrGo(w.id), done, n: done.filter(Boolean).length, total: w.steps.length };
}

/* ---------- views ---------- */
function wrPickView(w) {
  return (
    `<div class="small muted">Tap the one thing on your mind. The game opens the one screen that answers it, with a few first steps.</div>` +
    WEB_WORRY_GROUPS.map(g => {
      const on = (w.g || "money") === g[0];
      return `<div class="tile stack" style="gap:6px"><button class="kwhead" data-a="wrgroup" data-v="${g[0]}" aria-expanded="${on}"><span style="min-width:0;flex:1;text-align:left"><b>${esc(g[1])}</b></span><span class="pill" style="flex:none">${WEB_WORRIES.filter(x => x.group === g[0]).length} <i class=chev aria-hidden=true></i></span></button>${
        on
          ? `<div class="stack" style="gap:6px">${WEB_WORRIES.filter(x => x.group === g[0])
              .map(
                x =>
                  `<button class="rowbtn" data-a="wrpick" data-v="${x.id}" style="gap:8px"><span style="min-width:0">${esc(x.label)}</span><span class="caret"><i class=chev aria-hidden=true></i></span></button>`
              )
              .join("")}</div>`
          : ""
      }</div>`;
    }).join("")
  );
}
function wrOneView(S) {
  const w = S.w;
  return (
    `<div class="tile stack" style="gap:6px" data-fid="wr:one"><div class="tiny muted">On your mind</div><b>${esc(w.label)}</b>${
      S.go
        ? `<button class="primary wide go" data-a="wropen">Open: ${esc(S.go.n)}</button><div class="tiny muted">The one screen of the game for this.</div>`
        : `<div class="small">The game has no screen for this one yet. The steps below still hold.</div>`
    }</div>` +
    (w.why
      ? `<details class="math"><summary>Why this is on the list</summary><div class="stack" style="gap:4px;padding:8px 10px">${w.why.map(t => `<div class="small">${esc(t)}</div>`).join("")}</div></details>`
      : "") +
    `<b class="small" style="margin-top:6px">First steps, ${S.n} of ${S.total} ticked</b><div class="stack" style="gap:6px">${w.steps
      .map(
        (t, i) =>
          `<button class="rowbtn" data-a="wrstep" data-v="${i}" aria-pressed="${S.done[i]}" style="gap:8px;align-items:flex-start"><span style="flex:none">${S.done[i] ? "✓" : "○"}</span><span style="min-width:0;flex:1;text-align:left" class="small">${esc(t)}</span></button>`
      )
      .join("")}</div>` +
    `<div class="tiny muted">The steps are education, the same as in the SLAM web app. A tick changes no number of your plan.</div><button class="ghost wide slim" data-a="wrother">Something else is on my mind</button>`
  );
}
function wrSheet() {
  const c = C(),
    S = W.pick ? null : wrOf(c);
  return head("Menu", "Start from one worry") + (S ? wrOneView(S) : wrPickView(W));
}
Object.assign(ACT, {
  worry: () => {
    W = { kind: "worry", g: "money", pick: false };
    sheet(wrSheet);
  },
  wrgroup: t => {
    W.g = t.dataset.v;
    drawSheet();
  },
  wrpick: t => {
    const c = C();
    if (!WEB_WORRIES.some(x => x.id === t.dataset.v)) return;
    c.x = c.x || {};
    c.x.worry = c.x.worry || { id: null, by: {} };
    if (c.x.worry.id) wrTicks(c.x.worry); /* an old save: its ticks move to their worry before the pick changes */
    c.x.worry.id = t.dataset.v;
    wrTicks(c.x.worry);
    W.pick = false;
    save();
    drawSheet();
  },
  wrstep: t => {
    const c = C(),
      s = c.x && c.x.worry;
    if (!s) return;
    const T = wrTicks(s);
    if (T[t.dataset.v]) delete T[t.dataset.v];
    else T[t.dataset.v] = true;
    save();
    drawSheet();
  },
  wropen: () => {
    const S = wrOf(C());
    if (!S || !S.go) return;
    ACT[S.go.a]({ dataset: { a: S.go.a, v: S.go.v } });
  },
  wrother: () => {
    W.pick = true;
    drawSheet();
  },
});
if (typeof MENU_WORDS !== "undefined") MENU_WORDS.worry = "worried worry scared afraid stress anxious what do i do";
kitMenu("Start from one worry", "worry", "Tap what is on your mind. One screen answers it.", "okay");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("worry") < 0) grp[3].splice(grp[3].indexOf("okay") + 1, 0, "worry");
}
