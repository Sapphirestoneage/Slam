/* ============================================================================
   SLAM the Game: features/pyramid.js
   PURPOSE     Needs first: the life pyramid lens (run SLAM-GAME-ALL-1, order item 4). A month of the
               player's spending by what it is for, on five levels: Basics at the base, then Safety,
               Belonging, Growth and Purpose. The player can move a kind of spending to another level.
               It names the lowest level with nothing on it. It is a picture, with no right shape.
   INPUT       The profile: c.spends (the five kinds of spending, a month each), c.x.pyr = { [kind]: a
               level id } (the player's own taps). Old saves have none of it. The open sheet (W.kind):
               pyramid.
   OUTPUT      Functions: pyrCats, pyrOf, pyrBars, pyrSheet, pyrHomeCard, pyrBook. Actions (ACT):
               pyramid, pyrset. Menu: "Needs first: your month as a pyramid". A card for Home (ARR_MORE
               of arrange.js).
   DEPENDS ON  core/lenscore.js (LN_PYRAMID, LN_PYRAMID_WORDS, lnPyramid: the web app's own lens),
               core/engine.js (money), screens/ui.js, screens/dash.js (dkSec), features/kit.js,
               features/book.js.
   RULES       This file adds nothing up: the levels, where a kind starts and each share come from
               lnPyramid. PYR_GROUP only says which group of the web app's Budget a kind of the game's
               spending is, so the same start applies. A kind with no start waits for the player's tap
               and is shown as "not on a level yet", never as zero on a level. No level is better than
               another, no color marks a level, and no word says what the shape ought to be.
   ========================================================================= */
/* The game's kind of spending -> the group of the web app's Budget with the same meaning. The two other
   kinds (bills and subscriptions, fun and everything else) hold more than one thing: the player places them. */
const PYR_GROUP = { Home: "Accommodation", Food: "Food", "Getting around": "Transportation" };
/* The lines handed to lnPyramid: one for each kind of spending that has an amount. */
function pyrCats(c) {
  return (c.spends || [])
    .filter(x => x && x.k && x.amt > 0)
    .map(x => ({ cat: x.k, key: PYR_GROUP[x.k] || null, amt: x.amt, guess: !x.s }));
}
/* THE LENS for this profile: lnPyramid's result, and the lowest level with nothing on it (null when each
   level has something, or when nothing is placed). */
function pyrOf(c) {
  const cats = pyrCats(c),
    P = lnPyramid(cats, (c.x && c.x.pyr) || {}),
    open = P.ready ? P.levels.find(l => !(l.amt > 0)) || null : null;
  return Object.assign({}, P, {
    open,
    guess: cats.some(x => x.guess),
    waiting: P.cats.filter(x => x.at === null),
  });
}
const pyrPct = s => (s == null ? "" : Math.round(s * 100) + "%");
/* The picture: Purpose on top, Basics at the base. Each bar is as wide as the level's share of the month. */
function pyrBars(P, small) {
  return `<div class="stack" style="gap:6px" role="img" aria-label="${esc("Your month by level: " + P.levels.map(l => l.label + " " + money(l.amt)).join(", "))}">${P.levels
    .slice()
    .reverse()
    .map(
      l =>
        `<div data-level="${l.id}" style="display:grid;grid-template-columns:${small ? "84px 1fr 64px" : "minmax(92px,150px) 1fr 104px"};gap:8px;align-items:center"><span class="small"><b>${esc(l.label)}</b>${small ? "" : `<br><span class="tiny muted">${esc(LN_PYRAMID_WORDS[l.id])}</span>`}</span><span aria-hidden="true" style="display:flex;justify-content:center"><i style="display:block;height:${small ? 12 : 18}px;border-radius:6px;background:var(--sap);width:${l.amt > 0 ? Math.max(3, Math.round(l.share * 100)) : 0}%"></i></span><span class="small" style="text-align:right">${l.amt > 0 ? `${money(l.amt)}${small ? "" : ` <span class="muted">${pyrPct(l.share)}</span>`}` : `<span class="muted">nothing yet</span>`}</span></div>`
    )
    .join("")}</div>`;
}
/* The words under the picture: the base, what sits above safety, what waits, the lowest level with nothing. */
function pyrWords(P) {
  if (!P.ready) return "";
  return (
    `${pyrPct(P.base)} of what is on a level is the base, and ${P.above > 0 ? money(P.above) + " a month goes to your people, growth and purpose" : "nothing sits above safety yet"}.` +
    (P.unplaced > 0 ? ` ${money(P.unplaced)} a month is not on a level yet.` : "") +
    (P.open
      ? ` The lowest level with nothing on it: ${P.open.label} (${LN_PYRAMID_WORDS[P.open.id]}).`
      : " Each level has something on it.")
  );
}
function pyrSheet() {
  const c = C(),
    P = pyrOf(c),
    o = W.o || {};
  if (!P.of)
    return (
      head("My money", "Needs first: your month as a pyramid") +
      `<div class="card small" data-fid="pyr:empty">Not known yet. This fills in when the game has your spending for one month.</div>` +
      `<button class="btn wide" data-a="sharp" data-v="spend">Add my spending</button><button class="ghost wide" data-a="close">Close</button>`
    );
  return (
    head("My money", "Needs first: your month as a pyramid") +
    `<div class="small muted">A month of your spending by what it is for. The base pays for the basics; each level up is further from getting by. There is no right shape: it shows where your money lives this season.</div>` +
    (P.ready
      ? `<div class="card stack" style="gap:8px" data-fid="pyr:pic">${pyrBars(P)}<div class="small" data-fid="pyr:words">${esc(pyrWords(P))}${P.guess ? ` <span class="pill">Guess</span>` : ""}</div></div>`
      : `<div class="card small" data-fid="pyr:need">The picture shows when at least one kind of spending is on a level. Tap a level below.</div>`) +
    `<div class="stack" style="gap:8px" data-fid="pyr:cats"><div class="tiny muted">${P.own} of ${P.of} placed by you. The rest start where that kind of spending often sits (marked A start), or wait for your tap. A second tap on your own level takes it back.</div>${P.cats
      .map(
        x =>
          `<div class="card stack" style="gap:6px" data-cat="${esc(x.cat)}"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b class="small">${esc(x.cat)}${x.at && !x.own ? ` <span class="pill">A start</span>` : ""}${x.at === null ? ` <span class="pill">Not on a level yet</span>` : ""}</b><span class="small">${money(x.amt)} a month</span></div><div class="chips" style="flex-wrap:wrap">${LN_PYRAMID.map(l => `<button class="chip sm ${x.at === l[0] ? "on" : ""}" data-a="pyrset" data-k="${esc(x.cat)}" data-v="${l[0]}" aria-pressed="${x.at === l[0]}">${l[1]}</button>`).join("")}</div></div>`
      )
      .join("")}</div>` +
    `<button class="ghost slim" data-a="sharp" data-v="spend" style="align-self:flex-start;min-height:44px">Change my spending</button>` +
    mathBox(
      [
        "Each kind of spending's month, added up by the level it sits on. A level's share is its month divided by all the spending that is on a level.",
        P.ready ? P.levels.map(l => l.label + " " + money(l.amt)).join(" + ") + " = " + money(P.placedTotal) + "." : "",
        "Payments to a debt and money saved are not spending, so they are not in it.",
        "The five levels are after Abraham Maslow's pyramid of needs (1943), used as a loose picture. Where a kind starts is SLAM's own starting guess; your tap replaces it.",
        "The sum is the SLAM app's own (its Life Pyramid lens), so the two give the same picture for the same lines.",
      ].filter(Boolean)
    ) +
    `<button class="ghost wide" data-a="close">Close</button>` +
    (o.note ? `<div class="tiny muted">${esc(o.note)}</div>` : "")
  );
}
/* The card for Home (arrange.js): the picture, small, and the one line. */
function pyrHomeCard(c) {
  const P = pyrOf(c);
  return dkSec(
    "home-pyramid",
    "🔺",
    "Needs first",
    "Your month by what it is for.",
    P.ready ? pyrPct(P.base) + " base" : "not known yet",
    (P.ready
      ? `${pyrBars(P, true)}<div class="small">${esc(pyrWords(P))}</div>`
      : `<div class="small muted">${P.of ? "Not on a level yet. Tap a level for a kind of spending." : "Not known yet. This fills in when the game has your spending for one month."}</div>`) +
      `<button class="ghost slim" data-a="pyramid" style="align-self:flex-start;min-height:44px">Open the pyramid</button>`
  );
}
if (typeof ARR_MORE !== "undefined" && !ARR_MORE.some(x => x.id === "pyramid"))
  ARR_MORE.push({
    id: "pyramid",
    title: "Needs first: the pyramid",
    one: "Your month by level, the basics at the base.",
    card: c => pyrHomeCard(c),
  });
/* The rows of the spreadsheet of the plan: each level's month, and the share on the base. */
function pyrBook(c) {
  const P = pyrOf(c);
  if (!P.ready) return { title: "Needs first: the pyramid", rows: [] };
  return {
    title: "Needs first: the pyramid",
    rows: P.levels
      .map(l => ({
        id: "pyr_" + l.id,
        label: l.label + " (" + LN_PYRAMID_WORDS[l.id] + "), a month",
        v: l.amt,
        note: l.cats.join(", "),
      }))
      .concat([
        {
          id: "pyr_base",
          label: "Share on the base",
          v: P.base,
          f: "={pyr_basics}/(" + P.levels.map(l => "{pyr_" + l.id + "}").join("+") + ")",
        },
        { id: "pyr_wait", label: "Not on a level yet, a month", v: P.unplaced },
      ]),
  };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(pyrBook) < 0) BOOK_PARTS.push(pyrBook);

kitScreen(
  "pyramid",
  "Needs first: your month as a pyramid",
  "A month of your spending on five levels, the basics at the base.",
  "Move a kind of spending to the level it is for. There is no right shape."
);
Object.assign(ACT, {
  pyramid: () => {
    W = { kind: "pyramid", o: {} };
    sheet(pyrSheet);
  },
  /* data-k: the kind of spending; data-v: a level id. A second tap on the player's own level takes it back. */
  pyrset: t => {
    const c = C(),
      k = t.dataset.k,
      v = t.dataset.v;
    if (!pyrCats(c).some(x => x.cat === k) || !LN_PYRAMID.some(l => l[0] === v)) return;
    c.x = c.x || {};
    const own = Object.assign({}, c.x.pyr);
    if (own[k] === v) delete own[k];
    else own[k] = v;
    c.x.pyr = own;
    save();
    if (SH) drawSheet();
  },
});
kitMenu("Needs first: your month as a pyramid", "pyramid", "Spending by level, the basics at the base", "numshape");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "money");
  if (grp && grp[3].indexOf("pyramid") < 0)
    grp[3].splice(grp[3].indexOf("numshape") >= 0 ? grp[3].indexOf("numshape") + 1 : grp[3].length, 0, "pyramid");
}
/* The sheet uses neither rate of the engine: the last line of Show the math is left out. */
if (typeof AS_NO_RATES !== "undefined") AS_NO_RATES.pyramid = true;
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.pyramid = "pyramid needs wants maslow basics safety belonging growth purpose levels lens";
