/* ============================================================================
   SLAM the Game: features/arrange.js
   PURPOSE     A dashboard you can rearrange, with modes for who you are (run SLAM-GAME-ALL-1, order item
               4). The cards of Home under "Your next win" are a list. The player moves a card up or down,
               hides it or shows one more, by taps; a mode sets the list in one tap for a kind of person.
               The order is kept with the person. Other feature files add their own card to the list.
   INPUT       The profile: c.x.dash = { mode: "<mode id>" } while a mode is in use, or
               { mode: "own", show: ["<card id>", ...] } after the player moved or hid a card. Old saves
               have none of it: they get the mode "usual". The open sheet (W.kind): the sheet of
               Rearrange Home (dashSheet in screens/ui-statements.js).
   OUTPUT      Functions: arrCards, arrOf, arrLevelCard, arrCushionCard, arrReset. Actions (ACT): arrmode, arrmv,
               arrtog. Parts of functions in other files: homeArrange and homeArrangeBtn
               (homeResultsMore in results.js), dashSheetCards (dashSheet in ui-statements.js).
               The registry ARR_MORE: a later file adds one card with ARR_MORE.push({ id, title, one,
               card }), where card(c, d) returns the HTML of one section (dkSec in screens/dash.js).
   DEPENDS ON  features/results.js (the three cards of Home), screens/dash.js (dkSec), features/levels.js
               (wlOf), features/catch.js (ccOf: the months of cash), screens/ui.js, features/kit.js.
   RULES       A card shows numbers that another file works out: this file works out none. A card that
               a mode names and that is not loaded is left out. "Your next win" is not on the list: it
               stays on top. Taps only.
   ========================================================================= */
/* The three cards that results.js draws. */
const ARR_BASE = [
  ["month", "By the end of the month", "Your net worth then, with your next win."],
  ["route", "You are here", "Your place on the route."],
  ["nums", "Your numbers", "Four key numbers."],
];
/* More cards. Each file that has a card for Home adds it here (weather.js, shapes.js, pyramid.js, wins.js). */
const ARR_MORE = [
  { id: "level", title: "Your level", one: "Where you stand on the levels.", card: (c, d) => arrLevelCard(c, d) },
  {
    id: "cushion",
    title: "Emergency fund, in months",
    one: "How many months your cash covers.",
    card: (c, d) => arrCushionCard(c, d),
  },
];
/* THE MODES: who you are, and the cards in that order. A card that is not loaded is left out. */
const ARR_MODES = [
  ["usual", "The usual", "The three cards the game starts with.", ["month", "route", "nums"]],
  ["short", "New here", "One card, and your next win on top.", ["month"]],
  ["numbers", "I like numbers", "The numbers first.", ["nums", "shape", "month", "level", "cushion", "route"]],
  ["feel", "I go by how it feels", "The weather and the small wins first.", ["weather", "wins", "route", "month"]],
  ["needs", "Basics first", "Needs before wants.", ["pyramid", "cushion", "wins", "month"]],
];
/* Every card that exists now: [id, title, one]. */
function arrCards() {
  return ARR_BASE.concat(ARR_MORE.map(m => [m.id, m.title, m.one]));
}
/* THE PLAYER'S LIST: the mode, the cards shown in order, and the cards that are hidden. */
function arrOf(c) {
  const all = arrCards(),
    ids = all.map(x => x[0]),
    X = (c && c.x && c.x.dash) || {},
    M = ARR_MODES.find(m => m[0] === X.mode),
    own = X.mode === "own" && Array.isArray(X.show),
    want = own ? X.show : (M || ARR_MODES[0])[3],
    show = want.filter((id, i) => ids.includes(id) && want.indexOf(id) === i),
    row = id => {
      const a = all.find(x => x[0] === id);
      return { id, title: a[1], one: a[2] };
    };
  return {
    mode: own ? "own" : (M || ARR_MODES[0])[0],
    show,
    shown: show.map(row),
    hidden: ids.filter(id => !show.includes(id)).map(row),
  };
}
/* The card "Your level": the count that levels.js works out, and the next level. */
function arrLevelCard(c) {
  const S = typeof wlOf === "function" ? wlOf(c) : null;
  if (!S) return "";
  return dkSec(
    "home-level",
    "🪜",
    "Your level",
    "Where you stand on the levels.",
    `${S.done} of ${S.total}`,
    `<div class="small">${S.next ? "Next: <b>" + esc(S.next.title) + "</b>." : "Every level is answered."}</div><button class="ghost slim" data-a="levels" style="align-self:flex-start;min-height:44px">Open Your level</button>`
  );
}
/* The card "Emergency fund": the months of cash that catch.js works out. Not known is not zero. */
function arrCushionCard(c, d) {
  const K = typeof ccOf === "function" ? ccOf(c, d) : null;
  if (!K) return "";
  const m = K.cashMonths,
    txt =
      m == null
        ? "not known yet"
        : (m < 10 ? Math.round(m * 10) / 10 : Math.round(m)) + (m === 1 ? " month" : " months");
  return dkSec(
    "home-cushion",
    "🪣",
    "Emergency fund, in months",
    "How many months your cash covers.",
    esc(txt),
    `<div class="small">${m == null ? "Add your cash and your spending in My Money, and this fills in." : "Your cash of " + money(K.cash) + " covers " + esc(txt) + " of your spending of " + money(K.spend) + " a month."}</div><button class="ghost slim" data-a="tab" data-v="money" style="align-self:flex-start;min-height:44px">Open My Money</button>`
  );
}
/* Part of homeResultsMore() in results.js. secs: the three cards as [{ id, html }]. Returns the cards the
   player shows, in the player's order. A card that fails to draw is left out, and the error is recorded. */
function homeArrange(c, d, secs) {
  const A = arrOf(c);
  return A.show
    .map(id => {
      const base = secs.find(x => x.id === id);
      if (base) return base;
      const m = ARR_MORE.find(x => x.id === id);
      let html = "";
      try {
        html = m ? m.card(c, d) || "" : "";
      } catch (e) {
        report(e, "arrange.js: homeArrange " + id);
      }
      return { id, html };
    })
    .filter(x => x.html);
}
/* Part of homeResultsMore() in results.js: the button under the cards. */
function homeArrangeBtn() {
  return `<button class="ghost slim arrbtn" data-a="dash" style="align-self:flex-start;min-height:44px">Arrange Home</button>`;
}
/* Part of dashSheet() in ui-statements.js: the modes, and the cards under Your next win with their buttons. */
function dashSheetCards() {
  const c = C();
  if (!c || G.demo) return "";
  const A = arrOf(c),
    btn = (a, id, v, label, off) =>
      `<button class="ghost slim" data-a="${a}" data-k="${id}" data-v="${v}" ${off ? "disabled" : ""} style="min-height:44px">${label}</button>`;
  return (
    `<div class="card stack" style="gap:8px" data-fid="arr:cards"><b>The cards under Your next win</b>` +
    `<div class="tiny muted">Who are you? One tap sets the cards. Then move them as you like.</div>` +
    `<div class="chips" data-fid="arr:modes">${ARR_MODES.map(m => `<button class="chip sm ${A.mode === m[0] ? "on" : ""}" data-a="arrmode" data-v="${m[0]}" aria-pressed="${A.mode === m[0]}" title="${esc(m[2])}">${esc(m[1])}</button>`).join("")}${A.mode === "own" ? `<span class="pill" data-fid="arr:own">Your own order</span>` : ""}</div>` +
    `<div class="tiny muted">${esc(A.mode === "own" ? "You moved the cards. A tap on a mode sets them again." : ARR_MODES.find(m => m[0] === A.mode)[2])}</div>` +
    (A.shown.length
      ? A.shown
          .map(
            (x, i) =>
              `<div class="tile stack" style="gap:6px" data-fid="arr:on" data-card="${x.id}"><div><b class="small">${i + 1}. ${esc(x.title)}</b><div class="tiny muted">${esc(x.one)}</div></div><div class="row wrap" style="gap:6px">${btn("arrmv", x.id, -1, "Up", i === 0)}${btn("arrmv", x.id, 1, "Down", i === A.shown.length - 1)}${btn("arrtog", x.id, 0, "Hide")}</div></div>`
          )
          .join("")
      : `<div class="tile small" data-fid="arr:none">No card is shown. Your next win is still on top of Home.</div>`) +
    (A.hidden.length
      ? `<div class="tiny muted">Not on Home now</div>` +
        A.hidden
          .map(
            x =>
              `<div class="tile row between" style="gap:8px" data-fid="arr:off" data-card="${x.id}"><div style="min-width:0"><b class="small">${esc(x.title)}</b><div class="tiny muted">${esc(x.one)}</div></div>${btn("arrtog", x.id, 1, "Show")}</div>`
          )
          .join("")
      : "") +
    `</div><b class="small" style="margin-top:8px">The rest of Home</b>`
  );
}
/* The player's own list, ready to change: from here on the mode is "own". */
function arrOwn(c) {
  const A = arrOf(c);
  c.x = c.x || {};
  c.x.dash = { mode: "own", show: A.show.slice() };
  return c.x.dash;
}
/* Part of ACT.dashreset in ui-statements.js ("Put it back the way it was"): the cards under Your next win too. */
function arrReset(c) {
  if (c && c.x) delete c.x.dash;
}
function arrAfter() {
  save();
  render();
  if (SH) drawSheet();
}
Object.assign(ACT, {
  arrmode: t => {
    const c = C(),
      m = ARR_MODES.find(x => x[0] === t.dataset.v);
    if (!c || !m) return;
    c.x = c.x || {};
    c.x.dash = { mode: m[0] };
    arrAfter();
  },
  arrmv: t => {
    const c = C(),
      A = arrOf(c),
      i = A.show.indexOf(t.dataset.k),
      j = i + (+t.dataset.v < 0 ? -1 : 1);
    if (!c || i < 0 || j < 0 || j >= A.show.length) return;
    const X = arrOwn(c);
    X.show.splice(i, 1);
    X.show.splice(j, 0, t.dataset.k);
    arrAfter();
  },
  arrtog: t => {
    const c = C(),
      id = t.dataset.k;
    if (!c || !arrCards().some(x => x[0] === id)) return;
    const X = arrOwn(c),
      i = X.show.indexOf(id);
    if (i >= 0) X.show.splice(i, 1);
    else X.show.push(id);
    arrAfter();
  },
});
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.dash = ((MENU_WORDS.dash || "") + " arrange rearrange dashboard cards mode order hide move home").trim();
