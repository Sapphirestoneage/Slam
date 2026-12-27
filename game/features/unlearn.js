/* ============================================================================
   SLAM the Game: features/unlearn.js
   PURPOSE     Advice that fits you now, and advice to unlearn (run SLAM-GAME-ALL-1, order item 3). Each
               well-known money rule with the steps where it fits and the step where it stops fitting,
               next to the player's own step and era. The player can mark the rules they follow, and the
               sheet says which of those fit the step they are on.
   INPUT       The profile: c.x.ul = { "<rule id>": true } (the rules the player follows). Old saves
               have none of it. The open sheet (W.kind): unlearn, with W.f (the list on screen: now,
               before, later, all).
   OUTPUT      Functions: ulSteps, ulOf, ulSheet, ulBook. Actions (ACT): unlearn, ulf, ulmine.
               Menu: "Advice that fits you now".
   DEPENDS ON  core/frameworks.js (fwTranslate, FW_UNLEARN, FW_ORDER, FW_STEP_HEAD: the list and the
               sorting of the web app, made by its build tool; do not write a rule here),
               features/canon.js (fwStepOf: the step of the player's next dollar), screens/ui.js (head,
               mathBox, eraName), screens/planner.js (MENU), features/kit.js, features/book.js.
   RULES       This file sorts nothing by itself: where a rule falls (now, before, later, to unlearn) is
               what fwTranslate returns. A rule the player follows gets no verdict: the sheet says the
               step where it fits and, when the list has one, the line for the step where it stops
               fitting. No rule here carries a figure of its own.
   ========================================================================= */
const UL_LISTS = [
  ["now", "Fits you now"],
  ["before", "Fit you before"],
  ["later", "For later"],
  ["all", "All"],
];
const UL_WHERE = { now: "Fits you now", before: "Fit you before", later: "For later", none: "No step listed" };
/* The names of a list of steps, in the order of the steps: ["3", "1"] is ["Stop going backwards", "Pay off
   high-interest debt"]. */
function ulSteps(ids) {
  return (ids || [])
    .map(String)
    .filter(s => FW_ORDER.indexOf(s) >= 0 && FW_STEP_HEAD[s])
    .sort((a, b) => FW_ORDER.indexOf(a) - FW_ORDER.indexOf(b))
    .map(s => FW_STEP_HEAD[s]);
}
/* EVERY RULE AT THE PLAYER'S STEP. ready is false until the game knows where the next dollar goes. */
function ulOf(c) {
  const S = fwStepOf(c),
    T = S.step ? fwTranslate(S.step, FW_UNLEARN, FW_ORDER) : { ready: false };
  if (!T.ready) return { ready: false, rows: [], n: { now: 0, before: 0, later: 0, all: 0 }, mine: 0, mineNow: 0 };
  const mine = (c.x && c.x.ul) || {},
    where = e => (T.now.includes(e) ? "now" : T.before.includes(e) ? "before" : T.later.includes(e) ? "later" : "none"),
    rows = FW_UNLEARN.map(e => ({
      id: e.id,
      advice: e.advice,
      from: e.from || "",
      where: where(e),
      fits: ulSteps(e.rightAt),
      fitsWords: e.rightWords || "",
      stops: ulSteps(e.showAt),
      line: e.line || "",
      /* the step where it stops fitting is the player's step: the one to unlearn now */
      unlearnNow: !!T.unlearn && T.unlearn.id === e.id,
      mine: !!mine[e.id],
    })),
    count = k => rows.filter(r => r.where === k).length;
  return {
    ready: true,
    step: T.step,
    head: FW_STEP_HEAD[T.step] || "",
    next: S.row ? S.row.n : "",
    at: FW_ORDER.indexOf(T.step),
    unlearn: rows.find(r => r.unlearnNow) || null,
    rows,
    n: { now: count("now"), before: count("before"), later: count("later"), all: rows.length },
    mine: rows.filter(r => r.mine).length,
    mineNow: rows.filter(r => r.mine && r.where === "now").length,
    mineOther: rows.filter(r => r.mine && r.where !== "now"),
  };
}
function ulRuleView(r) {
  return (
    `<div class="card stack" style="gap:6px" data-fid="ul:rule" data-rule="${r.id}">` +
    `<div class="row between" style="gap:8px;align-items:flex-start"><b style="min-width:0">"${esc(r.advice)}"</b><span class="pill" style="flex:none">${UL_WHERE[r.where]}</span></div>` +
    (r.from ? `<div class="tiny muted">From: ${esc(r.from)}</div>` : "") +
    `<div class="small"><b>Fits at:</b> ${r.fits.length ? r.fits.map(esc).join(", ") : esc(r.fitsWords)}.</div>` +
    (r.stops.length ? `<div class="small"><b>To unlearn at:</b> ${r.stops.map(esc).join(", ")}.</div>` : "") +
    (r.unlearnNow
      ? `<div class="banner small" data-fid="ul:nowline"><b>That is your step.</b> ${esc(r.line)}</div>`
      : r.line
        ? `<details class="math"><summary>What changes at that step</summary><div class="inner small">${esc(r.line)}</div></details>`
        : "") +
    `<div class="row wrap" style="gap:8px;align-items:center"><button class="chip sm ${r.mine ? "on" : ""}" data-a="ulmine" data-v="${r.id}" aria-pressed="${r.mine}">${r.mine ? "I follow this ✓" : "I follow this"}</button>${r.mine && r.where !== "now" ? `<span class="tiny muted">${r.where === "later" ? "Its step is still ahead of you." : "Its step is one you have passed."}</span>` : ""}</div>` +
    `</div>`
  );
}
function ulSheet() {
  const c = C(),
    d = D || derive(c),
    U = ulOf(c),
    f = UL_LISTS.some(x => x[0] === (W && W.f)) ? W.f : "now";
  let b =
    head("Learn", "Advice that fits you now") +
    `<div class="small muted">Most money advice is right at one step and not at another. Here is each well-known rule with the steps where it fits and the step where it stops fitting, next to where you are.</div>`;
  if (!U.ready)
    return (
      b +
      `<div class="tile small" data-fid="ul:empty">This fills in when the game knows your take-home pay and your spending. Add them in My Money.</div><button class="primary wide" data-a="tab" data-v="money">Open My Money</button>`
    );
  const list = U.rows.filter(r => f === "all" || r.where === f);
  b +=
    `<div class="tile stack" style="gap:4px" data-fid="ul:you"><div class="tiny muted">Your step, of ${FW_ORDER.length}</div><div class="bignum" style="font-size:22px" data-fid="ul:step">${esc(U.head)}</div><div class="small">Your next dollar goes to: ${esc(U.next)}. Your era: <b>${esc(eraName(d))}</b>.</div><button class="ghost slim" data-a="nxa" style="align-self:flex-start;min-height:44px">See the order of your dollars</button></div>` +
    (U.unlearn
      ? `<div class="banner stack" style="gap:4px" data-fid="ul:unlearn"><b class="small">To unlearn at your step: "${esc(U.unlearn.advice)}"</b><div class="small">${esc(U.unlearn.line)}</div></div>`
      : `<div class="small" data-fid="ul:nounlearn">No rule on this list stops fitting at your step.</div>`) +
    (U.mine
      ? `<div class="small" data-fid="ul:mine">You follow ${U.mine} of these. ${U.mineNow} ${U.mineNow === 1 ? "fits" : "fit"} your step now.${U.mineOther.length ? " " + U.mineOther.length + (U.mineOther.length === 1 ? " fits" : " fit") + " another step: each one says which." : ""}</div>`
      : `<div class="tiny muted">Tap "I follow this" on the rules you live by, and the sheet says which fit your step.</div>`) +
    `<div class="chips" data-fid="ul:lists">${UL_LISTS.map(x => `<button class="chip sm ${f === x[0] ? "on" : ""}" data-a="ulf" data-v="${x[0]}" aria-pressed="${f === x[0]}">${x[1]} (${U.n[x[0]]})</button>`).join("")}</div>` +
    (list.length
      ? `<div class="ulgrid">${list.map(ulRuleView).join("")}</div>`
      : `<div class="tile small">No rule on this list at your step. The other lists have them.</div>`) +
    `<details class="math" data-fid="ul:steps"><summary>The ${FW_ORDER.length} steps in order</summary><div class="inner small stack" style="gap:2px">${FW_ORDER.map((s, i) => `<div>${i === U.at ? "<b>" : ""}${i + 1}. ${esc(FW_STEP_HEAD[s] || "")}${i === U.at ? " (you are here)</b>" : ""}</div>`).join("")}</div></details>` +
    mathBox([
      "Your step is where your next dollar goes: " + U.next + ".",
      "Each rule lists the steps where it fits. Fits you now: your step is one of them. Fit you before: every one of them is earlier. For later: at least one is still ahead.",
      "To unlearn: the rule whose list names your step as the one where it stops fitting.",
      "The rules and their steps are the same list as in the SLAM web app.",
    ]) +
    `<button class="ghost wide" data-a="close">Close</button>`;
  return b;
}
/* The rows of the spreadsheet of the plan: the step, the counts, the rule to unlearn, the rules the player follows. */
function ulBook(c) {
  const U = ulOf(c);
  if (!U.ready) return { title: "Advice that fits you now", rows: [] };
  const rows = [
    { id: "ul_step", label: "Your step", v: U.head, note: "Where your next dollar goes." },
    { id: "ul_now", label: "Rules that fit you now", v: U.n.now },
    { id: "ul_before", label: "Rules that fit you before", v: U.n.before },
    { id: "ul_later", label: "Rules for later", v: U.n.later },
  ];
  if (U.unlearn) rows.push({ id: "ul_unlearn", label: "To unlearn at your step", v: U.unlearn.advice });
  U.rows
    .filter(r => r.mine)
    .forEach(r =>
      rows.push({
        id: "ul_m_" + r.id.replace(/-/g, "_"),
        label: "You follow: " + r.advice,
        v: UL_WHERE[r.where],
        note: "Your tap.",
      })
    );
  return { title: "Advice that fits you now", rows };
}
if (typeof BOOK_PARTS !== "undefined" && BOOK_PARTS.indexOf(ulBook) < 0) BOOK_PARTS.push(ulBook);

kitScreen(
  "unlearn",
  "Advice that fits you now",
  "Each well-known money rule, with the steps where it fits.",
  "Your own step is next to it, and the rule that stops fitting there."
);
Object.assign(ACT, {
  unlearn: () => {
    W = { kind: "unlearn", f: "now", o: {} };
    sheet(ulSheet);
  },
  ulf: t => {
    if (!UL_LISTS.some(x => x[0] === t.dataset.v)) return;
    W.f = t.dataset.v;
    drawSheet();
  },
  ulmine: t => {
    const c = C(),
      id = t.dataset.v;
    if (!FW_UNLEARN.some(e => e.id === id)) return;
    c.x = c.x || {};
    c.x.ul = c.x.ul || {};
    if (c.x.ul[id]) delete c.x.ul[id];
    else c.x.ul[id] = true;
    save();
    drawSheet();
  },
});
kitMenu("Advice that fits you now", "unlearn", "Each well-known rule, and the one to unlearn at your step", "books");
if (typeof MENU_GROUPS !== "undefined") {
  const grp = MENU_GROUPS.find(x => x[0] === "learn");
  if (grp && grp[3].indexOf("unlearn") < 0) grp[3].push("unlearn");
}
if (typeof MENU_WORDS !== "undefined")
  MENU_WORDS.unlearn = "advice rule rules ramsey baby steps myth unlearn frugal renting 401k";
