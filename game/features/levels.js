/* ============================================================================
   SLAM the Game: features/levels.js
   PURPOSE     The levels of the web app, in the game (run SLAM-GAME-ALL-1, order item 2). The game keeps
               its eras. Next to the era it shows the web app's level: the same names, the same order and
               the same unlocks (data/levels.js, a copy of js/sharpen.js). Where each level stands comes
               from the game's own facts. A level that the game has no fact for asks its one tap here.
   INPUT       The profile: the answers the game already has (c.led, c.placed, c.spends, c.debts,
               c.invs, c.sharp, c.hrs, c.x.home, the tax view's filing answer), and c.x.wl = the taps of
               this screen, as { v, cf }: car, health, ret, ahead. Old saves have none of it. The open
               sheet (W.kind): levels.
   OUTPUT      Functions: wlFacts, wlList, wlOf, wlSheet, wlBook. A part of rsRouteCard() in results.js:
               rsRouteLevel. Actions (ACT): levels, wlopen, wlgo, wltap. Menu: "Your level".
   DEPENDS ON  data/levels.js (WEB_LEVELS, WEB_LEVELS_BETWEEN, WEB_LEVEL_FIRST: made by
               tools/game_levels_build.mjs), core/engine.js, screens/ui.js, features/kit.js,
               features/debts.js (dbRate, dbPay), features/book.js (BOOK_PARTS).
   RULES       A level is done when each of its facts is known, as in "What you already know": a zero
               that the player gave is a known fact. A level with nothing to answer (no debt, nothing
               invested) counts as done and says why. Nothing is locked: the levels can be done in any
               order. No verdict: a level is done or open.
   ========================================================================= */
const LV_HEALTH = [
  ["work", "Through work"],
  ["market", "Marketplace"],
  ["parent", "A parent's plan"],
  ["medicaid", "Medicaid"],
  ["none", "None right now"],
];
const LV_CAR = [
  ["yes", "Yes"],
  ["no", "No"],
];
const LV_AHEAD = [
  [1, "Next month"],
  [2, "In 2 months"],
  [3, "In 3 months"],
  [4, "In 4 months"],
  [6, "In 6 months"],
  [9, "In 9 months"],
];
/* One tap of this screen: the value, or null when the player did not tap it. */
function wlTap(c, key) {
  const s = kitValue(c, "wl", key, null);
  return s.given ? s.v : null;
}
/* The facts of one level, from the game's own answers. Each fact: t (the words), ok (known or not), and the
   way to answer it: a (an action of the game) with av (its value), or tap (a key of this screen) with opts.
   skip is the reason when the level has nothing to answer. */
function wlFacts(c, id) {
  const led = !!c.led,
    sharp = c.sharp || {},
    F = [],
    add = (t, ok, o) => F.push(Object.assign({ t, ok: !!ok }, o));
  let skip = null;
  if (id === "first") add("Your first numbers: spending, pay, debt, cash, invested", led && c.placed, { a: "know" });
  else if (id === "where")
    add(
      "Where your money goes each month, place by place",
      led && (c.spends || []).length && c.spends.every(r => r.s),
      {
        a: "sharp",
        av: "spend",
      }
    );
  else if (id === "owe") {
    const debts = (c.debts || []).filter(x => x.amt > 0);
    if (led && !debts.length) skip = "No debt in your game, so there is nothing to answer here.";
    else {
      const each = f => led && debts.length && typeof f === "function" && debts.every(x => f(x).cf > 0);
      add("The rate on each debt", each(typeof dbRate === "function" ? dbRate : null), { a: "debtplan" });
      add("What you pay on each a month", each(typeof dbPay === "function" ? dbPay : null), { a: "debtplan" });
    }
  } else if (id === "work") add("Whether your job adds to your savings", sharp.match, { a: "sharp", av: "match" });
  else if (id === "accounts") {
    if (led && !(c.invs || []).some(r => r.amt > 0)) skip = "Nothing invested yet, so there is nothing to split.";
    else {
      add("What you have invested, account by account", led && (c.invs || []).every(r => r.s), {
        a: "sharp",
        av: "inv",
      });
      add("Which of your accounts are tax-friendly", sharp.tax, { a: "sharp", av: "tax" });
    }
  } else if (id === "time") add("The hours your job takes in a week, travel in", c.hrs && c.hrs.s, { a: "hrs" });
  else if (id === "own") {
    add("Whether you rent or own your home", c.placed, { a: "know" });
    if (c.home === "Owning") add("What the home is worth", c.x && c.x.home && c.x.home.val > 0, { a: "life" });
    add("Whether you have a car", wlTap(c, "car") != null, { tap: "car", q: "Do you have a car?", opts: LV_CAR });
  } else if (id === "taxes") add("How you file your taxes", kitValue(c, "taxv", "filing", null).given, { a: "taxv" });
  else if (id === "safety") {
    add("Your lowest normal month of pay", sharp.low, { a: "sharp", av: "take" });
    add("Your health cover", wlTap(c, "health") != null, { tap: "health", q: "Your health cover", opts: LV_HEALTH });
  } else if (id === "finish")
    add("The latest age you want work to be optional", wlTap(c, "ret") != null, {
      tap: "ret",
      q: "The latest you want work to be optional",
      opts: [45, 50, 55, 60, 65, 70].filter(a => a > (c.age || 0)).map(a => [a, "Age " + a]),
      help: "Your plan uses age " + c.ret + " today. A tap here changes the age in your plan.",
    });
  else if (id === "ahead")
    add("When you expect the next job to start", wlTap(c, "ahead") != null, {
      tap: "ahead",
      q: "When do you expect to start?",
      opts: LV_AHEAD,
      help: "A guess is fine. It is kept as a note, and it does not change your plan.",
    });
  return { facts: F, skip };
}
/* The levels for this person, in the web app's order, each with its state: done, skip (nothing to answer) or
   open. Level 1 is the five questions. */
function wlList(c) {
  const web = c.work === "Between jobs" ? WEB_LEVELS_BETWEEN : WEB_LEVELS;
  return [WEB_LEVEL_FIRST].concat(web).map(l => {
    const f = wlFacts(c, l.id),
      open = f.facts.filter(x => !x.ok);
    return {
      n: l.n,
      id: l.id,
      title: l.title,
      why: l.why,
      unlocks: l.unlocks,
      facts: f.facts,
      note: f.skip,
      next: f.skip ? null : open[0] || null,
      state: f.skip ? "skip" : open.length ? "open" : "done",
    };
  });
}
/* The one number: levels done out of all the levels for this person, and the next open one. */
function wlOf(c) {
  const L = wlList(c),
    done = L.filter(l => l.state !== "open").length;
  return { L, done, total: L.length, left: L.length - done, next: L.find(l => l.state === "open") || null };
}
/* The spreadsheet of the plan. */
function wlBook(c) {
  const S = wlOf(c);
  return {
    title: "Your level",
    rows: [
      { id: "wl_total", label: "Levels for you", v: S.total },
      { id: "wl_done", label: "Levels done", v: S.done },
      { id: "wl_left", label: "Levels still open", v: S.left, f: "={wl_total}-{wl_done}" },
    ],
  };
}
if (typeof BOOK_PARTS !== "undefined" && Array.isArray(BOOK_PARTS) && BOOK_PARTS.indexOf(wlBook) < 0)
  BOOK_PARTS.push(wlBook);

/* ---------- views ---------- */
function wlWord(l) {
  return l.state === "done" ? "Done ✓" : l.state === "skip" ? "Nothing to answer ✓" : "Open";
}
/* One fact of an open level: a button to the screen that answers it, or the one tap, here. */
function wlFactRow(c, l, f) {
  if (f.ok) return `<div class="row between small" style="gap:8px"><span>✓ ${esc(f.t)}</span></div>`;
  if (f.tap)
    return `<div class="stack" style="gap:4px" data-fid="wl:tap"><b class="small">${esc(f.q)}</b><div class="chips">${f.opts
      .map(
        o =>
          `<button class="chip sm" data-a="wltap" data-k="${f.tap}" data-v="${esc(String(o[0]))}" data-t="${typeof o[0] === "number" ? "n" : "s"}">${esc(o[1])}</button>`
      )
      .join("")}</div>${f.help ? `<div class="tiny muted">${esc(f.help)}</div>` : ""}</div>`;
  return `<button class="rowbtn" data-a="wlgo" data-k="${f.a}" data-v="${f.av || ""}" style="gap:8px"><span style="min-width:0">○ ${esc(f.t)}</span><span class="pill" style="flex:none">Answer it <i class=chev aria-hidden=true></i></span></button>`;
}
function wlRow(c, l, on) {
  const done = l.state !== "open";
  return `<div class="tile stack" style="gap:6px" data-fid="wl:row"><button class="kwhead" data-a="wlopen" data-v="${l.id}" aria-expanded="${on}"><span class="kwbadge ${done ? "done" : ""}">${l.n}</span><span style="min-width:0;flex:1;text-align:left"><b>${esc(l.title)}</b><span class="tiny muted" style="display:block">${esc(l.why)}</span></span><span class="pill ${done ? "okp" : ""}" style="flex:none">${wlWord(l)}</span></button>${
    on
      ? `<div class="stack" style="gap:6px"><div class="tiny muted">${done ? "Unlocked" : "Unlocks"}: ${l.unlocks.map(u => esc(u.charAt(0).toUpperCase() + u.slice(1))).join(" · ")}</div>${l.note ? `<div class="small">${esc(l.note)}</div>` : l.facts.map(f => wlFactRow(c, l, f)).join("")}</div>`
      : ""
  }</div>`;
}
function wlSheet() {
  const c = C(),
    d = D || derive(c),
    S = wlOf(c),
    open = W.open === undefined ? (S.next ? S.next.id : null) : W.open,
    era = typeof ERAS !== "undefined" && ERAS[d.era] ? ERAS[d.era].n || ERAS[d.era][0] : null;
  return (
    head("Menu", "Your level") +
    `<div class="tile stack" style="gap:4px;text-align:center"><div class="tiny muted">Levels done</div><div class="bignum" data-fid="wl:num">${S.done} of ${S.total}</div><div class="small">${S.next ? "Next: level " + S.next.n + ", <b>" + esc(S.next.title) + "</b>." : "Every level is done. ✓"}${era ? " Your era: <b>" + esc(era) + "</b>." : ""}</div></div>
 <div class="small muted">The era says where your money is. The level says how much of your picture you have filled in. These are the same levels as in the SLAM web app, in the same order. Do them in any order.</div>
 <div class="stack" style="gap:6px">${S.L.map(l => wlRow(c, l, open === l.id)).join("")}</div>
 ${mathBox(["Levels done = the levels where each fact is known + the levels with nothing to answer", "A zero you gave is a known fact. A number the game guessed is not.", S.done + " of " + S.total + (c.work === "Between jobs" ? ". Between jobs, the levels about a job at work are left out and the job ahead is added." : ".")])}`
  );
}
/* Part of rsRouteCard() in results.js: one line with the level, next to the era on the card "You are here". */
function rsRouteLevel(c) {
  const S = wlOf(c);
  return `<span class="tiny muted" data-fid="rs:level">Level ${S.done} of ${S.total}${S.next ? ". Next: " + esc(S.next.title) : ""}</span>`;
}
Object.assign(ACT, {
  levels: () => {
    W = { kind: "levels" };
    sheet(wlSheet);
  },
  wlopen: t => {
    const S = wlOf(C()),
      cur = W.open === undefined ? (S.next ? S.next.id : null) : W.open;
    W.open = cur === t.dataset.v ? null : t.dataset.v;
    drawSheet();
  },
  wlgo: t => {
    const a = t.dataset.k,
      v = t.dataset.v;
    if (typeof ACT[a] !== "function") return;
    ACT[a]({ dataset: { a, v, k: v } });
  },
  wltap: t => {
    const c = C(),
      k = t.dataset.k,
      v = t.dataset.t === "n" ? +t.dataset.v : t.dataset.v;
    if (["car", "health", "ret", "ahead"].indexOf(k) < 0) return;
    kitStore(c, "wl")[k] = { v, cf: 2 };
    if (k === "ret" && v > (c.age || 0)) c.ret = v; /* the same change as Assumptions, "The age work is optional" */
    save();
    D = derive(c);
    drawSheet();
  },
});
kitMenu("Your level", "levels", "The web app's levels, from what your game already knows", "okay");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("levels") < 0) grp[3].splice(grp[3].indexOf("okay") + 1, 0, "levels");
}
