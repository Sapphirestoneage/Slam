/* ============================================================================
   SLAM the Game: features/levels.js
   PURPOSE     The levels of the web app, in the game (run SLAM-GAME-ALL-1, order item 2). The game keeps
               its eras. Next to the era it shows the web app's level: the same names, the same order and
               the same unlocks (data/levels.js, a copy of js/sharpen.js). Where each level stands comes
               from the game's own facts. A level that the game has no fact for asks its one tap here.
   INPUT       The profile: the answers the game already has (c.led, c.placed, c.spends, c.debts,
               c.invs, c.sharp, c.hrs, c.x.home, the tax view's filing answer), and c.x.wl = the taps of
               this screen, as { v, cf }: car, carVal, carOwe, health, ret, retWas (the plan's age before a
               change made here), ahead. Old saves have none of it. The open
               sheet (W.kind): levels.
   OUTPUT      Functions: wlFacts, wlList, wlOf, wlSheet, wlBook. A part of rsRouteCard() in results.js:
               rsRouteLevel. rsRouteLevel. A part of nvRowTidy() in tidy.js: wlBackRow. Actions (ACT): levels, wlopen, wlgo, wltap, wlback,
               wlretyes, wlretno, wlretback. Menu: "Your level".
   DEPENDS ON  data/levels.js (WEB_LEVELS, WEB_LEVELS_BETWEEN, WEB_LEVEL_FIRST: made by
               tools/game_levels_build.mjs), core/engine.js, screens/ui.js, features/kit.js,
               core/engine-life.js (dbRate, dbPay), features/book.js (BOOK_PARTS).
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
/* A car as a range: the middle of the range is the number kept. It is a Guess. */
const LV_CARVAL = [
  [3000, "Under $5,000"],
  [7500, "$5,000 to $10,000"],
  [15000, "$10,000 to $20,000"],
  [30000, "$20,000 to $40,000"],
  [50000, "Over $40,000"],
];
const LV_CAROWE = [
  [0, "Nothing, or it is in my debts"],
  [5000, "Under $10,000"],
  [15000, "$10,000 to $20,000"],
  [30000, "Over $20,000"],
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
    add("Whether you have a car", wlTap(c, "car") != null, {
      tap: "car",
      q: "Do you have a car?",
      opts: LV_CAR,
      cur: wlTap(c, "car"),
    });
    /* a car you have is a fact of this level only with what it is worth and what is owed on it */
    if (wlTap(c, "car") === "yes") {
      add("About what the car is worth", wlTap(c, "carVal") != null, {
        tap: "carVal",
        q: "About what is the car worth today?",
        opts: LV_CARVAL,
        cur: wlTap(c, "carVal"),
        help: "What it would sell for, not what it cost.",
      });
      add("What is still owed on the car", wlTap(c, "carOwe") != null, {
        tap: "carOwe",
        q: "What is still owed on it?",
        opts: LV_CAROWE,
        cur: wlTap(c, "carOwe"),
        help: "A car loan that is already in your debts is counted there: tap the first answer.",
      });
    }
  } else if (id === "taxes") add("How you file your taxes", kitValue(c, "taxv", "filing", null).given, { a: "taxv" });
  else if (id === "safety") {
    /* the row "In a low month" of My Money asks exactly this, with its ranges */
    add("Your lowest normal month of pay", sharp.low, { a: "rowedit", ak: "low", av: "0" });
    add("Your health cover", wlTap(c, "health") != null, {
      tap: "health",
      q: "Your health cover",
      opts: LV_HEALTH,
      cur: wlTap(c, "health"),
    });
  } else if (id === "finish") {
    /* the plan's own age is always one of the answers, and it is the one that is lit */
    const ages = [45, 50, 55, 60, 65, 70].filter(a => a > (c.age || 0));
    if (c.ret > (c.age || 0) && ages.indexOf(c.ret) < 0) ages.push(c.ret);
    ages.sort((a, b) => a - b);
    add("The latest age you want work to be optional", wlTap(c, "ret") != null, {
      tap: "ret",
      q: "The latest you want work to be optional",
      opts: ages.map(a => [a, "Age " + a]),
      cur: c.ret,
      help:
        "Your plan stops work at " +
        c.ret +
        " today. Tap " +
        c.ret +
        " to keep it. Another age asks you first, because it changes your plan.",
    });
  } else if (id === "ahead")
    add("When you expect the next job to start", wlTap(c, "ahead") != null, {
      tap: "ahead",
      q: "When do you expect to start?",
      opts: LV_AHEAD,
      cur: wlTap(c, "ahead"),
      help: "A guess is fine. It is kept as a note, and it does not change your plan.",
    });
  return { facts: F, skip };
}
/* What level 7 unlocks, "your full net worth": the game's net worth (cash, investments, debts) with the home and
   the car the player gave here. The game's own net worth stays as it is on every other screen. null until the
   level is done. */
function wlFullWorth(c) {
  const f = wlFacts(c, "own");
  if (f.skip || f.facts.some(x => !x.ok)) return null;
  const d = derive(c),
    H = (c.home === "Owning" && c.x && c.x.home) || null,
    home = H ? (H.val || 0) - (H.bal || 0) : 0,
    car = wlTap(c, "car") === "yes" ? (wlTap(c, "carVal") || 0) - (wlTap(c, "carOwe") || 0) : 0;
  return { nw: d.nw, home, hasHome: !!H, car, hasCar: wlTap(c, "car") === "yes", full: d.nw + home + car };
}
/* The age tapped on level 10 next to the age the plan's money gets there (Your two ages). late: the money gets
   there after the age tapped. */
function wlFinish(c) {
  const opt = typeof agesOptional === "function" ? agesOptional(c) : null;
  return {
    ret: c.ret,
    opt,
    late: opt != null && opt > c.ret + 1 / 24,
    months: opt == null ? null : Math.round((opt - c.ret) * 12),
  };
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
  /* a fact answered by a tap here keeps its answers in view, the one given lit, so it can be changed */
  if (f.tap)
    return `<div class="stack" style="gap:4px" data-fid="wl:tap"><b class="small">${f.ok ? "✓ " : ""}${esc(f.q)}</b><div class="chips">${f.opts
      .map(
        o =>
          `<button class="chip sm ${f.cur === o[0] ? "on" : ""}" data-a="wltap" data-k="${f.tap}" data-v="${esc(String(o[0]))}" data-t="${typeof o[0] === "number" ? "n" : "s"}" aria-pressed="${f.cur === o[0]}">${esc(o[1])}</button>`
      )
      .join(
        ""
      )}</div>${f.help ? `<div class="tiny muted">${esc(f.help)}</div>` : ""}${f.tap === "ret" ? wlRetPart(c) : ""}</div>`;
  if (f.ok) return `<div class="row between small" style="gap:8px"><span>✓ ${esc(f.t)}</span></div>`;
  return `<button class="rowbtn" data-a="wlgo" data-k="${f.a}" data-v="${f.av || ""}" data-ak="${f.ak || ""}" style="gap:8px"><span style="min-width:0">○ ${esc(f.t)}</span><span class="pill" style="flex:none">Answer it <i class=chev aria-hidden=true></i></span></button>`;
}
/* Under the ages of level 10: the question before the plan changes, the way to put the earlier age back, and the
   age the money gets there when that is after the age tapped. */
function wlRetPart(c) {
  const ask = W && W.retAsk,
    was = wlTap(c, "retWas"),
    F = wlFinish(c);
  let h = "";
  if (ask && ask !== c.ret)
    h += `<div class="banner small stack" style="gap:6px" data-fid="wl:retask"><div>This changes when your plan stops work, from ${c.ret} to ${ask}. Every date in your plan follows.</div><div class="row wrap" style="gap:8px"><button class="primary slim" data-a="wlretyes">Change my plan to ${ask}</button><button class="ghost slim" data-a="wlretno">Keep ${c.ret}</button></div></div>`;
  else if (was != null && was !== c.ret)
    h += `<div class="small" data-fid="wl:retwas">Your plan stops work at ${c.ret} now. It was ${was}. <button class="ghost slim" data-a="wlretback" style="min-height:44px">Put ${was} back</button></div>`;
  if (wlTap(c, "ret") != null && F.late)
    h += `<div class="small" data-fid="wl:retlate">On your numbers today, work is optional at about ${Math.round(F.opt * 10) / 10}: ${fmtDur(F.months)} after the age you tapped. The age you tapped is when the plan stops work. The date on your screens is when the money gets there. The amount you need depends on the stop age, so a new stop age moves that date too.</div><button class="ghost slim" data-a="ages" style="align-self:flex-start">Open Your two ages</button>`;
  return h;
}
/* Under level 7 when it is done: the number it unlocks, with its parts. */
function wlWorthPart(c) {
  const F = wlFullWorth(c);
  if (!F) return "";
  return `<div class="tile stack" style="gap:3px" data-fid="wl:worth"><div class="row between small" style="gap:8px"><b>Your full net worth</b><b>${money(Math.round(F.full))}</b></div>${igRows(
    [
      ["Cash, investments and debts (the game's net worth)", money(Math.round(F.nw))],
      F.hasHome ? ["Your home, less what is owed on it", money(Math.round(F.home))] : null,
      F.hasCar ? ["Your car, less what is owed on it", money(Math.round(F.car))] : null,
    ]
  )}<div class="tiny muted">${F.hasCar ? "The car is a range you tapped, so this is a Guess. " : ""}Home and the other screens keep the game's net worth: money you can use. A home and a car are counted only here.</div></div>`;
}
/* Part of nvRowTidy() in tidy.js: one tap back to Your level from a screen that a level opened, however many
   questions were passed on the way. */
function wlBackRow() {
  if (typeof NVX === "undefined" || !W || W.kind === "levels") return "";
  const at = NVX.st.map(x => x.W && x.W.kind).lastIndexOf("levels");
  if (at < 0 || at >= NVX.st.length - 1) return "";
  return `<button class="ghost slim" data-a="wlback" data-fid="wl:back" style="align-self:flex-start;min-height:44px">Back to Your level</button>`;
}
function wlRow(c, l, on) {
  const done = l.state !== "open";
  return `<div class="tile stack" style="gap:6px" data-fid="wl:row"><button class="kwhead" data-a="wlopen" data-v="${l.id}" aria-expanded="${on}"><span class="kwbadge ${done ? "done" : ""}">${l.n}</span><span style="min-width:0;flex:1;text-align:left"><b>${esc(l.title)}</b><span class="tiny muted" style="display:block">${esc(l.why)}</span></span><span class="pill ${done ? "okp" : ""}" style="flex:none">${wlWord(l)}</span></button>${
    on
      ? `<div class="stack" style="gap:6px"><div class="tiny muted">${done ? "Unlocked" : "Unlocks"}: ${l.unlocks.map(u => esc(u.charAt(0).toUpperCase() + u.slice(1))).join(" · ")}</div>${l.note ? `<div class="small">${esc(l.note)}</div>` : l.facts.map(f => wlFactRow(c, l, f)).join("")}${l.id === "own" && done ? wlWorthPart(c) : ""}${
          !done && l.facts.some(f => f.ok)
            ? `<div class="tiny muted">Still open here: ${l.facts
                .filter(f => !f.ok)
                .map(f => esc(f.t.charAt(0).toLowerCase() + f.t.slice(1)))
                .join("; ")}.</div>`
            : ""
        }</div>`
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
  return `<span class="tiny muted" data-fid="rs:level">${S.done} of ${S.total} levels done${S.next ? ". Next: " + esc(S.next.title) : ""}</span> `;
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
    ACT[a]({ dataset: { a, v, k: t.dataset.ak || v } });
  },
  /* one tap back to Your level, over every question passed since a level opened another screen */
  wlback: () => {
    const at = NVX.st.map(x => x.W && x.W.kind).lastIndexOf("levels");
    if (at < 0) return ACT.levels();
    while (NVX.st.length > at + 2) NVX.st.pop();
    ACT.navback();
  },
  wlretyes: () => {
    const c = C(),
      v = W && W.retAsk;
    if (!v || !(v > (c.age || 0))) return;
    const S = kitStore(c, "wl");
    if (!S.retWas) S.retWas = { v: c.ret, cf: 2 };
    S.ret = { v, cf: 2 };
    c.ret = v; /* the same change as Assumptions, "The age work is optional" */
    W.retAsk = null;
    save();
    D = derive(c);
    drawSheet();
  },
  wlretno: () => {
    W.retAsk = null;
    drawSheet();
  },
  wlretback: () => {
    const c = C(),
      S = kitStore(c, "wl"),
      was = S.retWas && S.retWas.v;
    if (!(was > (c.age || 0))) return;
    c.ret = was;
    S.ret = { v: was, cf: 2 };
    delete S.retWas;
    save();
    D = derive(c);
    drawSheet();
  },
  wltap: t => {
    const c = C(),
      k = t.dataset.k,
      v = t.dataset.t === "n" ? +t.dataset.v : t.dataset.v;
    if (["car", "carVal", "carOwe", "health", "ret", "ahead"].indexOf(k) < 0) return;
    if (k === "ret") {
      /* the plan's own age: kept as the answer, nothing changes. Another age: the sheet asks first (wlretyes). */
      if (!(v > (c.age || 0))) return;
      if (v !== c.ret) {
        W.retAsk = v;
        drawSheet();
        return;
      }
      W.retAsk = null;
    }
    const S = kitStore(c, "wl");
    /* a second tap on the answer given takes it away (not for the age: the plan always has one) */
    if (k !== "ret" && S[k] && S[k].v === v) delete S[k];
    else S[k] = { v, cf: k === "carVal" || k === "carOwe" ? 1 : 2 };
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
